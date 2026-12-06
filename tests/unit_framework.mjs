import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

function load(tools, script) {
  const win = { KittenAgent: {} };
  const KA = win.KittenAgent;
  const sandbox = { window: win, console: { info() {}, warn() {}, log: console.log, error: console.error }, setTimeout, clearTimeout, AbortController, Promise };
  for (const f of ['memory.js', 'planner.js', 'orchestrator.js']) vm.runInNewContext(fs.readFileSync(path.resolve('src', f), 'utf8'), sandbox);
  const reg = new Map(tools.map((t) => [t.name, Object.assign({ phases: ['plan', 'execute', 'reflect'], parameters: { type: 'object', properties: {} }, readonly: !t.modifies, runs: 0 }, t)]));
  KA.tools = {
    get: (n) => reg.get(n) || null,
    list: (f) => [...reg.values()].filter((t) => !f || !f.phase || t.phases.includes(f.phase)),
    allowed: (n, p) => !!reg.get(n) && reg.get(n).phases.includes(p),
    schemas: (p) => [...reg.values()].filter((t) => t.phases.includes(p)).map((t) => ({ name: t.name, description: '', parameters: t.parameters })),
  };
  KA.validator = { checkArgs: (s, a) => ({ ok: true, args: a }), checkXml: () => ({ ok: true }), checkEntity: () => [], format: () => '' };
  KA.context = { stateMessage: (st) => ({ role: 'user', content: '[编排器状态] phase=' + st.phase, ephemeral: true }), PHASE_NAME: { plan: '计划', execute: '执行', reflect: '反思', answer: '回答', final: '总结' } };
  KA.bridge = { snapshot: () => null, diffSnapshots: () => [] };
  const requests = [];
  KA.llm = {
    chat: async (s, o) => {
      requests.push(o);
      const r = script(requests.length, o);
      for (const c of r.toolCalls || []) c.id = c.id || 'c' + requests.length + '_' + Math.random().toString(36).slice(2, 6);
      return Object.assign({ content: '', reasoning: '', toolCalls: [], stopReason: 'stop', usage: null }, r);
    },
  };
  const env = { settings: { maxSteps: 40, approval: 'auto' }, systemPrompt: () => 'sys', saveSession() {}, createCheckpoint() {}, contextBudget: { high: 64000, low: 36000 } };
  return { KA, reg, requests, orch: new KA.orchestrator.Orchestrator(env) };
}
const call = (name, args) => ({ name, arguments: JSON.stringify(args || {}) });
const newSession = (text) => { const u = { role: 'user', id: 'u1', content: text, ts: 0 }; return { s: { messages: [u] }, u }; };
const notes = (s) => s.messages.filter((m) => m.hidden).map((m) => m.content);
const tests = [];
const test = (name, fn) => tests.push({ name, fn });

test('identical failing call is blocked after 2 failures, then escalates to a final summary', async () => {
  const { orch } = load([{ name: 'run_project', run: () => { throw new Error('编辑器窗口被最小化，无法运行'); } }],
    (n, o) => (o.toolChoice === 'none' ? { content: '总结：卡在运行测试上。' } : { toolCalls: [call('run_project', { seconds: 3 })] }));
  const { s, u } = newSession('测试一下');
  const st = await orch.run(s, u, {});
  const tools = s.messages.filter((m) => m.role === 'tool');
  assert.equal(tools.filter((m) => !m.blocked).length, 2, 'only two real executions');
  assert.ok(tools.filter((m) => m.blocked).length >= 1, 'later identical calls are blocked');
  assert.ok(notes(s).some((t) => /检测到重复/.test(t)), 'stuck note injected');
  assert.equal(st.gaveUp, true);
  assert.equal(s.messages[s.messages.length - 1].content, '总结：卡在运行测试上。');
  assert.ok(tools.length < 12, 'stopped well before maxSteps, tools=' + tools.length);
});

