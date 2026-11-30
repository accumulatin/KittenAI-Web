(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // A minimized window stops requestAnimationFrame and throttles timers, which freezes the stage.
  // While the agent works in a hidden window, a worker drives frames and timers instead.
  const wake = window.__kaWake || (window.__kaWake = (function () {
    const N = {
      raf: window.requestAnimationFrame.bind(window), caf: window.cancelAnimationFrame.bind(window),
      st: window.setTimeout.bind(window), si: window.setInterval.bind(window), ct: window.clearTimeout.bind(window),
    };
    const frames = new Map();
    const timers = new Map();
    let seq = 1 << 24;
    let users = 0;
    let active = false;
    let worker = null;
    const rethrow = (e) => queueMicrotask(() => { throw e; });
    function flushFrames() {
      if (!frames.size) return;
      const list = [...frames.values()];
      frames.clear();
      const t = performance.now();
      for (const f of list) { N.caf(f.nid); try { f.cb(t); } catch (e) { rethrow(e); } }
    }
    function ensureWorker() {
      if (worker) return worker;
      const src = 'const t={};let f=0;onmessage=(e)=>{const d=e.data;' +
        'if(d.c==="set")t[d.id]=setTimeout(()=>{delete t[d.id];postMessage(d.id)},d.ms);' +
        'else if(d.c==="clr"){clearTimeout(t[d.id]);delete t[d.id]}' +
        'else if(d.c==="frames"){if(d.on&&!f)f=setInterval(()=>postMessage(0),16);if(!d.on&&f){clearInterval(f);f=0}}};';
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      worker.onmessage = (e) => {
        const id = e.data;
        if (id === 0) { if (active) flushFrames(); return; }
        const tm = timers.get(id);
        if (!tm) return;
        if (tm.every != null) worker.postMessage({ c: 'set', id, ms: tm.every }); else timers.delete(id);
        try { tm.fn.apply(window, tm.args); } catch (err) { rethrow(err); }
      };
      return worker;
    }
    function schedule(fn, ms, args, repeat) {
      const id = ++seq;
      const d = Math.max(repeat ? 4 : 0, Number(ms) || 0);
      timers.set(id, { fn, args, every: repeat ? d : null });
      ensureWorker().postMessage({ c: 'set', id, ms: d });
      return id;
    }
    window.requestAnimationFrame = function (cb) {
      const id = ++seq;
      frames.set(id, { cb, nid: N.raf((t) => { if (frames.delete(id)) cb(t); }) });
      return id;
    };
    window.cancelAnimationFrame = function (id) {
      const f = frames.get(id);
      if (f) { frames.delete(id); N.caf(f.nid); } else N.caf(id);
    };
    window.setTimeout = function (fn, ms, ...args) { return active && typeof fn === 'function' ? schedule(fn, ms, args, false) : N.st(fn, ms, ...args); };
    window.setInterval = function (fn, ms, ...args) { return active && typeof fn === 'function' ? schedule(fn, ms, args, true) : N.si(fn, ms, ...args); };
    window.clearTimeout = window.clearInterval = function (id) {
      if (timers.has(id)) { timers.delete(id); if (worker) worker.postMessage({ c: 'clr', id }); } else N.ct(id);
    };
    function update() {
      const want = users > 0 && document.hidden;
      if (want === active) return;
      active = want;
      if (worker || active) ensureWorker().postMessage({ c: 'frames', on: active });
      if (active) flushFrames();
    }
    document.addEventListener('visibilitychange', update);
    return {
      hold(on) { users = Math.max(0, users + (on ? 1 : -1)); update(); },
      get active() { return active; },
      get users() { return users; },
    };
  })());
  async function keepAwake(fn) {
    wake.hold(true);
    try { return await fn(); } finally { wake.hold(false); }
  }

  let __req = null;
  function req() {
    if (__req) return __req;
    const id = '__kitten_agent_req_' + Date.now() + '_' + Math.random().toString(36).slice(2);
    window.webpackJsonp.push([[id], { [id]: function (m, e, r) { __req = r; } }, [[id]]]);
    return __req;
  }

  const modCache = {};
  function exportsOf(id) {
    const r = req();
    if (r.c[id]) return r.c[id].exports;
    if (r.m[id]) return r(id);
    return null;
  }
  function findBySource(needle) {
    const r = req();
    for (const id of Object.keys(r.m)) {
      try { if (r.m[id].toString().includes(needle)) return id; } catch (e) {}
    }
    return null;
  }
  function findByExports(pred) {
    const r = req();
    for (const id of Object.keys(r.c)) {
      try { const ex = r.c[id].exports; if (ex && pred(ex)) return id; } catch (e) {}
    }
    return null;
  }
  // Each entry: known module id for build 4.11.20, plus a fallback locator.
  const MODULES = {
    store: { id: 'dqaR', ok: (ex) => ex.a && typeof ex.a.dispatch === 'function' && typeof ex.a.get_state === 'function', find: () => findByExports((ex) => ex.a && typeof ex.a.dispatch === 'function' && typeof ex.a.get_state === 'function' && typeof ex.a.get_store === 'function') },
    ops: { id: 'lvvT', ok: (ex) => ex.a && ex.a.actor && ex.a.variable, find: () => findByExports((ex) => ex.a && ex.a.actor && ex.a.variable && ex.a.broadcast) },
    stage: { id: 'HP1x', ok: (ex) => typeof ex.a === 'function', find: () => findBySource('get_next_cv_position') },
    entity: { id: 'Ixr2', ok: (ex) => typeof ex.action_select_entity === 'function', find: () => findByExports((ex) => typeof ex.action_select_entity === 'function') },
    workspaces: { id: 'Fye/', ok: (ex) => ex.B && typeof ex.B.select_workspace_by_id === 'function', find: () => findByExports((ex) => ex.B && typeof ex.B.select_workspace_by_id === 'function') },
    actorCreate: { id: 'U47R', ok: (ex) => typeof ex.b === 'function' && typeof ex.d === 'function', find: () => findBySource('rename_flag:!0,scene:r})),s=Object(N.b)(a.id,r)') },
    actorRemove: { id: 'PPD1', ok: (ex) => typeof ex.c === 'function', find: () => findBySource('p.a.style.remove_styles(f),p.a.actor.remove_actors(o)') },
    sceneCreate: { id: 'H6RD', ok: (ex) => typeof ex.a === 'function', find: () => findBySource('f.a.broadcast.add_broadcast(c.id,"Hi")') },
    style: { id: 'vSpB', ok: (ex) => typeof ex.b === 'function' && typeof ex.j === 'function', find: () => findBySource('Y.a.style.add_style(u,r,_)') },
    styleCache: { id: 'mQNm', ok: (ex) => typeof ex.O === 'function', find: () => null },
    save: { id: '5IJ9', ok: (ex) => typeof ex.generate_bcm === 'function', find: () => findByExports((ex) => typeof ex.generate_bcm === 'function') },
    groupOf: { id: 'hwSa', ok: (ex) => typeof ex.b === 'function', find: () => null },
    stageType: { id: 'F+7B', ok: (ex) => typeof ex.a === 'function' && typeof ex.b === 'function', find: () => findBySource('landscape_16_9.height/ie.stage_size.landscape_16_9.width') },
    audio: { id: 'fPXF', ok: (ex) => typeof ex.c === 'function' && typeof ex.i === 'function' && typeof ex.e === 'function', find: () => findBySource('"audio/wav":!0') },
    broadcasts: { id: '6Xyl', ok: (ex) => ex.e && typeof ex.e.add_broadcast === 'function' && typeof ex.e.get === 'function', find: () => findByExports((ex) => ex.e && typeof ex.e.add_broadcast_from_xml === 'function') },
    toolboxMgr: { id: 'FnNC', ok: (ex) => typeof ex.get_toolbox_manager === 'function', find: () => findByExports((ex) => typeof ex.get_toolbox_manager === 'function') },
    projectInfo: { id: '1vbn', ok: (ex) => typeof ex.c === 'function' && typeof ex.j === 'function' && typeof ex.k === 'function', find: () => findBySource('url_index:_}') },
    client: { id: 'ptQL', ok: (ex) => typeof ex.b === 'function' && typeof ex.d === 'function', find: () => findBySource('"kitten4_desktop_offline"===') },
    events: { id: 'iTM4', ok: (ex) => ex.a && typeof ex.a.once === 'function' && typeof ex.a.off === 'function', find: () => null },
  };
  function mod(name) {
    if (modCache[name]) return modCache[name];
    const spec = MODULES[name];
    let ex = null;
    try { ex = exportsOf(spec.id); } catch (e) { ex = null; }
    if (!ex || !spec.ok(ex)) {
      const id = spec.find();
      ex = id ? exportsOf(id) : null;
      if (!ex || !spec.ok(ex)) throw new Error('无法定位编辑器内部模块: ' + name + '（编辑器版本可能已更新）');
    }
    modCache[name] = ex;
    return ex;
  }

  const store = () => mod('store').a;
  const state = () => store().get_state();
  const ops = () => mod('ops').a;
  const stage = () => mod('stage').a();
  const getDoc = () => window.ot_adapter.getDoc();
  const ws = () => Blockly.mainWorkspace;

  function isReady() {
    try {
      return !!(window.webpackJsonp && window.Blockly && Blockly.mainWorkspace && window.ot_adapter && window.ot_adapter.getDoc() && window.check_load_is_done && window.check_load_is_done());
    } catch (e) { return false; }
  }

  function currentEntityId() { return state().theatre_state.current_entity; }
  function currentSceneId() { return state().theatre_state.current_scene; }
  function entityById(id) {
    const th = getDoc().theatre;
    if (th.actors[id]) return { kind: 'actor', obj: th.actors[id] };
    if (th.scenes[id]) return { kind: 'scene', obj: th.scenes[id] };
    return null;
  }
  function resolveEntity(ref) {
    if (!ref) return currentEntityId();
    const th = getDoc().theatre;
    ref = String(ref).trim().replace(/^#/, '').replace(/^[「“"']|[」”"']$/g, '');
    if (th.actors[ref] || th.scenes[ref]) return ref;
    const byName = Object.values(th.actors).find((a) => a.name === ref) || Object.values(th.scenes).find((s) => s.name === ref);
    if (byName) return byName.id;
    throw new Error('找不到角色或场景: ' + ref);
  }

  function nameMaps() {
    const doc = getDoc();
    const th = doc.theatre;
    const idToName = { __self: '自己', __mouse: '鼠标指针', __edge: '边缘' };
    for (const a of Object.values(th.actors)) idToName[a.id] = a.name;
    for (const s of Object.values(th.scenes)) idToName[s.id] = s.name;
    for (const v of Object.values(doc.variables || {})) if (v && v.id) idToName[v.id] = v.name;
    for (const s of Object.values(th.styles || {})) if (s && s.id && !idToName[s.id]) idToName[s.id] = s.name;
    return idToName;
  }

  let defsCache = null;
  function blockDefs() {
    if (defsCache) return defsCache;
    const out = {};
    const B = Blockly.Blocks;
    for (const type of Object.keys(B)) {
      const captured = [];
      const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
      const fake = new Proxy({}, {
        get: (t, k) => {
          if (k === 'jsonInit') return (j) => captured.push(j);
          if (k === 'type') return type;
          if (k in t) return t[k];
          return noop;
        },
        set: (t, k, v) => { t[k] = v; return true; },
      });
      try { B[type].init && B[type].init.call(fake); } catch (e) {}
      if (captured.length) out[type] = captured[0];
    }
    defsCache = out;
    return out;
  }
  function defShape(def) {
    if (!def) return null;
    const statements = [];
    const values = [];
    for (let i = 0; i < 12; i++) {
      for (const a of def['args' + i] || []) {
        if (a && a.type === 'input_statement') statements.push(a.name);
        else if (a && a.type === 'input_value') values.push(a.name);
      }
    }
    return { next: 'nextStatement' in def, prev: 'previousStatement' in def, output: 'output' in def, statements, values };
  }
  function msg(text) {
    let s = String(text == null ? '' : text);
    for (let i = 0; i < 5 && /%\{BKY_/.test(s); i++) {
      s = s.replace(/%\{BKY_([A-Z0-9_]+)\}/g, (m, k) => (Blockly.Msg && Blockly.Msg[k] != null ? Blockly.Msg[k] : k));
    }
    return s;
  }
  const labelCache = {};
  const dropdownLabels = {};
  function learnDropdowns(b) {
    for (const inp of b.inputList || []) {
      for (const f of inp.fieldRow || inp.field_row || []) {
        if (!f || !f.name || typeof f.get_options !== 'function') continue;
        let opts = [];
        try { opts = f.get_options() || []; } catch (e) { continue; }
        const map = dropdownLabels[b.type + '.' + f.name] || (dropdownLabels[b.type + '.' + f.name] = {});
        for (const o of opts) if (Array.isArray(o) && typeof o[0] === 'string' && typeof o[1] === 'string' && o[0]) map[o[1]] = o[0];
      }
    }
  }
  function learnWorkspaceDropdowns() {
    try {
      const all = ws().get_all_blocks ? ws().get_all_blocks() : [];
      for (const b of all) learnDropdowns(b);
    } catch (e) {}
  }
  function labelParts(type) {
    if (labelCache[type]) return labelCache[type];
    const def = blockDefs()[type];
    const parts = [];
    if (def) {
      for (let i = 0; i < 10; i++) {
        const m = def['message' + i];
        if (m == null) { if (i > 0) break; else continue; }
        const args = def['args' + i] || [];
        const tokens = msg(m).split(/(%\d+)/);
        for (const t of tokens) {
          const mm = t.match(/^%(\d+)$/);
          if (mm) {
            const a = args[Number(mm[1]) - 1];
            if (!a) continue;
            if (a.type === 'input_value') parts.push({ arg: a.name, kind: 'value' });
            else if (a.type === 'input_statement') parts.push({ arg: a.name, kind: 'statement' });
            else if (a.type && a.type.startsWith('field')) {
              let options = null;
              if (Array.isArray(a.options)) {
                options = {};
                for (const o of a.options) if (Array.isArray(o) && typeof o[1] === 'string' && typeof o[0] === 'string') options[o[1]] = msg(o[0]);
              }
              parts.push({ arg: a.name, kind: 'field', options });
            }
          } else if (t.trim()) parts.push({ text: t.trim() });
        }
      }
    }
    labelCache[type] = parts;
    return parts;
  }

  function escXml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function scriptsFromJson(bd, withIds) {
    const blocks = (bd && bd.blocks) || {};
    const conns = (bd && bd.connections) || {};
    const kids = {};
    for (const pid of Object.keys(conns)) {
      for (const cid of Object.keys(conns[pid] || {})) (kids[pid] = kids[pid] || []).push(Object.assign({ id: cid }, conns[pid][cid]));
    }
    const build = (id, depth) => {
      const b = blocks[id];
      if (!b || depth > 400) return '';
      const tag = b.type === 'logic_empty' ? 'empty' : b.is_shadow ? 'shadow' : 'block';
      let s = '<' + tag + ' type="' + escXml(b.type) + '"' + (withIds && tag === 'block' ? ' id="' + escXml(id) + '"' : '') + (b.disabled ? ' disabled="true"' : '') + '>';
      if (typeof b.mutation === 'string' && b.mutation.startsWith('<')) s += b.mutation.replace(/ xmlns="[^"]*"/g, '');
      for (const [k, v] of Object.entries(b.fields || {})) s += '<field name="' + escXml(k) + '">' + escXml(v == null ? '' : v) + '</field>';
      const ch = kids[id] || [];
      for (const k of ch) {
        if (k.type !== 'input') continue;
        const t = k.input_type === 'statement' ? 'statement' : 'value';
        s += '<' + t + ' name="' + escXml(k.input_name) + '">' + build(k.id, depth + 1) + '</' + t + '>';
      }
      const nx = ch.find((k) => k.type === 'next');
      if (nx) s += '<next>' + build(nx.id, depth + 1) + '</next>';
      return s + '</' + tag + '>';
    };
    const isChild = new Set();
    for (const pid of Object.keys(kids)) for (const k of kids[pid]) isChild.add(k.id);
    const tops = Object.values(blocks).filter((b) => b && !isChild.has(b.id) && !b.is_shadow);
    return tops.map((b) => ({ id: b.id, type: b.type, x: Math.round((b.location || [0, 0])[0]), y: Math.round((b.location || [0, 0])[1]), xml: build(b.id, 0) }));
  }

  function parseXml(text) {
    let src = String(text || '').trim();
    src = src.replace(/^```(?:xml)?/i, '').replace(/```$/, '').trim();
    src = '<xml>' + src.replace(/<\?xml[^>]*\?>/gi, '').replace(/<\/?xml\b[^>]*>/gi, '') + '</xml>';
    const parse = (s) => { const d = new DOMParser().parseFromString(s, 'text/xml'); return d.getElementsByTagName('parsererror')[0] ? null : d.documentElement; };
    let root = parse(src);
    if (root) return root;
    const fix = repairXml(src);
    root = fix && fix.changes.length ? parse(fix.xml) : null;
    if (root) { root.__repairs = fix.changes; return root; }
    const err = new DOMParser().parseFromString(src, 'text/xml').getElementsByTagName('parsererror')[0];
    const col = /column (\d+)/.exec(err ? err.textContent : '');
    const at = col ? Number(col[1]) : -1;
    throw new Error('XML 语法错误（标签没有正确配对或有非法字符）' + (at > 0 ? '，出错位置附近：…' + src.slice(Math.max(0, at - 120), at + 40) + '…' : '') + '。每个 <block>/<next>/<statement>/<value> 都要有对应的结束标签，文本里的 < & 要写成 &lt; &amp;');
  }
  function repairXml(src) {
    const changes = [];
    const stack = [];
    let out = '';
    const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([A-Za-z_][\w.-]*)([^>]*?)(\/?)>|[^<]+|</g;
    let m;
    while ((m = re.exec(src))) {
      const tok = m[0];
      if (!m[2]) {
        const t = tok === '<' ? '&lt;' : tok.replace(/&(?![a-zA-Z]+;|#\d+;|#x[0-9a-fA-F]+;)/g, '&amp;');
        if (t !== tok) changes.push('转义了文本里的 < 或 &');
        out += t;
        continue;
      }
      const [, close, name, , self] = m;
      if (self) { out += tok; continue; }
      if (!close) { stack.push(name); out += tok; continue; }
      if (stack[stack.length - 1] === name) { stack.pop(); out += tok; continue; }
      const idx = stack.lastIndexOf(name);
      if (idx < 0) { changes.push('删除了多余的 </' + name + '>'); continue; }
      while (stack.length - 1 > idx) { const t = stack.pop(); out += '</' + t + '>'; changes.push('补上了缺少的 </' + t + '>'); }
      stack.pop();
      out += tok;
    }
    while (stack.length) { const t = stack.pop(); out += '</' + t + '>'; changes.push('补上了结尾缺少的 </' + t + '>'); }
    return { xml: out, changes };
  }
  const TYPE_ALIASES = { repeat: 'repeat_n_times', repeat_times: 'repeat_n_times', forever: 'repeat_forever', repeat_until: 'repeat_forever_until', if: 'controls_if', if_else: 'controls_if', wait_seconds: 'wait', when_flag_clicked: 'start_on_click', whenflagclicked: 'start_on_click', broadcast: 'self_broadcast', when_receive: 'self_listen', move_steps: 'self_go_forward', say: 'self_dialog', hide: 'self_disappear', show: 'self_appear', clone: 'mirror',
    procedures_2_defreturn: 'procedures_2_defnoreturn', procedures_defnoreturn: 'procedures_2_defnoreturn', procedures_defreturn: 'procedures_2_defnoreturn',
    procedures_callnoreturn: 'procedures_2_callnoreturn', procedures_callreturn: 'procedures_2_callreturn', procedures_parameter: 'procedures_2_parameter', procedures_return_value: 'procedures_2_return_value', procedures_2_return: 'procedures_2_return_value' };
  function childEls(el, tag) { return Array.from(el.children).filter((c) => !tag || c.tagName === tag); }
  function directChild(el, tag, name) { return childEls(el, tag).find((c) => c.getAttribute('name') === name); }

  function renderInline(el, names) {
    if (!el) return '_';
    const type = el.getAttribute('type');
    if (el.tagName === 'empty' || type === 'logic_empty') return '⟨空⟩';
    const fields = {};
    for (const f of childEls(el, 'field')) fields[f.getAttribute('name')] = f.textContent;
    if (el.tagName === 'shadow' || type === 'math_number' || type === 'text' || type === 'broadcast_input') {
      const keys = Object.keys(fields);
      if (keys.length === 1) {
        const v = fields[keys[0]];
        if (type === 'text' || type === 'multiline_text') return JSON.stringify(v);
        return names[v] || v;
      }
    }
    return '(' + renderLabel(el, names).text + ')';
  }
  function procLabel(el, names) {
    const type = el.getAttribute('type');
    const field = (e, n) => { const f = directChild(e, 'field', n); return f ? f.textContent : ''; };
    const indexed = (prefix) => childEls(el, 'value').filter((v) => v.getAttribute('name').startsWith(prefix))
      .sort((a, b) => Number(a.getAttribute('name').slice(prefix.length)) - Number(b.getAttribute('name').slice(prefix.length)));
    const first = (v) => childEls(v, 'block')[0] || childEls(v, 'shadow')[0] || childEls(v, 'empty')[0];
    if (type === P_DEF) {
      const ps = indexed('PARAMS').map((v) => { const s = first(v); return s ? field(s, 'param_name') : '?'; });
      return { text: '定义函数 ' + field(el, 'NAME') + '(' + ps.join(', ') + ')', stmts: ['STACK'] };
    }
    if (P_CALLS.has(type)) return { text: '调用函数 ' + field(el, 'NAME') + '(' + indexed('ARG').map((v) => renderInline(first(v), names)).join(', ') + ')', stmts: [] };
    if (type === 'procedures_2_parameter') return { text: '参数 ' + field(el, 'param_name'), stmts: [] };
    if (type === 'procedures_2_return_value') { const v = directChild(el, 'value', 'VALUE'); return { text: '返回 ' + (v ? renderInline(first(v), names) : ''), stmts: [] }; }
    return null;
  }
  function renderLabel(el, names) {
    const type = el.getAttribute('type');
    const pl = /^procedures_2_/.test(type) && procLabel(el, names);
    if (pl) return pl;
    const parts = labelParts(type);
    const used = new Set();
    const fields = {};
    for (const f of childEls(el, 'field')) fields[f.getAttribute('name')] = f.textContent;
    const stmts = [];
    let text = '';
    for (const p of parts) {
      if (p.text) { text += p.text + ' '; continue; }
      used.add(p.arg);
      if (p.kind === 'field') {
        const v = fields[p.arg];
        const learned = dropdownLabels[type + '.' + p.arg];
        if (v != null) text += '[' + (names[v] || (p.options && p.options[v]) || (learned && learned[v]) || v) + '] ';
      } else if (p.kind === 'value') {
        const v = directChild(el, 'value', p.arg);
        const ch = v && (childEls(v, 'block')[0] || childEls(v, 'shadow')[0] || childEls(v, 'empty')[0]);
        text += renderInline(ch, names) + ' ';
      } else if (p.kind === 'statement') {
        stmts.push(p.arg);
      }
    }
    for (const [k, v] of Object.entries(fields)) if (!used.has(k)) text += k + '=[' + (names[v] || v) + '] ';
    for (const v of childEls(el, 'value')) {
      const n = v.getAttribute('name');
      if (used.has(n)) continue;
      const ch = childEls(v, 'block')[0] || childEls(v, 'shadow')[0] || childEls(v, 'empty')[0];
      text += n + '=' + renderInline(ch, names) + ' ';
    }
    for (const s of childEls(el, 'statement')) { const n = s.getAttribute('name'); if (!stmts.includes(n)) stmts.push(n); }
    if (!parts.length) text = type + ' ' + text;
    return { text: text.trim(), stmts };
  }
  function renderStack(el, indent, lines, names, withIds) {
    let cur = el;
    let guard = 0;
    while (cur && guard++ < 2000) {
      const { text, stmts } = renderLabel(cur, names);
      const id = cur.getAttribute('id');
      lines.push(indent + text + '  ‹' + cur.getAttribute('type') + '›' + (withIds && id ? ' #' + id : ''));
      for (const sname of stmts) {
        const st = directChild(cur, 'statement', sname);
        const first = st && childEls(st, 'block')[0];
        if (stmts.length > 1 || (sname !== 'DO' && sname !== 'DO0')) lines.push(indent + '  ┆' + sname + ':');
        if (first) renderStack(first, indent + '    ', lines, names, withIds);
        else lines.push(indent + '    (空)');
      }
      const nx = childEls(cur, 'next')[0];
      cur = nx && childEls(nx, 'block')[0];
    }
  }
  function outlineFromXml(xml, withIds) {
    const root = parseXml(xml);
    const names = nameMaps();
    const lines = [];
    for (const b of childEls(root).filter((c) => c.tagName === 'block')) renderStack(b, '', lines, names, withIds);
    return lines.join('\n');
  }
  function compactXml(xml) {
    return String(xml)
      .replace(/ xmlns="[^"]*"/g, '')
      .replace(/ (visible|inline|constraints|allow_text|editable|deletable|movable|last_next_in_stack|gap)="[^"]*"/g, '')
      .replace(/<next><\/next>/g, '')
      .replace(/>\s+</g, '><')
      .trim();
  }

  function scriptSummary(bd) {
    const scripts = scriptsFromJson(bd, false);
    const count = Object.values((bd && bd.blocks) || {}).filter((b) => !b.is_shadow).length;
    const names = nameMaps();
    const heads = scripts.slice(0, 12).map((s) => {
      try { const el = parseXml(s.xml).firstElementChild; return renderLabel(el, names).text; } catch (e) { return s.type; }
    });
    return { script_count: scripts.length, block_count: count, script_heads: heads };
  }
  function styleNames(ids) { const st = getDoc().theatre.styles || {}; return (ids || []).map((id) => (st[id] ? st[id].name : id)); }

  function overview() {
    const doc = getDoc();
    const th = doc.theatre;
    const ts = state().theatre_state;
    const scenes = (th.scenes_order || Object.keys(th.scenes)).map((sid) => {
      const s = th.scenes[sid];
      if (!s) return null;
      const actors = Object.values(th.actors).filter((a) => a.scene === sid).map((a) => Object.assign({
        id: a.id, name: a.name, x: Math.round(a.x), y: Math.round(a.y), scale: Math.round(a.scale), rotation: Math.round(radToDeg(a.rotation)), rotation_mode: ['all', 'left_right', 'none'][a.rotation_type || 0], visible: a.visible !== false, draggable: !!a.draggable, locked: !!a.lock,
        costumes: styleNames(a.styles), current_costume: styleNames([a.current_style_id])[0],
      }, scriptSummary(a.block_data_json)));
      return Object.assign({ id: s.id, name: s.name, background_visible: s.visible !== false, backgrounds: styleNames(s.styles), current_background: styleNames([s.current_style_id])[0] }, scriptSummary(s.block_data_json), { actors });
    }).filter(Boolean);
    const variables = Object.values(doc.variables || {}).filter((v) => v && v.id).map((v) => ({
      id: v.id, name: v.name, kind: v.type === 'list' ? 'list' : 'variable', scope: v.is_global ? 'global' : 'local', owner: v.is_global ? undefined : (nameMaps()[v.current_entity] || v.current_entity), value: v.value,
    }));
    const broadcasts = {};
    for (const [k, v] of Object.entries(doc.broadcasts || {})) if (k !== 'toJSON' && Array.isArray(v)) broadcasts[(th.scenes[k] && th.scenes[k].name) || k] = v;
    const cur = entityById(ts.current_entity);
    return {
      project_name: doc.project_name,
      stage: Object.assign(stageInfo(), { note: '坐标原点在舞台中心，x 向右为正，y 向上为正' }),
      current_entity: { id: ts.current_entity, name: cur && cur.obj.name, kind: cur && cur.kind },
      current_scene: ts.current_scene,
      running: isRunning(),
      scenes, variables, broadcasts, sounds: listSounds(),
    };
  }

  function workspaceEntityId() {
    try { const d = mod('workspaces').B.current_workspace_data; return d && d.get_entity_id(); } catch (e) { return null; }
  }
  async function selectEntity(ref) {
    const id = resolveEntity(ref);
    const ent = entityById(id);
    if (!ent) throw new Error('找不到实体 ' + ref);
    if (currentEntityId() === id && workspaceEntityId() === id) return id;
    const sceneId = ent.kind === 'scene' ? id : ent.obj.scene;
    store().dispatch(mod('entity').action_select_entity({ current_entity: id, current_scene: sceneId }));
    for (let i = 0; i < 30; i++) {
      await sleep(100);
      if (workspaceEntityId() === id) break;
    }
    if (workspaceEntityId() !== id) {
      try { mod('workspaces').B.select_workspace_by_id(id); } catch (e) { console.warn('[KittenAgent] select_workspace_by_id', e); }
      await sleep(200);
    }
    if (workspaceEntityId() !== id) throw new Error('切换到实体失败: ' + (ent.obj.name || id));
    return id;
  }

  function toolboxNodes() {
    const tb = ws().get_toolbox();
    return tb ? tb.get_children() : [];
  }
  function categories() {
    return toolboxNodes().map((n) => ({ id: n.name_, name: (n.config_ && n.config_.text) || n.name_ }));
  }
  let staticTpl = null;
  function staticTemplates() {
    if (staticTpl) return staticTpl;
    staticTpl = {};
    for (const n of toolboxNodes()) {
      for (const b of n.blocks || []) {
        if (!b || typeof b !== 'object' || !b.outerHTML || b.tagName !== 'block') continue;
        const type = b.getAttribute('type');
        if (!staticTpl[type]) {
          try { staticTpl[type] = parseXml(b.outerHTML).firstElementChild; } catch (e) {}
        }
      }
    }
    return staticTpl;
  }
  const EFFECT_NOTE = '特效数值：亮度 100=原样、0=全黑、大于 100 更亮（“暗一点”用 60~85）；透明度 0=不透明、100=完全看不见；颜色=色相偏移';
  const BLOCK_NOTES = {
    self_set_effect_2: EFFECT_NOTE, self_change_effect_3: EFFECT_NOTE,
    self_point_towards: '0 度朝右、90 度朝上、-90 度朝下、180 度朝左',
    self_rotate: '正数逆时针、负数顺时针（单位：度）',
    self_go_forward: '沿角色当前朝向移动；角度 0 时朝右（x 增大）',
    on_keydown: 'key_event_type=down 时，按住不放会一直重复触发；只想每按一次触发一次，用 up（放开时）',
    set_scale: '大小百分比，100=原始大小',
    self_dialog: '显示对话气泡；朗读出声音要用声音分类的「说」(play_words_audio)',
    self_dialog_wait: '显示对话气泡直到下一次对话；朗读出声音要用「说」(play_words_audio)',
    clone: '「分裂」会在指定坐标生成该角色的克隆体',
    mirror: '克隆体从「当作为克隆体启动时」开始运行',
    self_ask: '用户输入的内容用「获得 答复」get_answer 读取',
    ask_and_choose: '用户选中的选项用「获得选择 内容」get_choice_or_index 读取',
    voice_recognition: '这是语句积木，不能放进条件里；识别出的文字用「识别结果」get_voice_answer 读取',
    self_ask_listen: '识别出的文字用「识别结果」get_voice_answer 读取',
  };
  const catalogCache = {};
  function catalogSignature() {
    const doc = getDoc();
    return Object.keys(doc.theatre.actors).length + ':' + Object.keys(doc.theatre.scenes).length + ':' + Object.keys(doc.variables || {}).length;
  }
  const CATEGORY_ALIASES = { motion: 'actions', move: 'actions', '运动': 'actions', looks: 'appearance', look: 'appearance', sounds: 'sound', 'music': 'sound', event: 'events', controls: 'control', sense: 'sensing', operator: 'operators', math: 'operators', data: 'variable', variables: 'variable', lists: 'list', function: 'procedure', functions: 'procedure', procedures: 'procedure', myblocks: 'procedure', '自定义积木': 'procedure' };
  async function catalog(categoryRef) {
    const nodes = toolboxNodes();
    const ref = String(categoryRef || '').trim();
    const alias = CATEGORY_ALIASES[ref.toLowerCase()] || CATEGORY_ALIASES[ref];
    const node = nodes.find((n) => n.name_ === ref || (n.config_ && n.config_.text === ref)) || (alias && nodes.find((n) => n.name_ === alias));
    if (!node) throw new Error('没有这个积木分类: ' + categoryRef + '。可用分类: ' + categories().map((c) => c.id + '(' + c.name + ')').join(', '));
    const ent = entityById(currentEntityId());
    const key = (ent ? ent.kind : '?') + ':' + node.name_ + ':' + catalogSignature();
    if (catalogCache[key]) return catalogCache[key];
    const tb = ws().get_toolbox();
    const fl = ws().get_flyout();
    const prev = tb.get_selected && tb.get_selected();
    const flyoutWasVisible = fl.is_visible();
    const expected = new Set();
    for (const b of node.blocks || []) if (b && b.getAttribute && b.tagName === 'block') expected.add(b.getAttribute('type'));
    const sig = (bs) => bs.map((b) => b.type).join(',');
    const before = sig(fl.get_workspace().get_top_blocks(true));
    tb.set_selected_item(node);
    let blocks = [];
    let last = null;
    for (let i = 0; i < 40; i++) {
      await sleep(80);
      blocks = fl.get_workspace().get_top_blocks(true);
      const s = sig(blocks);
      const matches = expected.size ? blocks.some((b) => expected.has(b.type)) : s !== before || i > 6;
      if (blocks.length && matches && s === last) break;
      last = s;
    }
    const items = [];
    for (const b of blocks) {
      try {
        learnDropdowns(b);
        const dropdowns = {};
        for (const inp of b.inputList || []) {
          for (const f of inp.fieldRow || inp.field_row || []) {
            if (f && typeof f.get_options === 'function') {
              let opts = [];
              try { opts = f.get_options() || []; } catch (e) { opts = []; }
              opts = opts.filter((o) => Array.isArray(o) && o.length >= 2 && typeof o[1] === 'string').map((o) => [typeof o[0] === 'string' ? o[0] : (o[0] && o[0].alt) || '', o[1]]);
              if (opts.length) dropdowns[f.name] = opts.slice(0, 40);
            }
          }
        }
        items.push({ type: b.type, text: b.to_string ? b.to_string() : b.type, xml: compactXml(ws().xml.dom_to_text(ws().xml.block_to_dom(b))).replace(/ id="[^"]*"/g, ''), dropdowns, note: BLOCK_NOTES[b.type] || '' });
      } catch (e) {}
    }
    try {
      if (prev && prev !== node) tb.set_selected_item(prev);
      else if (!prev || !flyoutWasVisible) { tb.clear_selection(); if (fl.is_visible()) fl.hide(); }
    } catch (e) {}
    const res = { category: node.name_, name: (node.config_ && node.config_.text) || node.name_, entity_kind: ent && ent.kind, blocks: items };
    catalogCache[key] = res;
    return res;
  }
  function formatCatalog(cat) {
    const lines = ['## 分类 ' + cat.name + ' (' + cat.category + ')，适用于' + (cat.entity_kind === 'scene' ? '背景/场景' : '角色')];
    for (const b of cat.blocks) {
      lines.push('- ' + b.text + '  ‹' + b.type + '›');
      lines.push('  ' + b.xml);
      for (const [f, opts] of Object.entries(b.dropdowns)) {
        if (opts.length > 1) lines.push('  下拉 ' + f + ': ' + opts.map((o) => (o[0] && o[0] !== o[1] ? o[0] + '=' + o[1] : o[1])).join(' | '));
      }
      if (b.note) lines.push('  说明: ' + b.note);
    }
    if (cat.category === 'procedure') lines.push('', PROC_GUIDE);
    return lines.join('\n');
  }
  const SEARCH_SYNONYMS = [
    [/回答|答案|输入|作答/, ['答复', 'answer']],
    [/朗读|念|读出/, ['说', '朗读']],
    [/克隆|复制/, ['克隆', '分裂']],
    [/场景|关卡|切换背景/, ['屏幕']],
    [/计时|秒表/, ['计时器']],
    [/音效|音乐|声音|播放/, ['播放', '声音']],
    [/消息/, ['广播']],
    [/选项|选择题/, ['选择']],
    [/隐藏|显示/, ['隐藏', '显示']],
    [/坐标|位置/, ['坐标', '移到']],
    [/边缘|边界/, ['边缘']],
  ];
  async function searchBlocks(keyword) {
    const kw = String(keyword || '').toLowerCase().trim();
    const terms = [kw];
    for (const [re, add] of SEARCH_SYNONYMS) if (re.test(kw)) terms.push(...add.map((x) => x.toLowerCase()));
    const out = [];
    for (const c of categories()) {
      if (['procedure'].includes(c.id)) continue;
      let cat;
      try { cat = await catalog(c.id); } catch (e) { continue; }
      for (const b of cat.blocks) {
        const hay = (b.text + ' ' + b.type).toLowerCase();
        if (terms.some((t) => t && hay.includes(t))) out.push(Object.assign({ category: c.id }, b));
      }
    }
    return out;
  }

  function readScripts(ref) {
    const id = resolveEntity(ref);
    const ent = entityById(id);
    const bd = ent.obj.block_data_json;
    const scripts = scriptsFromJson(bd, true);
    learnWorkspaceDropdowns();
    return {
      entity: { id, name: ent.obj.name, kind: ent.kind },
      scripts: scripts.map((s) => ({ block_id: s.id, x: s.x, y: s.y, outline: outlineFromXml(s.xml, true), xml: compactXml(s.xml) })),
    };
  }

  const VALID_TAGS = new Set(['xml', 'block', 'shadow', 'empty', 'value', 'statement', 'next', 'field', 'mutation', 'comment', 'data', 'arg', 'procedures_2_parameter_shadow']);
  const NAME_MAPPABLE_SKIP = new Set(['NUM', 'TEXT', 'MESSAGE', 'BOOL', 'COLOUR', 'COLOR', 'NAME', 'param_name', 'param_default_value']);

  const P_DEF = 'procedures_2_defnoreturn';
  const P_CALLS = new Set(['procedures_2_callnoreturn', 'procedures_2_callreturn']);
  const P_KEEP_ID = new Set([P_DEF, ...P_CALLS]);
  const PROC_GUIDE = [
    '## 函数（自定义积木）写法',
    '定义（单独一段顶层脚本，参数写在 <mutation> 的 <arg> 里）：',
    '<block type="procedures_2_defnoreturn"><field name="NAME">画正方形</field><mutation><arg name="边长"/></mutation><statement name="STACK">…函数体…</statement></block>',
    '函数体里取参数值：<block type="procedures_2_parameter"><field name="param_name">边长</field></block>',
    '需要返回值时，在函数体里用：<block type="procedures_2_return_value"><value name="VALUE">…</value></block>',
    '调用（语句）：<block type="procedures_2_callnoreturn"><field name="NAME">画正方形</field><value name="边长"><shadow type="math_number"><field name="NUM">50</field></shadow></value></block>',
    '调用并取返回值（数值积木，放进 <value>）：<block type="procedures_2_callreturn"><field name="NAME">求和</field><value name="a">…</value><value name="b">…</value></block>',
    '函数是全局的，任何角色都能调用；定义和调用可以放在同一次 add_scripts 里。用 list_functions 查看已有函数。',
  ].join('\n');
  function newBlockId() {
    const cs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let s = '';
    for (let i = 0; i < 20; i++) s += cs[Math.floor(Math.random() * cs.length)];
    return s;
  }
  function listFunctions() {
    const doc = getDoc();
    const out = [];
    for (const [kind, map] of [['actor', doc.theatre.actors], ['scene', doc.theatre.scenes]]) {
      for (const e of Object.values(map || {})) {
        const blocks = (e.block_data_json && e.block_data_json.blocks) || {};
        for (const [id, b] of Object.entries(blocks)) {
          if (!b || b.type !== P_DEF) continue;
          const params = Object.keys(b.shadows || {}).filter((k) => /^PARAMS\d+$/.test(k)).sort((x, y) => Number(x.slice(6)) - Number(y.slice(6)))
            .map((k) => { const m = /name="param_name">([^<]*)</.exec(b.shadows[k] || ''); return m ? m[1] : ''; });
          let returns = false;
          const walk = (bid, d) => {
            if (!bid || d > 2000 || returns) return;
            for (const c of Object.values(blocks)) if (c && c.parent_id === bid) { if (c.type === 'procedures_2_return_value') returns = true; walk(c.id, d + 1); }
          };
          walk(id, 0);
          out.push({ name: (b.fields || {}).NAME, def_id: id, params, returns, entity: e.name, entity_kind: kind });
        }
      }
    }
    return out;
  }
  function normalizeProcedures(root, errors, warnings) {
    const docx = root.ownerDocument;
    const mk = (tag, attrs, text) => { const e = docx.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
    const known = {};
    for (const f of listFunctions()) if (f.name) known[f.name] = f.params;
    const els = Array.from(root.querySelectorAll('block, shadow'));
    for (const el of els) {
      if (el.getAttribute('type') !== P_DEF) continue;
      let nameF = directChild(el, 'field', 'NAME');
      if (!nameF) { nameF = mk('field', { name: 'NAME' }, '函数'); el.insertBefore(nameF, el.firstChild); }
      const name = nameF.textContent.trim();
      let mut = childEls(el, 'mutation')[0];
      const params = [];
      if (mut) for (const a of childEls(mut, 'arg')) params.push(a.getAttribute('name') || '');
      for (const v of childEls(el, 'value')) {
        const vn = v.getAttribute('name');
        const sp = Array.from(v.getElementsByTagName('*')).find((x) => x.getAttribute('type') === 'procedures_2_stable_parameter');
        const pf = sp && Array.from(sp.children).find((c) => c.getAttribute('name') === 'param_name');
        if (/^PARAMS\d+$/.test(vn) && pf) params[Number(vn.slice(6))] = pf.textContent;
        el.removeChild(v);
      }
      const clean = params.map((p, i) => (/^PARAMS\d+$/.test(p) ? '' : p) || '参数' + (i + 1));
      if (mut) el.removeChild(mut);
      mut = mk('mutation');
      clean.forEach((_, i) => mut.appendChild(mk('arg', { name: 'PARAMS' + i })));
      el.insertBefore(mut, el.firstChild);
      let after = nameF;
      clean.forEach((p, i) => {
        const v = mk('value', { name: 'PARAMS' + i });
        const sh = mk('shadow', { type: 'procedures_2_stable_parameter' });
        sh.appendChild(mk('field', { name: 'param_name' }, p));
        sh.appendChild(mk('field', { name: 'param_default_value' }, ''));
        v.appendChild(sh);
        el.insertBefore(v, after.nextSibling);
        after = v;
      });
      const sts = childEls(el, 'statement');
      if (sts.length === 1 && sts[0].getAttribute('name') !== 'STACK') sts[0].setAttribute('name', 'STACK');
      const nx = childEls(el, 'next')[0];
      if (nx && !sts.length) { const st = mk('statement', { name: 'STACK' }); while (nx.firstChild) st.appendChild(nx.firstChild); el.replaceChild(st, nx); }
      if (el.parentNode !== root) errors.push('函数定义 ‹' + P_DEF + '›「' + name + '」必须是单独的一段顶层脚本，不能放在其它积木里');
      if (known[name] && !root.__replacing) warnings.push('已经有名为「' + name + '」的函数，新定义会被自动改名；要修改原函数请用 replace_script 替换它的定义块');
      known[name] = clean;
    }
    for (const el of els) {
      const type = el.getAttribute('type');
      if (type === 'procedures_2_parameter') {
        const f = directChild(el, 'field', 'param_name') || directChild(el, 'field', 'NAME') || directChild(el, 'field', 'name');
        if (f && f.getAttribute('name') !== 'param_name') f.setAttribute('name', 'param_name');
        if (!f) errors.push('‹procedures_2_parameter› 需要 <field name="param_name">参数名</field>');
        continue;
      }
      if (type === 'procedures_2_return_value' && !childEls(el, 'mutation').length) el.insertBefore(mk('mutation', { items: directChild(el, 'value', 'VALUE') ? '1' : '0' }), el.firstChild);
      if (!P_CALLS.has(type)) continue;
      const mutOld = childEls(el, 'mutation')[0];
      let nameF = directChild(el, 'field', 'NAME');
      const name = ((nameF && nameF.textContent) || (mutOld && mutOld.getAttribute('name')) || '').trim();
      if (!name) { errors.push('调用函数的 ‹' + type + '› 需要 <field name="NAME">函数名</field>'); continue; }
      const params = known[name];
      if (!params) {
        errors.push('函数「' + name + '」还没有定义' + (Object.keys(known).length ? '（已有函数：' + Object.keys(known).join('、') + '）' : '') + '，先添加 ‹' + P_DEF + '› 定义块');
        continue;
      }
      if (!nameF) { nameF = mk('field', { name: 'NAME' }, name); el.appendChild(nameF); }
      if (mutOld) el.removeChild(mutOld);
      const mut = mk('mutation', { name });
      params.forEach((p) => mut.appendChild(mk('procedures_2_parameter_shadow', { name: p, value: '0' })));
      el.insertBefore(mut, el.firstChild);
      const vals = childEls(el, 'value');
      vals.forEach((v, i) => {
        const vn = v.getAttribute('name');
        let idx = params.indexOf(vn);
        if (idx < 0 && /^ARG\d+$/.test(vn)) idx = Number(vn.slice(3));
        if (idx < 0 && vals.length <= params.length && !params.includes(vn)) idx = i;
        if (idx < 0 || idx >= params.length) { errors.push('函数「' + name + '」没有参数 "' + vn + '"，参数有：' + (params.join('、') || '无')); return; }
        v.setAttribute('name', 'ARG' + idx);
        if (!childEls(v).some((c) => c.tagName === 'shadow')) v.insertBefore(mk('shadow', { type: 'math_number' }), v.firstChild).appendChild(mk('field', { name: 'NUM' }, '0'));
      });
      params.forEach((p, i) => {
        if (childEls(el, 'value').some((v) => v.getAttribute('name') === 'ARG' + i)) return;
        const v = mk('value', { name: 'ARG' + i });
        v.appendChild(mk('shadow', { type: 'math_number' })).appendChild(mk('field', { name: 'NUM' }, '0'));
        el.appendChild(v);
      });
    }
    for (const el of els) if (P_KEEP_ID.has(el.getAttribute('type'))) el.setAttribute('id', newBlockId());
  }

  function styleRef(target, v) {
    const st = getDoc().theatre.styles || {};
    const own = (target && target.obj.styles) || [];
    return own.find((s) => st[s] && st[s].name === v) || Object.keys(st).find((s) => st[s] && st[s].name === v) ||
      (/^\d+$/.test(v) && Number(v) >= 1 ? own[Number(v) - 1] : null) || null;
  }

  function prepareXml(xmlText, ref, opts) {
    const root = parseXml(xmlText);
    root.__replacing = !!(opts && opts.replacing);
    const defs = Blockly.Blocks;
    const tpls = staticTemplates();
    const errors = [];
    const warnings = [];
    const doc = getDoc();
    let target = null;
    try { target = entityById(resolveEntity(ref)); } catch (e) { target = null; }
    const nameToId = {};
    for (const a of Object.values(doc.theatre.actors)) nameToId[a.name] = nameToId[a.name] || a.id;
    for (const s of Object.values(doc.theatre.scenes)) nameToId[s.name] = nameToId[s.name] || s.id;
    for (const v of Object.values(doc.variables || {})) if (v && v.id) nameToId[v.name] = nameToId[v.name] || v.id;
    const idSet = new Set(Object.keys(nameMaps()));
    if (root.__repairs) warnings.push('XML 标签没配对，已自动修正（' + [...new Set(root.__repairs)].slice(0, 4).join('、') + '），请核对返回的大纲是否符合预期');
    for (const el of Array.from(root.querySelectorAll('block, shadow'))) {
      const type = el.getAttribute('type');
      if (type && !defs[type] && TYPE_ALIASES[type] && defs[TYPE_ALIASES[type]]) {
        warnings.push('积木类型 "' + type + '" 不存在，已按 "' + TYPE_ALIASES[type] + '" 处理');
        el.setAttribute('type', TYPE_ALIASES[type]);
      }
      el.removeAttribute('id');
    }
    normalizeProcedures(root, errors, warnings);
    for (const el of Array.from(root.querySelectorAll('block[type="controls_if"]'))) {
      for (const c of childEls(el)) {
        const n = c.getAttribute('name');
        if (c.tagName === 'statement' && /^(DO|THEN|SUBSTACK)$/.test(n) && !directChild(el, 'statement', 'DO0')) c.setAttribute('name', 'DO0');
        else if (c.tagName === 'statement' && /^(ELSE_DO|SUBSTACK2)$/.test(n)) c.setAttribute('name', 'ELSE');
        else if (c.tagName === 'value' && /^(IF|CONDITION)$/.test(n) && !directChild(el, 'value', 'IF0')) c.setAttribute('name', 'IF0');
      }
      if (childEls(el, 'mutation').length) continue;
      const names = childEls(el).filter((c) => c.tagName === 'value' || c.tagName === 'statement').map((c) => c.getAttribute('name'));
      const elseif = Math.max(0, ...names.map((n) => (/^(?:IF|DO)(\d+)$/.exec(n) || [0, 0])[1]).map(Number));
      const hasElse = names.includes('ELSE');
      if (!elseif && !hasElse) continue;
      const m = root.ownerDocument.createElement('mutation');
      if (elseif) m.setAttribute('elseif', String(elseif));
      if (hasElse) m.setAttribute('else', '1');
      el.insertBefore(m, el.firstChild);
    }
    const all = Array.from(root.getElementsByTagName('*'));
    for (const el of all) {
      if (!VALID_TAGS.has(el.tagName)) errors.push('不支持的标签 <' + el.tagName + '>');
      if (el.tagName === 'block' || el.tagName === 'shadow') {
        const type = el.getAttribute('type');
        if (!type) errors.push('<' + el.tagName + '> 缺少 type');
        else if (!defs[type]) errors.push('未知积木类型 "' + type + '"');
      }
      if (el.tagName === 'field') {
        const n = el.getAttribute('name');
        const v = el.textContent;
        if (n === 'style_id' && v && v !== '?' && !(doc.theatre.styles || {})[v]) {
          const sid = styleRef(target, v);
          if (sid) { el.textContent = sid; warnings.push('造型 "' + v + '" 已自动换成对应的 id'); }
          else errors.push('找不到造型「' + v + '」' + (target ? '，' + target.obj.name + ' 的造型有：' + styleNames(target.obj.styles).join('、') : ''));
        } else if (n === 'sound_id' && v && v !== 'all' && v !== '?' && !(doc.audio || {})[v]) {
          const au = Object.values(doc.audio || {}).find((x) => x && x.name === v);
          if (au) { el.textContent = au.id; warnings.push('声音 "' + v + '" 已自动换成对应的 id'); } else errors.push('找不到声音「' + v + '」，先用 create_sound 创建');
        } else if (!NAME_MAPPABLE_SKIP.has(n) && v && !idSet.has(v) && nameToId[v]) {
          el.textContent = nameToId[v];
          warnings.push('字段 ' + n + ' 的值 "' + v + '" 已自动换成对应的 id');
        }
      }
    }
    if (errors.length) throw new Error([...new Set(errors)].join('；') + '。请用 get_block_catalog / search_blocks 查询正确的积木。');
    // A <next> placed directly in a <statement>/<next> (instead of inside the previous block) continues that sequence.
    for (const nx of Array.from(root.querySelectorAll('statement > next, next > next'))) {
      while (nx.firstChild) nx.parentNode.insertBefore(nx.firstChild, nx);
      nx.parentNode.removeChild(nx);
    }
    // Sibling blocks inside <statement>/<next> are a sequence: chain them with <next>.
    for (const holder of Array.from(root.querySelectorAll('statement, next'))) {
      const bl = childEls(holder, 'block');
      if (bl.length < 2) continue;
      let prev = bl[0];
      for (let i = 1; i < bl.length; i++) {
        let tail = prev;
        for (let g = 0; g < 1000; g++) {
          const nx = childEls(tail, 'next')[0];
          const nb = nx && childEls(nx, 'block')[0];
          if (!nb) break;
          tail = nb;
        }
        let nx = childEls(tail, 'next')[0];
        if (!nx) { nx = root.ownerDocument.createElement('next'); tail.appendChild(nx); }
        nx.appendChild(bl[i]);
        prev = bl[i];
      }
      warnings.push('<' + holder.tagName + '> 中并列的多个积木已自动用 <next> 串联');
    }
    // Most Kitten hat blocks have no next connection; their body goes in statement DO.
    const bdefs = blockDefs();
    const renameTo = (el, name) => {
      const st = root.ownerDocument.createElement('statement');
      st.setAttribute('name', name);
      while (el.firstChild) st.appendChild(el.firstChild);
      el.parentNode.replaceChild(st, el);
    };
    for (const el of Array.from(root.querySelectorAll('block, shadow'))) {
      const type = el.getAttribute('type');
      const sh = defShape(bdefs[type]);
      if (!sh) continue;
      const nx = childEls(el, 'next')[0];
      if (nx && !sh.next) {
        const free = sh.statements.filter((n) => !directChild(el, 'statement', n));
        if (sh.statements.length === 1 && free.length === 1) {
          renameTo(nx, free[0]);
          warnings.push('‹' + type + '› 下方没有连接口，<next> 已改为 <statement name="' + free[0] + '">');
        } else {
          errors.push('‹' + type + '› 下方不能接 <next>' + (sh.statements.length ? '，请放进 <statement name="' + sh.statements.join('/') + '">' : ''));
        }
      }
      if (childEls(el, 'mutation').length) continue;
      for (const st of childEls(el, 'statement')) {
        const n = st.getAttribute('name');
        if (sh.statements.includes(n)) continue;
        if (!sh.statements.length && sh.next && !childEls(el, 'next').length) {
          const nx2 = root.ownerDocument.createElement('next');
          while (st.firstChild) nx2.appendChild(st.firstChild);
          el.replaceChild(nx2, st);
          warnings.push('‹' + type + '› 没有语句输入，<statement name="' + n + '"> 已改为 <next>');
          continue;
        }
        const free = sh.statements.filter((s) => !directChild(el, 'statement', s));
        if (sh.statements.length === 1 && free.length === 1) {
          st.setAttribute('name', free[0]);
          warnings.push('‹' + type + '› 的 <statement name="' + n + '"> 已改为 "' + free[0] + '"');
        } else {
          errors.push('‹' + type + '› 没有语句输入 "' + n + '"' + (sh.statements.length ? '，可用: ' + sh.statements.join(', ') : ''));
        }
      }
    }
    if (errors.length) throw new Error([...new Set(errors)].join('；'));
    // Fill missing inputs/fields from toolbox templates so blocks get their default shadows.
    for (const el of Array.from(root.getElementsByTagName('block'))) {
      const tpl = tpls[el.getAttribute('type')];
      if (!tpl || P_KEEP_ID.has(el.getAttribute('type'))) continue;
      for (const tc of childEls(tpl)) {
        if (tc.tagName === 'value') {
          const name = tc.getAttribute('name');
          const mine = directChild(el, 'value', name);
          const tplShadow = childEls(tc).find((c) => c.tagName === 'shadow' || c.tagName === 'empty');
          if (!mine) {
            el.insertBefore(tc.cloneNode(true), el.firstChild && el.firstChild.tagName === 'mutation' ? el.firstChild.nextSibling : el.firstChild);
          } else if (tplShadow && !childEls(mine).some((c) => c.tagName === 'shadow' || c.tagName === 'empty')) {
            mine.insertBefore(tplShadow.cloneNode(true), mine.firstChild);
          }
        } else if (tc.tagName === 'field') {
          if (!directChild(el, 'field', tc.getAttribute('name'))) el.insertBefore(tc.cloneNode(true), el.firstChild);
        }
      }
    }
    const tops = childEls(root).filter((c) => c.tagName === 'block').sort((a, b) => (b.getAttribute('type') === P_DEF) - (a.getAttribute('type') === P_DEF));
    if (!tops.length) throw new Error('XML 中没有 <block>');
    return { tops, warnings };
  }

  function lostBlocks(tops, createdXml) {
    const suspicious = (el) => {
      const holder = el.parentElement;
      const parent = holder && holder.parentElement;
      const psh = parent && parent.getAttribute && defShape(blockDefs()[parent.getAttribute('type')]);
      const csh = defShape(blockDefs()[el.getAttribute('type')]);
      if (!holder || !psh || !csh) return false;
      if (holder.tagName === 'value') return !csh.output || (!childEls(parent, 'mutation').length && !psh.values.includes(holder.getAttribute('name')));
      if (holder.tagName === 'next') return csh.output || !psh.next;
      if (holder.tagName === 'statement') return csh.output || (!childEls(parent, 'mutation').length && !psh.statements.includes(holder.getAttribute('name')));
      return false;
    };
    const want = {};
    const where = {};
    for (const top of tops) {
      for (const el of [top, ...top.getElementsByTagName('block')]) {
        const t = el.getAttribute('type');
        want[t] = (want[t] || 0) + 1;
        if (!where[t] || (!suspicious(where[t]) && suspicious(el))) where[t] = el;
      }
    }
    const got = {};
    for (const x of createdXml) {
      const d = parseXml(x);
      for (const el of d.getElementsByTagName('block')) { const t = el.getAttribute('type'); got[t] = (got[t] || 0) + 1; }
    }
    const out = [];
    for (const [t, n] of Object.entries(want)) {
      if ((got[t] || 0) >= n) continue;
      const el = where[t];
      const holder = el.parentElement;
      const parent = holder && holder.parentElement;
      const pType = parent && parent.getAttribute && parent.getAttribute('type');
      const sh = pType && defShape(blockDefs()[pType]);
      let line = '- ‹' + t + '› 丢失 ' + (n - (got[t] || 0)) + ' 个';
      if (holder && pType) {
        line += '：它放在 ‹' + pType + '› 的 <' + holder.tagName + (holder.getAttribute('name') ? ' name="' + holder.getAttribute('name') + '"' : '') + '> 里';
        if (sh) line += '；‹' + pType + '› ' + (sh.next ? '可以' : '不能') + '接 <next>，语句输入: ' + (sh.statements.join(', ') || '无') + '，值输入: ' + (sh.values.join(', ') || '无');
        const csh = defShape(blockDefs()[t]);
        if (csh && holder.tagName === 'value' && !csh.output) line += '；‹' + t + '› 不是数值/布尔积木，不能放进 <value>';
        if (csh && holder.tagName !== 'value' && csh.output) line += '；‹' + t + '› 是数值/布尔积木，只能放进 <value>';
      }
      out.push(line);
    }
    return out;
  }

  function topBlocks() { return ws().get_top_blocks(); }
  function nextFreePosition() {
    let maxY = 0;
    let any = false;
    for (const b of topBlocks()) {
      try {
        const xy = b.get_relative_to_surface_xy();
        const hw = b.get_height_width();
        maxY = Math.max(maxY, xy[1] + hw.height);
        any = true;
      } catch (e) {}
    }
    return { x: 40, y: any ? Math.round(maxY + 60) : 40 };
  }
  function inGroup(fn) {
    const w = ws();
    w.events.set_group(true);
    try { return fn(); } finally { w.events.set_group(false); }
  }

  async function addScripts(ref, xmlText, pos, opts) {
    const id = await selectEntity(ref);
    const exts = await ensureExtensionsForXml(xmlText);
    const { tops, warnings } = prepareXml(xmlText, id, opts);
    if (exts.length) warnings.unshift('已自动添加扩展「' + exts.join('」「') + '」');
    await ensureBroadcastsFromXml(xmlText);
    const before = new Set(topBlocks().map((b) => b.id));
    let p = pos && pos.x != null && pos.y != null ? { x: Number(pos.x), y: Number(pos.y) } : null;
    inGroup(() => {
      for (const el of tops) {
        const at = p || (el.getAttribute('x') && el.getAttribute('y') ? { x: Number(el.getAttribute('x')), y: Number(el.getAttribute('y')) } : nextFreePosition());
        el.setAttribute('x', String(Math.round(at.x)));
        el.setAttribute('y', String(Math.round(at.y)));
        const dom = ws().xml.text_to_dom(new XMLSerializer().serializeToString(el).replace(/ xmlns="[^"]*"/g, ''));
        ws().paste(dom, { x: at.x, y: at.y });
        p = null;
      }
    });
    await sleep(150);
    const created = topBlocks().filter((b) => !before.has(b.id));
    if (!created.length) throw new Error('粘贴失败：没有生成任何积木（可能结构不合法）');
    const createdXml = created.map((b) => ws().xml.dom_to_text(ws().xml.block_to_dom(b)));
    const lost = lostBlocks(tops, createdXml);
    if (lost.length) {
      inGroup(() => created.forEach((b) => b.dispose(false)));
      throw new Error('有积木没能接上，已撤销本次添加：\n' + lost.join('\n') + '\n请按 get_block_catalog / search_blocks 给出的输入名重写。');
    }
    created.forEach((b) => (b.get_descendants ? b.get_descendants() : [b]).forEach(learnDropdowns));
    const names = nameMaps();
    const result = created.map((b, i) => {
      const xml = createdXml[i];
      const lines = [];
      try { renderStack(parseXml(xml).firstElementChild, '', lines, names, true); } catch (e) {}
      return { block_id: b.id, outline: lines.join('\n') };
    });
    return { entity_id: id, created: result, warnings };
  }

  function getBlock(blockId) {
    const b = ws().get_block_by_id(blockId);
    if (!b) throw new Error('当前工作区找不到积木 #' + blockId + '（确认 entity_id 是否正确）');
    return b;
  }

  async function replaceScript(ref, blockId, xmlText) {
    await selectEntity(ref);
    const b = getBlock(blockId);
    const root = b.get_root_block ? b.get_root_block() : b;
    const xy = root.get_relative_to_surface_xy();
    if (root.type === P_DEF) {
      const oldXml = ws().xml.dom_to_text(ws().xml.block_to_dom(root));
      inGroup(() => root.dispose(false));
      await sleep(80);
      try {
        return await addScripts(ref, xmlText, { x: xy[0], y: xy[1] }, { replacing: true });
      } catch (e) {
        inGroup(() => ws().paste(ws().xml.text_to_dom(oldXml), { x: xy[0], y: xy[1] }));
        throw e;
      }
    }
    const res = await addScripts(ref, xmlText, { x: xy[0], y: xy[1] });
    inGroup(() => root.dispose(false));
    await sleep(80);
    return res;
  }

  async function deleteBlocks(ref, ids, mode) {
    await selectEntity(ref);
    const done = [];
    const missing = [];
    inGroup(() => {
      for (const bid of ids) {
        const b = ws().get_block_by_id(bid);
        if (!b) { missing.push(bid); continue; }
        if (mode === 'single') b.dispose(true);
        else if (mode === 'script') (b.get_root_block ? b.get_root_block() : b).dispose(false);
        else b.dispose(false);
        done.push(bid);
      }
    });
    await sleep(80);
    return { deleted: done, missing };
  }

  async function setField(ref, blockId, field, value) {
    await selectEntity(ref);
    const b = getBlock(blockId);
    const map = {};
    const doc = getDoc();
    for (const v of Object.values(doc.variables || {})) if (v && v.id) map[v.name] = v.id;
    for (const a of Object.values(doc.theatre.actors)) map[a.name] = map[a.name] || a.id;
    let val = String(value);
    let target = b;
    let fname = field;
    let f = b.get_field(field);
    if (!f && typeof b.get_input_target_block === 'function') {
      const child = b.get_input_target_block(field);
      const names = [];
      for (const inp of (child && child.inputList) || []) for (const cf of inp.fieldRow || []) if (cf && cf.name) names.push(cf.name);
      if (child && names.length === 1) { target = child; fname = names[0]; f = child.get_field(fname); }
      else if (child) throw new Error('输入 ' + field + ' 里放的是积木 ' + child.type + '（#' + child.id + '），请直接修改那个积木的字段：' + names.join(', '));
    }
    if (!f) {
      const have = [];
      for (const inp of b.inputList || []) {
        if (inp.name && inp.type !== 5) have.push(inp.name + (inp.connection ? '(输入)' : ''));
        for (const cf of inp.fieldRow || []) if (cf && cf.name) have.push(cf.name + '(字段)');
      }
      throw new Error('积木 ' + b.type + '（#' + b.id + '）没有字段或输入 ' + field + (have.length ? '，它有：' + [...new Set(have)].join('、') : '') + '。若要改的是它里面嵌套的积木，请对那个积木的 id 调用');
    }
    if (fname === 'style_id' && !(doc.theatre.styles || {})[val]) {
      let ent = null;
      try { ent = entityById(resolveEntity(ref)); } catch (e) { ent = null; }
      const sid = styleRef(ent, val);
      if (!sid) throw new Error('找不到造型「' + value + '」' + (ent ? '，' + ent.obj.name + ' 的造型有：' + styleNames(ent.obj.styles).join('、') : ''));
      val = sid;
    } else if (fname === 'sound_id' && val !== 'all' && !(doc.audio || {})[val]) {
      const au = Object.values(doc.audio || {}).find((x) => x && x.name === val);
      if (!au) throw new Error('找不到声音「' + value + '」，先用 create_sound 创建');
      val = au.id;
    }
    if (typeof f.get_options === 'function') {
      let opts = [];
      try { opts = f.get_options() || []; } catch (e) { opts = []; }
      const vals = opts.map((o) => o[1]);
      if (vals.length && !vals.includes(val)) {
        const byLabel = opts.find((o) => o[0] === val);
        if (byLabel) val = byLabel[1];
        else if (map[val] && vals.includes(map[val])) val = map[val];
        else throw new Error('字段 ' + field + ' 不接受 "' + value + '"，可选值: ' + opts.map((o) => o[0] + '=' + o[1]).join(' | '));
      }
    }
    inGroup(() => target.set_field_value(val, fname));
    return { block_id: target.id, field: fname, value: val };
  }

  async function moveScript(ref, blockId, x, y) {
    await selectEntity(ref);
    const b = getBlock(blockId);
    const root = b.get_root_block ? b.get_root_block() : b;
    const xy = root.get_relative_to_surface_xy();
    const delta = new Float32Array([Number(x) - xy[0], Number(y) - xy[1]]);
    inGroup(() => root.move_by(delta));
    return { block_id: root.id, x, y };
  }

  async function cleanUp(ref) {
    await selectEntity(ref);
    inGroup(() => ws().clean_up());
    return { ok: true };
  }

  function findVariable(ref) {
    const vars = Object.values(getDoc().variables || {}).filter((v) => v && v.id);
    const hit = vars.find((v) => v.id === ref) || vars.find((v) => v.name === ref);
    if (hit) return hit;
    const short = String(ref == null ? '' : ref).replace(/^#/, '');
    if (!/^[0-9a-f-]{6,}$/i.test(short)) return undefined;
    const pre = vars.filter((v) => v.id.startsWith(short));
    return pre.length === 1 ? pre[0] : undefined;
  }
  function createVariable({ name, kind, scope, entity_id, value, visible }) {
    if (!name) throw new Error('缺少变量名');
    const isList = kind === 'list';
    const isGlobal = scope !== 'local';
    const owner = isGlobal ? undefined : resolveEntity(entity_id);
    const exists = Object.values(getDoc().variables || {}).find((v) => v && v.name === name && (v.type === 'list') === isList && (isGlobal ? v.is_global : v.current_entity === owner));
    if (exists) return { id: exists.id, name, existed: true };
    const id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random();
    let v = isList ? (Array.isArray(value) ? value : []) : (value == null ? 0 : value);
    const obj = { id, type: isList ? 'list' : 'any', is_global: isGlobal, scale: 1, visible: visible === true, theme: 'common', value: v, name, offset: { x: 0, y: 0 }, position: stage().get_next_cv_position() };
    if (!isGlobal) obj.current_entity = owner;
    ops().variable.add_variable(obj);
    return { id, name, kind: isList ? 'list' : 'variable', scope: isGlobal ? 'global' : 'local', shown_on_stage: obj.visible };
  }
  async function setVariableVisibility(refs, visible) {
    const list = (Array.isArray(refs) ? refs : [refs]).filter((r) => r != null && r !== '');
    if (!list.length) throw new Error('至少指定一个变量或列表');
    const doc = getDoc();
    const cloud = Object.values(doc.cloud_variables || {}).filter((v) => v && v.id);
    const targets = list.map((r) => {
      const v = findVariable(r);
      if (v) return { v, cloud: false };
      const c = cloud.find((x) => x.id === r || x.name === r);
      if (c) return { v: c, cloud: true };
      const all = Object.values(doc.variables || {}).filter((x) => x && x.id).map((x) => x.name).concat(cloud.map((x) => x.name));
      throw new Error('找不到变量或列表「' + r + '」' + (all.length ? '，现有：' + all.join('、') : '，作品里还没有变量'));
    });
    if (isRunning()) await stopProject();
    const on = visible !== false;
    const done = [];
    for (const { v, cloud: isCloud } of targets) {
      if (isCloud) ops().cloud_variable.set_cloud_variable({ variable_id: v.id, edit_type: 'visible', visible: on });
      else ops().variable.set_variable({ variable_id: v.id, edit_type: 'visible', visible: on });
      done.push((v.type === 'list' ? '列表 ' : '变量 ') + v.name);
    }
    return { visible: on, variables: done };
  }
  function deleteVariable(ref) {
    const v = findVariable(ref);
    if (!v) throw new Error('找不到变量: ' + ref);
    ops().variable.remove_variable(v.id);
    return { deleted: v.id, name: v.name };
  }
  function broadcastsOfScene(sceneId) {
    const b = getDoc().broadcasts || {};
    return Array.isArray(b[sceneId]) ? b[sceneId] : [];
  }
  function createBroadcast(name, sceneRef) {
    const sid = sceneRef ? resolveEntity(sceneRef) : currentSceneId();
    if (!getDoc().theatre.scenes[sid]) throw new Error('scene 参数必须是场景');
    if (broadcastsOfScene(sid).includes(name)) return { name, existed: true };
    let mgr = null;
    try { mgr = mod('broadcasts').e; } catch (e) { mgr = null; }
    if (mgr && sid === currentSceneId()) mgr.add_broadcast(name);
    else ops().broadcast.add_broadcast(sid, name);
    return { name, scene: sid };
  }
  // The MESSAGE dropdown reads the broadcast manager's list for the current scene, which only
  // updates asynchronously after an add; pasting before that turns unknown names into "?".
  async function ensureBroadcastsFromXml(xmlText) {
    const want = [];
    const re = /<field name="MESSAGE">([^<]*)<\/field>/g;
    let m;
    while ((m = re.exec(xmlText))) {
      const name = m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
      if (name && !want.includes(name)) want.push(name);
    }
    if (!want.length) return;
    let mgr = null;
    try { mgr = mod('broadcasts').e; } catch (e) { mgr = null; }
    const list = () => (mgr ? mgr.get() || [] : broadcastsOfScene(currentSceneId()));
    for (const name of want) {
      if (list().includes(name)) continue;
      if (mgr) mgr.add_broadcast(name);
      else ops().broadcast.add_broadcast(currentSceneId(), name);
    }
    for (let i = 0; i < 40 && !want.every((n) => list().includes(n)); i++) await sleep(25);
  }

  function setEntityProps(ref, props) {
    const id = resolveEntity(ref);
    const ent = entityById(id);
    const allowed = ent.kind === 'actor' ? ['name', 'x', 'y', 'scale', 'rotation', 'visible', 'draggable', 'rotation_type', 'lock'] : ['name', 'visible'];
    const p = {};
    for (const k of allowed) if (props[k] !== undefined && props[k] !== null) p[k] = props[k];
    for (const k of ['x', 'y', 'scale', 'rotation', 'rotation_type']) if (p[k] !== undefined) p[k] = Number(p[k]);
    if (p.rotation !== undefined) p.rotation = degToRad(wrapDeg(p.rotation));
    if (Object.keys(p).length) {
      if (ent.kind === 'actor') ops().actor.set_actor_props(id, p);
      else ops().scene.set_scene_props_value(id, p);
    }
    if (props.costume != null) {
      const sid = findStyle(ent, props.costume);
      if (!sid) throw costumeError(ent, props.costume);
      ops().style.set_current_style_id(id, sid);
    }
    return { id, updated: Object.keys(p).concat(props.costume != null ? ['costume'] : []) };
  }

  // The document stores rotation in radians; the property bar (and the agent) use degrees.
  const degToRad = (d) => (Number(d) * Math.PI) / 180;
  const radToDeg = (r) => Math.round(((Number(r) || 0) * 180 / Math.PI) * 100) / 100;
  const wrapDeg = (d) => ((((Number(d) + 180) % 360) + 360) % 360) - 180;
  const STAGE_PRESETS = {
    portrait: { type: 1, width: 620, height: 900, label: '竖屏' },
    landscape_4_3: { type: 2, width: 960, height: 720, label: '横屏 4:3' },
    landscape_16_9: { type: 3, width: 1280, height: 720, label: '横屏 16:9' },
  };
  function stageInfo() {
    const size = getDoc().size || {};
    const key = Object.keys(STAGE_PRESETS).find((k) => STAGE_PRESETS[k].width === size.width && STAGE_PRESETS[k].height === size.height);
    return { orientation: key || 'custom', label: key ? STAGE_PRESETS[key].label : '自定义', width: size.width, height: size.height };
  }
  async function setStageSize(orientation) {
    const p = STAGE_PRESETS[orientation];
    if (!p) throw new Error('舞台只支持 ' + Object.keys(STAGE_PRESETS).map((k) => k + '（' + STAGE_PRESETS[k].label + ' ' + STAGE_PRESETS[k].width + '×' + STAGE_PRESETS[k].height + '）').join('、'));
    const before = stageInfo();
    if (before.orientation === orientation) return Object.assign({ changed: false }, before);
    if (isRunning()) await stopProject();
    await mod('stageType').a(p.type);
    for (let i = 0; i < 40 && getDoc().size.width !== p.width; i++) await sleep(50);
    if (getDoc().size.width !== p.width) throw new Error('切换舞台尺寸失败');
    return Object.assign({ changed: true, from: before.label + ' ' + before.width + '×' + before.height }, stageInfo());
  }
  function snapshot() {
    const doc = getDoc();
    const th = doc.theatre;
    const blocks = (bd) => {
      const o = {};
      for (const [id, b] of Object.entries((bd && bd.blocks) || {})) if (b) o[id] = (b.is_shadow ? 's' : 'b') + '|' + b.type + '|' + JSON.stringify(b.fields || {}) + '|' + (b.disabled ? 1 : 0);
      return o;
    };
    const ents = {};
    for (const s of Object.values(th.scenes || {})) {
      if (!s) continue;
      ents[s.id] = { kind: 'scene', name: s.name, blocks: blocks(s.block_data_json), props: { 背景: s.visible !== false ? '显示' : '隐藏', 背景数: (s.styles || []).length, 当前背景: styleNames([s.current_style_id])[0] } };
    }
    const layer = {};
    for (const sid of Object.keys(th.scenes || {})) layerOrder(sid).forEach((id, i) => { layer[id] = i + 1; });
    for (const a of Object.values(th.actors || {})) {
      if (!a) continue;
      ents[a.id] = { kind: 'actor', name: a.name, blocks: blocks(a.block_data_json), props: {
        位置: Math.round(a.x) + ',' + Math.round(a.y), 大小: Math.round(a.scale), 角度: Math.round(radToDeg(a.rotation)), 图层: layer[a.id],
        显示: a.visible !== false ? '是' : '否', 锁定: a.lock ? '是' : '否', 可拖动: a.draggable ? '是' : '否',
        旋转模式: ['自由', '左右翻转', '不旋转'][a.rotation_type || 0], 造型数: (a.styles || []).length, 当前造型: styleNames([a.current_style_id])[0],
      } };
    }
    const vars = {};
    const varShown = {};
    for (const v of Object.values(doc.variables || {})) if (v && v.id) { vars[v.id] = (v.type === 'list' ? '列表 ' : '变量 ') + v.name; varShown[v.id] = v.visible === false ? '隐藏' : '显示'; }
    for (const v of Object.values(doc.cloud_variables || {})) if (v && v.id) { vars[v.id] = (v.type === 'list' ? '云列表 ' : '云变量 ') + v.name; varShown[v.id] = v.visible === false ? '隐藏' : '显示'; }
    const st = stageInfo();
    const ext = Object.keys(EXTENSIONS).filter((k) => doc.toolbox && doc.toolbox[k]).map((k) => EXTENSIONS[k]).join('、') || '无';
    return { ents, vars, varShown, stage: st.label + ' ' + st.width + '×' + st.height, project: { 作品名: doc.project_name, 扩展: ext } };
  }
  function diffSnapshots(a, b) {
    const out = [];
    for (const id of new Set([...Object.keys(a.ents), ...Object.keys(b.ents)])) {
      const x = a.ents[id];
      const y = b.ents[id];
      const c = { id, kind: (y || x).kind, name: (y || x).name, added: 0, removed: 0, modified: 0, props: [] };
      if (!x) c.created = true;
      if (!y) c.deleted = true;
      const xb = x ? x.blocks : {};
      const yb = y ? y.blocks : {};
      for (const k of Object.keys(yb)) {
        if (!(k in xb)) { if (yb[k][0] === 'b') c.added++; } else if (xb[k] !== yb[k]) c.modified++;
      }
      for (const k of Object.keys(xb)) if (!(k in yb) && xb[k][0] === 'b') c.removed++;
      if (x && y) {
        if (x.name !== y.name) c.props.push({ k: '名称', a: x.name, b: y.name });
        for (const k of Object.keys(y.props)) if (x.props[k] !== y.props[k]) c.props.push({ k, a: x.props[k], b: y.props[k] });
      }
      if (c.created || c.deleted || c.added || c.removed || c.modified || c.props.length) out.push(c);
    }
    for (const id of new Set([...Object.keys(a.vars), ...Object.keys(b.vars)])) {
      const sa = (a.varShown || {})[id];
      const sb = (b.varShown || {})[id];
      if (a.vars[id] === b.vars[id] && sa === sb) continue;
      if (!a.vars[id]) out.push({ id, kind: 'var', name: b.vars[id], created: true, added: 0, removed: 0, modified: 0, props: [] });
      else if (!b.vars[id]) out.push({ id, kind: 'var', name: a.vars[id], deleted: true, added: 0, removed: 0, modified: 0, props: [] });
      else {
        const props = [];
        if (a.vars[id] !== b.vars[id]) props.push({ k: '名称', a: a.vars[id], b: b.vars[id] });
        if (sa !== sb) props.push({ k: '舞台显示', a: sa, b: sb });
        out.push({ id, kind: 'var', name: b.vars[id], added: 0, removed: 0, modified: 0, props });
      }
    }
    if (a.stage !== b.stage) out.push({ id: 'stage', kind: 'stage', name: '舞台', added: 0, removed: 0, modified: 0, props: [{ k: '尺寸', a: a.stage, b: b.stage }] });
    const pp = Object.keys(b.project || {}).filter((k) => a.project && a.project[k] !== b.project[k]).map((k) => ({ k, a: a.project[k], b: b.project[k] }));
    if (pp.length) out.push({ id: 'project', kind: 'project', name: '作品', added: 0, removed: 0, modified: 0, props: pp });
    return out;
  }

  function resolveMany(refs) {
    const list = Array.isArray(refs) ? refs : [refs];
    if (!list.length) throw new Error('至少指定一个角色或场景');
    return list.map((r) => { const id = resolveEntity(r); return { id, ent: entityById(id) }; });
  }
  function setLock(refs, locked) {
    const done = [];
    for (const { id, ent } of resolveMany(refs)) {
      if (ent.kind !== 'actor') throw new Error('只有角色可以锁定：' + ent.obj.name + ' 是场景');
      ops().actor.set_actor_props(id, { lock: !!locked });
      done.push(ent.obj.name);
    }
    return { locked: !!locked, entities: done };
  }
  function setVisibility(refs, visible) {
    const done = [];
    for (const { id, ent } of resolveMany(refs)) {
      if (ent.kind === 'actor') ops().actor.set_actor_props(id, { visible: !!visible });
      else ops().scene.set_scene_props_value(id, { visible: !!visible });
      done.push((ent.kind === 'scene' ? '背景 ' : '') + ent.obj.name);
    }
    return { visible: !!visible, entities: done };
  }
  const ROTATION_MODES = { all: 0, left_right: 1, none: 2 };
  function transformActor(ref, t) {
    const id = resolveEntity(ref);
    const ent = entityById(id);
    if (ent.kind !== 'actor') throw new Error('缩放和旋转只适用于角色，' + ent.obj.name + ' 是场景');
    const a = ent.obj;
    const p = {};
    if (t.scale != null) p.scale = Number(t.scale);
    else if (t.scale_by != null) p.scale = Number(a.scale) + Number(t.scale_by);
    let deg = null;
    if (t.rotation != null) deg = Number(t.rotation);
    else if (t.rotate_by != null) deg = radToDeg(a.rotation) + Number(t.rotate_by);
    if (p.scale != null) {
      if (!isFinite(p.scale)) throw new Error('scale 必须是数字');
      p.scale = Math.max(1, Math.min(p.scale, 1000));
    }
    if (deg != null) {
      if (!isFinite(deg)) throw new Error('rotation 必须是数字');
      p.rotation = degToRad(wrapDeg(deg));
    }
    if (t.rotation_mode != null) {
      if (!(t.rotation_mode in ROTATION_MODES)) throw new Error('rotation_mode 只能是 all / left_right / none');
      p.rotation_type = ROTATION_MODES[t.rotation_mode];
    }
    if (!Object.keys(p).length) throw new Error('没有要修改的内容');
    ops().actor.set_actor_props(id, p);
    const now = getDoc().theatre.actors[id];
    return { id, name: now.name, scale: Math.round(now.scale * 100) / 100, rotation: radToDeg(now.rotation), rotation_mode: Object.keys(ROTATION_MODES).find((k) => ROTATION_MODES[k] === now.rotation_type) };
  }

  async function svgToPng(svg, maxSide) {
    let src = String(svg || '').trim();
    if (!src.startsWith('<svg') && !src.startsWith('<?xml')) throw new Error('svg 参数必须是完整的 <svg> 代码');
    if (!/xmlns=/.test(src)) src = src.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    const tmp = new DOMParser().parseFromString(src, 'image/svg+xml');
    const err = tmp.getElementsByTagName('parsererror')[0];
    if (err) throw new Error('SVG 语法错误: ' + err.textContent.slice(0, 200));
    const el = tmp.documentElement;
    let w = parseFloat(el.getAttribute('width'));
    let h = parseFloat(el.getAttribute('height'));
    const vb = (el.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    if ((!w || !h) && vb.length === 4) { w = vb[2]; h = vb[3]; }
    w = w || 200; h = h || 200;
    el.setAttribute('width', String(w)); el.setAttribute('height', String(h));
    src = new XMLSerializer().serializeToString(el);
    const img = new Image();
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(src)));
    await img.decode();
    const k = Math.min(1, (maxSide || 1200) / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  }

  async function createActor({ name, svg, costumes, x, y, scene }) {
    if (scene) await selectEntity(resolveEntity(scene));
    const imgs = [await svgToPng(svg, 600)];
    for (const c of costumes || []) imgs.push(await svgToPng(c, 600));
    const before = new Set(Object.keys(getDoc().theatre.actors));
    await mod('actorCreate').b(imgs, name || '角色');
    let nid = null;
    for (let i = 0; i < 30 && !nid; i++) { await sleep(100); nid = Object.keys(getDoc().theatre.actors).find((id) => !before.has(id)); }
    if (!nid) throw new Error('创建角色失败');
    const p = {};
    if (x != null) p.x = Number(x);
    if (y != null) p.y = Number(y);
    if (Object.keys(p).length) ops().actor.set_actor_props(nid, p);
    const a = getDoc().theatre.actors[nid];
    return { id: nid, name: a.name, costumes: styleNames(a.styles) };
  }
  async function addCostume(ref, svg, name) {
    const id = resolveEntity(ref);
    const ent = entityById(id);
    const isScene = ent.kind === 'scene';
    const png = await svgToPng(svg, isScene ? 1600 : 600);
    const S = mod('style');
    const st = S.j(name || ent.obj.name, isScene ? undefined : undefined);
    await S.b(st, png, id, ent.obj.current_style_id);
    await sleep(150);
    return { entity_id: id, costume_id: st.id, costumes: styleNames(entityById(id).obj.styles) };
  }
  const SOUND_PRESETS = {
    ding: { segs: [{ f0: 1568, dur: 0.7, wave: 'sine', env: 'exp', h2: 0.25 }] },
    coin: { segs: [{ f0: 988, dur: 0.07, wave: 'square', env: 'none' }, { f0: 1319, dur: 0.35, wave: 'square', env: 'exp' }] },
    jump: { segs: [{ f0: 280, f1: 760, dur: 0.22, wave: 'square', env: 'lin' }] },
    laser: { segs: [{ f0: 1500, f1: 180, dur: 0.25, wave: 'sawtooth', env: 'lin' }] },
    explosion: { segs: [{ noise: true, dur: 0.9, env: 'exp', lp: 0.06 }] },
    hit: { segs: [{ noise: true, dur: 0.06, env: 'exp', lp: 0.3 }, { f0: 170, f1: 80, dur: 0.14, wave: 'sine', env: 'exp' }] },
    click: { segs: [{ noise: true, dur: 0.025, env: 'exp', lp: 0.5 }] },
    powerup: { notes: 'C5:0.5 E5:0.5 G5:0.5 C6:1.5', bpm: 400, wave: 'square' },
    win: { notes: 'C5:1 E5:1 G5:1 C6:3', bpm: 300, wave: 'triangle' },
    lose: { notes: 'G4:1 F#4:1 F4:1 E4:3', bpm: 160, wave: 'sawtooth' },
    bgm: { notes: 'C4:0.5 E4:0.5 G4:0.5 E4:0.5 F4:0.5 A4:0.5 C5:0.5 A4:0.5 G4:0.5 E4:0.5 C4:0.5 E4:0.5 D4:0.5 F4:0.5 B3:0.5 D4:0.5', bpm: 132, wave: 'triangle' },
  };
  function noteFreq(tok) {
    const m = /^([A-Ga-g])([#b]?)(-?\d)?$/.exec(tok);
    if (!m) return null;
    const semis = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + ((m[3] != null ? Number(m[3]) : 4) - 4) * 12;
    return 440 * Math.pow(2, semis / 12);
  }
  function parseNotes(text, bpm, wave) {
    const beat = 60 / Math.max(30, Math.min(Number(bpm) || 120, 600));
    const segs = [];
    for (const tok of String(text).split(/[\s,，]+/).filter(Boolean)) {
      const [n, b] = tok.split(/[:：]/);
      const dur = Math.max(0.03, Math.min((b != null && b !== '' ? Number(b) : 1) * beat, 8));
      if (!isFinite(dur)) throw new Error('音符时长写错了: ' + tok);
      if (/^(r|rest|-|0)$/i.test(n)) { segs.push({ rest: true, dur }); continue; }
      const f = noteFreq(n);
      if (!f) throw new Error('看不懂的音符: ' + tok + '（写法如 C4、F#5、Bb3、R 表示休止，冒号后是拍数）');
      segs.push({ f0: f, dur, wave, env: 'note' });
    }
    if (!segs.length) throw new Error('notes 里没有音符');
    return segs;
  }
  function renderWav(segs, volume, repeat) {
    const rate = 22050;
    const total = segs.reduce((s, x) => s + x.dur, 0) * repeat;
    if (total > 60) throw new Error('声音太长（' + Math.round(total) + ' 秒），最多 60 秒');
    const n = Math.ceil(total * rate);
    const pcm = new Int16Array(n);
    const vol = Math.max(0.05, Math.min(Number(volume) || 0.6, 1));
    let i = 0;
    let lpState = 0;
    const osc = (wave, ph) => {
      const p = ph - Math.floor(ph);
      if (wave === 'square') return p < 0.5 ? 0.6 : -0.6;
      if (wave === 'sawtooth') return (2 * p - 1) * 0.7;
      if (wave === 'triangle') return 1 - 4 * Math.abs(p - 0.5);
      return Math.sin(2 * Math.PI * p);
    };
    for (let r = 0; r < repeat; r++) {
      for (const s of segs) {
        const len = Math.round(s.dur * rate);
        let ph = 0;
        for (let k = 0; k < len && i < n; k++, i++) {
          if (s.rest) { pcm[i] = 0; continue; }
          const t = k / len;
          const f = s.f1 ? s.f0 + (s.f1 - s.f0) * t : s.f0;
          let v;
          if (s.noise) { const raw = Math.random() * 2 - 1; lpState += (s.lp || 1) * (raw - lpState); v = lpState * (s.lp ? 1.6 : 1); } else {
            ph += f / rate;
            v = osc(s.wave || 'sine', ph) + (s.h2 ? s.h2 * Math.sin(4 * Math.PI * ph) : 0);
          }
          const env = s.env === 'exp' ? Math.exp(-5 * t) : s.env === 'lin' ? 1 - t : s.env === 'note' ? Math.min(1, t * 40) * (1 - Math.max(0, (t - 0.85) / 0.15)) * (1 - 0.3 * t) : 1;
          const edge = Math.min(1, k / (rate * 0.004), (len - k) / (rate * 0.006));
          pcm[i] = Math.max(-32767, Math.min(32767, Math.round(v * env * edge * vol * 32767)));
        }
      }
    }
    const buf = new ArrayBuffer(44 + n * 2);
    const dv = new DataView(buf);
    const wr = (o, s) => { for (let k = 0; k < s.length; k++) dv.setUint8(o + k, s.charCodeAt(k)); };
    wr(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, rate, true);
    dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); wr(36, 'data'); dv.setUint32(40, n * 2, true);
    new Int16Array(buf, 44).set(pcm);
    return { blob: new Blob([buf], { type: 'audio/wav' }), seconds: Math.round(total * 100) / 100 };
  }
  async function createSound({ name, preset, notes, bpm, wave, volume, repeat }) {
    if (!name) throw new Error('缺少声音名称');
    const p = preset ? SOUND_PRESETS[preset] : null;
    if (preset && !p) throw new Error('没有这个预设音效: ' + preset + '，可选: ' + Object.keys(SOUND_PRESETS).join(', '));
    if (!p && !notes) throw new Error('需要 preset（预设音效）或 notes（旋律）');
    const segs = notes ? parseNotes(notes, bpm || 120, wave || 'triangle') : p.segs || parseNotes(p.notes, bpm || p.bpm, wave || p.wave);
    const { blob, seconds } = renderWav(segs, volume, Math.max(1, Math.min(Math.round(Number(repeat) || 1), 20)));
    const before = new Set(Object.keys(getDoc().audio || {}));
    const file = new File([blob], name + '.wav', { type: 'audio/wav' });
    await mod('audio').c(file, name);
    let id = null;
    for (let k = 0; k < 50 && !id; k++) { await sleep(100); id = Object.keys(getDoc().audio || {}).find((x) => !before.has(x)); }
    if (!id) throw new Error('导入声音失败');
    for (const k of Object.keys(catalogCache)) delete catalogCache[k];
    return { id, name: getDoc().audio[id].name, seconds, note: '在「播放声音」积木的下拉框里选这个声音（字段值用 id）' };
  }
  function listSounds() {
    const doc = getDoc();
    return (doc.audio_order || Object.keys(doc.audio || {})).map((id) => doc.audio[id]).filter(Boolean).map((a) => ({ id: a.id, name: a.name }));
  }

  function findStyle(ent, ref) {
    const styles = ent.obj.styles || [];
    const st = getDoc().theatre.styles;
    const r = String(ref == null ? '' : ref).trim();
    return styles.find((s) => s === r) || styles.find((s) => st[s] && st[s].name === r) || (/^\d+$/.test(r) && Number(r) >= 1 ? styles[Number(r) - 1] : null) || null;
  }
  function costumeError(ent, ref) {
    return new Error('找不到造型「' + ref + '」，' + ent.obj.name + ' 的造型有：' + styleNames(ent.obj.styles).map((n, i) => (i + 1) + '.' + n).join('、'));
  }
  function deleteCostumes(ref, costumes) {
    const id = resolveEntity(ref);
    const ent = entityById(id);
    const list = Array.isArray(costumes) ? costumes : [costumes];
    const ids = [...new Set(list.map((c) => { const s = findStyle(ent, c); if (!s) throw costumeError(ent, c); return s; }))];
    if (ids.length >= (ent.obj.styles || []).length) throw new Error('不能删掉全部造型，' + ent.obj.name + ' 至少要保留一个' + (ent.kind === 'scene' ? '背景' : '造型') + '。要换成新图请先 add_costume 再删除旧的');
    const names = styleNames(ids);
    for (const s of ids) mod('style').p(id, s);
    const now = entityById(id).obj;
    return { entity_id: id, deleted: names, costumes: styleNames(now.styles), current: styleNames([now.current_style_id])[0] };
  }
  function renameCostume(ref, costume, name) {
    const id = resolveEntity(ref);
    const ent = entityById(id);
    const sid = findStyle(ent, costume);
    if (!sid) throw costumeError(ent, costume);
    if (!String(name || '').trim()) throw new Error('新名称不能为空');
    ops().style.set_style_props(sid, { name: String(name).trim() });
    return { entity_id: id, costumes: styleNames(entityById(id).obj.styles) };
  }
  function deleteScene(ref) {
    const id = resolveEntity(ref);
    const th = getDoc().theatre;
    if (!th.scenes[id]) throw new Error(ref + ' 不是场景');
    const order = th.scenes_order || Object.keys(th.scenes);
    if (order.length <= 1) throw new Error('作品至少要有一个场景，不能删除唯一的场景');
    const name = th.scenes[id].name;
    const lost = Object.values(th.actors).filter((a) => a.scene === id).map((a) => a.name);
    mod('sceneCreate').c(id, order.indexOf(id));
    return { deleted: id, name, deleted_actors: lost, scenes: (getDoc().theatre.scenes_order || []).map((s) => getDoc().theatre.scenes[s].name) };
  }
  async function createScene({ name, svg }) {
    const png = await svgToPng(svg, 1600);
    const before = new Set(Object.keys(getDoc().theatre.scenes));
    await mod('sceneCreate').a(png, name || '背景', name || '场景');
    let nid = null;
    for (let i = 0; i < 30 && !nid; i++) { await sleep(100); nid = Object.keys(getDoc().theatre.scenes).find((id) => !before.has(id)); }
    if (!nid) throw new Error('创建场景失败');
    return { id: nid, name: getDoc().theatre.scenes[nid].name };
  }
  async function copyActor(ref) {
    const id = resolveEntity(ref);
    if (entityById(id).kind !== 'actor') throw new Error('只能复制角色');
    const before = new Set(Object.keys(getDoc().theatre.actors));
    await mod('actorCreate').d(id);
    let nid = null;
    for (let i = 0; i < 30 && !nid; i++) { await sleep(100); nid = Object.keys(getDoc().theatre.actors).find((x) => !before.has(x)); }
    return { id: nid, name: nid && getDoc().theatre.actors[nid].name };
  }
  function deleteActor(ref) {
    const id = resolveEntity(ref);
    const ent = entityById(id);
    if (ent.kind !== 'actor') throw new Error('delete_actor 只能删除角色，删除场景用 delete_scene');
    const th = getDoc().theatre;
    let gid = '';
    try { gid = mod('groupOf').b(id); } catch (e) { gid = ''; }
    if (!gid) gid = Object.keys(th.groups || {}).find((g) => (th.groups[g].actors || []).includes(id)) || '';
    if (!gid) throw new Error('找不到角色所在分组');
    mod('actorRemove').c(true, gid, ent.obj.scene);
    return { deleted: id, name: ent.obj.name };
  }

  function groupOfActor(id) {
    const th = getDoc().theatre;
    let gid = '';
    try { gid = mod('groupOf').b(id); } catch (e) { gid = ''; }
    return gid || Object.keys(th.groups || {}).find((g) => (th.groups[g].actors || []).includes(id)) || '';
  }
  // A scene's group_order lists actor groups from the top layer down.
  function layerOrder(sceneId) {
    const th = getDoc().theatre;
    const sc = th.scenes[sceneId];
    return ((sc && sc.group_order) || []).flatMap((g) => (th.groups[g] && th.groups[g].actors) || []).filter((a) => th.actors[a]);
  }
  function setLayer(ref, position, otherRef) {
    const id = resolveEntity(ref);
    const ent = entityById(id);
    if (ent.kind !== 'actor') throw new Error('只有角色有图层顺序，' + ent.obj.name + ' 是场景（背景总在所有角色下面）');
    const sid = ent.obj.scene;
    const order = (getDoc().theatre.scenes[sid].group_order || []).slice();
    const gid = groupOfActor(id);
    const from = order.indexOf(gid);
    if (from < 0) throw new Error('找不到角色所在分组');
    order.splice(from, 1);
    let to;
    if (position === 'top') to = 0;
    else if (position === 'bottom') to = order.length;
    else if (position === 'up') to = Math.max(0, from - 1);
    else if (position === 'down') to = Math.min(order.length, from + 1);
    else {
      if (!otherRef) throw new Error('position=' + position + ' 需要 other 参数（参照的角色）');
      const oid = resolveEntity(otherRef);
      const o = entityById(oid);
      if (o.kind !== 'actor' || o.obj.scene !== sid) throw new Error('参照角色必须和 ' + ent.obj.name + ' 在同一个场景');
      const og = groupOfActor(oid);
      if (og === gid) throw new Error(o.obj.name + ' 和 ' + ent.obj.name + ' 在同一个分组里，不能分别调整');
      to = order.indexOf(og) + (position === 'below' ? 1 : 0);
    }
    order.splice(to, 0, gid);
    ops().group.set_group_order_in_scene(sid, order);
    const names = layerOrder(sid).map((a) => getDoc().theatre.actors[a].name);
    return { name: ent.obj.name, layer: names.indexOf(ent.obj.name) + 1, top_to_bottom: names };
  }
  function setProjectName(name) {
    const n = String(name == null ? '' : name).trim();
    if (!n) throw new Error('作品名不能为空');
    ops().project.set_project_name(n.slice(0, 40));
    return { project_name: getDoc().project_name };
  }
  const EXT_INFO = {
    physics2: { label: '物理', cat: 'physics2', keys: /物理|重力|弹性|摩擦|推力|质量|反弹|碰撞|physic|gravity/i, use: '真实物理：重力、碰撞反弹、弹性、摩擦、推力、质量、物理边界。适合平台跳跃、弹球、堆叠、投掷、掉落类' },
    cloud_variable: { label: '云变量', cat: 'cloud_variable', keys: /云|排行|全服|在线|用户名|用户id|cloud|rank/i, use: '所有玩家共享、保存在服务器上的数值，以及排行榜、用户名、用户ID、在线人数。适合全服最高分、访问计数、排行榜（作品发布后才生效）' },
    cloud_list: { label: '云列表', cat: 'cloud_list', keys: /云列表|留言|cloud/i, use: '所有玩家共享的列表。适合留言板、玩家名单' },
    mobile_control: { label: '手柄', cat: 'mobile_control', keys: /手柄|摇杆|倾斜|摇晃|振动|手机控制|mobile/i, use: '把手机当手柄：滑动、倾斜、摇晃、摇杆、ABXY 按钮、振动' },
    midimusic: { label: 'MIDI音乐', cat: 'midimusic', keys: /midi|音符|乐器|编曲|节拍/i, use: '播放 MIDI 音乐、切换乐器、按音符或节拍触发事件（需要作品里已有 MIDI 音乐）' },
    camera: { label: 'AR', cat: 'camera', keys: /摄像头|相机|ar|体感|动作强度|二维码|qr|camera/i, use: '打开摄像头、按画面里的动作强度和方向互动（体感游戏）、扫描二维码' },
    cognitive: { label: '认知', cat: 'cognitive', keys: /人脸|情绪|年龄|性别|脸型|眼镜|认知|face/i, use: '拍照或上传图片识别人脸的年龄、情绪、脸型、性别、眼镜' },
    video: { label: '视频', cat: 'video', keys: /视频|video/i, use: '播放、暂停、显示或隐藏作品里的视频（需要作品里已有视频）' },
    advanced: { label: '工具', cat: 'advanced', keys: /一步执行|瞬间|不刷新|warp|运行设备|手机|电脑|平板|设备/i, use: '「一步执行」让里面的循环在一帧内跑完（大量计算、画笔绘图、批量克隆不卡顿）；判断运行设备是手机、电脑还是平板' },
    block_ai_game: { label: 'GameAI', cat: 'ai_game', with: ['block_ai_classification'], keys: /gameai|神经网络|遗传算法|训练|自动玩|ai角色|机器学习/i, use: '神经网络 AI 角色：用遗传算法或反向传播训练 AI 自己玩游戏' },
    ai_lab: { label: '分类AI', cat: 'ai_lab', keys: /分类|识别|ai_lab|classif/i, use: '用编辑器「AI 实验室」里训练好的分类模型识别并分类（没有训练好的模型时积木区是空的）' },
    wood: { label: '海龟', cat: 'wood', keys: /海龟|wood/i, use: '海龟函数积木' },
  };
  const EXTENSIONS = Object.fromEntries(Object.entries(EXT_INFO).map(([k, v]) => [k, v.label]));
  const extensionOn = (key) => { const t = getDoc().toolbox || {}; return !!t[key]; };
  function extensionStatus() {
    return Object.entries(EXT_INFO).map(([key, v]) => ({ key, label: v.label, category: v.cat, enabled: extensionOn(key), use: v.use }));
  }
  function extensionForBlock(type) {
    const dict = mod('toolboxMgr').get_toolbox_manager().get_category_block_dict() || {};
    for (const [key, v] of Object.entries(EXT_INFO)) if ((dict[v.cat] || []).includes(type)) return key;
    return null;
  }
  function suggestExtensions(keyword) {
    const kw = String(keyword || '');
    return extensionStatus().filter((e) => !e.enabled && EXT_INFO[e.key].keys.test(kw));
  }
  async function setExtension(name, enabled) {
    const info = EXT_INFO[name];
    if (!info) throw new Error('没有这个扩展: ' + name + '，可选: ' + Object.entries(EXTENSIONS).map(([k, v]) => k + '(' + v + ')').join('、'));
    const on = enabled !== false;
    const tm = mod('toolboxMgr').get_toolbox_manager();
    for (const k of [name, ...(info.with || [])]) tm.set_show_state(k, on);
    ops().toolbox.set_toolbox_state(tm.get_block_show_state());
    for (let i = 0; i < 40 && categories().some((c) => c.id === info.cat) !== on; i++) await sleep(50);
    staticTpl = null;
    for (const k of Object.keys(catalogCache)) delete catalogCache[k];
    if (on && !categories().some((c) => c.id === info.cat)) throw new Error('扩展「' + info.label + '」没能加进工具箱');
    return { extension: name, category: info.cat, label: info.label, enabled: on };
  }
  async function ensureExtensionsForXml(xmlText) {
    const added = [];
    const types = new Set(Array.from(String(xmlText || '').matchAll(/<(?:block|shadow)\b[^>]*\btype="([^"]+)"/g), (m) => m[1]));
    for (const t of types) {
      if (staticTemplates()[t]) continue;
      const key = extensionForBlock(t);
      if (key && !extensionOn(key)) { await setExtension(key, true); added.push(EXT_INFO[key].label); }
    }
    return added;
  }

  const ERROR_FLUFF = /\s*o\(￣ヘ￣\*o\)|[，,]?\s*(联系技术喵或班主任帮你解决吧|快去修改吧|快去把积木补充完整吧|再仔细看看吧|去看看你的代码吧|快去看看吧)[~～！!]*/g;
  function locateBlock(blockId) {
    if (!blockId) return null;
    const th = getDoc().theatre;
    for (const e of [...Object.values(th.scenes || {}), ...Object.values(th.actors || {})]) {
      const bd = e && e.block_data_json;
      const b = bd && bd.blocks && bd.blocks[blockId];
      if (!b) continue;
      let line = '';
      let head = '';
      try {
        const s = scriptsFromJson(bd, true).find((x) => x.xml.includes('id="' + blockId + '"'));
        if (s) {
          const clean = (l) => l.replace(/\s*#[A-Za-z0-9_\-]{8,}/g, '').replace(/\s*‹[^›]*›/g, '').trim();
          const lines = outlineFromXml(s.xml, true).split('\n');
          head = clean(lines[0] || '');
          line = clean(lines.find((l) => l.includes(blockId)) || '');
        }
      } catch (err) { line = ''; }
      return { entity: e.name, entity_id: e.id, type: b.type, line, head };
    }
    return null;
  }
  function describeRuntimeError(x) {
    const text = String(x.text || '').replace(ERROR_FLUFF, '').trim();
    const why = [text, x.detail].filter(Boolean).join('；引擎原文：') || '未知错误';
    const loc = locateBlock(x.block_id);
    if (!loc) return (x.block_id ? '积木 #' + x.block_id + ' ' : '') + '运行出错：' + why;
    return '「' + loc.entity + '」的积木 ‹' + loc.type + '› #' + x.block_id + (loc.line ? '「' + loc.line + '」' : '') +
      (loc.head && loc.head !== loc.line ? '（在脚本「' + loc.head + '」里）' : '') + ' 运行出错：' + why;
  }
  function currentRuntimeError() {
    const es = state().error_state;
    return es && es.show_error && es.error_string ? describeRuntimeError({ block_id: es.block_id, text: es.error_string }) : '';
  }
  function watchRuntimeErrors() {
    const store = mod('store').a.get_store();
    const found = new Map();
    const orig = store.dispatch;
    const patched = function (a) {
      try {
        if (a && a.payload && (a.type === 'entity/select_error_entity' || a.type === 'kitten/redo/show_error')) {
          const p = a.payload;
          const key = p.block_id || '-';
          const cur = found.get(key) || { block_id: p.block_id };
          if (p.error_string) cur.text = p.error_string;
          const he = p.heart_error && p.heart_error.error;
          const d = he && he.error && he.error.description;
          if (d) cur.detail = String(d);
          found.set(key, cur);
        }
      } catch (e) { /* never break the editor's dispatch */ }
      return orig.apply(this, arguments);
    };
    store.dispatch = patched;
    return {
      details: () => [...found.values()].map((x) => x.detail).filter(Boolean),
      list: () => [...found.values()].map(describeRuntimeError),
      stop: () => { if (store.dispatch === patched) store.dispatch = orig; },
    };
  }
  function isRunning() { try { return state().run_state.run_state !== 0; } catch (e) { return false; } }
  function clickRun() { const b = document.getElementById('btn_trigger'); if (!b) throw new Error('找不到运行按钮'); b.click(); }
  async function screenshot() {
    const d = await stage().screenshot();
    return d;
  }
  async function stopProject() {
    if (!isRunning()) return { running: false };
    clickRun();
    for (let i = 0; i < 20 && isRunning(); i++) await sleep(100);
    if (isRunning()) throw new Error('停止作品失败，作品仍在运行');
    return { running: false };
  }

  function createCheckpoint() {
    const bcm = mod('save').generate_bcm();
    const docTh = getDoc().theatre;
    let cache = null;
    try { cache = mod('styleCache'); } catch (e) { cache = null; }
    for (const id of Object.keys(bcm.theatre.styles || {})) {
      const st = bcm.theatre.styles[id];
      const c = cache ? cache.O(id) : null;
      const d = docTh.styles[id] || {};
      st.url = (c && c.base64_url) || st.url || d.url || '';
      st.cdn_url = (c && c.cdn_url) || st.cdn_url || d.cdn_url || '';
    }
    const docAudio = getDoc().audio || {};
    for (const id of Object.keys(bcm.audio || {})) {
      const a = bcm.audio[id];
      const d = docAudio[id] || {};
      if (!a.url) a.url = d.url || d.cdn_url || '';
      if (!a.cdn_url) a.cdn_url = d.cdn_url || '';
    }
    return { time: Date.now(), bcm: JSON.stringify(bcm), entity: currentEntityId(), fsPath: window.FS && window.FS.get_path ? window.FS.get_path() : '' };
  }
  // Counts work loads (each shows the editor's loading_project overlay). Ordinary edits also replace
  // the doc object, so this is the only reliable "another work was opened" signal.
  let loadGen = 0;
  let loadShown = false;
  let loadWatched = false;
  function loadGeneration() {
    if (!loadWatched) {
      try {
        store().subscribe(() => {
          const l = state().loader_state;
          const on = !!(l && l.is_show && l.type === 'loading_project');
          if (on && !loadShown) loadGen++;
          loadShown = on;
        });
        loadWatched = true;
      } catch (e) {}
    }
    return loadGen;
  }

  // A cloud save posts project_state.work_id and creates a new work when it is empty. Loading a bcm the
  // way the editor opens a file resets it, so restores keep the identity and write it back.
  const IDENTITY_KEYS = ['work_id', 'work_name', 'preview', 'timestamp', 'published_status', 'is_coll_work', 'role', 'base_sample_project_id'];
  const fsPathNow = () => { try { return (window.FS && window.FS.get_path()) || ''; } catch (e) { return ''; } };
  function identity() {
    const ps = state().project_state || {};
    const keep = {};
    for (const k of IDENTITY_KEYS) keep[k] = ps[k];
    let projectId;
    try { projectId = mod('projectInfo').c().project_id; } catch (e) { projectId = undefined; }
    return { ps: keep, projectId, fsPath: fsPathNow(), hash: location.hash };
  }
  function applyIdentity(id) {
    const ps = state().project_state || {};
    const diff = {};
    for (const k of IDENTITY_KEYS) if (ps[k] !== id.ps[k]) diff[k] = id.ps[k];
    if (Object.keys(diff).length) store().dispatch({ type: 'project/set_project_info_state', payload: diff });
    try { const P = mod('projectInfo'); if (P.c().project_id !== id.projectId) P.j(id.projectId); } catch (e) {}
    const fs = window.FS;
    if (fs && fsPathNow() !== id.fsPath) { if (id.fsPath) fs.set_path(id.fsPath); else fs.clear_path(); }
    if (location.hash !== id.hash) history.replaceState(history.state, '', location.href.split('#')[0] + id.hash);
  }
  const identityLost = (prev, cur) => !!((prev.ps.work_id && !cur.ps.work_id) || (prev.fsPath && !cur.fsPath));
  function keepIdentity(prev) {
    const cur = identity();
    if (!prev || !identityLost(prev, cur)) return true;
    console.warn('[KittenAgent] work identity lost, restoring', prev.ps.work_id, prev.fsPath);
    applyIdentity({ ps: Object.assign({}, prev.ps, { work_name: cur.ps.work_name }), projectId: prev.projectId, fsPath: cur.fsPath || prev.fsPath, hash: prev.hash });
    return !identityLost(prev, identity());
  }

  async function restoreCheckpoint(cp) {
    const id = identity();
    if (id.ps.is_coll_work) throw new Error('协作作品不能回滚到检查点（会和其他协作者的版本冲突），请用编辑器的「历史版本」恢复');
    const bcm = JSON.parse(cp.bcm);
    loadGeneration();
    KA.bridge.selfLoading = true;
    try {
      if (isRunning()) clickRun();
      try { mod('projectInfo').j(id.ps.work_id); } catch (e) {}
      store().dispatch({ type: 'project_load/load_bcm_json', payload: { bcm_json: bcm, retain_bcm_info: true } });
      await sleep(500);
      for (let i = 0; i < 120 && !(window.check_load_is_done() && !(state().loader_state || {}).is_show); i++) await sleep(250);
      await sleep(600);
      applyIdentity(id);
      if (identityLost(id, identity())) throw new Error('回滚后没能恢复作品的保存信息，请不要直接保存，先检查作品');
      try { if (cp.entity && entityById(cp.entity)) await selectEntity(cp.entity); } catch (e) {}
      for (const k of Object.keys(catalogCache)) delete catalogCache[k];
      return true;
    } finally {
      KA.bridge.selfGen = loadGen;
      KA.bridge.selfLoading = false;
    }
  }

  // Same as the editor's timed auto-save: overwrite the open local file and update the existing cloud work.
  // Never creates a work, so a work without identity is left for the user to save once.
  async function saveWork() {
    const ps = state().project_state || {};
    if (ps.is_coll_work) return { ok: false, text: '协作作品由编辑器同步，没有自动保存' };
    for (let i = 0; i < 100 && state().save_state.is_saving; i++) await sleep(200);
    if (state().save_state.is_saving) return { ok: false, text: '编辑器正在保存，这次没有自动保存' };
    const S = mod('save');
    const fs = window.FS;
    const workId = ps.work_id ? String(ps.work_id) : '';
    const path = fsPathNow();
    let offline = false;
    try { offline = !!mod('client').d(); } catch (e) {}
    let local = false;
    try { local = !!(fs && path && !/.bcm$/.test(path) && fs.exists(path)); } catch (e) {}
    const cloud = !!(workId && !offline && (state().userinfo_state || {}).is_login);
    if (!local && !cloud) {
      return { ok: false, text: workId && !offline ? '没有登录，作品没有自动保存' : path ? '本地文件不能直接覆盖，请手动保存一次' : '这是新作品，请先手动保存一次，之后 AI 修改完会自动保存' };
    }
    try {
      if (local) await S.export_save(true, false);
      if (cloud) {
        const ev = mod('events').a;
        const done = new Promise((resolve) => {
          const fin = (v) => { ev.off('save_success', yes); ev.off('save_error', no); clearTimeout(t); resolve(v); };
          const yes = () => fin(true);
          const no = () => fin(false);
          const t = setTimeout(() => fin(null), 120000);
          ev.once('save_success', yes);
          ev.once('save_error', no);
        });
        store().dispatch(S.action_send_save_request({ is_save_as: false, is_timed_task: true, has_next_step: false }));
        const r = await done;
        if (r !== true) return { ok: false, warn: true, text: (r === null ? '自动保存超时' : '自动保存到云端失败') + (local ? '（本地文件已保存）' : '') + '，请手动保存' };
        if (String(state().project_state.work_id || '') !== workId) return { ok: false, warn: true, text: '保存后作品编号变了，请检查作品' };
      }
      return { ok: true, text: cloud && local ? '已自动保存（云端和本地文件）' : cloud ? '已自动保存' : '已自动保存到本地文件' };
    } catch (e) {
      return { ok: false, warn: true, text: '自动保存失败：' + (e && e.message ? e.message : e) };
    }
  }

  KA.bridge = {
    req, mod, isReady, getDoc, state, ws, overview, categories, catalog, formatCatalog, searchBlocks,
    currentEntityId, currentSceneId, entityById, resolveEntity, selectEntity, readScripts, addScripts, replaceScript,
    deleteBlocks, setField, moveScript, cleanUp, createVariable, deleteVariable, setVariableVisibility, createBroadcast, setEntityProps,
    createActor, addCostume, createScene, copyActor, deleteActor, stopProject, isRunning, screenshot,
    createCheckpoint, restoreCheckpoint, loadGeneration, identity, keepIdentity, saveWork, outlineFromXml, compactXml, svgToPng, nameMaps, blockDefs,
    defShape, scriptsFromJson, prepareXml, parseXml, childEls, styleNames, clickRun, stage, renderLabel,
    STAGE_PRESETS, stageInfo, setStageSize, setLock, setVisibility, transformActor, radToDeg, degToRad, snapshot, diffSnapshots,
    deleteCostumes, renameCostume, deleteScene, createSound, listSounds, SOUND_PRESETS,
    listFunctions, PROC_GUIDE, repairXml,
    setLayer, layerOrder, setProjectName, setExtension, EXTENSIONS, EXT_INFO, extensionStatus, suggestExtensions,
    keepAwake, wake, watchRuntimeErrors, currentRuntimeError, describeRuntimeError, locateBlock,
  };
})();
