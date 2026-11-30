(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const B = () => KA.bridge;
  const LIMIT = 3800;

  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  function scriptInfo(bd, names, maxHeads) {
    const br = B();
    const scripts = br.scriptsFromJson(bd, false);
    const count = Object.values((bd && bd.blocks) || {}).filter((b) => b && !b.is_shadow).length;
    const heads = [];
    for (const s of scripts.slice(0, maxHeads)) {
      try { heads.push(br.renderLabel(br.parseXml(s.xml).firstElementChild, names).text.slice(0, 36)); } catch (e) { heads.push(s.type); }
    }
    if (!scripts.length) return '无脚本';
    return scripts.length + '段脚本/' + count + '块' + (heads.length ? '：' + heads.join('；') + (scripts.length > heads.length ? '；…' : '') : '');
  }

  function build(maxHeads) {
    const br = B();
    const doc = br.getDoc();
    const th = doc.theatre;
    const names = br.nameMaps();
    const sn = br.styleNames;
    const cur = br.entityById(br.currentEntityId());
    const L = [];
    const stg = br.stageInfo();
    L.push('作品「' + doc.project_name + '」 舞台 ' + stg.label + ' ' + stg.width + '×' + stg.height + '（原点在中心，y 向上）；编辑器选中：' + (cur ? cur.obj.name : '无') + '；' + (br.isRunning() ? '正在运行' : '未运行'));
    for (const sid of th.scenes_order || Object.keys(th.scenes)) {
      const s = th.scenes[sid];
      if (!s) continue;
      L.push('场景「' + s.name + '」#' + s.id + ' 背景[' + sn(s.styles).join(',') + ']当前=' + sn([s.current_style_id])[0] + (s.visible === false ? ' 背景已隐藏' : '') + ' | ' + scriptInfo(s.block_data_json, names, maxHeads) + '（下面的角色按图层从上到下排列）');
      const layered = br.layerOrder ? br.layerOrder(sid).map((id) => th.actors[id]) : [];
      const rest = Object.values(th.actors).filter((x) => x.scene === sid && !layered.includes(x));
      for (const a of layered.concat(rest)) {
        const flags = [a.visible === false ? '隐藏' : '', a.draggable ? '可拖动' : '', a.lock ? '已锁定' : '', a.rotation_type === 1 ? '左右翻转' : a.rotation_type === 2 ? '不旋转' : ''].filter(Boolean).join(',');
        L.push('  角色「' + a.name + '」#' + a.id + ' (' + Math.round(a.x) + ',' + Math.round(a.y) + ') 大小' + Math.round(a.scale) + (Math.round(br.radToDeg(a.rotation)) ? ' 角度' + Math.round(br.radToDeg(a.rotation)) : '') + (flags ? ' ' + flags : '') + ' 造型' + (a.styles || []).length + '个当前=' + sn([a.current_style_id])[0] + ' | ' + scriptInfo(a.block_data_json, names, maxHeads));
      }
    }
    const vars = Object.values(doc.variables || {}).filter((v) => v && v.id);
    if (vars.length) {
      L.push('变量/列表（[显示]=舞台上有显示框）：' + vars.map((v) => (v.type === 'list' ? '列表' : '') + v.name + '#' + v.id.slice(0, 8) + '=' + JSON.stringify(v.value).slice(0, 30) + (v.is_global ? '' : '(' + (names[v.current_entity] || '局部') + ')') + (v.visible === false ? '' : '[显示]')).join('，'));
    } else L.push('变量/列表：无');
    const cloud = Object.values(doc.cloud_variables || {}).filter((v) => v && v.id);
    if (cloud.length) L.push('云变量/云列表：' + cloud.map((v) => (v.type === 'list' ? '云列表' : '') + v.name + (v.visible === false ? '' : '[显示]')).join('，'));
    const ext = br.extensionStatus ? br.extensionStatus().filter((e) => e.enabled).map((e) => e.label + '(' + e.category + ')') : [];
    L.push('已添加的扩展积木：' + (ext.length ? ext.join('、') : '无') + '（其它扩展见 enable_extension）');
    const bc = [];
    for (const [k, v] of Object.entries(doc.broadcasts || {})) if (Array.isArray(v) && v.length) bc.push((th.scenes[k] ? th.scenes[k].name : k) + ':' + v.join('/'));
    L.push('广播：' + (bc.length ? bc.join('；') : '无'));
    let rte = '';
    try { rte = br.currentRuntimeError(); } catch (e) { rte = ''; }
    if (rte) L.push('编辑器上正显示一条运行报错（可能是用户刚才运行时出现的）：' + rte);
    return L.join('\n');
  }

  let last = { sig: '', version: 0, text: '' };
  function summary() {
    let text = '';
    for (const heads of [6, 3, 1, 0]) {
      text = build(heads);
      if (text.length <= LIMIT) break;
    }
    if (text.length > LIMIT) text = text.slice(0, LIMIT) + '\n…（摘要过长已截断，用 get_project_details 查看完整结构）';
    const sig = hash(text);
    if (sig !== last.sig) last = { sig, version: last.version + 1, text };
    return last;
  }

  // Planning only exposes observe tools; list the rest so the model knows what execution can do.
  function toolCatalog() {
    const brief = (d) => String(d || '').split(/[。；;\n]/)[0].slice(0, 42);
    const L = ['## 工具总览', '计划阶段只开放观察类工具；下面这些修改/素材/运行工具在提交计划进入执行阶段后可用。不要因为计划阶段看不到它们就告诉用户做不到。'];
    for (const [cat, label] of [['edit', '修改作品'], ['asset', '素材'], ['runtime', '运行'], ['validate', '检查']]) {
      const ts = KA.tools.list({ category: cat });
      if (ts.length) L.push('- ' + label + '：' + ts.map((t) => t.name + '（' + brief(t.description) + '）').join('；'));
    }
    return L.join('\n');
  }

  const PHASE_NAME = { plan: '观察 + 计划', execute: '执行', reflect: '验证后反思', answer: '回答', final: '总结' };
  const PHASE_GUIDE = {
    plan: '先观察：阅读下面的项目摘要，只在需要时用 read_scripts 等工具读取与任务相关实体的积木细节。然后调用 submit_plan：写出你对用户意图的理解，把任务拆成 2~8 个具体、可检查的小步骤，列出验收标准，并设计自动测试（运行秒数、模拟的点击/按键、对变量或角色状态的预期）。如果用户只是提问或聊天、不需要修改作品，直接用文字回答，不要调用 submit_plan。',
    execute: '按计划逐步执行：开始一个步骤前用 update_plan 把它标为 in_progress，完成后标为 done（可在同一次调用里批量更新）。每次修改后，结果里会附带校验器的静态检查，发现 ⛔/⚠️ 立即修正。可以用 run_project 做中途试运行。全部步骤完成后调用 run_verification 进入验证阶段。没有验证不能结束。',
    reflect: '对照验收标准逐条分析刚才的验证结果（静态检查、运行观察、截图）。如需补充测试可再用 run_project（例如换一种操作）。然后必须调用 reflect：达成则 achieved=true；否则写明原因，并给出修正步骤 fix_steps，系统会把它们加入计划并回到执行阶段。',
    answer: '直接用文字回答用户，可以使用观察类工具，不要修改作品。',
    final: '流程已结束。用简洁友好的中文向用户总结：做了什么、如何运行/操作体验、验证结果如何；若未完全达成，说明还差什么、你已经尝试过什么，并告诉用户回复「继续」你会接着修复，不要让用户自己动手改积木。不要再调用工具。',
  };

  function stateMessage(state) {
    const s = summary();
    const P = KA.planner;
    const L = ['[编排器状态 · 每次请求自动更新，不是用户发言]'];
    L.push('当前阶段：' + PHASE_NAME[state.phase] + (state.plan && state.phase !== 'plan' ? '（第 ' + state.plan.cycle + ' 轮）' : '') + '，已用步数 ' + state.step + '/' + state.maxSteps);
    L.push('本阶段要求：' + PHASE_GUIDE[state.phase]);
    if (state.plan) L.push('\n## 当前计划\n' + P.format(state.plan));
    if (state.modifiedSinceVerify) L.push('\n注意：上次验证之后作品又被修改过，结束前需要重新验证。');
    if (state.prevChanges) {
      const rows = state.prevChanges.changes.slice(0, 15).map((c) => '  ' + c.name + (c.created ? ' 新建' : '') + (c.deleted ? ' 已删除' : '') +
        (c.added || c.removed ? ' 积木+' + c.added + '/-' + c.removed : '') + (c.modified ? ' 积木修改' + c.modified : '') +
        (c.props || []).map((p) => ' ' + p.k + ' ' + p.a + '→' + p.b).join(''));
      L.push('\n## 上一轮（用户说「' + state.prevChanges.text.slice(0, 40) + '」）对作品的改动，前→后\n' + rows.join('\n') + '\n要整体撤销上一轮可用 undo_last_turn。');
    }
    L.push('\n## 项目摘要（v' + s.version + (state.lastSummaryVersion && state.lastSummaryVersion !== s.version ? '，自上次请求以来有变化' : '') + '）\n' + s.text);
    L.push('（摘要只含概要；修改已有脚本前用 read_scripts 读取详细积木结构，需要完整属性时用 get_project_details。）');
    state.lastSummaryVersion = s.version;
    return { role: 'user', content: L.join('\n'), ephemeral: true };
  }

  KA.context = { summary, stateMessage, toolCatalog, PHASE_NAME };
})();