test('same failing call is retried normally after a successful edit in between', async () => {
  let edits = 0;
  const { orch } = load([
    { name: 'add_scripts', modifies: true, run: () => { throw new Error('积木类型不存在'); } },
    { name: 'set_block_field', modifies: true, run: () => { edits++; return { text: 'ok ' + edits }; } },
  ], (n, o) => {
    if (o.toolChoice === 'none') return { content: '好了' };
    const seq = [call('add_scripts', { xml: '<a/>' }), call('add_scripts', { xml: '<a/>' }), call('set_block_field', { v: 1 }), call('add_scripts', { xml: '<a/>' })];
    return n <= seq.length ? { toolCalls: [seq[n - 1]] } : { content: '完成。' };
  });
  const { s, u } = newSession('改一下');
  await orch.run(s, u, {});
  const adds = s.messages.filter((m) => m.role === 'tool' && m.name === 'add_scripts');
  assert.equal(adds.length, 3);
  assert.ok(adds.every((m) => !m.blocked), 'no call blocked because an edit succeeded in between');
  assert.ok(!notes(s).some((t) => /检测到重复/.test(t)));
});

test('identical successful reads trigger a nudge but are not blocked', async () => {
  const { orch } = load([{ name: 'read_scripts', run: () => ({ text: '脚本内容 A' }) }], (n, o) => {
    if (o.toolChoice === 'none') return { content: '好了' };
    return n <= 5 ? { toolCalls: [call('read_scripts', { entity: '猫' })] } : { content: '看完了。' };
  });
  const { s, u } = newSession('看看');
  await orch.run(s, u, {});
  const reads = s.messages.filter((m) => m.role === 'tool');
  assert.equal(reads.length, 5);
  assert.ok(reads.every((m) => !m.blocked));
  assert.equal(notes(s).filter((t) => /结果完全一样/.test(t)).length, 1);
});

test('stuck note is inserted after the whole tool batch, keeping call/result pairs adjacent', async () => {
  const { orch } = load([{ name: 'x', run: () => { throw new Error('坏了'); } }, { name: 'y', run: () => ({ text: 'y' }) }], (n, o) => {
    if (o.toolChoice === 'none') return { content: '好了' };
    return n === 1 ? { toolCalls: [call('x'), call('x'), call('x'), call('y')] } : { content: '结束。' };
  });
  const { s, u } = newSession('批量');
  await orch.run(s, u, {});
  const i = s.messages.findIndex((m) => m.role === 'assistant' && m.toolCalls.length === 4);
  const after = s.messages.slice(i + 1, i + 5);
  assert.deepEqual(after.map((m) => m.role), ['tool', 'tool', 'tool', 'tool']);
  assert.ok(s.messages[i + 5].hidden, 'note comes right after the batch');
});

test('arguments cut off by the output limit get a specific split-it-up error', async () => {
  const { orch } = load([{ name: 'add_scripts', modifies: true, run: () => ({ text: 'ok' }) }], (n, o) => {
    if (o.toolChoice === 'none') return { content: '好了' };
    return n === 1 ? { toolCalls: [{ name: 'add_scripts', arguments: '{"xml": "<block type=\\"a\\">' }], stopReason: 'length' } : { content: '完成。' };
  });
  const { s, u } = newSession('加积木');
  await orch.run(s, u, {});
  const t = s.messages.find((m) => m.role === 'tool');
  assert.ok(t.isError && /长度上限/.test(t.content), t.content);
});

test('a reply cut off by the output limit is continued once', async () => {
  const { requests, orch } = load([], (n) => (n === 1 ? { content: '这个作品的结构是：第一', stopReason: 'length' } : { content: '部分是…（续完）' }));
  const { s, u } = newSession('介绍一下');
  await orch.run(s, u, {});
  assert.equal(requests.length, 2);
  assert.ok(notes(s).some((t) => /长度上限/.test(t)));
});

