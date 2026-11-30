(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});

  const STATUSES = ['pending', 'in_progress', 'done', 'failed', 'skipped'];
  const MARK = { pending: '[ ]', in_progress: '[→]', done: '[✓]', failed: '[✗]', skipped: '[-]' };

  function normTest(t, fallback) {
    const base = fallback || { seconds: 3, actions: [], expect: [] };
    if (!t || typeof t !== 'object') return Object.assign({}, base);
    return {
      seconds: Math.max(0.5, Math.min(Number(t.seconds) || base.seconds || 3, 30)),
      actions: Array.isArray(t.actions) ? t.actions : base.actions || [],
      expect: Array.isArray(t.expect) ? t.expect : base.expect || [],
    };
  }
  function normStep(s, id) {
    if (typeof s === 'string') return { id, title: s, detail: '', status: 'pending', note: '' };
    return { id, title: String((s && (s.title || s.content)) || '步骤 ' + id), detail: String((s && s.detail) || ''), status: STATUSES.includes(s && s.status) ? s.status : 'pending', note: '' };
  }

  function create(args) {
    const a = args || {};
    const steps = (Array.isArray(a.steps) ? a.steps : []).slice(0, 20).map((s, i) => normStep(s, i + 1));
    return {
      intent: a.intent === 'question' ? 'question' : 'task',
      goal: String(a.understanding || a.goal || ''),
      steps,
      acceptance: (Array.isArray(a.acceptance_criteria) ? a.acceptance_criteria : []).map(String).slice(0, 12),
      test: normTest(a.test),
      revision: 1,
      cycle: 1,
      reflections: [],
      created: Date.now(),
    };
  }

  function update(plan, args) {
    if (!plan) throw new Error('还没有计划，请先调用 submit_plan');
    const a = args || {};
    const changed = [];
    for (const u of Array.isArray(a.updates) ? a.updates : []) {
      const st = plan.steps.find((s) => s.id === Number(u.id));
      if (!st) { changed.push('找不到步骤 ' + u.id); continue; }
      if (STATUSES.includes(u.status)) st.status = u.status;
      if (u.note != null) st.note = String(u.note).slice(0, 200);
      changed.push(st.id + '→' + st.status);
    }
    let next = plan.steps.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    for (const s of Array.isArray(a.add_steps) ? a.add_steps : []) { plan.steps.push(normStep(s, next++)); changed.push('新增步骤 ' + (next - 1)); }
    if (a.test) { plan.test = normTest(a.test, plan.test); changed.push('更新了测试方案'); }
    if (Array.isArray(a.acceptance_criteria) && a.acceptance_criteria.length) { plan.acceptance = a.acceptance_criteria.map(String).slice(0, 12); changed.push('更新了验收标准'); }
    if (changed.length) plan.revision++;
    return changed;
  }

  function revise(plan, reflection) {
    plan.reflections.push({ cycle: plan.cycle, achieved: !!reflection.achieved, analysis: String(reflection.analysis || '').slice(0, 600), ts: Date.now() });
    if (reflection.achieved) {
      for (const s of plan.steps) if (s.status === 'in_progress' || s.status === 'pending') s.status = 'done';
      return;
    }
    plan.cycle++;
    for (const s of plan.steps) if (s.status === 'in_progress') s.status = 'failed';
    let next = plan.steps.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    for (const s of Array.isArray(reflection.fix_steps) ? reflection.fix_steps : []) plan.steps.push(Object.assign(normStep(s, next++), { fix: plan.cycle }));
    if (reflection.test) plan.test = normTest(reflection.test, plan.test);
    plan.revision++;
  }

  function progress(plan) {
    if (!plan || !plan.steps.length) return { done: 0, total: 0 };
    return { done: plan.steps.filter((s) => s.status === 'done' || s.status === 'skipped').length, total: plan.steps.length };
  }

  function describeTest(t) {
    if (!t) return '无';
    const acts = (t.actions || []).map((a) => (a.at || 0) + 's ' + (a.type === 'click' || a.target ? '点击' + a.target : a.type === 'mouse_move' ? '鼠标到(' + a.x + ',' + a.y + ')' : '按键' + a.key + (a.hold ? '×' + a.hold + 's' : ''))).join('、');
    const ex = (t.expect || []).map((e) => (e.kind === 'errors' ? '无报错' : (e.kind === 'variable' ? '变量' : e.kind === 'scene' ? '场景' : '') + (e.name || '') + (e.property ? '.' + e.property : '') + ' ' + (e.op || '==') + (e.value != null ? ' ' + JSON.stringify(e.value) : ''))).join('；');
    return '运行 ' + t.seconds + 's' + (acts ? '，操作：' + acts : '') + (ex ? '，预期：' + ex : '');
  }

  function format(plan) {
    if (!plan) return '（尚无计划）';
    const L = [];
    if (plan.goal) L.push('目标：' + plan.goal);
    L.push('步骤（第 ' + plan.cycle + ' 轮）：');
    for (const s of plan.steps) L.push('  ' + MARK[s.status] + ' ' + s.id + '. ' + s.title + (s.detail ? ' —— ' + s.detail : '') + (s.note ? '（' + s.note + '）' : ''));
    if (plan.acceptance.length) L.push('验收标准：' + plan.acceptance.map((c, i) => '\n  ' + (i + 1) + ') ' + c).join(''));
    L.push('自动测试：' + describeTest(plan.test));
    const last = plan.reflections[plan.reflections.length - 1];
    if (last && !last.achieved) L.push('上一轮反思：' + last.analysis);
    return L.join('\n');
  }

  KA.planner = { create, update, revise, progress, format, describeTest, STATUSES };
})();
