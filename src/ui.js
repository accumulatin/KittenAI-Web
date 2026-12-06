(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const A = () => KA.agent;
  const Bm = () => KA.bridge;

  const ICONS = {
    spark: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zm7 12l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14zM5 15l.7 1.8 1.8.7-1.8.7L5 20l-.7-1.8-1.8-.7 1.8-.7L5 15z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
    history: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M13 3a9 9 0 1 1-8.95 10h2.02A7 7 0 1 0 13 5c-1.93 0-3.68.78-4.95 2.05L10 9H4V3l2.64 2.64A8.96 8.96 0 0 1 13 3zm-1 5h2v5l4 2.4-1 1.7-5-3V8z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.9c-.6.3-1.2.6-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1L11 21h4l.4-2.9c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5-2.2-1.6zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M3 20.5 21 12 3 3.5v6.6l12 1.9-12 1.9z"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="16" height="16"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
    tick: '<svg viewBox="0 0 24 24" width="10" height="10"><path fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    caret: '<svg viewBox="0 0 24 24" width="12" height="12"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7 10l5 5 5-5"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M11 4h2v12.2l4.6-4.6L19 13l-7 7-7-7 1.4-1.4 4.6 4.6z"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M9 6l6 6-6 6-1.4-1.4L12.2 12 7.6 7.4z"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L20.1 8.4 18.7 7z"/></svg>',
    err: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>',
    undo: '<svg viewBox="0 0 24 24" width="13" height="13"><path fill="currentColor" d="M12.5 8c-2.6 0-5 1-6.9 2.6L2 7v9h9l-3.6-3.6A8 8 0 0 1 20.2 16l2.4-.8A10.5 10.5 0 0 0 12.5 8z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9z"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M3 17.2V21h3.8L17.8 9.9l-3.7-3.7L3 17.2zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7L20.7 7z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"/></svg>',
    eye: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M12 5c-5 0-9 4.5-10 7 1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm0-6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M3.3 2 2 3.3l3.1 3.1C3.6 7.8 2.5 9.5 2 12c1 2.5 5 7 10 7 1.9 0 3.6-.6 5-1.5l3.7 3.7 1.3-1.3L3.3 2zM12 16a4 4 0 0 1-3.4-6.1l1.5 1.5a2 2 0 0 0 2.5 2.5l1.5 1.5c-.6.4-1.3.6-2.1.6zm0-11c-1.3 0-2.6.3-3.7.8l2.2 2.2a4 4 0 0 1 4.5 4.5l3.4 3.4c1.6-1.3 2.9-2.9 3.6-3.9-1-2.5-5-7-10-7z"/></svg>',
  };
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    return el;
  };
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function markdown(src) {
    const text = String(src || '');
    const blocks = [];
    let s = text.replace(/```([\w-]*)\n?([\s\S]*?)(```|$)/g, (m, lang, code) => { blocks.push('<pre class="ka-code"><code>' + esc(code.replace(/\n$/, '')) + '</code></pre>'); return '\u0000' + (blocks.length - 1) + '\u0000'; });
    s = esc(s);
    const inline = (t) => t
      .replace(/`([^`\n]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank">$1</a>');
    const out = [];
    let list = null;
    for (const line of s.split('\n')) {
      const ph = /^\u0000(\d+)\u0000$/.exec(line.trim());
      if (ph) { if (list) { out.push('</' + list + '>'); list = null; } out.push(blocks[Number(ph[1])]); continue; }
      const hm = /^(#{1,4})\s+(.*)$/.exec(line);
      const ul = /^\s*[-*•]\s+(.*)$/.exec(line);
      const ol = /^\s*\d+[.)、]\s+(.*)$/.exec(line);
      if (ul || ol) {
        const want = ul ? 'ul' : 'ol';
        if (list !== want) { if (list) out.push('</' + list + '>'); out.push('<' + want + '>'); list = want; }
        out.push('<li>' + inline((ul || ol)[1]) + '</li>');
        continue;
      }
      if (list) { out.push('</' + list + '>'); list = null; }
      if (hm) out.push('<div class="ka-h' + hm[1].length + '">' + inline(hm[2]) + '</div>');
      else if (line.trim()) out.push('<p>' + inline(line) + '</p>');
    }
    if (list) out.push('</' + list + '>');
    return out.join('').replace(/\u0000(\d+)\u0000/g, (m, i) => blocks[Number(i)]);
  }

  function fmtTime(t) { const d = new Date(t); return d.toLocaleDateString() + ' ' + d.toLocaleTimeString().slice(0, 5); }

  // A click that ends a drag-selection should not also toggle or open things.
  const hasSelection = () => { const s = window.getSelection(); return !!(s && !s.isCollapsed && s.toString().trim()); };
  const electronClipboard = () => { try { return window.require ? window.require('electron').clipboard : null; } catch (e) { return null; } };
  function copyText(text) {
    const cb = electronClipboard();
    if (cb) { cb.writeText(text); return; }
    const ta = h('textarea', { style: 'position:fixed;left:-9999px;top:0' });
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  async function readClipboard() {
    const cb = electronClipboard();
    if (cb) return cb.readText();
    return navigator.clipboard ? navigator.clipboard.readText() : '';
  }

  const ui = {
    mounted: false,
    open: false,
    width: Number(localStorage.getItem('kitten_agent_width')) || 420,
    session: null,
    agent: null,
    els: {},
    msgEls: new Map(),
    cards: new Map(),
    workOpen: new Set(),
    timers: [],
    queue: [],
    interrupting: false,
  };

  const EFFORT_OPTIONS = [['', '默认'], ['off', '关闭'], ['low', '低'], ['medium', '中'], ['high', '高'], ['max', '最高']];
  const STAGE_LABEL = { portrait: '竖屏', landscape_16_9: '横屏 16:9', landscape_4_3: '横屏 4:3' };
  const nameMap = () => { try { return Bm().nameMaps(); } catch (e) { return {}; } };
  const currentName = () => { try { const br = Bm(); const e = br.entityById(br.currentEntityId()); return e ? e.obj.name : ''; } catch (e) { return ''; } };
  const sec = (ms) => Math.max(1, Math.round(ms / 1000)) + '秒';
  const ctxFmt = (n) => {
    n = Number(n) || 0;
    if (!n) return '';
    if (n >= 1000000) return (Math.round(n / 100000) / 10).toString().replace(/\.0$/, '') + 'M';
    return (Math.round(n / 100) / 10).toString().replace(/\.0$/, '') + 'k';
  };

  function sumChanges(changes) {
    const s = { added: 0, removed: 0, modified: 0 };
    for (const c of changes || []) { s.added += c.added || 0; s.removed += c.removed || 0; s.modified += c.modified || 0; }
    return s;
  }
  const counts = (s) => [
    s.added ? h('span', { class: 'ka-add' }, '+' + s.added) : null,
    s.removed ? h('span', { class: 'ka-del' }, '-' + s.removed) : null,
  ].filter(Boolean);

  function describe(name, a, msg) {
    a = a || {};
    const map = nameMap();
    const ref = (r) => (r ? map[r] || r : '');
    const ch = (msg && msg.changes) || [];
    const own = ch.find((c) => c.kind === 'actor' || c.kind === 'scene');
    const ent = (own && own.name) || ref(a.entity) || currentName();
    const many = (xs) => (Array.isArray(xs) ? xs : xs ? [xs] : []).map(ref).join('、');
    switch (name) {
      case 'get_project_summary': case 'get_project_details': return { verb: '观察', obj: '作品' };
      case 'read_scripts': return { verb: '观察', obj: ent };
      case 'view_stage': return { verb: '观察', obj: '舞台' };
      case 'list_block_categories': return { verb: '查找', obj: '积木分类' };
      case 'get_block_catalog': {
        let cat = a.category;
        try { const c = Bm().categories().find((x) => x.id === a.category); if (c) cat = c.name; } catch (e) {}
        return { verb: '查找', obj: '积木', extra: cat };
      }
      case 'search_blocks': return { verb: '查找', obj: '积木', extra: a.keyword };
      case 'select_entity': return { verb: '选中', obj: ent };
      case 'add_scripts': case 'replace_script': case 'delete_blocks': case 'set_block_field': return { verb: '编辑', obj: ent, diff: true };
      case 'move_script': case 'tidy_workspace': return { verb: '整理', obj: ent };
      case 'create_variable': return { verb: '创建', obj: (a.kind === 'list' ? '列表 ' : '变量 ') + (a.name || '') };
      case 'delete_variable': return { verb: '删除', obj: '变量 ' + ref(a.variable) };
      case 'create_broadcast': return { verb: '创建', obj: '广播 ' + (a.name || '') };
      case 'set_entity_properties': {
        const p = [];
        if (a.name) p.push('名称 ' + a.name);
        if (a.x != null || a.y != null) p.push('位置');
        if (a.scale != null) p.push('大小 ' + a.scale);
        if (a.rotation != null) p.push('角度 ' + a.rotation);
        if (a.visible != null) p.push(a.visible ? '显示' : '隐藏');
        if (a.draggable != null) p.push(a.draggable ? '可拖动' : '不可拖动');
        if (a.costume) p.push('造型');
        return { verb: '设置', obj: ent, extra: p.join(' ') };
      }
      case 'transform_actor': {
        const p = [];
        if (a.scale != null) p.push('大小 ' + a.scale);
        else if (a.scale_by != null) p.push('大小 ' + (a.scale_by > 0 ? '+' : '') + a.scale_by);
        if (a.rotation != null) p.push('角度 ' + a.rotation);
        else if (a.rotate_by != null) p.push('角度 ' + (a.rotate_by > 0 ? '+' : '') + a.rotate_by);
        if (a.rotation_mode) p.push({ all: '自由旋转', left_right: '左右翻转', none: '不旋转' }[a.rotation_mode] || '');
        return { verb: '设置', obj: ent, extra: p.join(' ') };
      }
      case 'set_stage_size': return { verb: '设置', obj: '舞台', extra: STAGE_LABEL[a.orientation] || a.orientation };
      case 'set_lock': return { verb: a.locked === false ? '解锁' : '锁定', obj: many(a.entities) };
      case 'set_visibility': return { verb: a.visible === false ? '隐藏' : '显示', obj: many(a.entities) };
      case 'set_variable_visibility': return { verb: a.visible === false ? '隐藏' : '显示', obj: '变量 ' + many(a.variables) };
      case 'set_layer': return { verb: '调整', obj: ent, extra: { top: '移到最上层', bottom: '移到最下层', up: '上移一层', down: '下移一层', above: '放到 ' + ref(a.other) + ' 上面', below: '放到 ' + ref(a.other) + ' 下面' }[a.position] || '' };
      case 'set_project_name': return { verb: '设置', obj: '作品名', extra: a.name || '' };
      case 'undo_last_turn': return { verb: '撤销', obj: '上一轮改动', diff: 'auto' };
      case 'undo_edits': return { verb: '撤销', obj: a.all ? '本轮全部修改' : '误操作', diff: 'auto' };
      case 'enable_extension': return { verb: a.enabled === false ? '移除' : '添加', obj: '扩展', extra: (Bm().EXTENSIONS || {})[a.extension] || a.extension };
      case 'create_actor': return { verb: '创建', obj: a.name || '角色', diff: 'auto' };
      case 'add_costume': return { verb: '创建', obj: '造型' + (a.name ? ' ' + a.name : ''), extra: ent };
      case 'delete_costume': return { verb: '删除', obj: '造型 ' + (a.costumes || []).join('、'), extra: ent };
      case 'rename_costume': return { verb: '重命名', obj: '造型 ' + (a.name || ''), extra: ent };
      case 'create_scene': return { verb: '创建', obj: '场景 ' + (a.name || '') };
      case 'delete_scene': return { verb: '删除', obj: '场景 ' + ref(a.scene), diff: 'auto' };
      case 'create_sound': return { verb: '创建', obj: '声音 ' + (a.name || '') };
      case 'copy_actor': return { verb: '复制', obj: ent, diff: 'auto' };
      case 'delete_actor': return { verb: '删除', obj: ent, diff: 'auto' };
      case 'run_project': return { verb: '运行', obj: (a.actions || []).length + '个指令', extra: (a.seconds || 3) + '秒' };
      case 'stop_project': return { verb: '停止', obj: '运行' };
      case 'check_project': return { verb: '检查', obj: a.entity ? ent : '作品', extra: msg && !msg.isError ? (/0 个错误/.test(msg.content) ? '无错误' : '') : '' };
      case 'submit_plan': return { verb: '计划', obj: a.intent === 'question' ? '回答问题' : (a.steps || []).length + '步' };
      case 'update_plan': return null;
      case 'run_verification': {
        const v = msg && msg.verdict;
        const n = a.test && Array.isArray(a.test.actions) ? a.test.actions.length : 0;
        const ok = v && !v.staticErrors && v.runPassed !== false && !v.runErrors;
        return { verb: '验证', obj: v ? (ok ? '通过' : '未通过') : '', extra: (n ? n + '个指令' : '') + (v && v.staticErrors ? ' ' + v.staticErrors + '个错误' : '') };
      }
      case 'reflect': return { verb: '反思', obj: a.achieved ? '已达成' : '需要修正' };
      default: return { verb: (KA.tools && KA.tools.get(name) && KA.tools.get(name).label) || name, obj: ent };
    }
  }

  function changeRow(c) {
    const row = h('div', { class: 'ka-chg' }, h('span', { class: 'ka-o' }, c.name));
    if (c.created) row.appendChild(h('span', { class: 'ka-x' }, '新建'));
    if (c.deleted) row.appendChild(h('span', { class: 'ka-x' }, '已删除'));
    row.append(...counts(c));
    if (c.modified) row.appendChild(h('span', { class: 'ka-x' }, '修改' + c.modified));
    for (const p of c.props || []) row.appendChild(h('span', { class: 'ka-x' }, p.k + ' ' + p.a + ' → ' + p.b));
    return row;
  }

  function fillHead(line, d, msg) {
    const head = line._head;
    head.innerHTML = '';
    head.appendChild(h('span', { class: 'ka-v' }, d.verb));
    if (d.obj) head.appendChild(h('span', { class: 'ka-o' }, d.obj));
    if (d.extra) head.appendChild(h('span', { class: 'ka-x' }, d.extra));
    if (msg && d.diff) {
      const s = sumChanges(msg.changes);
      head.append(...counts(s));
      if (s.modified) head.appendChild(h('span', { class: 'ka-x' }, '修改' + s.modified));
    }
    if (msg && msg.isError) head.appendChild(h('span', { class: 'ka-x ka-fail' }, '失败'));
    if (msg && msg.ms >= 3000) head.appendChild(h('span', { class: 'ka-t' }, sec(msg.ms)));
  }

  function argText(a) {
    return Object.entries(a || {}).map(([k, v]) => {
      const s = typeof v === 'string' ? v : JSON.stringify(v);
      return k + ': ' + (s.length > 600 ? s.slice(0, 600) + '…' : s);
    }).join('\n');
  }
  function textBlock(t, max) {
    t = String(t || '');
    return h('div', { class: 'ka-pre' }, t.length > max ? t.slice(0, max) + '\n…' : t);
  }

  const readable = (t) => String(t || '')
    .split('\n').filter((l) => !/^\s*XML:/.test(l)).join('\n')
    .replace(/\s*‹[^›\n]*›/g, '')
    .replace(/\s*#[A-Za-z0-9_\-]{12,}/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  function actionBody(name, a, msg) {
    const box = h('div', { class: 'ka-act-body' });
    const ch = (msg && msg.changes) || [];
    const redundant = ch.length === 1 && !ch[0].props.length && !ch[0].created && !ch[0].deleted && ch[0].kind !== 'var';
    if (!redundant) for (const c of ch) box.appendChild(changeRow(c));
    if (name === 'submit_plan' && a) {
      if (a.understanding) box.appendChild(textBlock(a.understanding, 2000));
      (a.steps || []).forEach((s, i) => box.appendChild(h('div', { class: 'ka-li' }, (i + 1) + '. ' + (s.title || s))));
    } else if (name === 'reflect' && a) {
      if (a.analysis) box.appendChild(textBlock(a.analysis, 3000));
      (a.fix_steps || []).forEach((s) => box.appendChild(h('div', { class: 'ka-li' }, '修正：' + (s.title || s))));
    } else if (msg) {
      if (msg.content) box.appendChild(textBlock(readable(msg.content), 5000));
    } else if (a) box.appendChild(textBlock(argText(a), 3000));
    const imgs = (msg && msg.displayImages) || [];
    if (imgs.length) box.appendChild(h('div', { class: 'ka-shots' }, imgs.map((u) => h('img', { src: u, class: 'ka-shot', onclick: (e) => { e.stopPropagation(); showImage(u); } }))));
    return box;
  }

  function makeLine(cls, buildBody) {
    const line = h('div', { class: 'ka-act ' + (cls || '') });
    const head = h('div', { class: 'ka-act-head', onclick: () => {
      if (!line._build || hasSelection()) return;
      if (!line._body) { line._body = line._build(); line.appendChild(line._body); }
      line.classList.toggle('open');
      updateJump();
    } });
    line.appendChild(head);
    line._head = head;
    line._build = buildBody || null;
    line.classList.toggle('ka-expandable', !!buildBody);
    return line;
  }
  function setBody(line, buildBody) {
    if (line._body) { line._body.remove(); line._body = null; }
    line._build = buildBody;
    line.classList.toggle('ka-expandable', !!buildBody);
    if (line.classList.contains('open') && buildBody) { line._body = buildBody(); line.appendChild(line._body); }
  }

  function actionLine(call, args) {
    const d = describe(call.name, args, null);
    if (!d) return null;
    const line = makeLine('running', () => actionBody(call.name, args, null));
    line._call = call;
    line._args = args;
    fillHead(line, d, null);
    return line;
  }
  function finishLine(line, toolMsg) {
    if (toolMsg.skipped) { line.remove(); return; }
    line.classList.remove('running');
    line.classList.toggle('ka-error', !!toolMsg.isError);
    const d = describe(line._call.name, line._args, toolMsg) || { verb: line._call.name };
    fillHead(line, d, toolMsg);
    setBody(line, () => actionBody(line._call.name, line._args, toolMsg));
  }
  function showImage(u) {
    const ov = h('div', { class: 'ka-lightbox', onclick: () => ov.remove() }, h('img', { src: u }));
    ui.els.panel.appendChild(ov);
  }

  const atBottom = (b) => b.scrollHeight - b.scrollTop - b.clientHeight < 24;
  function updateJump() {
    const b = ui.els.body;
    if (b && ui.els.jump) ui.els.jump.classList.toggle('show', !ui.stick && b.scrollHeight > b.clientHeight);
  }
  function scrollDown(force) {
    const b = ui.els.body;
    if (!b) return;
    if (force) ui.stick = true;
    else if (ui.stick && ui.autoTop != null && b.scrollTop < ui.autoTop - 4 && !atBottom(b)) ui.stick = false;
    if (ui.stick) { b.scrollTop = b.scrollHeight; ui.autoTop = b.scrollTop; }
    updateJump();
  }
  function onBodyScroll() {
    const b = ui.els.body;
    ui.stick = atBottom(b);
    if (ui.stick) ui.autoTop = b.scrollTop;
    updateJump();
  }

  const userText = (m) => (typeof m.content === 'string' ? m.content : m.content.filter((p) => p.type === 'text').map((p) => p.text).join('\n'));
  function userEl(m) {
    const text = userText(m);
    const hasImg = Array.isArray(m.content) && m.content.some((p) => p.type === 'image');
    return h('div', { class: 'ka-msg ka-user' },
      h('div', { class: 'ka-user-text', title: '点击编辑', onclick: () => { if (!hasSelection()) startEdit(m); } }, text),
      hasImg ? h('div', { class: 'ka-x' }, '附带舞台截图') : null,
      h('div', { class: 'ka-user-tools' },
        h('button', { class: 'ka-icon-btn', title: '复制', html: ICONS.copy, onclick: (e) => { e.stopPropagation(); copyText(text); toast('已复制'); } }),
        h('button', { class: 'ka-icon-btn ka-user-edit', title: '编辑后重新运行', html: ICONS.edit, onclick: (e) => { e.stopPropagation(); startEdit(m); } })));
  }
  function renderUser(m) {
    const el = userEl(m);
    ui.msgEls.set(m.id, el);
    ui.els.list.appendChild(el);
  }

  function startEdit(m) {
    if (ui.agent.running) { toast('请先停止当前任务'); return; }
    const el = ui.msgEls.get(m.id);
    if (!el || !el.isConnected) return;
    if (ui.cancelEdit) ui.cancelEdit();
    const ta = h('textarea', { class: 'ka-edit-input', rows: 1 });
    ta.value = userText(m);
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(240, ta.scrollHeight) + 'px'; };
    const cancel = () => { if (ed.isConnected) ed.replaceWith(el); ui.cancelEdit = null; };
    const runBtn = h('button', { class: 'ka-btn ka-btn-primary', type: 'button', onclick: () => run() }, '运行');
    const ed = h('div', { class: 'ka-msg ka-user ka-editing' },
      h('div', { class: 'ka-edit' }, ta,
        h('div', { class: 'ka-edit-bar' },
          h('span', { class: 'ka-edit-hint' }, '将撤销这条消息及之后的改动，然后重新执行'),
          h('button', { class: 'ka-btn', type: 'button', onclick: cancel }, '取消'), runBtn)));
    const run = async () => {
      const text = ta.value.trim();
      if (!text) { ta.focus(); return; }
      if (ui.agent.running) { toast('请先停止当前任务'); return; }
      if (!Bm().isReady()) { toast('编辑器还没加载完成'); return; }
      try { A().preflight({ modelId: A().loadSettings().activeModel }); } catch (e) { toast(e.message); return; }
      runBtn.disabled = true;
      setStatus('正在回滚…');
      try {
        try {
          await A().rewind(ui.session, m);
        } catch (e) {
          if (e.code !== 'NO_CHECKPOINT' || !confirm(e.message + '。\n仍然重新运行吗？（作品保持现状）')) throw e;
          await A().rewind(ui.session, m, { skipRestore: true });
        }
      } catch (e) {
        runBtn.disabled = false;
        setStatus('');
        if (e.code !== 'NO_CHECKPOINT') toast('回滚失败：' + e.message);
        return;
      }
      setStatus('');
      ui.cancelEdit = null;
      renderAll();
      send(text);
    };
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); run(); }
      else if (e.key === 'Escape') { e.preventDefault(); cancel(); }
    });
    el.replaceWith(ed);
    ui.cancelEdit = cancel;
    grow();
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }

  const THINK_MIN_MS = 2000;
  const thinkMs = (el, m, live) => ((el._carry && el._carry.ms) || 0) + (live ? Date.now() - m.ts : m.ms || 0);
  const ownReasoning = (m) => m.reasoning || ((/^\s*<think>([\s\S]*?)(<\/think>|$)/.exec(m.content || '') || [])[1]) || '';
  const hasVisible = (m) => !!((m.content && m.content.replace(/^\s*<think>[\s\S]*?(<\/think>|$)/, '').trim()) || m.isNote ||
    (m.toolCalls || []).some((c) => { let a = null; try { a = JSON.parse(c.arguments || '{}'); } catch (e) {} return !!describe(c.name, a, null); }));
  const addCarry = (m, prev) => ({
    ms: ((prev && prev.ms) || 0) + (m.ms || 0),
    reasoning: [prev && prev.reasoning, ownReasoning(m)].filter(Boolean).join('\n\n'),
  });
  function updateThink(el, m, live) {
    const line = el._think;
    const reasoning = [el._carry && el._carry.reasoning, el._reasoning || m.reasoning].filter(Boolean).join('\n\n');
    const ms = thinkMs(el, m, live);
    const show = live || ms >= THINK_MIN_MS;
    line.style.display = show ? '' : 'none';
    line.classList.toggle('running', !!live);
    if (!show) return;
    fillHead(line, { verb: '思考', obj: ms ? sec(ms) : '' }, null);
    setBody(line, reasoning ? () => h('div', { class: 'ka-act-body' }, textBlock(reasoning, 20000)) : null);
  }

  function renderAssistant(m, live, carry) {
    const el = h('div', { class: 'ka-msg ka-asst' + (m.isNote ? ' ka-note' : '') });
    el._carry = carry || null;
    const think = makeLine('ka-think', null);
    const text = h('div', { class: 'ka-text' });
    const acts = h('div', { class: 'ka-acts' });
    el.append(think, text, acts);
    el._think = think; el._text = text; el._acts = acts;
    setAssistantText(el, m.content || '');
    if (m.isNote) think.style.display = 'none';
    else updateThink(el, m, live);
    for (const c of m.toolCalls || []) {
      let args = null;
      try { args = JSON.parse(c.arguments || '{}'); } catch (e) { args = null; }
      const line = actionLine(c, args);
      if (!line) continue;
      acts.appendChild(line);
      ui.cards.set(c.id, line);
    }
    ui.msgEls.set(m.id, el);
    ui.els.list.appendChild(el);
    return el;
  }
  function setAssistantText(el, content) {
    let c = content || '';
    const think = /^\s*<think>([\s\S]*?)(<\/think>|$)/.exec(c);
    if (think) { el._reasoning = think[1]; c = c.slice(think[0].length); }
    el._text.innerHTML = markdown(KA.llm ? KA.llm.visibleText(c) : c);
    el._text.style.display = c.trim() ? '' : 'none';
  }

  function turnSummary(userMsg) {
    const ch = (userMsg && userMsg.changes) || [];
    if (!ch.length) return null;
    const s = sumChanges(ch);
    const line = makeLine('ka-sum', () => {
      const box = h('div', { class: 'ka-act-body' });
      for (const c of ch) box.appendChild(changeRow(c));
      if (userMsg.checkpointId) box.appendChild(h('button', { class: 'ka-link', onclick: (e) => { e.stopPropagation(); doRestore(userMsg); } }, '撤销这些改动'));
      return box;
    });
    const d = { verb: '改动', obj: ch.length + '项', extra: ch.map((c) => c.name).join('、') };
    fillHead(line, d, null);
    line._head.append(...counts(s));
    return line;
  }

  function dur(ms) {
    const s = Math.max(1, Math.round(ms / 1000));
    if (s < 60) return s + ' 秒';
    const m = Math.floor(s / 60);
    if (m < 60) return m + ' 分' + (s % 60 ? ' ' + (s % 60) + ' 秒' : '钟');
    return Math.floor(m / 60) + ' 小时' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  }
  function turnInfo(userMsg) {
    const msgs = ui.session.messages;
    let end = userMsg.ts || 0;
    let stopped = userMsg.stopped || false;
    for (let i = msgs.indexOf(userMsg) + 1; i > 0 && i < msgs.length; i++) {
      const m = msgs[i];
      if (m.role === 'user' && !m.hidden) break;
      end = Math.max(end, (m.ts || 0) + (m.ms || 0));
      if (m.role === 'tool' && m.content === '（已被用户停止，未执行）' && !stopped) stopped = true;
    }
    return { ms: end - (userMsg.ts || end), stopped };
  }
  // Everything the agent did before its closing reply folds into one row; that reply, notes, errors and the change box stay out.
  function foldTurn(userMsg, endTs) {
    const userEl = userMsg && ui.msgEls.get(userMsg.id);
    if (!userEl || !userEl.isConnected) return;
    const steps = [];
    for (let n = userEl.nextElementSibling; n && !n.classList.contains('ka-user'); n = n.nextElementSibling) {
      if (n.classList.contains('ka-asst') && !n.classList.contains('ka-note')) steps.push(n);
    }
    let fin = steps[steps.length - 1];
    if (fin && (fin._acts.children.length || fin._text.style.display === 'none')) fin = null;
    const moved = steps.filter((n) => n !== fin);
    if (!moved.length) return;
    if (fin && fin._think.style.display !== 'none') moved.push(fin._think);
    const info = turnInfo(userMsg);
    const ms = endTs ? endTs - userMsg.ts : info.ms;
    const ops = moved.reduce((k, n) => k + (n._acts ? n._acts.children.length : 0), 0);
    const work = h('div', { class: 'ka-work' + (ui.workOpen.has(userMsg.id) ? ' open' : '') });
    const head = h('div', { class: 'ka-work-head', onclick: () => { if (!hasSelection()) toggleWork(work, userMsg.id); } },
      h('span', { class: 'ka-work-t' }, (info.stopped ? (info.stopped === 'interrupt' ? '已打断' : '已停止') + ' · ' : '') + '工作了 ' + dur(ms)),
      ops ? h('span', { class: 'ka-work-n' }, '· ' + ops + ' 次操作') : null,
      h('span', { class: 'ka-work-chev', html: ICONS.chevron }),
      h('span', { class: 'ka-work-rule' }));
    const inner = h('div', { class: 'ka-work-in' });
    work.append(head, h('div', { class: 'ka-work-body' }, inner));
    userEl.after(work);
    inner.append(...moved);
    return work;
  }
  function toggleWork(work, id) {
    const b = ui.els.body;
    const open = !work.classList.contains('open');
    const top = work.getBoundingClientRect().top - b.getBoundingClientRect().top;
    work.classList.toggle('open', open);
    if (open) ui.workOpen.add(id); else ui.workOpen.delete(id);
    if (!open && top < 0) b.scrollTop += top;
    ui.stick = atBottom(b);
    if (ui.stick) ui.autoTop = b.scrollTop;
    updateJump();
  }

  function renderAll() {
    ui.cancelEdit = null;
    ui.els.list.innerHTML = '';
    ui.msgEls.clear();
    ui.cards.clear();
    const msgs = ui.session.messages;
    ui.els.welcome.style.display = msgs.length ? 'none' : '';
    let turn = null;
    let carry = null;
    const flush = (live) => {
      if (turn && !live) foldTurn(turn);
      const el = turnSummary(turn);
      if (el) ui.els.list.appendChild(el);
      turn = null;
    };
    for (const m of msgs) {
      if (m.hidden) continue;
      if (m.role === 'user') { flush(); renderUser(m); turn = m; carry = null; }
      else if (m.role === 'assistant') {
        if (!hasVisible(m)) { carry = addCarry(m, carry); continue; }
        renderAssistant(m, false, carry);
        carry = null;
      }
      else if (m.role === 'tool') {
        const line = ui.cards.get(m.toolCallId);
        if (line) finishLine(line, m);
      }
    }
    flush(ui.agent && ui.agent.running);
    ui.phase = ui.session.phase === 'done' || !ui.session.phase ? 'done' : ui.session.phase;
    renderPlan(ui.session.plan || null);
    scrollDown(true);
  }

  const PHASE_TEXT = { plan: '计划中', execute: '执行中', reflect: '反思中', answer: '回答中', final: '总结中' };
  function renderPlan(plan) {
    const box = ui.els.todos;
    box.innerHTML = '';
    if (!plan || !plan.steps || !plan.steps.length) { box.style.display = 'none'; return; }
    box.style.display = '';
    const prog = KA.planner.progress(plan);
    const cur = plan.steps.find((s) => s.status === 'in_progress');
    const running = ui.agent && ui.agent.running;
    const line = makeLine('ka-plan', () => {
      const body = h('div', { class: 'ka-act-body' });
      if (plan.goal) body.appendChild(h('div', { class: 'ka-pre' }, plan.goal));
      for (const s of plan.steps) {
        body.appendChild(h('div', { class: 'ka-step ka-step-' + s.status, title: s.detail || '' },
          h('span', { class: 'ka-radio', html: s.status === 'done' ? ICONS.tick : '' }),
          h('span', { class: 'ka-step-t' }, s.title + (s.fix ? '（修正）' : '') + (s.status === 'failed' ? '（未完成）' : s.status === 'skipped' ? '（跳过）' : '') + (s.note ? '  ' + s.note : ''))));
      }
      return body;
    });
    fillHead(line, { verb: '计划', obj: prog.done + '/' + prog.total, extra: (plan.cycle > 1 ? '第' + plan.cycle + '轮 ' : '') + (running ? (cur ? cur.title : PHASE_TEXT[ui.verifying ? 'reflect' : ui.phase] || '') : '') }, null);
    line._head.addEventListener('click', () => { ui.planOpen = line.classList.contains('open'); });
    if (ui.planOpen) line._head.click();
    box.appendChild(line);
  }

  function setStatus(text) {
    ui.els.status.textContent = text || '';
    ui.els.status.style.display = text ? '' : 'none';
  }
  function setBusy(b) {
    ui.els.panel.classList.toggle('busy', b);
    ui.busyMode = b ? (A().loadSettings().busySend === 'interrupt' ? 'interrupt' : 'queue') : null;
    ui.els.input.placeholder = !b ? '输入需求' : ui.busyMode === 'interrupt' ? '输入新需求将打断当前任务（Ctrl+Enter 排队）' : '继续输入，当前任务完成后发送（Ctrl+Enter 立即发送）';
    updateSendBtn();
  }
  function updateSendBtn() {
    const btn = ui.els.send;
    const stop = !!ui.busyMode && !ui.els.input.value.trim();
    const icon = stop ? 'stop' : 'send';
    if (btn._icon !== icon) { btn.innerHTML = ICONS[icon]; btn._icon = icon; }
    btn.title = stop ? '停止' : !ui.busyMode ? '发送' : ui.busyMode === 'interrupt' ? '打断当前任务并发送' : '排队，当前任务完成后发送';
  }

  function renderQueue() {
    const box = ui.els.queue;
    box.innerHTML = '';
    box.style.display = ui.queue.length ? '' : 'none';
    for (const q of ui.queue) {
      box.appendChild(h('div', { class: 'ka-q' + (q.now ? ' ka-q-now' : '') },
        h('span', { class: 'ka-q-tag' }, q.now ? '即将发送' : '排队中'),
        h('span', { class: 'ka-q-text', title: q.text }, q.text),
        q.now ? null : h('button', { class: 'ka-icon-btn', title: '打断当前任务，立即发送', html: ICONS.send, onclick: () => sendNow(q) }),
        q.now ? null : h('button', { class: 'ka-icon-btn', title: '编辑', html: ICONS.edit, onclick: () => editQueued(q) }),
        q.now ? null : h('button', { class: 'ka-icon-btn', title: '移除', html: ICONS.close, onclick: () => { unqueue(q); renderQueue(); } })));
    }
  }
  const unqueue = (q) => { const i = ui.queue.indexOf(q); if (i >= 0) ui.queue.splice(i, 1); };
  function interruptWith(q) {
    q.now = true;
    ui.queue.splice(ui.queue.filter((x) => x.now).length, 0, q);
    ui.interrupting = true;
    ui.agent.stop('interrupt');
  }
  function enqueue(text, alt) {
    const q = { text, sessionId: ui.session.id, now: false };
    if ((ui.busyMode === 'interrupt') !== !!alt) interruptWith(q);
    else ui.queue.push(q);
    renderQueue();
  }
  function sendNow(q) {
    if (!ui.agent.running) return;
    unqueue(q);
    interruptWith(q);
    renderQueue();
  }
  function editQueued(q) {
    unqueue(q);
    renderQueue();
    const input = ui.els.input;
    const rest = input.value.trim();
    input.value = q.text + (rest ? '\n' + rest : '');
    autoGrow();
    updateSendBtn();
    input.focus();
    input.setSelectionRange(q.text.length, q.text.length);
  }
  function restoreQueue() {
    if (!ui.queue.length) return;
    const input = ui.els.input;
    input.value = ui.queue.map((q) => q.text).concat(input.value.trim()).filter(Boolean).join('\n');
    ui.queue = [];
    renderQueue();
    autoGrow();
    updateSendBtn();
    toast('排队的消息已放回输入框');
  }
  // After a stop or an error the queue goes back into the input box rather than being sent or dropped.
  function drain(ok) {
    const go = ok || ui.interrupting;
    ui.interrupting = false;
    if (!ui.queue.length) return;
    if (!go || ui.queue[0].sessionId !== ui.session.id || !Bm().isReady()) { restoreQueue(); return; }
    const next = ui.queue.shift();
    renderQueue();
    send(next.text);
  }
  function stopRun() {
    ui.interrupting = false;
    ui.agent.stop();
  }
  function updateContext() {
    if (!ui.els.modelBtn) return;
    const s = A().loadSettings();
    const m = s.models.find((x) => x.id === s.activeModel);
    ui.els.modelBtn._label.textContent = m ? m.name || m.model : '添加模型';
    const eff = EFFORT_OPTIONS.find(([v]) => v === (s.reasoningEffort || '')) || EFFORT_OPTIONS[0];
    ui.els.effortBtn._label.textContent = eff[1];
  }

  function closeMenu() {
    if (ui.menu) { ui.menu.remove(); ui.menu = null; }
    if (ui.menuAnchor) ui.menuAnchor.classList.remove('open');
    ui.menuAnchor = null;
    document.removeEventListener('mousedown', onMenuOutside, true);
    document.removeEventListener('keydown', onMenuKey, true);
  }
  function onMenuKey(e) { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); } }
  function onMenuOutside(e) {
    if (ui.menu && !ui.menu.contains(e.target) && !(ui.menuAnchor && ui.menuAnchor.contains(e.target))) closeMenu();
  }
  function buildMenu(cls, title, items, onPick) {
    const menu = h('div', { class: 'ka-menu ' + (cls || '') }, title ? h('div', { class: 'ka-menu-title' }, title) : null);
    for (const it of items) {
      if (it.sep) { menu.appendChild(h('div', { class: 'ka-menu-sep' })); continue; }
      menu.appendChild(h('div', { class: 'ka-menu-item' + (it.active ? ' active' : ''), onmousedown: (e) => e.preventDefault(), onclick: (e) => { e.stopPropagation(); closeMenu(); onPick(it.value); } },
        h('span', { class: 'ka-menu-label' }, it.label),
        it.hint ? h('span', { class: 'ka-menu-hint' }, it.hint) : h('span', { class: 'ka-menu-check', html: it.active ? ICONS.tick : '' })));
    }
    return menu;
  }
  function showMenu(menu, anchor) {
    ui.els.panel.appendChild(menu);
    ui.menu = menu;
    ui.menuAnchor = anchor || null;
    if (anchor) anchor.classList.add('open');
    document.addEventListener('mousedown', onMenuOutside, true);
    document.addEventListener('keydown', onMenuKey, true);
  }
  function openMenu(anchor, title, items, onPick) {
    const reopen = ui.menu && ui.menuAnchor === anchor;
    closeMenu();
    if (reopen) return;
    const menu = buildMenu('', title, items, onPick);
    const pr = ui.els.panel.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    menu.style.left = Math.max(8, ar.left - pr.left) + 'px';
    menu.style.bottom = (pr.bottom - ar.top + 6) + 'px';
    showMenu(menu, anchor);
  }

  // Electron has no built-in context menu, so the panel provides copy/paste itself.
  function onContextMenu(e) {
    const field = e.target.closest && e.target.closest('textarea, input');
    const editable = field && !field.readOnly && !field.disabled && /^(textarea|text|search|number|password|url|)$/i.test(field.type || '');
    const secret = field && field.type === 'password';
    let text = '';
    let start = 0;
    let end = 0;
    if (field) { start = field.selectionStart || 0; end = field.selectionEnd || 0; text = field.value.slice(start, end); }
    else text = window.getSelection().toString();
    const items = [];
    if (editable && text && !secret) items.push({ value: 'cut', label: '剪切', hint: 'Ctrl+X' });
    if (text && !secret) items.push({ value: 'copy', label: '复制', hint: 'Ctrl+C' });
    if (editable) items.push({ value: 'paste', label: '粘贴', hint: 'Ctrl+V' });
    if (field && field.value) items.push({ value: 'all', label: '全选', hint: 'Ctrl+A' });
    if (!items.length) return;
    e.preventDefault();
    closeMenu();
    const replace = (s) => {
      field.focus();
      field.setRangeText(s, start, end, 'end');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const menu = buildMenu('ka-ctx', null, items, async (v) => {
      if (v === 'copy') copyText(text);
      else if (v === 'cut') { copyText(text); replace(''); }
      else if (v === 'paste') { try { replace(await readClipboard()); } catch (err) { toast('无法读取剪贴板'); } }
      else if (v === 'all') { field.focus(); field.select(); }
    });
    const pr = ui.els.panel.getBoundingClientRect();
    menu.style.visibility = 'hidden';
    showMenu(menu, null);
    const mw = menu.offsetWidth;
    const mh = menu.offsetHeight;
    menu.style.left = Math.max(4, Math.min(e.clientX - pr.left, pr.width - mw - 4)) + 'px';
    menu.style.top = Math.max(4, Math.min(e.clientY - pr.top, pr.height - mh - 4)) + 'px';
    menu.style.visibility = '';
  }
  function pickModel() {
    const s = A().loadSettings();
    const items = s.models.filter((m) => !m.hideInPicker || m.id === s.activeModel).map((m) => ({ value: m.id, label: m.name || m.model, active: m.id === s.activeModel }));
    if (items.length) items.push({ sep: true });
    items.push({ value: '__add', label: s.models.length ? '管理模型' : '添加模型' });
    openMenu(ui.els.modelBtn, '模型', items, (v) => {
      if (v === '__add') { openSettings(); return; }
      const cur = A().loadSettings();
      cur.activeModel = v;
      A().saveSettings(cur);
      updateContext();
    });
  }
  function pickEffort() {
    const cur = A().loadSettings().reasoningEffort || '';
    openMenu(ui.els.effortBtn, '推理强度', EFFORT_OPTIONS.map(([v, t]) => ({ value: v, label: t, active: v === cur })), (v) => {
      const s = A().loadSettings();
      s.reasoningEffort = v;
      A().saveSettings(s);
      updateContext();
    });
  }
  function pickButton(cls, title, onclick, prefix) {
    const label = h('span', { class: 'ka-pick-label' });
    const btn = h('button', { class: 'ka-pick ' + cls, type: 'button', title, onclick: (e) => { e.stopPropagation(); onclick(); } },
      prefix ? h('span', { class: 'ka-pick-pre' }, prefix) : null, label, h('span', { class: 'ka-pick-caret', html: ICONS.caret }));
    btn._label = label;
    return btn;
  }

  async function send(textOverride, alt) {
    const text = String(textOverride != null ? textOverride : ui.els.input.value).trim();
    if (!text) return;
    if (!ui.agent.running && !Bm().isReady()) { toast('编辑器还没加载完成'); return; }
    if (textOverride == null) { ui.els.input.value = ''; autoGrow(); }
    if (ui.agent.running) { enqueue(text, alt); updateSendBtn(); return; }
    if (ui.cancelEdit) ui.cancelEdit();
    ui.els.welcome.style.display = 'none';
    setBusy(true);
    ui.stick = true;
    let curAsst = null;
    let curMsg = null;
    let userMsg = null;
    let pendingRender = false;
    let carry = null;
    let ok = true;
    let stopNote = null;
    let saved = null;
    const tick = setInterval(() => { if (curAsst && curMsg && !curMsg.ms) updateThink(curAsst, curMsg, true); }, 1000);
    const hooks = {
      onMessage: (m) => {
        if (m.role === 'user') { userMsg = m; renderUser(m); }
        else if (m.role === 'assistant') { curMsg = m; curAsst = renderAssistant(m, !m.isNote, carry); carry = null; }
        scrollDown();
      },
      onDelta: (m, d) => {
        if (d.type !== 'retry') setStatus(d.type === 'tool_progress' ? '生成中 ' + d.chars + '字' : '');
        if (pendingRender) return;
        pendingRender = true;
        requestAnimationFrame(() => {
          pendingRender = false;
          const el = ui.msgEls.get(m.id);
          if (!el) return;
          setAssistantText(el, m.content);
          scrollDown();
        });
      },
      onMessageDone: (m) => {
        setStatus('');
        const el = ui.msgEls.get(m.id);
        if (!el) return;
        setAssistantText(el, m.content);
        if (!hasVisible(m)) {
          carry = addCarry(m, el._carry);
          el.remove();
          if (curAsst === el) curAsst = null;
          return;
        }
        if (!m.isNote) updateThink(el, m, false);
        scrollDown();
      },
      onToolStart: (call, args) => {
        const line = actionLine(call, args);
        if (line && curAsst) { curAsst._acts.appendChild(line); ui.cards.set(call.id, line); }
        if (call.name === 'run_verification') { ui.verifying = true; renderPlan(ui.session.plan); }
        scrollDown();
      },
      onToolEnd: (call, toolMsg) => {
        const line = ui.cards.get(call.id);
        if (line) finishLine(line, toolMsg);
        if (call.name === 'run_verification') { ui.verifying = false; renderPlan(ui.session.plan); }
        updateContext();
        scrollDown();
      },
      onApproval: (call, args, signal) => new Promise((resolve) => {
        const line = ui.cards.get(call.id);
        if (!line) { resolve(true); return; }
        const done = (v) => { bar.remove(); resolve(v); };
        const bar = h('div', { class: 'ka-approve' }, h('span', { class: 'ka-x' }, '需要确认'),
          h('button', { class: 'ka-link ka-link-strong', onclick: (e) => { e.stopPropagation(); done(true); } }, '允许'),
          h('button', { class: 'ka-link', onclick: (e) => { e.stopPropagation(); done(false); } }, '拒绝'));
        if (signal) signal.addEventListener('abort', () => bar.remove(), { once: true });
        line.appendChild(bar);
        scrollDown();
      }),
      onRetry: (n, max) => setStatus('连接模型失败，正在重试（' + n + '/' + max + '）…'),
      onCompact: (p) => setStatus(p.phase === 'start' ? '正在压缩较早的上下文…' : p.phase === 'progress' ? '正在压缩较早的上下文… ' + p.chars + '字' : p.summarized ? '已压缩上下文' : '对话较长，已精简较早的上下文…'),
      onPlan: (plan) => renderPlan(plan),
      onPhase: (phase) => { ui.phase = phase; renderPlan(ui.session.plan); },
      onStopped: () => {
        ok = false;
        if (userMsg) userMsg.stopped = ui.interrupting ? 'interrupt' : true;
        stopNote = appendNote(ui.interrupting ? '已打断' : '已停止');
      },
      onAutoSave: (r) => { if (r) saved = r; setStatus(r ? '' : '正在自动保存作品…'); },
    };
    try {
      await ui.agent.run(ui.session, text, { modelId: A().loadSettings().activeModel }, hooks);
    } catch (e) {
      ok = false;
      appendNote('出错了：' + (e && e.message ? e.message : e), true);
      console.error('[KittenAgent]', e);
    } finally {
      clearInterval(tick);
      if (curAsst && curMsg) updateThink(curAsst, curMsg, false);
      setBusy(false);
      setStatus('');
      ui.verifying = false;
      ui.phase = 'done';
      renderPlan(ui.session.plan || null);
      updateContext();
      for (const line of ui.cards.values()) if (line.classList.contains('running')) { line.classList.remove('running'); line.classList.add('ka-error'); }
      const stick = ui.stick;
      if (foldTurn(userMsg, Date.now()) && stopNote) stopNote.remove();
      const sum = turnSummary(userMsg);
      if (sum) ui.els.list.appendChild(sum);
      if (saved) appendNote(saved.text, saved.warn);
      if (stick) scrollDown(true); else updateJump();
      drain(ok);
    }
  }
  function appendNote(text, isErr) {
    const el = ui.els.list.appendChild(h('div', { class: 'ka-msg ka-sys' + (isErr ? ' ka-sys-err' : '') }, text));
    scrollDown();
    return el;
  }

  async function doRestore(m) {
    if (ui.agent.running) { toast('请先停止当前任务'); return; }
    if (!confirm('回滚到这条消息之前的状态？')) return;
    setStatus('正在回滚…');
    try {
      const r = await A().restore(ui.session, m);
      renderAll();
      if (r && !r.ok) appendNote(r.text, r.warn);
      toast(r && r.ok ? '已回滚并自动保存' : '已回滚');
    } catch (e) { toast('回滚失败：' + e.message); } finally { setStatus(''); }
  }

  function toast(text) {
    const t = h('div', { class: 'ka-toast' }, text);
    ui.els.panel.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  function newSession() {
    if (ui.agent.running) { toast('请先停止当前任务'); return; }
    ui.session = A().sessions.create(ui.scope);
    renderAll();
    ui.els.input.focus();
  }

  const loadGen = () => { try { return Bm().loadGeneration(); } catch (e) { return 0; } };
  // True when b is the same open work as a, only identified differently now: an unsaved or local work that
  // got saved (to the cloud or under a new file name), or a guest who signed in.
  const renamedWork = (a, b) => (a.user === b.user || !a.loggedIn) &&
    (a.project === b.project ? !a.loggedIn && b.loggedIn : (a.project === 'new' || a.project[0] === 'f') && b.project !== 'new');
  function sessionFor(sc) {
    if (sc.project !== 'new') {
      const last = A().sessions.list(sc)[0];
      const s = last && A().sessions.load(last.id, sc);
      if (s) return s;
    }
    return A().sessions.create(sc);
  }
  function enterScope(sc, gen) {
    ui.scope = sc;
    ui.gen = gen;
    ui.session = sessionFor(sc);
    for (const p of ui.els.panel.querySelectorAll('.ka-hist-page')) p.remove();
    renderAll();
  }
  // Polled. A change has to hold for two polls, so a cloud work that is still opening
  // (work_id already set, load not started yet) is not mistaken for saving the current one.
  function syncScope() {
    const br = Bm();
    if (!ui.mounted || br.selfLoading || !br.isReady()) { ui.pendingScope = null; return; }
    const gen = loadGen();
    if (gen !== ui.gen && gen === br.selfGen) ui.gen = gen;
    const sc = A().currentScope();
    const reloaded = gen !== ui.gen;
    if (sc.key === ui.scope.key && !reloaded) { ui.pendingScope = null; return; }
    const p = ui.pendingScope;
    if (!p || p.key !== sc.key || p.gen !== gen) { ui.pendingScope = { key: sc.key, gen }; return; }
    ui.pendingScope = null;
    if (ui.agent.running) {
      if (reloaded) { stopRun(); toast('已打开其他作品，当前任务已停止'); }
      return;
    }
    if (!reloaded && renamedWork(ui.scope, sc)) {
      if (ui.session.messages.length) { A().sessions.move(ui.session, sc); ui.scope = sc; return; }
    }
    enterScope(sc, gen);
  }

  const field = (label, input) => h('label', { class: 'ka-field' }, h('span', { class: 'ka-field-l' }, label), input);
  function pageShell(title, body, foot) {
    const page = h('div', { class: 'ka-page' },
      h('div', { class: 'ka-page-head' }, h('b', {}, title), h('button', { class: 'ka-icon-btn', html: ICONS.close, onclick: () => page.remove() })),
      body, foot || null);
    ui.els.panel.appendChild(page);
    return page;
  }

  function openModelEditor(model, onDone) {
    const presets = KA.llm.PRESETS;
    const isNew = !model;
    const p0 = presets[0];
    const m = Object.assign({ id: A().newModelId(), name: '', preset: p0.id, provider: p0.provider, baseUrl: p0.baseUrl, apiKey: '', model: p0.model, vision: p0.vision, context: p0.context || '' }, model || {});
    const f = {};
    f.name = h('input', { type: 'text', value: m.name });
    f.preset = h('select', {}, presets.map((p) => h('option', { value: p.id, selected: p.id === m.preset }, p.name)));
    f.provider = h('select', {}, h('option', { value: 'openai', selected: m.provider === 'openai' }, 'OpenAI 兼容'), h('option', { value: 'anthropic', selected: m.provider === 'anthropic' }, 'Anthropic'));
    f.baseUrl = h('input', { type: 'text', value: m.baseUrl || '' });
    // A real password field makes the browser offer the site's saved logins and try to save the key as one.
    f.apiKey = h('input', { type: 'text', class: 'ka-secret', value: m.apiKey || '', autocomplete: 'off', spellcheck: 'false', 'data-lpignore': 'true', 'data-form-type': 'other' });
    const keyToggle = h('button', { class: 'ka-icon-btn', type: 'button', html: ICONS.eye, title: '显示/隐藏', onclick: () => f.apiKey.classList.toggle('ka-secret') });
    f.model = h('input', { type: 'text', value: m.model || '' });
    f.context = h('input', { type: 'number', value: m.context || '', min: 1000, step: 1000 });
    f.vision = h('input', { type: 'checkbox', checked: !!m.vision });
    f.show = h('input', { type: 'checkbox', checked: !m.hideInPicker });
    f.preset.addEventListener('change', () => {
      const p = presets.find((x) => x.id === f.preset.value);
      f.provider.value = p.provider;
      f.baseUrl.value = p.baseUrl;
      f.model.value = p.model;
      f.vision.checked = p.vision;
      f.context.value = p.context || '';
    });
    const collect = () => ({
      id: m.id, name: f.name.value.trim() || f.model.value.trim(), preset: f.preset.value, provider: f.provider.value,
      baseUrl: f.baseUrl.value.trim(), apiKey: f.apiKey.value.trim(), model: f.model.value.trim(), context: f.context.value.trim(),
      vision: f.vision.checked,
      hideInPicker: !f.show.checked,
    });
    const testOut = h('span', { class: 'ka-hint' });
    const test = async () => {
      testOut.textContent = '测试中…';
      testOut.className = 'ka-hint';
      try {
        const r = await KA.llm.testConnection(Object.assign(A().resolveSettings(A().loadSettings()), collect()));
        testOut.textContent = '连接成功（' + r.ms + 'ms）：' + r.reply;
        testOut.className = 'ka-hint ka-ok';
      } catch (e) { testOut.textContent = '连接失败：' + e.message; testOut.className = 'ka-hint ka-bad'; }
    };
    const save = () => {
      const n = collect();
      if (!n.model) { toast('请填写模型 ID'); return; }
      const s = A().loadSettings();
      const i = s.models.findIndex((x) => x.id === n.id);
      if (i >= 0) s.models[i] = n; else s.models.push(n);
      if (!s.activeModel || isNew && s.models.length === 1) s.activeModel = n.id;
      A().saveSettings(s);
      page.remove();
      onDone && onDone();
      updateContext();
    };
    const body = h('div', { class: 'ka-page-body' },
      field('名称', f.name),
      field('服务商', f.preset),
      field('接口类型', f.provider),
      field('Base URL', f.baseUrl),
      field('API Key', h('div', { class: 'ka-row' }, f.apiKey, keyToggle)),
      field('模型 ID', f.model),
      field('上下文窗口（最大输入）', h('div', {}, f.context, h('div', { class: 'ka-hint' }, '该模型能接受的输入 token 上限，用于决定何时压缩上下文；留空按服务商默认'))),
      h('label', { class: 'ka-check' }, f.vision, ' 支持图片输入'),
      h('label', { class: 'ka-check' }, f.show, ' 在对话框的模型列表中显示'),
      h('div', { class: 'ka-row ka-row-gap' }, h('button', { class: 'ka-btn', type: 'button', onclick: test }, '测试连接'), testOut));
    const page = pageShell(isNew ? '添加模型' : '编辑模型', body,
      h('div', { class: 'ka-page-foot' }, h('button', { class: 'ka-btn', onclick: () => page.remove() }, '取消'), h('button', { class: 'ka-btn ka-btn-primary', onclick: save }, '保存')));
  }

  function openSettings() {
    const s = A().loadSettings();
    const f = {};
    const modelList = h('div', { class: 'ka-models' });
    const renderModels = () => {
      const cur = A().loadSettings();
      modelList.innerHTML = '';
      if (!cur.models.length) modelList.appendChild(h('div', { class: 'ka-empty' }, '还没有模型'));
      for (const m of cur.models) {
        modelList.appendChild(h('div', { class: 'ka-model-row' + (m.hideInPicker ? ' off' : '') },
          h('div', { class: 'ka-model-info', onclick: () => openModelEditor(m, renderModels) },
            h('div', { class: 'ka-model-n' }, m.name || m.model),
            h('div', { class: 'ka-model-m' }, m.model + (m.vision ? ' · 图片' : '') + (ctxFmt(m.context) ? ' · 上下文 ' + ctxFmt(m.context) : '') + (m.hideInPicker ? ' · 不在对话框显示' : ''))),
          h('button', { class: 'ka-icon-btn', title: m.hideInPicker ? '在对话框的模型列表中显示' : '在对话框的模型列表中隐藏', html: m.hideInPicker ? ICONS.eyeOff : ICONS.eye, onclick: () => {
            const c = A().loadSettings();
            const x = c.models.find((y) => y.id === m.id);
            if (!x) return;
            x.hideInPicker = !x.hideInPicker;
            A().saveSettings(c);
            renderModels();
          } }),
          h('button', { class: 'ka-icon-btn', title: '编辑', html: ICONS.edit, onclick: () => openModelEditor(m, renderModels) }),
          h('button', { class: 'ka-icon-btn', title: '删除', html: ICONS.trash, onclick: () => {
            if (!confirm('删除模型「' + (m.name || m.model) + '」？')) return;
            const c = A().loadSettings();
            c.models = c.models.filter((x) => x.id !== m.id);
            A().saveSettings(c);
            renderModels();
            updateContext();
          } })));
      }
    };
    renderModels();
    f.temperature = h('input', { type: 'text', value: s.temperature });
    f.maxTokens = h('input', { type: 'text', value: s.maxTokens });
    f.proxy = h('input', { type: 'text', value: s.proxy });
    f.approval = h('select', {}, [['auto', '全自动执行'], ['ask_destructive', '删除/替换前确认'], ['ask_all', '每次修改前确认']].map(([v, t]) => h('option', { value: v, selected: s.approval === v }, t)));
    f.busySend = h('select', {}, [['queue', '排队，等当前任务完成后发送'], ['interrupt', '打断当前任务，立即发送']].map(([v, t]) => h('option', { value: v, selected: s.busySend === v }, t)));
    f.maxSteps = h('input', { type: 'number', value: s.maxSteps, min: 1, max: 200 });
    f.contextBudget = h('input', { type: 'number', value: s.contextBudget || '', min: 1000, step: 1000 });
    f.compactMode = h('select', {}, [['smart', '智能压缩（由模型总结较早的对话）'], ['rule', '规则压缩（省略较早的工具输出和过程）']].map(([v, t]) => h('option', { value: v, selected: (s.compactMode || 'smart') === v }, t)));
    f.customInstructions = h('textarea', { rows: 3 }, s.customInstructions || '');
    f.autoSave = h('input', { type: 'checkbox', checked: s.autoSave !== false });
    const collect = () => ({
      autoSave: f.autoSave.checked,
      temperature: f.temperature.value.trim(), maxTokens: f.maxTokens.value.trim(), proxy: f.proxy.value.trim(), approval: f.approval.value, maxSteps: Number(f.maxSteps.value) || 60,
      contextBudget: f.contextBudget.value.trim(),
      customInstructions: f.customInstructions.value, busySend: f.busySend.value, compactMode: f.compactMode.value,
    });
    const save = () => {
      A().saveSettings(Object.assign(A().loadSettings(), collect()));
      updateContext();
      if (ui.agent.running) setBusy(true);
    };
    const page = pageShell('设置',
      h('div', { class: 'ka-page-body' },
        h('div', { class: 'ka-sec' }, '模型'),
        modelList,
        h('button', { class: 'ka-btn ka-add-model', type: 'button', onclick: () => openModelEditor(null, renderModels) }, '+ 添加模型'),
        h('div', { class: 'ka-sec' }, '执行'),
        field('执行确认', f.approval),
        field('运行中发送新消息', h('div', {}, f.busySend, h('div', { class: 'ka-hint' }, '按 Ctrl+Enter 发送时使用另一种方式'))),
        field('单轮最大步数', f.maxSteps),
        field('自动保存', h('div', {}, h('span', { class: 'ka-check' }, f.autoSave, ' AI 修改后自动保存作品'),
          h('div', { class: 'ka-hint' }, '保存到当前作品（更新云端作品、覆盖本地文件），不会另存为新作品；新作品需要先手动保存一次'))),
        field('自定义指令', f.customInstructions),
        h('div', { class: 'ka-sec' }, '高级'),
        field('温度', f.temperature),
        field('最大输出 tokens', f.maxTokens),
        field('上下文窗口（最大输入）', h('div', {}, f.contextBudget, h('div', { class: 'ka-hint' }, '模型能接受的输入 token 上限，对话超过它就开始压缩；单个模型可在「编辑模型」里单独设置（优先于这里）；留空按服务商默认'))),
        field('上下文压缩', h('div', {}, f.compactMode, h('div', { class: 'ka-hint' }, '对话过长时如何精简发给模型的上下文，对话记录本身不受影响'))),
        typeof window.require === 'function' ? field('HTTP 代理', f.proxy) : null),
      h('div', { class: 'ka-page-foot' }, h('button', { class: 'ka-btn', onclick: () => page.remove() }, '取消'), h('button', { class: 'ka-btn ka-btn-primary', onclick: () => { save(); page.remove(); toast('设置已保存'); } }, '保存')));
  }

  function openHistory() {
    const sc = ui.scope;
    const list = A().sessions.list(sc);
    const body = h('div', { class: 'ka-page-body' });
    if (!list.length) body.appendChild(h('div', { class: 'ka-empty' }, '这个作品还没有历史对话'));
    for (const it of list) {
      const row = h('div', { class: 'ka-hist' + (ui.session && it.id === ui.session.id ? ' active' : ''), onclick: () => {
        if (ui.agent.running) { toast('请先停止当前任务'); return; }
        const s = A().sessions.load(it.id, sc);
        if (s) { ui.session = s; renderAll(); page.remove(); }
      } },
      h('div', { class: 'ka-hist-t' }, it.title || '对话'),
      h('div', { class: 'ka-hist-m' }, (sc.project === 'new' && it.project ? it.project + ' · ' : '') + fmtTime(it.updated)),
      h('button', { class: 'ka-icon-btn ka-hist-del', html: ICONS.trash, title: '删除', onclick: (e) => { e.stopPropagation(); A().sessions.remove(it.id, sc); row.remove(); if (ui.session && ui.session.id === it.id) newSession(); } }));
      body.appendChild(row);
    }
    const where = sc.project === 'new' ? '未保存的作品' : sc.name || '未命名作品';
    const who = sc.loggedIn ? sc.nickname || '已登录' : '未登录';
    const page = h('div', { class: 'ka-page ka-hist-page' },
      h('div', { class: 'ka-page-head' },
        h('div', { class: 'ka-page-title' }, h('b', {}, '历史对话'), h('span', { class: 'ka-page-sub', title: where + ' · ' + who }, where + ' · ' + who)),
        h('button', { class: 'ka-icon-btn', html: ICONS.close, onclick: () => page.remove() })),
      body);
    ui.els.panel.appendChild(page);
  }

  // The editor header needs ~1060px; dock beside the editor when there is room, otherwise float under the header.
  const DOCK_MIN_EDITOR_WIDTH = 1060;
  const FREE_KEY = 'kitten_agent_free';
  const MIN_W = 340;
  const MIN_H = 320;
  const SNAP_PX = 12;
  function loadFree() {
    try { const f = JSON.parse(localStorage.getItem(FREE_KEY) || 'null'); return f && f.w > 0 && f.h > 0 ? f : null; } catch (e) { return null; }
  }
  function saveFree() {
    if (ui.free) localStorage.setItem(FREE_KEY, JSON.stringify(ui.free)); else localStorage.removeItem(FREE_KEY);
  }
  function clampFree(f) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const w = Math.round(Math.max(MIN_W, Math.min(f.w, W)));
    const hh = Math.round(Math.max(MIN_H, Math.min(f.h, H)));
    return { x: Math.round(Math.max(0, Math.min(f.x, W - w))), y: Math.round(Math.max(0, Math.min(f.y, H - hh))), w, h: hh };
  }
  function applyLayout() {
    const p = ui.els.panel;
    const free = ui.open && ui.free ? (ui.free = clampFree(ui.free)) : null;
    const dock = ui.open && !free && window.innerWidth - ui.width >= DOCK_MIN_EDITOR_WIDTH;
    const hdr = document.getElementById('kitten_header');
    if (free) {
      Object.assign(p.style, { left: free.x + 'px', top: free.y + 'px', width: free.w + 'px', height: free.h + 'px', right: 'auto', bottom: 'auto' });
    } else {
      Object.assign(p.style, { left: '', right: '', bottom: '', height: '', width: ui.width + 'px' });
      p.style.top = ui.open && !dock ? Math.round(hdr ? hdr.getBoundingClientRect().bottom : 46) + 'px' : '0px';
    }
    p.classList.toggle('open', ui.open);
    p.classList.toggle('free', !!free);
    p.classList.toggle('floating', ui.open && !dock);
    const bodyW = dock ? 'calc(100% - ' + ui.width + 'px)' : '';
    const changed = document.body.style.width !== bodyW;
    document.body.style.width = bodyW;
    document.documentElement.classList.toggle('ka-docked', dock);
    if (ui.els.toggle) ui.els.toggle.classList.toggle('active', ui.open);
    if (changed) {
      clearTimeout(ui._rz);
      ui._rz = setTimeout(() => { ui._selfResize = true; window.dispatchEvent(new Event('resize')); ui._selfResize = false; }, 30);
    }
  }
  function onWindowResize() { if (!ui._selfResize && ui.mounted) applyLayout(); }

  function trackMouse(e, onMove, onUp) {
    e.preventDefault();
    const p = ui.els.panel;
    const mv = (ev) => onMove(ev);
    const up = (ev) => {
      document.removeEventListener('mousemove', mv, true);
      document.removeEventListener('mouseup', up, true);
      p.classList.remove('resizing');
      onUp && onUp(ev);
    };
    document.addEventListener('mousemove', mv, true);
    document.addEventListener('mouseup', up, true);
  }
  function showSnap(on) {
    let s = ui.els.snap;
    if (on && !s) {
      s = ui.els.snap = h('div', { class: 'ka-snap' });
      document.body.appendChild(s);
    }
    if (!s) return;
    s.style.width = ui.width + 'px';
    s.classList.toggle('show', !!on);
  }
  function startDrag(e) {
    if (e.button !== 0 || e.target.closest('button, .ka-menu')) return;
    const p = ui.els.panel;
    const r = p.getBoundingClientRect();
    const sx = e.clientX;
    const sy = e.clientY;
    const before = ui.free ? Object.assign({}, ui.free) : ui.lastFree;
    const size = before || { w: r.width, h: Math.min(r.height, Math.round(window.innerHeight * 0.8)) };
    const grabX = (sx - r.left) * (size.w / r.width);
    let moved = false;
    trackMouse(e, (ev) => {
      if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 4) return;
      if (!moved) { moved = true; p.classList.add('resizing'); closeMenu(); }
      ui.free = { x: ev.clientX - grabX, y: r.top + ev.clientY - sy, w: size.w, h: size.h };
      applyLayout();
      showSnap(ev.clientX >= window.innerWidth - SNAP_PX);
    }, (ev) => {
      showSnap(false);
      if (!moved) return;
      if (ev.clientX >= window.innerWidth - SNAP_PX) { ui.lastFree = before || null; ui.free = null; }
      saveFree();
      applyLayout();
    });
  }
  function toggleDock() {
    if (ui.free) { ui.lastFree = ui.free; ui.free = null; } else {
      const H = window.innerHeight;
      ui.free = ui.lastFree || { x: window.innerWidth - ui.width - 40, y: 70, w: ui.width, h: Math.round(H * 0.8) };
    }
    saveFree();
    applyLayout();
  }
  function startResize(e, edge) {
    if (e.button !== 0) return;
    const p = ui.els.panel;
    const sx = e.clientX;
    const sy = e.clientY;
    p.classList.add('resizing');
    if (!ui.free) {
      const startW = ui.width;
      trackMouse(e, (ev) => { ui.width = Math.max(MIN_W, Math.min(760, startW + (sx - ev.clientX))); applyLayout(); },
        () => localStorage.setItem('kitten_agent_width', String(ui.width)));
      return;
    }
    const f0 = Object.assign({}, ui.free);
    trackMouse(e, (ev) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      const f = Object.assign({}, f0);
      if (edge.includes('l')) { const w = Math.max(MIN_W, f0.w - dx); f.x = f0.x + f0.w - w; f.w = w; }
      if (edge.includes('r')) f.w = Math.max(MIN_W, Math.min(f0.w + dx, window.innerWidth - f0.x));
      if (edge.includes('t')) { const hh = Math.max(MIN_H, f0.h - dy); f.y = Math.max(0, f0.y + f0.h - hh); f.h = f0.y + f0.h - f.y; }
      if (edge.includes('b')) f.h = Math.max(MIN_H, Math.min(f0.h + dy, window.innerHeight - f0.y));
      ui.free = f;
      applyLayout();
    }, () => saveFree());
  }
  function toggle(force) {
    ui.open = force != null ? !!force : !ui.open;
    localStorage.setItem('kitten_agent_open', ui.open ? '1' : '0');
    applyLayout();
    if (ui.open) { updateContext(); setTimeout(() => ui.els.input.focus(), 50); }
  }
  function autoGrow() {
    const t = ui.els.input;
    t.style.height = 'auto';
    t.style.height = Math.min(200, Math.max(40, t.scrollHeight)) + 'px';
  }

  function installHeaderButton() {
    if (document.getElementById('ka-toggle')) return;
    const save = document.getElementById('k4-save-btn');
    const wrap = save && save.closest('.k4-old-btn');
    const btn = h('div', { id: 'ka-toggle', class: 'ka-toggle', onclick: () => toggle() }, h('span', { html: ICONS.spark }), h('span', {}, 'AI 助手'));
    if (wrap && wrap.parentNode) {
      wrap.parentNode.insertBefore(btn, wrap);
    } else {
      btn.classList.add('ka-toggle-float');
      document.body.appendChild(btn);
    }
    ui.els.toggle = btn;
    btn.classList.toggle('active', ui.open);
  }

  function build() {
    const p = h('div', { id: 'ka-panel', class: 'ka-panel' });
    const resizers = ['l', 'r', 't', 'b', 'tl', 'tr', 'bl', 'br'].map((edge) =>
      h('div', { class: 'ka-rs ka-rs-' + edge + (edge === 'l' ? ' ka-resizer' : ''), onmousedown: (e) => startResize(e, edge) }));
    const header = h('div', { class: 'ka-header', onmousedown: startDrag, ondblclick: (e) => { if (!e.target.closest('button')) toggleDock(); } },
      h('div', { class: 'ka-title' }, 'AI 助手'),
      h('div', { class: 'ka-actions' },
        h('button', { class: 'ka-icon-btn', title: '新对话', html: ICONS.plus, onclick: newSession }),
        h('button', { class: 'ka-icon-btn', title: '历史对话', html: ICONS.history, onclick: openHistory }),
        h('button', { class: 'ka-icon-btn', title: '设置', html: ICONS.gear, onclick: openSettings }),
        h('button', { class: 'ka-icon-btn', title: '收起', html: ICONS.close, onclick: () => toggle(false) })));
    const todos = h('div', { class: 'ka-todos', style: 'display:none' });
    const welcome = h('div', { class: 'ka-welcome' });
    const list = h('div', { class: 'ka-list' });
    const body = h('div', { class: 'ka-body' }, welcome, list);
    const status = h('div', { class: 'ka-status', style: 'display:none' });
    const input = h('textarea', { class: 'ka-input', rows: 2, placeholder: '输入需求' });
    input.addEventListener('input', () => { autoGrow(); updateSendBtn(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(null, e.ctrlKey || e.metaKey); }
    });
    const sendBtn = h('button', { class: 'ka-send', title: '发送', html: ICONS.send, onclick: () => { if (ui.agent.running && !input.value.trim()) stopRun(); else send(); } });
    const queue = h('div', { class: 'ka-queue', style: 'display:none' });
    const modelBtn = pickButton('ka-pick-model', '模型', pickModel);
    const effortBtn = pickButton('ka-pick-effort', '推理强度', pickEffort, '推理');
    body.addEventListener('scroll', onBodyScroll, { passive: true });
    body.addEventListener('wheel', (e) => { if (e.deltaY < 0) { ui.stick = false; updateJump(); } }, { passive: true });
    const jump = h('button', { class: 'ka-jump', title: '回到底部', html: ICONS.down, onclick: () => { body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' }); ui.stick = true; updateJump(); } });
    const composer = h('div', { class: 'ka-composer' }, jump, status, queue,
      h('div', { class: 'ka-input-wrap', onclick: (e) => { if (e.target === e.currentTarget) input.focus(); } }, input,
        h('div', { class: 'ka-input-bar' }, modelBtn, effortBtn, h('span', { class: 'ka-input-gap' }), sendBtn)));
    p.append(...resizers, header, todos, body, composer);
    // Keep editor hotkeys (Delete, Ctrl+Z, space…) from reacting to typing in the panel.
    for (const ev of ['keydown', 'keyup', 'keypress']) p.addEventListener(ev, (e) => e.stopPropagation());
    p.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    p.addEventListener('contextmenu', (e) => { e.stopPropagation(); onContextMenu(e); });
    Object.assign(ui.els, { panel: p, header, todos, welcome, list, body, status, queue, input, send: sendBtn, modelBtn, effortBtn, jump });
    ui.stick = true;
    document.body.appendChild(p);
  }

  function mount() {
    if (ui.mounted) return;
    if (!document.getElementById('kitten-agent-style') && KA.cssHref) {
      document.head.appendChild(h('link', { id: 'kitten-agent-style', rel: 'stylesheet', href: KA.cssHref }));
    }
    ui.agent = new (A().Agent)();
    let lastSaveError = 0;
    A().sessions.onError = () => {
      if (Date.now() - lastSaveError < 30000) return;
      lastSaveError = Date.now();
      toast('对话记录暂时没能保存，任务会继续执行');
    };
    build();
    ui.scope = A().currentScope();
    ui.gen = loadGen();
    ui.session = sessionFor(ui.scope);
    renderAll();
    installHeaderButton();
    ui.timers.push(setInterval(() => { installHeaderButton(); if (ui.open) updateContext(); }, 1500));
    ui.timers.push(setInterval(syncScope, 1000));
    ui.open = localStorage.getItem('kitten_agent_open') === '1';
    ui.free = loadFree();
    ui.lastFree = null;
    ui.mounted = true;
    window.addEventListener('resize', onWindowResize);
    applyLayout();
    updateContext();
  }

  function destroy() {
    closeMenu();
    for (const t of ui.timers) clearInterval(t);
    ui.timers = [];
    if (ui.agent) ui.agent.stop();
    window.removeEventListener('resize', onWindowResize);
    if (ui.els.panel) ui.els.panel.remove();
    if (ui.els.snap) { ui.els.snap.remove(); ui.els.snap = null; }
    const t = document.getElementById('ka-toggle');
    if (t) t.remove();
    document.body.style.width = '';
    document.documentElement.classList.remove('ka-docked');
    ui.mounted = false;
    window.dispatchEvent(new Event('resize'));
  }

  KA.ui = { mount, destroy, toggle, send: (t) => send(t), refresh: () => updateContext(), render: () => renderAll(), state: ui };
})();