test('memory: long turn compacts, keeps pairs and the latest outputs, and stays stable between compactions', async () => {
  const win = { KittenAgent: {} };
  vm.runInNewContext(fs.readFileSync(path.resolve('src/memory.js'), 'utf8'), { window: win });
  const M = win.KittenAgent.memory;
  const msgs = [];
  for (let t = 0; t < 3; t++) {
    msgs.push({ role: 'user', id: 'u' + t, content: '第' + t + '轮需求', changes: [{ name: '猫', added: 3, removed: 0 }] });
    for (let k = 0; k < 30; k++) {
      msgs.push({ role: 'assistant', id: 'a' + t + '_' + k, content: '', reasoning: '想'.repeat(800), toolCalls: [{ id: 'c' + t + '_' + k, name: 'read_scripts', arguments: JSON.stringify({ entity: '猫', xml: 'x'.repeat(3000) }) }] });
      msgs.push({ role: 'tool', id: 't' + t + '_' + k, toolCallId: 'c' + t + '_' + k, name: 'read_scripts', content: '内容'.repeat(3000) });
    }
    msgs.push({ role: 'assistant', id: 'f' + t, content: '第' + t + '轮完成了', toolCalls: [] });
  }
  msgs.pop();
  const mem = {};
  const r = M.prepare(msgs, mem, {});
  assert.ok(r.compacted);
  assert.ok(r.tokens <= 64000, 'tokens ' + r.tokens);
  assert.equal(r.collapsedTurns, 1, 'turn before the previous one is digested');
  const out = r.messages;
  out.forEach((m, i) => {
    if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length) m.toolCalls.forEach((c, j) => assert.equal(out[i + 1 + j].toolCallId, c.id));
    if (m.role === 'tool') assert.ok(out.slice(0, i).reverse().find((x) => x.role === 'assistant' && x.toolCalls.length).toolCalls.some((c) => c.id === m.toolCallId));
  });
  assert.ok(out.slice(-6).filter((m) => m.role === 'tool').every((m) => !m.masked), 'latest outputs stay intact');
  assert.ok(out[1].digest && /第0轮完成了/.test(out[1].content) && /猫 积木\+3/.test(out[1].content));
  const again = M.prepare(msgs.concat([{ role: 'assistant', id: 'z', content: '小', toolCalls: [] }]), mem, {});
  assert.ok(!again.compacted, 'no compaction on the next small request');
  assert.deepEqual(again.messages.slice(0, out.length).map((m) => m.content), out.map((m) => m.content), 'prefix unchanged => cache friendly');
});

function loadMemory(chat) {
  const win = { KittenAgent: {} };
  const calls = [];
  win.KittenAgent.llm = { chat: async (s, o) => { calls.push(o); return Object.assign({ content: '', toolCalls: [], usage: null }, await chat(calls.length, o)); } };
  vm.runInNewContext(fs.readFileSync(path.resolve('src/memory.js'), 'utf8'), { window: win, console: { warn() {}, info() {} }, setTimeout, clearTimeout, AbortController });
  return { M: win.KittenAgent.memory, calls };
}
const SUM = '1. 用户的目标与要求：做一个数独。\n2. 作品现状与已做的改动：角色 底（id a1）有 5 段脚本。' + '细节'.repeat(60);
const BUDGET = { high: 20000, low: 11200, settings: { model: 'm' } };
function addTurn(msgs, t, steps, from) {
  if (!from) msgs.push({ role: 'user', id: 'u' + t, content: '第' + t + '轮需求' });
  for (let k = from || 0; k < (from || 0) + steps; k++) {
    msgs.push({ role: 'assistant', id: 'a' + t + '_' + k, content: '', toolCalls: [{ id: 'c' + t + '_' + k, name: 'read_scripts', arguments: JSON.stringify({ entity: '猫', note: 'y'.repeat(350) }) }] });
    msgs.push({ role: 'tool', id: 't' + t + '_' + k, toolCallId: 'c' + t + '_' + k, name: 'read_scripts', content: '结果'.repeat(100) });
  }
}
function assertPairs(out) {
  out.forEach((m, i) => {
    if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length) m.toolCalls.forEach((c, j) => assert.equal(out[i + 1 + j].toolCallId, c.id));
    if (m.role === 'tool') assert.ok(out.slice(0, i).reverse().find((x) => x.role === 'assistant' && x.toolCalls && x.toolCalls.length).toolCalls.some((c) => c.id === m.toolCallId), 'orphan tool result ' + m.id);
  });
}

