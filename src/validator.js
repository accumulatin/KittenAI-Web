(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const B = () => KA.bridge;

  function typeOf(v) { return Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v; }
  function coerce(v, spec) {
    if (!spec || !spec.type || v === undefined) return { v };
    const t = spec.type;
    const have = typeOf(v);
    if (t === have) return { v };
    if (t === 'number' && have === 'string' && v.trim() !== '' && !isNaN(Number(v))) return { v: Number(v) };
    if (t === 'integer' && (have === 'number' || (have === 'string' && /^-?\d+$/.test(v.trim())))) return { v: Math.round(Number(v)) };
    if (t === 'boolean' && have === 'string' && /^(true|false)$/i.test(v)) return { v: /^true$/i.test(v) };
    if (t === 'string' && (have === 'number' || have === 'boolean')) return { v: String(v) };
    if ((t === 'array' || t === 'object') && have === 'string') {
      try { const p = JSON.parse(v); if (typeOf(p) === t) return { v: p }; } catch (e) {}
    }
    if (t === 'array' && (have === 'object' || have === 'string' || have === 'number') && v !== '') return { v: [v] };
    return { err: '应为 ' + t + '，实际是 ' + have };
  }
  const ENUM_ALIASES = { actor: 'local', sprite: 'local', private: 'local', '局部': 'local', '私有': 'local', all: 'global', public: 'global', '全局': 'global' };
  function checkArgs(schema, args) {
    const errors = [];
    const out = Object.assign({}, args || {});
    const props = (schema && schema.properties) || {};
    for (const r of (schema && schema.required) || []) {
      if (out[r] === undefined || out[r] === null || out[r] === '') errors.push('缺少必填参数 ' + r);
    }
    for (const [k, spec] of Object.entries(props)) {
      if (out[k] === undefined || out[k] === null) continue;
      const c = coerce(out[k], spec);
      if (c.err) { errors.push('参数 ' + k + ' ' + c.err); continue; }
      out[k] = c.v;
      if (spec.enum && !spec.enum.includes(out[k]) && typeof out[k] === 'string') {
        const low = out[k].trim().toLowerCase();
        const hit = spec.enum.find((e) => String(e).toLowerCase() === low) || (ENUM_ALIASES[low] && spec.enum.find((e) => e === ENUM_ALIASES[low]));
        if (hit !== undefined) out[k] = hit;
      }
      if (spec.enum && !spec.enum.includes(out[k])) errors.push('参数 ' + k + ' 只能是 ' + spec.enum.join(' / ') + '，收到 ' + JSON.stringify(out[k]));
      if (spec.type === 'array' && spec.items && spec.items.type === 'object' && spec.items.required) {
        out[k].forEach((it, i) => {
          for (const r of spec.items.required) if (!it || it[r] === undefined || it[r] === '') errors.push(k + '[' + i + '] 缺少 ' + r);
        });
      }
    }
    return { ok: !errors.length, errors, args: out };
  }

  function checkXml(xml, entity) {
    try {
      const { tops, warnings } = B().prepareXml(xml, entity);
      return { ok: true, errors: [], warnings, count: tops.length };
    } catch (e) {
      return { ok: false, errors: [e.message], warnings: [] };
    }
  }

  const UUIDISH = /^[0-9a-f]{8}-[0-9a-f]{4}-|^[A-Za-z0-9]{20,}$/;
  const REF_SKIP = new Set(['NUM', 'TEXT', 'MESSAGE', 'BOOL', 'COLOUR', 'COLOR', 'param_name', 'procedure_name']);
  const REF_FIELDS = new Set(['style_id', 'sprite', 'sprite1', 'sprite2', 'valname', 'VAR', 'scene', 'sound_id']);
  const SENDERS = new Set(['self_broadcast', 'self_broadcast_and_wait']);
  const RECEIVERS = new Set(['self_listen']);

  function messageOf(el) {
    const C = B().childEls;
    const v = C(el, 'value').find((x) => x.getAttribute('name') === 'message');
    if (!v) return null;
    const inner = C(v, 'block')[0] || C(v, 'shadow')[0];
    if (!inner) return null;
    const f = C(inner, 'field')[0];
    return inner.getAttribute('type') === 'broadcast_input' || inner.getAttribute('type') === 'text' ? (f ? f.textContent : '') : null;
  }

  function label(el, names) {
    try { return B().renderLabel(el, names).text.slice(0, 40); } catch (e) { return el.getAttribute('type'); }
  }

  function analyzeEntity(id, acc) {
    const br = B();
    const ent = br.entityById(id);
    if (!ent) return [];
    const name = ent.obj.name;
    const sceneId = ent.kind === 'scene' ? id : ent.obj.scene;
    const names = br.nameMaps();
    const defs = br.blockDefs();
    const doc = br.getDoc();
    const known = new Set(Object.keys(names));
    for (const s of Object.values(doc.theatre.styles || {})) if (s && s.id) known.add(s.id);
    for (const [k, v] of Object.entries(doc.broadcasts || {})) if (Array.isArray(v)) { known.add(k); v.forEach((m) => known.add(m)); }
    let docText = null;
    const existsInDoc = (v) => {
      if (docText == null) {
        try { docText = JSON.stringify(doc, (k, val) => (k === 'block_data_json' ? undefined : val)); } catch (e) { docText = ''; }
      }
      return !docText || docText.includes('"' + v + '"');
    };
    const issues = [];
    const push = (level, msg) => issues.push({ level, entity: name, msg });
    const scripts = br.scriptsFromJson(ent.obj.block_data_json, false);
    scripts.forEach((s, i) => {
      let root;
      try { root = br.parseXml(s.xml).firstElementChild; } catch (e) { push('error', '脚本 ' + (i + 1) + ' 无法解析'); return; }
      if (!root) return;
      const tag = '脚本' + (i + 1) + '「' + label(root, names) + '」';
      const sh = br.defShape(defs[root.getAttribute('type')]);
      if (sh && sh.output) push('warning', tag + ' 是一块游离的数值/布尔积木，没有放进任何积木的输入里，不会起作用');
      else if (sh && sh.prev) push('warning', tag + ' 没有以事件（帽子）积木开头，永远不会被执行');
      else if (sh && !sh.prev && !sh.output) {
        const hasBody = sh.statements.some((n) => br.childEls(root, 'statement').some((x) => x.getAttribute('name') === n && x.firstElementChild)) || br.childEls(root, 'next').some((x) => x.firstElementChild);
        if (!hasBody) push('info', tag + ' 下面还没有任何积木');
      }
      for (const el of [root, ...root.getElementsByTagName('*')]) {
        const tn = el.tagName;
        if (tn === 'block' || tn === 'shadow') {
          const type = el.getAttribute('type');
          if (!Blockly.Blocks[type]) push('error', tag + ' 含有未知积木 ‹' + type + '›');
          if (el.getAttribute('disabled') === 'true') push('info', tag + ' 中的 ‹' + type + '› 已被禁用');
          if (SENDERS.has(type) || RECEIVERS.has(type)) {
            const m = messageOf(el);
            if (m === '?' || m === '') push('error', tag + ' 中 ‹' + type + '› 的广播名丢失（显示为 ?），请重新设置消息名');
            else if (m != null) {
              const bucket = SENDERS.has(type) ? acc.senders : acc.receivers;
              (bucket[sceneId] = bucket[sceneId] || {})[m] = name;
            }
          }
        } else if (tn === 'empty') {
          const holder = el.parentElement;
          const owner = holder && holder.parentElement;
          if (owner && owner.getAttribute && holder.tagName === 'value') push('warning', tag + ' 中 ‹' + owner.getAttribute('type') + '› 的输入 ' + holder.getAttribute('name') + ' 是空的（条件为空时视为“否”）');
        } else if (tn === 'field') {
          const n = el.getAttribute('name');
          const v = el.textContent || '';
          const owner = el.parentElement;
          if (v === '?' && !['NUM', 'TEXT', 'MESSAGE'].includes(n) && owner && (owner.tagName === 'block' || REF_FIELDS.has(n))) {
            push('error', tag + ' 中 ‹' + owner.getAttribute('type') + '› 的下拉框 ' + n + ' 是无效值 ?（引用的变量/角色/造型/声音不存在，需先创建再用 set_block_field 重新设置）');
            continue;
          }
          if (REF_SKIP.has(n) || !v || v.startsWith('__')) continue;
          if (REF_FIELDS.has(n) && v !== 'all' && !known.has(v) && !existsInDoc(v)) {
            push('error', tag + ' 中 ‹' + (owner && owner.getAttribute('type')) + '› 的下拉框 ' + n + ' 的值「' + v.slice(0, 20) + '」不是有效的选项（要填对应的 id，可用 set_block_field 按名称重新设置）');
          } else if (UUIDISH.test(v) && !known.has(v) && !existsInDoc(v)) {
            push('error', tag + ' 中 ‹' + (owner && owner.getAttribute('type')) + '› 的字段 ' + n + ' 引用了不存在的角色/变量/造型（' + v.slice(0, 12) + '…）');
          }
        }
      }
    });
    return issues;
  }

  function checkEntities(ids) {
    const acc = { senders: {}, receivers: {} };
    const issues = [];
    for (const id of ids) issues.push(...analyzeEntity(id, acc));
    return { issues, acc };
  }

  function checkEntity(ref) {
    const id = B().resolveEntity(ref);
    return checkEntities([id]).issues;
  }

  function checkProject() {
    const th = B().getDoc().theatre;
    const ids = [...Object.keys(th.scenes), ...Object.keys(th.actors)];
    const { issues, acc } = checkEntities(ids);
    for (const sid of new Set([...Object.keys(acc.senders), ...Object.keys(acc.receivers)])) {
      const sc = th.scenes[sid] ? th.scenes[sid].name : '场景';
      const snd = acc.senders[sid] || {};
      const rcv = acc.receivers[sid] || {};
      for (const m of Object.keys(snd)) if (!(m in rcv)) issues.push({ level: 'warning', entity: snd[m], msg: '广播「' + m + '」在场景「' + sc + '」里没有任何“当收到广播”接收' });
      for (const m of Object.keys(rcv)) if (!(m in snd)) issues.push({ level: 'warning', entity: rcv[m], msg: '「当收到广播 ' + m + '」在场景「' + sc + '」里没有任何积木发送这条广播' });
    }
    return issues;
  }

  const ICON = { error: '⛔', warning: '⚠️', info: 'ℹ️' };
  function format(issues, opts) {
    const list = (issues || []).filter((i) => !(opts && opts.hideInfo) || i.level !== 'info');
    if (!list.length) return '静态检查通过：没有发现问题。';
    const order = { error: 0, warning: 1, info: 2 };
    return list.sort((a, b) => order[a.level] - order[b.level]).slice(0, 30).map((i) => ICON[i.level] + ' [' + i.entity + '] ' + i.msg).join('\n') + (list.length > 30 ? '\n…共 ' + list.length + ' 条' : '');
  }
  function counts(issues) {
    const c = { error: 0, warning: 0, info: 0 };
    for (const i of issues || []) c[i.level]++;
    return c;
  }

  KA.validator = { checkArgs, checkXml, checkEntity, checkProject, format, counts };
})();
