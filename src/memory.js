(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});

  const DEFAULTS = { high: 64000, low: 36000, minGain: 6000, keepTools: 6, imgBudget: 3 };
  const IMG_TOKENS = 1200;
  const MASK_KEEP = 160;
  const MASK_KEEP_ERR = 300;
  const KEEP_GROUPS = 2;
  const SUMMARY_MAX = 4000;
  const SUMMARY_TIMEOUT = 120000;
  const SUMMARY_HEAD = '[上下文摘要] 之前的对话较长，较早的部分已压缩成下面的摘要，原始记录不再提供。作品当前的真实状态以工具读取的结果为准；摘要里已经完成的事不要重做，从“下一步”接着做。\n\n';

  function estimate(text) {
    const s = String(text == null ? '' : text);
    let wide = 0;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c >= 0x2e80 && !(c >= 0xd800 && c <= 0xdfff)) wide++; }
    return Math.ceil(wide * 0.6 + (s.length - wide) * 0.3);
  }

  function headTail(text, max) {
    const s = String(text == null ? '' : text);
    if (s.length <= max) return s;
    const head = Math.ceil(max / 2);
    const tail = max - head;
    return s.slice(0, head) + '\n…（中间省略 ' + (s.length - max) + ' 字）…\n' + s.slice(s.length - tail);
  }

  const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => (p.type === 'text' ? p.text : '')).join('') : '');
  const isTurnStart = (m) => m.role === 'user' && !m.hidden && !m.ephemeral;

  function tokensOf(m, withReasoning) {
    let n = 4 + estimate(textOf(m.content));
    if (Array.isArray(m.content)) n += m.content.filter((p) => p.type === 'image').length * IMG_TOKENS;
    for (const t of m.toolCalls || []) n += 8 + estimate(t.name) + estimate(t.arguments);
    if (withReasoning && m.reasoning) n += estimate(m.reasoning);
    if (m.images) n += m.images.length * IMG_TOKENS;
    return n;
  }

  function shrinkValue(v) {
    if (typeof v === 'string') return v.length > 160 ? v.slice(0, 80) + '…（已省略 ' + (v.length - 80) + ' 字）' : v;
    if (Array.isArray(v)) return JSON.stringify(v).length > 400 ? ['…（' + v.length + ' 项已省略）'] : v;
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = shrinkValue(v[k]); return o; }
    return v;
  }
  function maskCall(t) {
    const a = String(t.arguments || '');
    if (a.length <= 400) return t;
    let obj = null;
    try { obj = JSON.parse(a); } catch (e) { obj = null; }
    return Object.assign({}, t, { arguments: obj && typeof obj === 'object' ? JSON.stringify(shrinkValue(obj)) : '{}' });
  }

  function mask(m) {
    if (m.masked) return m;
    if (m.role === 'tool') {
      const c = String(m.content || '');
      const keep = m.isError ? MASK_KEEP_ERR : MASK_KEEP;
      if (c.length <= keep + 60) return m.images && m.images.length ? Object.assign({}, m, { images: [], masked: true }) : m;
      return Object.assign({}, m, { images: [], masked: true, content: c.slice(0, keep).replace(/\s+$/, '') + '…\n[较早的输出已省略，原文 ' + c.length + ' 字；需要时重新调用工具获取最新内容]' });
    }
    if (m.role === 'assistant') {
      const calls = (m.toolCalls || []).map(maskCall);
      const content = m.content && m.content.length > 600 ? headTail(m.content, 600) : m.content;
      const reasoning = m.reasoning && m.reasoning.length > 200 ? m.reasoning.slice(0, 200) + '…' : m.reasoning;
      return Object.assign({}, m, { toolCalls: calls, content, reasoning, masked: true });
    }
    if (m.role === 'user' && Array.isArray(m.content)) return Object.assign({}, m, { masked: true, content: m.content.map((p) => (p.type === 'image' ? { type: 'text', text: '[舞台截图]' } : p)) });
    return m;
  }

  function describeChanges(changes) {
    const rows = (changes || []).slice(0, 12).map((c) => c.name + (c.created ? ' 新建' : '') + (c.deleted ? ' 删除' : '') +
      (c.added || c.removed ? ' 积木+' + (c.added || 0) + '/-' + (c.removed || 0) : '') + (c.modified ? ' 改' + c.modified : '') +
      (c.props || []).slice(0, 3).map((p) => ' ' + p.k).join(''));
    return rows.length ? rows.join('；') + ((changes || []).length > 12 ? '；…' : '') : '';
  }

  function digestTurn(msgs) {
    const user = mask(msgs[0]);
    const finals = msgs.filter((m) => m.role === 'assistant' && String(m.content || '').trim() && !(m.toolCalls && m.toolCalls.length));
    const last = finals[finals.length - 1];
    let text = last ? headTail(String(last.content).trim(), 800) : '（这一轮没有留下总结，可能被中断了。）';
    const ch = describeChanges(msgs[0].changes);
    if (ch) text += '\n（这一轮对作品的改动：' + ch + '）';
    return [user, { role: 'assistant', id: msgs[0].id + '_digest', content: text, toolCalls: [], digest: true }];
  }

  function withSummary(messages, state) {
    if (!state.summary) return messages;
    const upTo = messages.findIndex((m) => m.id === state.summaryUpTo);
    if (upTo < 0) { state.summary = state.summaryUpTo = state.summaryKeep = null; return messages; }
    const keep = state.summaryKeep ? messages.slice(0, upTo + 1).find((m) => m.id === state.summaryKeep) : null;
    return [{ role: 'user', id: 'summary_' + state.summaryUpTo, content: SUMMARY_HEAD + state.summary, hidden: true, isSummary: true }].concat(keep ? [keep] : [], messages.slice(upTo + 1));
  }

  function prepare(all, mem, opts) {
    const o = Object.assign({}, DEFAULTS, opts || {});
    const state = mem || {};
    const calib = state.calib || 1;
    const messages = withSummary(all, state);
    const starts = [];
    messages.forEach((m, i) => { if (isTurnStart(m)) starts.push(i); });
    const cur = starts.length ? starts[starts.length - 1] : 0;
    const prev = starts.length > 1 ? starts[starts.length - 2] : cur;
    const collapseIdx = state.collapseBefore ? messages.findIndex((m) => m.id === state.collapseBefore) : -1;
    const keepFrom = o.digest === false ? 0 : Math.min(cur, Math.max(prev, collapseIdx));

    const head = messages.slice(0, starts.length ? Math.min(starts[0], keepFrom) : 0).map(mask);
    for (let i = 0; i < starts.length && starts[i] < keepFrom; i++) head.push(...digestTurn(messages.slice(starts[i], Math.min(i + 1 < starts.length ? starts[i + 1] : messages.length, keepFrom))));
    const tail = messages.slice(keepFrom);
    const curInTail = cur - keepFrom;
    const tok = (m, i) => tokensOf(m, i >= curInTail);

    let maskIdx = state.maskBefore ? tail.findIndex((m) => m.id === state.maskBefore) : 0;
    if (maskIdx < 0) maskIdx = 0;
    const raw = (o.fixedTokens || 0) + head.reduce((n, m) => n + tokensOf(m, false), 0) + tail.reduce((n, m, i) => n + tok(i < maskIdx ? mask(m) : m, i), 0);
    let est = raw;
    let compacted = false;
    if (est * calib > o.high) {
      const toolIdx = [];
      tail.forEach((m, i) => { if (m.role === 'tool') toolIdx.push(i); });
      let mi = maskIdx;
      for (const keep of [o.keepTools, Math.min(o.keepTools, 3)]) {
        const maxCut = toolIdx.length > keep ? toolIdx[toolIdx.length - keep] : 0;
        while (mi < maxCut && est * calib > o.low) { est -= tok(tail[mi], mi) - tok(mask(tail[mi]), mi); mi++; }
        if (est * calib <= o.high) break;
      }
      if (mi > maskIdx && (raw - est) * calib >= o.minGain) { maskIdx = mi; state.maskBefore = tail[mi] ? tail[mi].id : null; compacted = true; } else est = raw;
      if (est * calib > o.high && keepFrom < cur && o.collapse !== false) {
        state.collapseBefore = messages[cur].id;
        const r = prepare(all, state, Object.assign({}, opts, { collapse: false }));
        r.compacted = true;
        return r;
      }
    }
    const body = tail.map((m, i) => (i < maskIdx ? mask(m) : m));
    const out = head.concat(body).map((m) => Object.assign({}, m));
    let budget = o.imgBudget;
    for (let i = out.length - 1; i >= 0; i--) {
      const m = out[i];
      if (m.role === 'tool' && m.images && m.images.length) {
        if (budget > 0) { m.images = m.images.slice(-budget); budget -= m.images.length; } else m.images = [];
      }
    }
    state.lastEstimate = Math.round(est);
    if (compacted) state.compactions = (state.compactions || 0) + 1;
    return { messages: out, tokens: Math.round(est * calib), raw: Math.round(est), compacted, maskedUpTo: maskIdx, collapsedTurns: starts.filter((s) => s < keepFrom).length };
  }

  function calibrate(mem, promptTokens) {
    if (!mem || !promptTokens || !mem.lastEstimate) return;
    const r = Math.max(0.4, Math.min(2.5, promptTokens / mem.lastEstimate));
    mem.calib = mem.calib ? mem.calib * 0.7 + r * 0.3 : r;
  }

  const LIMITS = [
    { user: 3000, note: 400, text: 1500, args: 800, out: 800, err: 1200 },
    { user: 1500, note: 200, text: 600, args: 200, out: 240, err: 400 },
  ];
  function line(m, lim) {
    const t = textOf(m.content).trim();
    if (m.role === 'user') {
      if (m.hidden) return '【系统提示】' + headTail(t, lim.note);
      const img = Array.isArray(m.content) && m.content.some((p) => p.type === 'image') ? '（附舞台截图）' : '';
      const ch = describeChanges(m.changes);
      return '【用户】' + headTail(t, lim.user) + img + (ch ? '\n（这一轮最终对作品的改动：' + ch + '）' : '');
    }
    if (m.role === 'assistant') {
      const out = t ? ['【助手】' + headTail(t, lim.text)] : [];
      for (const c of m.toolCalls || []) out.push('【调用 ' + c.name + '】' + headTail(c.arguments || '{}', lim.args));
      return out.join('\n');
    }
    if (m.role === 'tool') return '【' + m.name + (m.isError ? ' 出错' : ' 结果') + '】' + headTail(t, m.isError ? lim.err : lim.out);
    return '';
  }
  function transcript(span, cur, maxTokens) {
    let text = '';
    for (const lim of LIMITS) {
      text = span.map((m) => (m === cur ? '【当前这轮的用户请求（原文会放在摘要后面）】' + headTail(textOf(m.content), lim.user) : line(m, lim))).filter(Boolean).join('\n\n');
      if (estimate(text) <= maxTokens) return text;
    }
    return headTail(text, Math.round(text.length * maxTokens / estimate(text)));
  }

  const SUMMARY_SYSTEM = '你负责压缩 AI 编程助手的工作记录。助手在 Kitten4（源码编辑器4.0，积木编程）里帮用户制作作品；对话太长，较早的记录会被你写的摘要替换，接手的助手只能看到摘要和最近几步的原始记录。只输出摘要正文，不要寒暄，不要调用工具。';
  function summaryPrompt(prev, text) {
    return (prev ? '## 已有摘要（更早记录的压缩结果）\n' + prev + '\n\n' : '') +
      '## 需要压缩的' + (prev ? '新' : '') + '记录\n' + text + '\n\n' +
      '请' + (prev ? '把已有摘要和新记录合并成一份新的' : '写一份') + '交接摘要，用简体中文，按下面的小标题组织，没有内容的写“无”：\n' +
      '1. 用户的目标与要求：每一轮用户提出的需求、约束和偏好，尽量保留原话；后来改变的以最新为准。\n' +
      '2. 作品现状与已做的改动：创建、修改、删除了哪些角色、场景、造型、变量、列表、广播和脚本，各自的作用；保留确切的名称、id、积木 #id 和数值。\n' +
      '3. 计划与进度：计划的步骤及状态（已完成/进行中/未开始）。\n' +
      '4. 验证结果：运行和验证得到的结论。\n' +
      '5. 问题与尝试：遇到的报错、原因、试过的办法和结果，避免重复失败的做法。\n' +
      '6. 关键决定：做过的取舍和理由。\n' +
      '7. 下一步：中断时正在做什么，接下来要做什么。\n' +
      '只写记录里确实发生过的事，不要编造；工具输出的大段原文不要照抄，只留结论和后面会用到的名称与 id。全文不超过 1500 字。';
  }

  async function summarize(settings, prev, text, signal, onDelta) {
    if (signal && signal.aborted) throw Object.assign(new Error('已停止'), { name: 'AbortError' });
    const ac = new AbortController();
    const relay = () => ac.abort();
    if (signal) signal.addEventListener('abort', relay);
    const timer = setTimeout(relay, SUMMARY_TIMEOUT);
    try {
      const effort = settings.reasoningEffort && settings.reasoningEffort !== 'off' ? 'low' : settings.reasoningEffort;
      const res = await KA.llm.chat(Object.assign({}, settings, { maxTokens: Math.max(8000, Number(settings.maxTokens) || 0), reasoningEffort: effort }), {
        system: SUMMARY_SYSTEM, messages: [{ role: 'user', content: summaryPrompt(prev, text) }], tools: [], toolChoice: 'none', signal: ac.signal, onDelta,
      });
      const out = String(res.content || '').trim();
      if (out.length < 80) throw new Error('模型没有返回有效的摘要');
      return { text: headTail(out, SUMMARY_MAX), usage: res.usage };
    } catch (e) {
      if (signal && signal.aborted) throw e;
      throw ac.signal.aborted ? new Error('压缩上下文超时') : e;
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', relay);
    }
  }

  function planSummary(messages, state, o) {
    const from = state.summary ? messages.findIndex((m) => m.id === state.summaryUpTo) : -1;
    const budget = Math.max(1500, Math.min(o.low * 0.45, o.low - (o.fixedTokens || 0) - 1500));
    let cut = messages.length;
    let groups = 0;
    let t = 0;
    for (let i = messages.length - 1; i > from; i--) {
      const m = messages[i];
      t += tokensOf(m, true);
      if (m.role === 'tool') continue;
      if (m.toolCalls && m.toolCalls.length && ++groups > KEEP_GROUPS && t > budget) break;
      cut = i;
    }
    let cur = -1;
    messages.forEach((m, i) => { if (isTurnStart(m)) cur = i; });
    const curMsg = cur >= 0 && cur < cut ? messages[cur] : null;
    const span = messages.slice(from + 1, cut);
    const kept = state.summary && state.summaryKeep ? messages.slice(0, from + 1).find((m) => m.id === state.summaryKeep) : null;
    if (kept && kept !== curMsg) span.unshift(kept);
    const gain = span.reduce((n, m) => n + (m === curMsg ? 0 : tokensOf(m, false)), 0);
    if (gain * (state.calib || 1) < Math.min(o.minGain, o.high * 0.15)) return null;
    return { span, cut, cur: curMsg };
  }

  async function compact(messages, mem, opts) {
    const o = Object.assign({}, DEFAULTS, opts || {});
    const state = mem || {};
    if (o.mode === 'rule' || !o.settings || !KA.llm) return prepare(messages, state, o);
    const light = Object.assign({}, o, { collapse: false, digest: false });
    const r = prepare(messages, state, light);
    if (r.tokens <= o.high && !o.force) return r;
    const plan = o.force || messages.length >= (state.summaryRetryAt || 0) ? planSummary(messages, state, o) : null;
    if (!plan) return prepare(messages, state, o);
    const notify = (p) => o.onCompact && o.onCompact(p);
    notify({ phase: 'start' });
    let chars = 0;
    try {
      const res = await summarize(o.settings, state.summary, transcript(plan.span, plan.cur, Math.min(o.high, 60000)), o.signal, (d) => {
        if (d.type === 'text') { chars += d.text.length; notify({ phase: 'progress', chars }); }
      });
      state.summary = res.text;
      state.summaryUpTo = messages[plan.cut - 1].id;
      state.summaryKeep = plan.cur ? plan.cur.id : null;
      state.summaries = (state.summaries || 0) + 1;
      state.summaryRetryAt = 0;
      state.collapseBefore = null;
      if (res.usage) {
        const u = (state.summaryUsage = state.summaryUsage || { prompt: 0, completion: 0, cached: 0 });
        u.prompt += res.usage.prompt_tokens || 0;
        u.completion += res.usage.completion_tokens || 0;
        u.cached += res.usage.prompt_cache_hit_tokens || 0;
      }
      let out = prepare(messages, state, light);
      if (out.tokens > o.high) out = prepare(messages, state, o);
      if (!out.compacted) state.compactions = (state.compactions || 0) + 1;
      return Object.assign(out, { compacted: true, summarized: true, summaryUsage: res.usage || null });
    } catch (e) {
      if (o.signal && o.signal.aborted) throw e;
      console.warn('[KittenAgent] context summary failed, using rule-based compaction', e);
      state.summaryRetryAt = messages.length + 12;
      return Object.assign(prepare(messages, state, o), { summaryError: String((e && e.message) || e) });
    }
  }

  KA.memory = { prepare, compact, calibrate, estimate, headTail, mask, DEFAULTS };
})();