test('memory: smart compaction replaces the older span with a model summary, reuses it, and re-summarizes incrementally', async () => {
  const { M, calls } = loadMemory(() => ({ content: SUM, usage: { prompt_tokens: 900, completion_tokens: 300 } }));
  const short = [];
  for (let t = 0; t < 3; t++) { addTurn(short, t, 3); short.push({ role: 'assistant', id: 'f' + t, content: '完成', toolCalls: [] }); }
  const small = await M.compact(short, {}, BUDGET);
  assert.equal(calls.length, 0);
  assert.deepEqual(small.messages.map((m) => m.id), short.map((m) => m.id), 'older turns are not digested in smart mode');
  const msgs = [];
  addTurn(msgs, 0, 20);
  msgs.push({ role: 'assistant', id: 'f0', content: '第0轮完成了', toolCalls: [] });
  addTurn(msgs, 1, 90);
  const mem = {};
  const phases = [];
  const r = await M.compact(msgs, mem, Object.assign({ onCompact: (p) => phases.push(p.phase) }, BUDGET));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].tools.length, 0);
  assert.equal(calls[0].toolChoice, 'none');
  const prompt = calls[0].messages[0].content;
  assert.ok(/【用户】第0轮需求/.test(prompt) && /第0轮完成了/.test(prompt) && /【当前这轮的用户请求/.test(prompt) && !/已有摘要/.test(prompt));
  assert.ok(r.summarized && r.compacted && r.tokens <= BUDGET.high, 'tokens ' + r.tokens);
  assert.deepEqual(phases.slice(0, 1), ['start']);
  const out = r.messages;
  assert.ok(out[0].isSummary && out[0].content.includes(SUM));
  assert.equal(out[1].id, 'u1', 'current request kept verbatim');
  assert.equal(out[2].role, 'assistant');
  assert.equal(msgs[msgs.findIndex((m) => m.id === out[2].id) - 1].id, mem.summaryUpTo);
  assertPairs(out);
  assert.equal(mem.summaries, 1);
  assert.equal(mem.summaryKeep, 'u1');
  assert.equal(JSON.stringify(mem.summaryUsage), JSON.stringify({ prompt: 900, completion: 300, cached: 0 }));

  addTurn(msgs, 1, 1, 90);
  const again = await M.compact(msgs, mem, BUDGET);
  assert.equal(calls.length, 1, 'summary reused, no new model call');
  assert.ok(!again.summarized);
  assert.deepEqual(again.messages.slice(0, out.length).map((m) => m.content), out.map((m) => m.content), 'stable prefix');

  addTurn(msgs, 1, 70, 91);
  const third = await M.compact(msgs, mem, BUDGET);
  assert.equal(calls.length, 2);
  assert.ok(calls[1].messages[0].content.includes('已有摘要') && calls[1].messages[0].content.includes(SUM));
  assert.ok(!calls[1].messages[0].content.includes('【用户】第0轮需求'), 'already summarized messages are not resent');
  assert.equal(third.messages[1].id, 'u1');
  assertPairs(third.messages);
  assert.equal(mem.summaries, 2);

  msgs.push({ role: 'assistant', id: 'f1', content: '第1轮完成了', toolCalls: [] });
  addTurn(msgs, 2, 80);
  const fourth = await M.compact(msgs, mem, BUDGET);
  assert.equal(calls.length, 3);
  assert.ok(/【用户】第1轮需求/.test(calls[2].messages[0].content), 'previous kept request is folded into the next summary');
  assert.equal(mem.summaryKeep, 'u2');
  assert.equal(fourth.messages[1].id, 'u2');
  assertPairs(fourth.messages);
});

