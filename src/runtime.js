(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const B = () => KA.bridge;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const round = (n, d) => { const k = Math.pow(10, d || 0); return Math.round(Number(n) * k) / k; };

  const NAMED_KEYS = {
    space: [' ', 'Space', 32], 空格: [' ', 'Space', 32], enter: ['Enter', 'Enter', 13], 回车: ['Enter', 'Enter', 13],
    left: ['ArrowLeft', 'ArrowLeft', 37], arrowleft: ['ArrowLeft', 'ArrowLeft', 37], 左: ['ArrowLeft', 'ArrowLeft', 37],
    up: ['ArrowUp', 'ArrowUp', 38], arrowup: ['ArrowUp', 'ArrowUp', 38], 上: ['ArrowUp', 'ArrowUp', 38],
    right: ['ArrowRight', 'ArrowRight', 39], arrowright: ['ArrowRight', 'ArrowRight', 39], 右: ['ArrowRight', 'ArrowRight', 39],
    down: ['ArrowDown', 'ArrowDown', 40], arrowdown: ['ArrowDown', 'ArrowDown', 40], 下: ['ArrowDown', 'ArrowDown', 40],
    shift: ['Shift', 'ShiftLeft', 16], ctrl: ['Control', 'ControlLeft', 17], esc: ['Escape', 'Escape', 27], backspace: ['Backspace', 'Backspace', 8],
  };
  function keySpec(k) {
    const s = String(k == null ? '' : k).trim();
    if (/^\d{2,3}$/.test(s)) {
      const code = Number(s);
      const ch = code >= 65 && code <= 90 ? String.fromCharCode(code + 32) : code >= 48 && code <= 57 ? String.fromCharCode(code) : '';
      const named = Object.values(NAMED_KEYS).find((v) => v[2] === code);
      if (named) return { key: named[0], code: named[1], keyCode: code };
      return { key: ch || s, code: ch ? (code >= 65 ? 'Key' + ch.toUpperCase() : 'Digit' + ch) : '', keyCode: code };
    }
    const n = NAMED_KEYS[s.toLowerCase()];
    if (n) return { key: n[0], code: n[1], keyCode: n[2] };
    if (s.length === 1) {
      const up = s.toUpperCase();
      if (/[A-Z]/.test(up)) return { key: s.toLowerCase(), code: 'Key' + up, keyCode: up.charCodeAt(0) };
      if (/[0-9]/.test(s)) return { key: s, code: 'Digit' + s, keyCode: s.charCodeAt(0) };
    }
    throw new Error('无法识别的按键: ' + k);
  }
  function keyEvent(type, spec) {
    document.body.dispatchEvent(new KeyboardEvent(type, { key: spec.key, code: spec.code, keyCode: spec.keyCode, which: spec.keyCode, bubbles: true, cancelable: true }));
  }

  const st = () => B().stage();
  function stageCanvas() {
    const w = B().getDoc().size.width;
    return Array.from(document.querySelectorAll('canvas')).find((c) => c.width === w && c.getBoundingClientRect().width > 0) || null;
  }
  function mouseMove(x, y) {
    const c = stageCanvas();
    if (!c) throw new Error('找不到舞台画布');
    const r = c.getBoundingClientRect();
    const size = B().getDoc().size;
    const opts = { clientX: r.left + (Number(x) + size.width / 2) * (r.width / size.width), clientY: r.top + (size.height / 2 - Number(y)) * (r.height / size.height), bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    c.dispatchEvent(new PointerEvent('pointermove', opts));
    c.dispatchEvent(new MouseEvent('mousemove', opts));
  }
  async function clickActor(ref) {
    const id = B().resolveEntity(ref);
    const ent = B().entityById(id);
    if (!ent || ent.kind !== 'actor') throw new Error('只能点击角色: ' + ref);
    const bus = st().core.events;
    bus.fire('actor:mousedown', { target_id: id });
    await sleep(60);
    bus.fire('actor:mouseup', { target_id: id });
    bus.fire('actor:click', { target_id: id });
    return ent.obj.name;
  }

  function liveVariable(v) {
    try {
      const live = st().get_variable ? st().get_variable(v.id) : null;
      if (live && typeof live.get_values === 'function') {
        const items = live.get_values() || [];
        return items.slice(0, 30).map((x) => (typeof x === 'string' && x.trim() !== '' && !isNaN(Number(x)) ? Number(x) : x));
      }
      const t = live && live.value;
      if (Array.isArray(t)) return t.slice(0, 20);
      const shown = t && typeof t === 'object' ? (t.text != null ? t.text : t._text) : t;
      if (typeof shown === 'string' && shown.trim() !== '' && !isNaN(Number(shown))) return Number(shown);
      if (shown !== undefined && typeof shown !== 'object') return shown;
    } catch (e) {}
    return v.value;
  }
  function numOrSelf(v) { const n = Number(v); return v !== '' && v !== null && !isNaN(n) && typeof v !== 'boolean' ? n : v; }

  function initialState() {
    const doc = B().getDoc();
    const th = doc.theatre;
    const names = B().styleNames;
    const ts = B().state().theatre_state;
    const scene = th.scenes[ts.current_scene] || Object.values(th.scenes)[0];
    const actors = {};
    for (const a of Object.values(th.actors)) {
      if (scene && a.scene !== scene.id) continue;
      actors[a.name] = { x: round(a.x), y: round(a.y), rotation: round(B().radToDeg(a.rotation)), scale: round(a.scale), visible: a.visible !== false, costume: names([a.current_style_id])[0], clones: 0 };
    }
    const variables = {};
    for (const v of Object.values(doc.variables || {})) if (v && v.id) variables[v.name] = v.value;
    return { scene: scene && scene.name, actors, variables };
  }
  function liveState() {
    const doc = B().getDoc();
    const th = doc.theatre;
    const s = st();
    const names = B().styleNames;
    const actors = {};
    let ids = [];
    try { ids = s.core.actors.get_actor_ids(); } catch (e) { ids = []; }
    const clones = {};
    for (const id of ids) {
      let ra = null;
      try { ra = s.get_actor_by_id(id); } catch (e) { ra = null; }
      if (!ra) continue;
      let isClone = false;
      try { isClone = !!ra.get_is_clone(); } catch (e) {}
      if (isClone) {
        let pid = null;
        try { pid = ra.get_prototype_actor_id(); } catch (e) {}
        const pn = th.actors[pid] ? th.actors[pid].name : '?';
        clones[pn] = (clones[pn] || 0) + 1;
        continue;
      }
      const a = th.actors[id];
      if (!a) continue;
      const o = {};
      try { const p = ra.get_position(); o.x = round(p.x); o.y = round(p.y); } catch (e) {}
      try { o.rotation = round(B().radToDeg(ra.get_rotation())); } catch (e) {}
      try { o.scale = round(ra.get_scale().x * 100); } catch (e) {}
      try { o.visible = !!ra.get_visible(); } catch (e) {}
      try { const cs = ra.get_current_style(); o.costume = names([cs && cs.style_id])[0]; } catch (e) {}
      o.clones = 0;
      actors[a.name] = o;
    }
    for (const [n, c] of Object.entries(clones)) if (actors[n]) actors[n].clones = c; else actors[n] = { clones: c };
    const variables = {};
    for (const v of Object.values(doc.variables || {})) if (v && v.id) variables[v.name] = liveVariable(v);
    let scene = null;
    try { const sid = s.get_current_scene_id(); scene = th.scenes[sid] ? th.scenes[sid].name : null; } catch (e) {}
    return { scene, actors, variables };
  }

  const PROP_CN = { x: 'x', y: 'y', rotation: '角度', scale: '大小', visible: '可见', costume: '造型', clones: '克隆数' };
  const OPS = ['==', '!=', '>', '<', '>=', '<=', 'changed', 'unchanged', 'increased', 'decreased', 'contains'];
  function compare(op, actual, expected, before) {
    const a = numOrSelf(actual);
    const e = numOrSelf(expected);
    const b = numOrSelf(before);
    switch (op) {
      case '==': return typeof a === 'number' && typeof e === 'number' ? Math.abs(a - e) < 1e-6 : String(a) === String(e);
      case '!=': return typeof a === 'number' && typeof e === 'number' ? Math.abs(a - e) >= 1e-6 : String(a) !== String(e);
      case '>': return Number(a) > Number(e);
      case '<': return Number(a) < Number(e);
      case '>=': return Number(a) >= Number(e);
      case '<=': return Number(a) <= Number(e);
      case 'changed': return JSON.stringify(a) !== JSON.stringify(b);
      case 'unchanged': return JSON.stringify(a) === JSON.stringify(b);
      case 'increased': return Number(a) > Number(b);
      case 'decreased': return Number(a) < Number(b);
      case 'contains': return String(Array.isArray(actual) ? actual.join(',') : actual).includes(String(expected));
      default: return false;
    }
  }
  function evaluate(expect, start, end, errors) {
    const results = [];
    for (const ex of expect || []) {
      const op = OPS.includes(ex.op) ? ex.op : '==';
      let desc = '';
      let actual;
      let before;
      if (ex.kind === 'errors') {
        desc = '没有运行报错';
        actual = errors.length;
        results.push({ desc, pass: errors.length === 0, actual: errors.length ? errors.length + ' 条报错' : '无报错' });
        continue;
      }
      if (ex.kind === 'scene') {
        desc = '当前场景 ' + op + ' ' + ex.value;
        actual = end.scene; before = start.scene;
      } else if (ex.kind === 'variable') {
        desc = '变量「' + ex.name + '」 ' + op + (ex.value != null ? ' ' + JSON.stringify(ex.value) : '');
        if (!(ex.name in end.variables)) { results.push({ desc, pass: false, actual: '没有这个变量' }); continue; }
        actual = end.variables[ex.name]; before = start.variables[ex.name];
      } else {
        const prop = ex.property || 'x';
        desc = '「' + ex.name + '」的' + (PROP_CN[prop] || prop) + ' ' + op + (ex.value != null ? ' ' + JSON.stringify(ex.value) : '');
        const ea = end.actors[ex.name];
        if (!ea) { results.push({ desc, pass: false, actual: '运行时找不到这个角色（可能不在当前场景）' }); continue; }
        actual = ea[prop];
        before = start.actors[ex.name] ? start.actors[ex.name][prop] : undefined;
      }
      const pass = compare(op, actual, ex.value, before);
      results.push({ desc, pass, actual: (/changed|creased/.test(op) ? JSON.stringify(before) + ' → ' : '') + JSON.stringify(actual) });
    }
    return results;
  }

  function diff(start, end) {
    const lines = [];
    if (start.scene !== end.scene && end.scene) lines.push('场景: ' + start.scene + ' → ' + end.scene);
    for (const [n, e] of Object.entries(end.actors)) {
      const s = start.actors[n] || {};
      const ch = [];
      for (const k of ['x', 'y', 'rotation', 'scale', 'visible', 'costume', 'clones']) {
        if (e[k] === undefined || s[k] === undefined) continue;
        if (typeof e[k] === 'number' ? Math.abs(e[k] - s[k]) >= 0.5 : e[k] !== s[k]) ch.push(PROP_CN[k] + ' ' + JSON.stringify(s[k]) + '→' + JSON.stringify(e[k]));
      }
      if (ch.length) lines.push('「' + n + '」 ' + ch.join('，'));
    }
    for (const [n, v] of Object.entries(end.variables)) {
      if (JSON.stringify(v) !== JSON.stringify(start.variables[n])) lines.push('变量「' + n + '」 ' + JSON.stringify(start.variables[n]) + '→' + JSON.stringify(v));
    }
    const unchanged = Object.keys(end.actors).filter((n) => !lines.some((l) => l.startsWith('「' + n + '」')));
    return { lines, unchanged };
  }

  function normalizeActions(actions) {
    const out = [];
    for (const a of actions || []) {
      if (!a || typeof a !== 'object') continue;
      const at = Math.max(0, Number(a.at) || 0);
      const type = a.type || (a.key != null ? 'key' : a.target ? 'click' : a.x != null ? 'mouse_move' : '');
      if (type === 'key') {
        const spec = keySpec(a.key);
        const hold = Math.max(0.05, Math.min(Number(a.hold) || 0.1, 10));
        let downFrame = 0;
        out.push({ at, run: () => { downFrame = frameCount; keyEvent('keydown', spec); }, desc: at + 's 按下 ' + a.key + (hold > 0.2 ? '（按住 ' + hold + 's）' : '') });
        // Like a real keyboard: auto-repeat starts after a delay.
        for (let t = at + 0.4; t < at + hold - 0.02; t += 0.05) out.push({ at: round(t, 2), run: () => keyEvent('keydown', spec), silent: true });
        // The editor polls key state once per frame; a press shorter than a frame would be missed.
        out.push({ at: round(at + hold, 2), run: async () => { const t0 = performance.now(); while (frameCount < downFrame + 2 && performance.now() - t0 < 600) await sleep(10); keyEvent('keyup', spec); }, silent: true });
      } else if (type === 'click') {
        out.push({ at, run: () => clickActor(a.target), desc: at + 's 点击「' + a.target + '」' });
      } else if (type === 'mouse_move') {
        out.push({ at, run: () => mouseMove(a.x, a.y), desc: at + 's 鼠标移到 (' + a.x + ',' + a.y + ')' });
      } else {
        throw new Error('未知的模拟操作类型: ' + type + '（可用 key / click / mouse_move）');
      }
    }
    return out.sort((x, y) => x.at - y.at);
  }

  function errText(a) {
    if (a == null) return String(a);
    if (typeof a !== 'object') return String(a);
    const engine = a.error && a.error.error && a.error.error.description;
    if (engine) return String(engine);
    if (a.message) return String(a.message);
    try {
      const s = JSON.stringify(a, (k, v) => (v && typeof v === 'object' && v.nodeType ? undefined : v));
      if (s && s !== '{}') return s.slice(0, 300);
    } catch (e) {}
    const keys = Object.keys(a).slice(0, 8);
    return keys.length ? '{' + keys.map((k) => k + ':' + String(a[k]).slice(0, 40)).join(', ') + '}' : String(a);
  }

  let frameCount = 0;
  let counting = false;
  function countFrames(on) {
    counting = on;
    if (!on) return;
    const tick = () => { frameCount++; if (counting) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  let busy = false;
  async function run(opts) {
    if (busy) throw new Error('作品正在测试运行中');
    return B().keepAwake(() => runAwake(opts));
  }
  async function runAwake(opts) {
    busy = true;
    const o = opts || {};
    const br = B();
    const seconds = Math.max(0.5, Math.min(Number(o.seconds) || 3, 30));
    const timeline = normalizeActions(o.actions);
    const errors = [];
    const origErr = console.error;
    const onErr = (e) => errors.push(errText(e && e.error ? e.error : e).slice(0, 300));
    console.error = function () { try { errors.push(Array.from(arguments).map(errText).join(' ').slice(0, 300)); } catch (e) {} return origErr.apply(this, arguments); };
    window.addEventListener('error', onErr);
    const done = [];
    const shots = [];
    const trace = {};
    let watch = null;
    try { watch = br.watchRuntimeErrors(); } catch (e) { watch = null; }
    countFrames(true);
    try {
      if (br.isRunning()) { br.clickRun(); for (let i = 0; i < 20 && br.isRunning(); i++) await sleep(100); }
      const start = initialState();
      br.clickRun();
      for (let i = 0; i < 30 && !br.isRunning(); i++) await sleep(100);
      if (!br.isRunning()) {
        await sleep(200);
        const why = watch && watch.list().length ? watch.list() : [...new Set(errors)].slice(0, 8);
        throw new Error('作品没能启动' + (why.length ? '，运行报错：\n' + why.join('\n') + '\n按报错里的角色和积木 #id 用 read_scripts 定位并自己修复。' : '，编辑器没有给出报错信息'));
      }
      const t0 = performance.now();
      const elapsed = () => (performance.now() - t0) / 1000;
      const sampleEvery = Math.max(0.25, seconds / 12);
      let nextSample = 0;
      const shotTimes = [seconds / 2];
      let ai = 0;
      while (elapsed() < seconds) {
        if (o.signal && o.signal.aborted) {
          if (br.isRunning()) br.clickRun();
          throw Object.assign(new Error('已停止'), { name: 'AbortError' });
        }
        const t = elapsed();
        while (ai < timeline.length && timeline[ai].at <= t) {
          const act = timeline[ai++];
          try { await act.run(); if (!act.silent) done.push(act.desc); } catch (e) { done.push((act.desc || '操作') + ' 失败: ' + e.message); }
        }
        if (t >= nextSample) {
          nextSample += sampleEvery;
          const live = liveState();
          for (const [n, a] of Object.entries(live.actors)) if (a.x !== undefined) (trace[n] = trace[n] || []).push([round(t, 1), Math.round(a.x), Math.round(a.y)]);
        }
        if (shotTimes.length && t >= shotTimes[0]) { shotTimes.shift(); try { shots.push(await br.screenshot()); } catch (e) {} }
        await sleep(40);
      }
      const end = liveState();
      try { shots.push(await br.screenshot()); } catch (e) {}
      if (!o.keepRunning && br.isRunning()) { br.clickRun(); for (let i = 0; i < 20 && br.isRunning(); i++) await sleep(100); }
      const known = watch ? watch.details() : [];
      const errs = [...new Set([...(watch ? watch.list() : []), ...errors.filter((e) => !known.includes(e))])].slice(0, 15);
      const checks = evaluate(o.expect, start, end, errs);
      const d = diff(start, end);
      const moving = {};
      for (const [n, pts] of Object.entries(trace)) {
        const xs = pts.map((p) => p[1]);
        const ys = pts.map((p) => p[2]);
        if (Math.max(...xs) - Math.min(...xs) >= 2 || Math.max(...ys) - Math.min(...ys) >= 2) moving[n] = pts.map((p) => p[0] + 's(' + p[1] + ',' + p[2] + ')').join(' ');
      }
      return {
        seconds, still_running: br.isRunning(), errors: errs, actions: done, start, end,
        changes: d.lines, unchanged: d.unchanged, trace: moving, checks,
        passed: checks.length ? checks.every((c) => c.pass) && !errs.length : errs.length ? false : null,
        screenshots: shots,
      };
    } finally {
      if (watch) watch.stop();
      countFrames(false);
      console.error = origErr;
      window.removeEventListener('error', onErr);
      busy = false;
    }
  }

  function format(r) {
    const L = [];
    L.push('运行了 ' + r.seconds + ' 秒' + (r.still_running ? '（仍在运行）' : '（已停止）') + (r.end.scene ? '，结束时在场景「' + r.end.scene + '」' : ''));
    L.push('报错: ' + (r.errors.length ? '\n  ' + r.errors.join('\n  ') + '\n  （按报错里的角色和积木 #id 用 read_scripts 定位并自己修复）' : '无'));
    if (r.actions.length) L.push('模拟操作: ' + r.actions.join('；'));
    L.push('状态变化（初始 → 结束）:' + (r.changes.length ? '\n  ' + r.changes.join('\n  ') : ' 无任何变化'));
    if (r.unchanged.length) L.push('没有变化的角色: ' + r.unchanged.join('、'));
    const tr = Object.entries(r.trace);
    if (tr.length) L.push('运动轨迹（时间(x,y)）:\n' + tr.map(([n, s]) => '  「' + n + '」 ' + s).join('\n'));
    const vars = Object.entries(r.end.variables);
    if (vars.length) L.push('结束时变量: ' + vars.map(([k, v]) => k + '=' + JSON.stringify(v)).join('，'));
    if (r.checks.length) {
      L.push('预期检查:\n' + r.checks.map((c) => '  ' + (c.pass ? '✅' : '❌') + ' ' + c.desc + '（实际 ' + c.actual + '）').join('\n'));
      L.push('结论: ' + (r.passed ? '全部通过' : r.checks.filter((c) => !c.pass).length + ' 项未通过' + (r.errors.length ? '，且有运行报错' : '')));
    }
    return L.join('\n');
  }

  KA.runtime = { run, format, liveState, initialState, keySpec, clickActor, mouseMove, OPS, get busy() { return busy; } };
})();
