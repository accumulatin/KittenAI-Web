(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const uid = (p) => (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const abortError = () => Object.assign(new Error('已停止'), { name: 'AbortError' });
  const MAX_OUTPUT = 24000;
  // Models sometimes emit an extra/missing closing bracket or a trailing comma; repair those, but never guess inside a cut-off string.
  function parseArgs(text) {
    if (!text || !String(text).trim()) return { args: {} };
    try { return { args: JSON.parse(text) }; } catch (e) {}
    const t = String(text).trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '')
      .replace(/"\s+string="(?:true|false)"\s*>/g, '": ').replace(/<\/parameter>/g, '');
    let out = '';
    const stack = [];
    let inStr = false;
    let esc = false;
    const CTRL = { '\n': '\\n', '\r': '\\r', '\t': '\\t' };
    for (const ch of t) {
      if (inStr) {
        if (!esc && ch < ' ') { out += CTRL[ch] || ''; continue; }
        out += ch; if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue;
      }
      if (ch === '"') { inStr = true; out += ch; continue; }
      if (ch === '{' || ch === '[') { stack.push(ch === '{' ? '}' : ']'); out += ch; continue; }
      if (ch === '}' || ch === ']') { if (stack.length && stack[stack.length - 1] === ch) { stack.pop(); out += ch; } continue; }
      if (ch === ',' && /[,[{]\s*$/.test(out)) continue;
      out += ch;
    }
    if (inStr) return { args: null };
    while (stack.length) out += stack.pop();
    out = out.replace(/,\s*([}\]])/g, '$1');
    try { const args = JSON.parse(out); return { args, repaired: true }; } catch (e) { return { args: null }; }
  }
  // Some models leak their native call syntax into a string value: `…</xml>\n<parameter name="x">0`.
  function salvageLeakedParams(args) {
    let changed = false;
    if (!args || typeof args !== 'object') return changed;
    for (const [k, v] of Object.entries(args)) {
      if (typeof v !== 'string') continue;
      const i = v.search(/\s*<parameter name="[^"]+">/);
      if (i < 0) continue;
      const tail = v.slice(i);
      args[k] = v.slice(0, i);
      changed = true;
      for (const m of tail.matchAll(/<parameter name="([^"]+)">([\s\S]*?)(?=<\/parameter>|<parameter name=|$)/g)) {
        if (args[m[1]] !== undefined && m[1] !== k) continue;
        const raw = m[2].trim();
        args[m[1]] = /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
      }
    }
    return changed;
  }
  const ALIASES = {
    'prop|attr|position|move_actor|set_actor|set_costume|rename': 'set_entity_properties',
    'delete_costume|remove_costume|remove_style': 'delete_costume',
    'rotat|scale|resize|size': 'transform_actor',
    '(hide|show|visib).*(var|list)|(var|list).*(hide|show|visib)': 'set_variable_visibility',
    'hide|show|visib': 'set_visibility',
    'extension|plugin|addon': 'enable_extension',
    'lock': 'set_lock',
    'sprite|new_actor|add_actor': 'create_actor',
    'background|backdrop|add_scene': 'create_scene',
    'sound|audio|music': 'create_sound',
    'add_block|add_script|insert': 'add_scripts',
    'costume|style': 'add_costume',
    'run|play|start|test': 'run_project',
  };
  const HANDOFF = /(请|麻烦|需要|建议)(你|您|用户)[^。\n]{0,16}(手动|自己|亲自)|(你|您)(可以|需要|得)[^。\n]{0,8}(手动|自己)(修复|修改|调整|添加|删除|拖|检查|排查)|手动(修复|修改|调整|添加|拖动|删除|操作)|联系技术喵|班主任/;
  const HANDOFF_NOTE = '不要把问题交给用户处理。你有工具可以读取、修改和运行作品：根据报错信息自己定位原因（read_scripts、check_project、run_project），修复后继续完成任务。只有必须由用户本人完成的事（登录账号、导入电脑上的文件、授权摄像头等）才请用户协助。';
  const MAX_RETRIES = 4;
  function transientLLMError(e) {
    const st = e && e.status;
    if (st) return st === 408 || st === 409 || st === 425 || st === 429 || st >= 500;
    return /网络错误|读取响应失败|请求超时|代理连接失败|overload|busy|rate.?limit|timeout|temporar|繁忙|过载|稍后/i.test(String(e && e.message));
  }
  function abortableWait(ms, signal) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { signal.removeEventListener('abort', onAbort); resolve(); }, ms);
      const onAbort = () => { clearTimeout(t); reject(abortError()); };
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }
  const INTERNAL = /^(TypeError|ReferenceError|RangeError|SyntaxError|InternalError)$/;
  function errorDetail(e) {
    if (e == null) return '未知错误';
    if (typeof e !== 'object') return String(e);
    if (!(e instanceof Error)) {
      const d = e.error && e.error.error && e.error.error.description;
      if (d) return '编辑器报错：' + d;
      try { return '编辑器报错：' + JSON.stringify(e).slice(0, 400); } catch (x) { return String(e); }
    }
    if (!INTERNAL.test(e.name)) return e.message;
    const frame = String(e.stack || '').split('\n').slice(1).map((l) => l.trim()).find((l) => /kitten-agent|kitten_agent/.test(l)) || '';
    const fn = (/^at (\S+)/.exec(frame) || [])[1] || '';
    return e.name + ': ' + e.message + (fn ? '（发生在 ' + fn + '）' : '') +
      '。这是执行时的内部异常，通常因为参数指向了不存在或类型不对的角色/积木/变量。请先用观察类工具确认对象存在、参数正确；若同样的调用再次失败，换一种工具或写法实现同样的效果。';
  }
  const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {}) : v);
  const actionKey = (name, args) => name + ' ' + JSON.stringify(canon(args || {}));
  const STUCK = { sameError: 3, sameResult: 4, pingPong: 6, blockAfter: 2, maxHits: 3 };
  function failuresSinceEdit(trace, key) {
    let count = 0;
    let out = '';
    for (let i = trace.length - 1; i >= 0; i--) {
      const t = trace[i];
      if (t.modOk) break;
      if (t.key === key && t.err) { count++; if (!out) out = t.out; }
    }
    return { count, out };
  }
  function detectStuck(trace) {
    const n = trace.length;
    if (!n) return null;
    const last = trace[n - 1];
    if (last.err) {
      let k = 0;
      for (let i = n - 1; i >= 0 && !trace[i].modOk; i--) if (trace[i].key === last.key && trace[i].err && trace[i].out === last.out) k++;
      if (k >= STUCK.sameError) return { kind: 'same_error', name: last.name, count: k, out: last.out };
    }
    let same = 0;
    for (let i = n - 1; i >= 0 && trace[i].key === last.key && trace[i].out === last.out && !trace[i].err; i--) same++;
    if (same >= STUCK.sameResult) return { kind: 'same_result', name: last.name, count: same };
    if (n >= STUCK.pingPong) {
      const w = trace.slice(-STUCK.pingPong);
      const a = w[0];
      const b = w[1];
      if (a.key !== b.key && w.every((t, i) => { const r = i % 2 ? b : a; return t.key === r.key && t.out === r.out; })) return { kind: 'ping_pong', name: a.name + ' 和 ' + b.name, count: STUCK.pingPong / 2 };
    }
    return null;
  }
  const TRUNCATED = /^(length|max_tokens)$/;
  const TRUNCATED_ARGS = '你这次的输出超过了模型单次输出的长度上限，工具参数在中途被截断，所以没有执行。把内容拆小再调用：例如一次 add_scripts 只放一两段脚本、分几次添加，SVG 画得简单一些。';
  const takeSnapshot = () => { try { return KA.bridge.snapshot(); } catch (e) { return null; } };
  const changesSince = (before) => {
    if (!before) return [];
    try { return KA.bridge.diffSnapshots(before, KA.bridge.snapshot()); } catch (e) { return []; }
  };
  // Each entry holds a full serialized copy of the work, so keep only a few.
  const UNDO_KEEP = 4;
  const UNDO_HINT = '\n\n（如果这一步做错了，调用 undo_edits 可以原样恢复，不要重新创建。）';
  function describeEdit(tool, args) {
    const B = KA.bridge;
    const nameOf = (ref) => { try { const e = B.entityById(B.resolveEntity(ref)); return (e && e.name) || ref; } catch (e) { return ref; } };
    const a = args || {};
    const target = a.entity != null ? nameOf(a.entity) : a.scene != null ? nameOf(a.scene) : a.variable || (Array.isArray(a.costumes) && a.costumes.join('、')) || a.name || '';
    return (tool.label || tool.name) + (target ? ' ' + String(target).slice(0, 30) : '');
  }
  function pushUndo(state, label) {
    let cp;
    try { cp = KA.bridge.createCheckpoint(); } catch (e) { return null; }
    const entry = { cp, label, at: state.edits.length };
    state.undo.push(entry);
    if (state.undo.length > UNDO_KEEP) state.undo.shift();
    return entry;
  }

  class Orchestrator {
    constructor(env) {
      this.env = env;
      this.abort = new AbortController();
    }
    stop() { this.abort.abort(); }

    note(session, hooks, text) {
      const m = { role: 'user', id: uid('m'), content: '[编排器提示] ' + text, hidden: true, ts: Date.now() };
      session.messages.push(m);
      hooks.onHiddenNote && hooks.onHiddenNote(m);
    }

    setPhase(state, phase, session, hooks) {
      if (state.phase === phase) return;
      state.phase = phase;
      session.phase = phase;
      hooks.onPhase && hooks.onPhase(phase, state);
    }

    afterText(state, session, hooks) {
      const last = session.messages[session.messages.length - 1];
      const text = String((last && last.role === 'assistant' && last.content) || '').replace(/^\s*<think>[\s\S]*?(<\/think>|$)/, '').trim();
      const handoff = HANDOFF.test(text);
      switch (state.phase) {
        case 'execute': {
          const unfinished = !!(state.plan && state.plan.steps.some((s) => s.status === 'pending' || s.status === 'in_progress'));
          const asking = /[?？]\s*$/.test(text) && !handoff;
          if (handoff && state.nudges < 3) {
            state.nudges++;
            this.note(session, hooks, HANDOFF_NOTE);
            return 'continue';
          }
          if (!asking && (state.modifiedSinceVerify || unfinished) && state.nudges < 2) {
            state.nudges++;
            this.note(session, hooks, '任务还没完成' + (state.modifiedSinceVerify ? '，改动也还没有验证' : '') + '。请继续完成剩余步骤，然后调用 run_verification；如果确实需要用户做决定，请直接提问并说明原因。');
            return 'continue';
          }
          return 'done';
        }
        case 'reflect':
          if (state.nudges < 3) {
            state.nudges++;
            this.note(session, hooks, '请调用 reflect 给出结论（achieved=true/false，未达成时附 fix_steps）。');
            return 'continue';
          }
          return 'done';
        default:
          return 'done';
      }
    }

    handleStuck(state, session, hooks, s) {
      state.stuckHits++;
      state.stuckMark = state.trace.length;
      hooks.onStuck && hooks.onStuck(s, state.stuckHits);
      const what = s.kind === 'same_error' ? '用完全相同的参数调用 ' + s.name + ' 已经失败 ' + s.count + ' 次，报错都一样'
        : s.kind === 'same_result' ? '连续 ' + s.count + ' 次用相同参数调用 ' + s.name + '，结果完全一样'
          : '在 ' + s.name + ' 之间来回重复了 ' + s.count + ' 次，结果没有任何变化';
      if (state.stuckHits >= STUCK.maxHits) {
        this.note(session, hooks, '又一次检测到重复（' + what + '）。停止继续尝试，直接向用户如实总结：已经完成了什么、卡在哪里、你试过哪些办法，并告诉用户回复「继续」你会换一种思路接着做。');
        state.gaveUp = true;
        state.transition = 'final';
        return;
      }
      this.note(session, hooks, '检测到重复：' + what + '。同样的调用不会得到不同的结果。' + (s.kind === 'same_error'
        ? '仔细读报错找原因（' + String(s.out).replace(/^错误:\s*/, '').slice(0, 160) + '），然后换一种做法：换工具、改参数，或先用 read_scripts / check_project 查清当前状态。相同参数的调用会被直接拦下。'
        : '需要的信息已经在前面的结果里了，基于它进行下一步；如果这个方法行不通，换一种思路。'));
    }

    async approve(call, args, hooks, signal) {
      return new Promise((resolve, reject) => {
        const onAbort = () => reject(abortError());
        if (signal.aborted) return onAbort();
        signal.addEventListener('abort', onAbort, { once: true });
        Promise.resolve(hooks.onApproval(call, args, signal)).then((v) => { signal.removeEventListener('abort', onAbort); resolve(v); }, reject);
      });
    }

    async execCall(call, state, ctx) {
      const { settings, hooks } = ctx;
      const V = KA.validator;
      const tool = KA.tools.get(call.name);
      const parsed = parseArgs(call.arguments);
      let args = parsed.args;
      if (salvageLeakedParams(args) || parsed.repaired) call.arguments = JSON.stringify(args);
      hooks.onToolStart && hooks.onToolStart(call, args);
      const msg = { role: 'tool', id: uid('m'), toolCallId: call.id, name: call.name, content: '', images: [], isError: false, ts: Date.now() };
      let before = null;
      let editLabel = '';
      let undoEntry = null;
      try {
        if (!tool) {
          const tools = KA.tools.list({ phase: state.phase });
          const stems = String(call.name).toLowerCase().split(/[_\W]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 5));
          const near = tools
            .map((t) => ({ name: t.name, hits: stems.reduce((n, s) => { const re = new RegExp('(^|[^a-z])' + s); return n + (re.test(t.name) ? 3 : re.test((JSON.stringify(t.parameters) + t.description).toLowerCase()) ? 1 : 0); }, 0) }))
            .filter((t) => t.hits > 0).sort((a, b) => b.hits - a.hits).slice(0, 4).map((t) => t.name);
          const alias = Object.keys(ALIASES).find((re) => new RegExp(re, 'i').test(call.name));
          if (alias && KA.tools.allowed(ALIASES[alias], state.phase) && !near.includes(ALIASES[alias])) near.unshift(ALIASES[alias]);
          throw new Error('没有这个工具: ' + call.name + '。不要猜工具名，只能调用本阶段提供的工具' +
            (near.length ? '，可能你要的是: ' + near.join(', ') : '') + '。本阶段全部可用: ' + tools.map((t) => t.name).join(', '));
        }
        let reopened = false;
        if (state.phase === 'reflect' && tool.phases.includes('execute') && state.plan && state.maxCycles - state.plan.cycle > 0) {
          // A small fix right after verification: treat it as reflect(achieved=false) instead of rejecting the call.
          KA.planner.revise(state.plan, { achieved: false, analysis: '验证后补充修正', fix_steps: [{ title: (tool.label || tool.name) + '（验证后补充修正）' }] });
          ctx.hooks && ctx.hooks.onPlan && ctx.hooks.onPlan(state.plan);
          state.transition = 'execute';
          reopened = true;
        }
        if (!reopened && !tool.phases.includes(state.phase)) {
          const avail = KA.tools.list({ phase: state.phase }).map((t) => t.name).join(', ');
          const how = !tool.phases.includes('execute') ? '' : state.phase === 'plan' ? '先调用 submit_plan 提交计划，进入执行阶段后再调用它。'
            : state.phase === 'reflect' ? '如果还需要修改作品，调用 reflect（achieved=false，fix_steps 写明要改什么），系统会回到执行阶段；只是想多测一次可以用 run_project。' : '';
          throw new Error('当前处于「' + KA.context.PHASE_NAME[state.phase] + '」阶段，不能调用 ' + call.name + '。' + how + '本阶段可用: ' + avail);
        }
        if (!args || typeof args !== 'object') throw new Error(state.truncatedOutput ? TRUNCATED_ARGS : '工具参数不是合法 JSON（可能输出被截断），请缩短内容后重试');
        const chk = V.checkArgs(tool.parameters, args);
        if (!chk.ok) throw new Error('参数校验未通过：' + chk.errors.join('；'));
        args = chk.args;
        if (tool.xmlArg && args[tool.xmlArg]) {
          const x = V.checkXml(args[tool.xmlArg], args.entity);
          if (!x.ok) throw new Error('积木 XML 校验未通过（未做任何修改）：' + x.errors.join('；'));
        }
        const needsApproval = !tool.readonly && (settings.approval === 'ask_all' || (settings.approval === 'ask_destructive' && tool.destructive));
        if (needsApproval && !(await this.approve(call, args, hooks, this.abort.signal))) throw new Error('用户拒绝了这次操作。请询问用户想怎么做，或换一种方式。');
        if (tool.modifies) {
          ctx.ensureCheckpoint();
          before = takeSnapshot();
          if (!tool.restores) {
            editLabel = describeEdit(tool, args);
            if (tool.destructive) undoEntry = pushUndo(state, editLabel);
          }
        }
        const r = (await tool.run(args, ctx)) || {};
        let text = r.text == null ? '' : String(r.text);
        if (tool.modifies) {
          state.modified = true;
          state.modifiedSinceVerify = true;
          if (editLabel) state.edits.push(editLabel);
          if (undoEntry) text += UNDO_HINT;
          if (r.entity) {
            const issues = V.checkEntity(r.entity).filter((i) => i.level !== 'info');
            if (issues.length) text += '\n\n校验器发现问题：\n' + V.format(issues);
          }
        }
        if (reopened) text += '\n\n（已回到执行阶段，第 ' + state.plan.cycle + ' 轮。改完后请再调用 run_verification。）';
        if (call.name === 'run_verification') { state.modifiedSinceVerify = false; state.verified = true; }
        if (text.length > MAX_OUTPUT) text = KA.memory.headTail(text, MAX_OUTPUT);
        msg.content = text;
        msg.images = r.images || [];
        msg.displayImages = r.displayImages || [];
        if (r.verdict) msg.verdict = r.verdict;
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        msg.isError = true;
        msg.content = '错误: ' + errorDetail(e);
        console.warn('[KittenAgent] tool error', call.name, e);
      }
      const changes = changesSince(before);
      if (changes.length) msg.changes = changes;
      if (msg.isError && editLabel) {
        if (changes.length) state.edits.push(editLabel);
        else if (undoEntry) state.undo.splice(state.undo.indexOf(undoEntry), 1);
      }
      msg.ms = Date.now() - msg.ts;
      return msg;
    }

    async run(session, userMsg, hooks) {
      const env = this.env;
      const settings = env.settings;
      const signal = this.abort.signal;
      const state = {
        phase: 'plan', plan: null, step: 0,
        maxSteps: Math.max(1, Math.min(Number(settings.maxSteps) || 60, 200)),
        maxCycles: 5, modified: false, modifiedSinceVerify: false, verified: false,
        nudges: 0, transition: null, lastSummaryVersion: 0, gaveUp: false,
        trace: [], stuckHits: 0, stuckMark: 0, truncatedOutput: false, truncNudges: 0,
        undo: [], edits: [],
      };
      session.memory = session.memory || {};
      session.plan = null;
      session.phase = 'plan';
      hooks.onPlan && hooks.onPlan(null);
      hooks.onPhase && hooks.onPhase('plan', state);
      let checkpointMade = false;
      const ctx = {
        settings, session, state, signal, userMsg,
        hooks: Object.assign({}, hooks, { onPlan: (p) => { session.plan = p; hooks.onPlan && hooks.onPlan(p); } }),
        ensureCheckpoint: () => {
          if (checkpointMade) return;
          checkpointMade = true;
          env.createCheckpoint(userMsg);
        },
      };
      const turnStart = takeSnapshot();
      const prevTurn = session.messages.slice(0, session.messages.indexOf(userMsg)).reverse().find((m) => m.role === 'user' && !m.hidden && m.changes && m.changes.length);
      if (prevTurn) state.prevChanges = { text: typeof prevTurn.content === 'string' ? prevTurn.content : '', changes: prevTurn.changes };
      try {
        await this.loop(session, state, ctx, hooks);
      } finally {
        const changes = changesSince(turnStart);
        if (changes.length) userMsg.changes = changes;
        else delete userMsg.changes;
        try { env.saveSession(session); } catch (e) {}
      }
      this.setPhase(state, 'done', session, hooks);
      return state;
    }

    async loop(session, state, ctx, hooks) {
      const env = this.env;
      const settings = env.settings;
      const signal = this.abort.signal;
      // The closing summary may use one step beyond the limit so the user always gets a reply.
      while (state.step < state.maxSteps || (state.phase === 'final' && state.step < state.maxSteps + 1)) {
        if (signal.aborted) throw abortError();
        state.step++;
        const phase = state.phase;
        const asst = { role: 'assistant', id: uid('m'), content: '', reasoning: '', toolCalls: [], phase, ts: Date.now() };
        session.messages.push(asst);
        hooks.onMessage && hooks.onMessage(asst);
        const system = env.systemPrompt();
        const tools = KA.tools.schemas(phase === 'final' ? 'reflect' : phase);
        const stateMsg = KA.context.stateMessage(state);
        const M = KA.memory;
        const prep = await M.compact(session.messages.slice(0, -1), session.memory, Object.assign({
          fixedTokens: M.estimate(system) + M.estimate(JSON.stringify(tools)) + M.estimate(stateMsg.content),
          settings, signal, onCompact: (p) => hooks.onCompact && hooks.onCompact(p),
        }, env.contextBudget || {}));
        if (prep.summaryUsage) asst.compactUsage = prep.summaryUsage;
        if (prep.compacted || prep.summaryError) {
          console.info('[KittenAgent] context compacted', { tokens: prep.tokens, summarized: !!prep.summarized, summaryError: prep.summaryError, maskedUpTo: prep.maskedUpTo, collapsedTurns: prep.collapsedTurns });
          hooks.onCompact && hooks.onCompact(Object.assign({ phase: 'done' }, prep));
        }
        const history = prep.messages;
        history.push(stateMsg);
        let res = null;
        for (let attempt = 1; !res; attempt++) {
          try {
            res = await KA.llm.chat(settings, {
              system,
              messages: history,
              tools,
              toolChoice: phase === 'final' ? 'none' : 'auto',
              signal,
              onDelta: (d) => {
                if (d.type === 'text') asst.content += d.text;
                else if (d.type === 'reasoning') asst.reasoning += d.text;
                hooks.onDelta && hooks.onDelta(asst, d);
              },
            });
          } catch (e) {
            if ((e && e.name === 'AbortError') || signal.aborted || attempt > MAX_RETRIES || !transientLLMError(e)) throw e;
            asst.content = '';
            asst.reasoning = '';
            hooks.onDelta && hooks.onDelta(asst, { type: 'retry' });
            hooks.onRetry && hooks.onRetry(attempt, MAX_RETRIES, e);
            await abortableWait(2000 * Math.pow(2, attempt - 1), signal);
          }
        }
        asst.content = res.content;
        asst.reasoning = res.reasoning;
        asst.toolCalls = phase === 'final' ? [] : res.toolCalls;
        asst.usage = res.usage;
        asst.ms = Date.now() - asst.ts;
        if (res.usage) M.calibrate(session.memory, res.usage.prompt_tokens);
        state.truncatedOutput = TRUNCATED.test(String(res.stopReason || ''));
        hooks.onMessageDone && hooks.onMessageDone(asst);
        if (!asst.toolCalls.length) {
          env.saveSession(session);
          if (state.truncatedOutput && phase !== 'final' && state.truncNudges < 2) {
            state.truncNudges++;
            this.note(session, hooks, '你上一条回复超过了单次输出的长度上限，在中途被截断。请接着把没说完的内容或要做的调用继续下去，不要重复已经写过的部分。');
            continue;
          }
          if (this.afterText(state, session, hooks) === 'continue') continue;
          break;
        }
        let switched = false;
        let stuck = null;
        const applyTransition = () => {
          if (!state.transition) return;
          const next = state.transition;
          state.transition = null;
          state.nudges = 0;
          switched = true;
          this.setPhase(state, next, session, hooks);
        };
        for (const call of asst.toolCalls) {
          if (signal.aborted) throw abortError();
          let toolMsg;
          const key = actionKey(call.name, parseArgs(call.arguments).args);
          const prior = failuresSinceEdit(state.trace, key);
          if (switched && !KA.tools.allowed(call.name, state.phase)) {
            toolMsg = { role: 'tool', id: uid('m'), toolCallId: call.id, name: call.name, content: '（已进入「' + KA.context.PHASE_NAME[state.phase] + '」阶段，这个调用没有执行。）', isError: false, skipped: true, ts: Date.now(), ms: 0 };
          } else if (prior.count >= STUCK.blockAfter) {
            hooks.onToolStart && hooks.onToolStart(call, parseArgs(call.arguments).args);
            toolMsg = { role: 'tool', id: uid('m'), toolCallId: call.id, name: call.name, isError: true, blocked: true, ts: Date.now(), ms: 0, images: [],
              content: '错误: 这个调用已经用完全相同的参数失败了 ' + prior.count + ' 次，期间作品也没有被成功修改过，所以这次没有再执行。上次的报错：' + String(prior.out).replace(/^错误:\s*/, '').slice(0, 300) + '\n请换一种做法。' };
          } else toolMsg = await this.execCall(call, state, ctx);
          session.messages.push(toolMsg);
          hooks.onToolEnd && hooks.onToolEnd(call, toolMsg);
          if (!toolMsg.skipped) {
            const tool = KA.tools.get(call.name);
            state.trace.push({ key, name: call.name, out: toolMsg.blocked ? prior.out : String(toolMsg.content || '').slice(0, 4000), err: !!toolMsg.isError, modOk: !!(tool && tool.modifies && !toolMsg.isError) });
            const s = detectStuck(state.trace.slice(state.stuckMark));
            if (s) { stuck = s; state.stuckMark = state.trace.length; }
          }
          applyTransition();
        }
        if (stuck) {
          this.handleStuck(state, session, hooks, stuck);
          applyTransition();
        }
        env.saveSession(session);
      }
      if (state.step >= state.maxSteps && !(state.phase === 'final' && session.messages[session.messages.length - 1].role === 'assistant' && session.messages[session.messages.length - 1].content)) {
        const note = { role: 'assistant', id: uid('m'), content: '（已达到单轮最大步数 ' + state.maxSteps + '，暂停执行。回复“继续”可以接着做。）', toolCalls: [], isNote: true, ts: Date.now() };
        session.messages.push(note);
        hooks.onMessage && hooks.onMessage(note);
        hooks.onMessageDone && hooks.onMessageDone(note);
      }
    }
  }

  KA.orchestrator = { Orchestrator };
})();