test('memory: failed summary falls back to rule-based compaction and defers retries; abort is respected; rule mode skips the model', async () => {
  const fail = loadMemory(() => { throw new Error('HTTP 500'); });
  const msgs = [];
  addTurn(msgs, 0, 20);
  msgs.push({ role: 'assistant', id: 'f0', content: '第0轮完成了', toolCalls: [] });
  addTurn(msgs, 1, 90);
  const mem = {};
  const r = await fail.M.compact(msgs, mem, BUDGET);
  assert.ok(r.summaryError && !r.summarized && !mem.summary);
  assert.equal(r.collapsedTurns, 1, 'rule-based digest of the previous turn');
  assertPairs(r.messages);
  addTurn(msgs, 1, 2, 90);
  await fail.M.compact(msgs, mem, BUDGET);
  assert.equal(fail.calls.length, 1, 'no retry right away');

  const hang = loadMemory((n, o) => new Promise((res, rej) => o.signal.addEventListener('abort', () => rej(Object.assign(new Error('已停止'), { name: 'AbortError' })))));
  const ac = new AbortController();
  setTimeout(() => ac.abort(), 20);
  const mem2 = {};
  await assert.rejects(hang.M.compact(msgs, mem2, Object.assign({ signal: ac.signal }, BUDGET)), (e) => e.name === 'AbortError');
  assert.ok(!mem2.summary);

  const rule = loadMemory(() => ({ content: SUM }));
  const rr = await rule.M.compact(msgs, {}, Object.assign({ mode: 'rule' }, BUDGET));
  assert.equal(rule.calls.length, 0);
  assert.ok(rr.compacted && !rr.summarized);
});

test('orchestrator: long turn under a small budget gets summarized mid-turn and the summary usage is recorded', async () => {
  let k = 0;
  const { orch, requests } = load([{ name: 'read_scripts', run: (a) => ({ text: '第' + a.n + '段脚本：' + '积木'.repeat(150) }) }], (n, o) => {
    if (o.system !== 'sys') return { content: SUM, usage: { prompt_tokens: 500, completion_tokens: 200 } };
    if (o.toolChoice === 'none') return { content: '好了' };
    return ++k <= 30 ? { toolCalls: [call('read_scripts', { entity: '猫', n: k })] } : { content: '看完了。' };
  });
  orch.env.contextBudget = { high: 4000, low: 2240 };
  const phases = [];
  const { s, u } = newSession('把所有脚本读一遍');
  await orch.run(s, u, { onCompact: (p) => phases.push(p.phase + (p.summarized ? '+' : '')) });
  const sumReqs = requests.filter((o) => o.system !== 'sys');
  assert.ok(sumReqs.length >= 1, 'summarization requested');
  assert.ok(sumReqs.every((o) => !o.tools.length));
  const main = requests.filter((o) => o.system === 'sys');
  assert.ok(main[main.length - 1].messages[0].isSummary, 'latest request starts with the summary');
  assert.equal(main[main.length - 1].messages[1].content, '把所有脚本读一遍');
  assertPairs(main[main.length - 1].messages);
  assert.ok(phases.includes('start') && phases.includes('done+'));
  assert.ok(s.messages.some((m) => m.compactUsage && m.compactUsage.prompt_tokens === 500));
  assert.equal(s.messages.filter((m) => m.role === 'tool').length, 30, 'full history kept in the session');
});

test('context budget: per-model max input wins over the global default, provider defaults last', () => {
  const win = { KittenAgent: {} };
  const sandbox = { window: win, console: { info() {}, warn() {}, log() {}, error() {} }, setTimeout, clearTimeout, AbortController, Promise, Date };
  vm.runInNewContext(fs.readFileSync(path.resolve('src', 'agent.js'), 'utf8'), sandbox);
  const cb = win.KittenAgent.agent.contextBudget;
  assert.equal(cb({}).high, 64000);
  assert.equal(cb({}).low, 35840);
  assert.equal(cb({}).mode, 'smart');
  assert.equal(cb({ preset: 'ollama' }).high, 24000);
  assert.equal(cb({ preset: 'ollama' }).low, 13440);
  assert.equal(cb({ preset: 'ollama', contextBudget: 32000 }).high, 32000, 'global default overrides provider default');
  assert.equal(cb({ context: 8000, preset: 'ollama' }).high, 8000, 'per-model context wins');
  assert.equal(cb({ context: '4096', contextBudget: 32000 }).high, 4096, 'per-model wins even when smaller');
  assert.equal(cb({ context: '', contextBudget: 32000 }).high, 32000, 'empty per-model falls back to global');
  assert.equal(cb({ preset: 'ollama', compactMode: 'rule' }).mode, 'rule');
});

function loadReal(script) {
  const win = { KittenAgent: {} };
  const KA = win.KittenAgent;
  const sandbox = { window: win, console: { info() {}, warn() {}, log: console.log, error: console.error }, setTimeout, clearTimeout, AbortController, Promise };
  for (const f of ['memory.js', 'planner.js', 'orchestrator.js']) vm.runInNewContext(fs.readFileSync(path.resolve('src', f), 'utf8'), sandbox);
  let world = { actors: { a1: { id: 'a1', name: '底', scripts: 5 }, a2: { id: 'a2', name: '猫', scripts: 1 } } };
  const resolve = (ref) => (world.actors[ref] ? ref : (Object.values(world.actors).find((a) => a.name === ref) || {}).id);
  KA.bridge = {
    EXT_INFO: {}, snapshot: () => null, diffSnapshots: () => [],
    resolveEntity: (r) => { const id = resolve(r); if (!id) throw new Error('没有角色 ' + r); return id; },
    entityById: (id) => world.actors[id] || null,
    deleteActor: (r) => { const id = KA.bridge.resolveEntity(r); const n = world.actors[id].name; delete world.actors[id]; return { deleted: id, name: n }; },
    setEntityProps: (r, p) => { world.actors[KA.bridge.resolveEntity(r)].x = p.x; return { ok: true }; },
    createCheckpoint: () => ({ bcm: JSON.stringify(world) }),
    restoreCheckpoint: async (cp) => { world = JSON.parse(cp.bcm); return true; },
  };
  KA.validator = { checkArgs: (s, a) => ({ ok: true, args: a }), checkXml: () => ({ ok: true }), checkEntity: () => [], format: () => '' };
  KA.context = { stateMessage: (st) => ({ role: 'user', content: '[编排器状态] phase=' + st.phase, ephemeral: true }), PHASE_NAME: { plan: '计划', execute: '执行', reflect: '反思', answer: '回答', final: '总结' } };
  vm.runInNewContext(fs.readFileSync(path.resolve('src/tools.js'), 'utf8'), sandbox);
  for (const t of KA.tools.list()) t.phases = ['plan', 'execute', 'reflect'];
  const checkpoints = {};
  KA.agent = { readCheckpoint: (s, id) => checkpoints[id] || null };
  KA.llm = { chat: async (s, o) => Object.assign({ content: '', reasoning: '', toolCalls: [], stopReason: 'stop', usage: null }, script(o)) };
  const env = { settings: { maxSteps: 40, approval: 'auto' }, systemPrompt: () => 'sys', saveSession() {}, contextBudget: { high: 64000, low: 36000 },
    createCheckpoint(u) { u.checkpointId = 'cp1'; checkpoints.cp1 = KA.bridge.createCheckpoint(); } };
  return { KA, world: () => world, orch: new KA.orchestrator.Orchestrator(env) };
}

test('a mistaken delete in the current turn is restored by undo_edits with the same id', async () => {
  let n = 0;
  const seq = [call('delete_actor', { entity: '底' }), call('set_entity_properties', { entity: '猫', x: 50 }), call('undo_last_turn'), call('undo_edits', {})];
  const { world, orch } = loadReal((o) => (o.toolChoice === 'none' ? { content: '好了' } : ++n <= seq.length ? { toolCalls: [seq[n - 1]] } : { content: '恢复好了。' }));
  const { s, u } = newSession('修一下数独');
  await orch.run(s, u, {});
  const tools = s.messages.filter((m) => m.role === 'tool');
  const byName = (nm) => tools.find((m) => m.name === nm);
  assert.ok(/undo_edits/.test(byName('delete_actor').content), 'delete result mentions undo_edits');
  assert.ok(byName('undo_last_turn').isError && /undo_edits/.test(byName('undo_last_turn').content), byName('undo_last_turn').content);
  const undo = byName('undo_edits');
  assert.ok(!undo.isError, undo.content);
  assert.ok(/删除角色 底/.test(undo.content) && /修改属性|设置|猫/.test(undo.content), undo.content);
  assert.deepEqual(Object.keys(world().actors).sort(), ['a1', 'a2'], 'original id is back');
  assert.equal(world().actors.a1.scripts, 5);
});

test('undo_edits all=true returns to the turn start; a failed delete leaves nothing to undo', async () => {
  let n = 0;
  const seq = [call('delete_actor', { entity: '不存在' }), call('undo_edits', {}), call('set_entity_properties', { entity: '猫', x: 9 }), call('delete_actor', { entity: '猫' }), call('undo_edits', { all: true })];
  const { world, orch } = loadReal((o) => (o.toolChoice === 'none' ? { content: '好了' } : ++n <= seq.length ? { toolCalls: [seq[n - 1]] } : { content: '完成。' }));
  const { s, u } = newSession('试试');
  const st = await orch.run(s, u, {});
  const tools = s.messages.filter((m) => m.role === 'tool');
  assert.ok(tools[0].isError);
  assert.ok(tools[1].isError && /all=true/.test(tools[1].content), tools[1].content);
  assert.ok(!tools[4].isError, tools[4].content);
  assert.equal(world().actors.a2.x, undefined, 'property edit undone too');
  assert.ok(world().actors.a2 && world().actors.a1);
  assert.equal(st.undo.length, 0);
});

function loadLlm(replyContent) {
  const win = { KittenAgent: {} };
  const sent = [];
  const fetch = async (url, init) => {
    sent.push(JSON.parse(init.body));
    const sse = 'data: ' + JSON.stringify({ choices: [{ delta: { content: replyContent }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n';
    let done = false;
    return { ok: true, body: { getReader: () => ({ read: async () => (done ? { done: true } : ((done = true), { value: new TextEncoder().encode(sse), done: false })) }) } };
  };
  vm.runInNewContext(fs.readFileSync(path.resolve('src/llm.js'), 'utf8'), { window: win, console: { info() {} }, fetch, URL, TextDecoder, TextEncoder, Date });
  return { llm: win.KittenAgent.llm, sent };
}
const pair = (c) => [c.name, JSON.parse(c.arguments)];
const TOOLS = ['submit_plan', 'create_actor', 'read_scripts'].map((name) => ({ name, description: '', parameters: { type: 'object', properties: {} } }));

test('tool calls written as <tool_call> text (as in the DeepSeek report) are recovered, even without the closing tag', () => {
  const { llm } = loadLlm('');
  const args = { intent: 'task', understanding: '做一个 8×8 的"翻牌"游戏', steps: [{ title: '画 {方块}', detail: 'a\\b' }], test: { seconds: 8, expect: [{ kind: 'errors' }] } };
  const text = '我还在准备阶段，现在正式开工。\n\n<tool_call>{"name":"submit_plan","arguments":' + JSON.stringify(args) + '}';
  const x = llm.extractTextCalls(text, TOOLS);
  assert.ok(x, 'recovered');
  assert.equal(x.calls.length, 1);
  assert.equal(x.calls[0].name, 'submit_plan');
  assert.deepEqual(JSON.parse(x.calls[0].arguments), args);
  assert.equal(x.content, '我还在准备阶段，现在正式开工。');
  assert.equal(llm.visibleText(text), '我还在准备阶段，现在正式开工。');
  const two = llm.extractTextCalls('<tool_call>\n{"name": "read_scripts", "arguments": "{\\"entity\\":\\"猫\\"}"}\n</tool_call>\n<tool_call>{"name":"create_actor","arguments":{"name":"球"}}</tool_call>', TOOLS);
  assert.deepEqual(Array.from(two.calls, pair), [['read_scripts', { entity: '猫' }], ['create_actor', { name: '球' }]]);
  assert.equal(llm.extractTextCalls('<tool_call>{"name":"rm_rf","arguments":{}}</tool_call>', TOOLS), null, 'unknown tools are not invented');
  assert.equal(llm.extractTextCalls('普通回答，提到 submit_plan 也没关系。', TOOLS), null);
});

test('DeepSeek special-token and DSML call formats are recovered; a "name" argument stays an argument', () => {
  const { llm } = loadLlm('');
  const v3 = llm.extractTextCalls('好的<｜tool▁calls▁begin｜><｜tool▁call▁begin｜>function<｜tool▁sep｜>create_actor\n```json\n{"name":"小猫","svg":"<svg/>"}\n```<｜tool▁call▁end｜><｜tool▁calls▁end｜>', TOOLS);
  assert.equal(v3.content, '好的');
  assert.deepEqual(Array.from(v3.calls, pair), [['create_actor', { name: '小猫', svg: '<svg/>' }]]);
  const v31 = llm.extractTextCalls('<｜tool▁calls▁begin｜><｜tool▁call▁begin｜>read_scripts<｜tool▁sep｜>{"entity":"背景"}<｜tool▁call▁end｜><｜tool▁calls▁end｜>', TOOLS);
  assert.deepEqual(Array.from(v31.calls, pair), [['read_scripts', { entity: '背景' }]]);
  const dsml = llm.extractTextCalls('<｜DSML｜function_calls>\n<｜DSML｜invoke name="create_actor">\n<｜DSML｜parameter name="name" string="true">42</｜DSML｜parameter>\n<｜DSML｜parameter name="x" string="false">-30</｜DSML｜parameter>\n</｜DSML｜invoke>\n</｜DSML｜function_calls>', TOOLS);
  assert.deepEqual(Array.from(dsml.calls, pair), [['create_actor', { name: '42', x: -30 }]]);
});

test('chat() turns a text-written call into a real call and does not echo the markup back in history', async () => {
  const { llm, sent } = loadLlm('开始。<tool_call>{"name":"read_scripts","arguments":{"entity":"猫"}}</tool_call>');
  const settings = { provider: 'openai', baseUrl: 'https://api.deepseek.com/v1', model: 'm' };
  const history = [{ role: 'user', content: '做个游戏' }, { role: 'assistant', content: '我先计划。<tool_call>{"name":"submit_plan","arguments":{}}' }, { role: 'user', content: '你做到哪里了' }];
  const r = await llm.chat(settings, { system: 's', messages: history, tools: TOOLS, toolChoice: 'auto' });
  assert.equal(r.content, '开始。');
  assert.deepEqual(Array.from(r.toolCalls, pair), [['read_scripts', { entity: '猫' }]]);
  assert.equal(sent[0].messages[2].content, '我先计划。', 'old markup is stripped from history');
  const fin = await llm.chat(settings, { system: 's', messages: history, tools: TOOLS, toolChoice: 'none' });
  assert.equal(fin.toolCalls.length, 0, 'no calls run when tools are off');
  assert.equal(fin.content, '开始。');
});

let failed = 0;
for (const t of tests) {
  try { await t.fn(); console.log('PASS', t.name); } catch (e) { failed++; console.log('FAIL', t.name, '\n   ', e.message); }
}
console.log(failed ? failed + ' failed' : 'all ' + tests.length + ' passed');
process.exit(failed ? 1 : 0);
