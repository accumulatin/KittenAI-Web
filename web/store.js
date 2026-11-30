(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  if (typeof window.require === 'function' || KA.webStorage) return;

  // agent.js expects synchronous storage, so everything except checkpoints is preloaded into memory
  // and written back to IndexedDB in the background. Checkpoints are large and read on demand.
  const DB = 'kitten-agent';
  const SETTINGS = 'settings';
  const kv = new Map();
  const cpMeta = new Map();
  const cpRecent = new Map();
  let db = null;
  let failed = false;
  const isCp = (kind) => /\/checkpoints$/.test(kind);
  const keyOf = (kind, id) => kind + '|' + id;
  const chan = typeof BroadcastChannel === 'function' ? new BroadcastChannel('kitten-agent-store') : null;

  function open() {
    return new Promise((resolve, reject) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { for (const s of ['kv', 'cp', 'cpmeta']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }
  function readAll(store) {
    return new Promise((resolve, reject) => {
      const out = new Map();
      const req = db.transaction(store, 'readonly').objectStore(store).openCursor();
      req.onsuccess = () => { const c = req.result; if (!c) return resolve(out); out.set(c.key, c.value); c.continue(); };
      req.onerror = () => reject(req.error);
    });
  }
  function report(e) {
    console.warn('[KittenAgent] 浏览器存储写入失败', e);
    if (!failed && KA.agent && KA.agent.sessions && KA.agent.sessions.onError) { failed = true; KA.agent.sessions.onError(e); }
  }
  function put(stores, fn) {
    if (!db) return;
    try {
      const t = db.transaction(stores, 'readwrite');
      fn((s) => t.objectStore(s));
      t.onerror = t.onabort = () => report(t.error);
    } catch (e) { report(e); }
  }
  const announce = (msg) => { try { if (chan) chan.postMessage(msg); } catch (e) {} };
  if (chan) chan.onmessage = (ev) => {
    const m = ev.data || {};
    if (m.t === 'kv') { if (m.v == null) kv.delete(m.k); else kv.set(m.k, m.v); }
    else if (m.t === 'cp') { cpRecent.delete(m.k); if (m.mtime == null) cpMeta.delete(m.k); else cpMeta.set(m.k, m.mtime); }
  };

  function setKv(k, txt) {
    if (txt == null) kv.delete(k); else kv.set(k, txt);
    put(['kv'], (s) => (txt == null ? s('kv').delete(k) : s('kv').put(txt, k)));
    announce({ t: 'kv', k, v: txt });
  }
  function setCp(k, txt) {
    const mtime = txt == null ? null : Date.now();
    if (txt == null) { cpMeta.delete(k); cpRecent.delete(k); } else { cpMeta.set(k, mtime); cpRecent.set(k, txt); }
    while (cpRecent.size > 6) cpRecent.delete(cpRecent.keys().next().value);
    put(['cp', 'cpmeta'], (s) => {
      if (txt == null) { s('cp').delete(k); s('cpmeta').delete(k); } else { s('cp').put(txt, k); s('cpmeta').put(mtime, k); }
    });
    announce({ t: 'cp', k, mtime });
  }
  function getCp(k) {
    if (cpRecent.has(k)) return Promise.resolve(cpRecent.get(k));
    if (!db || !cpMeta.has(k)) return Promise.resolve(null);
    return new Promise((resolve) => {
      const req = db.transaction('cp', 'readonly').objectStore('cp').get(k);
      req.onsuccess = () => resolve(req.result == null ? null : req.result);
      req.onerror = () => resolve(null);
    });
  }
  const parse = (t) => { try { return t == null ? null : JSON.parse(t); } catch (e) { return null; } };

  let ready = null;
  KA.webStorage = {
    dir: null,
    web: true,
    init() {
      if (ready) return ready;
      ready = (async () => {
        try {
          db = await open();
          for (const [k, v] of await readAll('kv')) kv.set(k, v);
          for (const [k, v] of await readAll('cpmeta')) cpMeta.set(k, v);
        } catch (e) {
          db = null;
          console.warn('[KittenAgent] 无法打开浏览器存储，聊天记录只保留到关闭页面为止', e);
        }
      })();
      return ready;
    },
    readSettings() { return parse(kv.get(SETTINGS)); },
    writeSettings(txt) { setKv(SETTINGS, txt); },
    write(kind, id, obj) {
      const txt = JSON.stringify(obj);
      if (isCp(kind)) setCp(keyOf(kind, id), txt); else setKv(keyOf(kind, id), txt);
    },
    read(kind, id) {
      const k = keyOf(kind, id);
      return isCp(kind) ? parse(cpRecent.get(k)) : parse(kv.get(k));
    },
    async readAsync(kind, id) {
      const k = keyOf(kind, id);
      return isCp(kind) ? parse(await getCp(k)) : parse(kv.get(k));
    },
    remove(kind, id) {
      const k = keyOf(kind, id);
      if (isCp(kind)) { if (cpMeta.has(k) || cpRecent.has(k)) setCp(k, null); } else if (kv.has(k)) setKv(k, null);
    },
    move(fromKind, toKind, id) {
      const from = keyOf(fromKind, id);
      const to = keyOf(toKind, id);
      if (!isCp(fromKind)) { if (kv.has(from)) { setKv(to, kv.get(from)); setKv(from, null); } return; }
      getCp(from).then((txt) => { if (txt == null) return; setCp(to, txt); setCp(from, null); });
    },
    list(kind) {
      const pre = kind + '|';
      const src = isCp(kind) ? cpMeta : kv;
      const out = [];
      for (const [k, v] of src) if (k.startsWith(pre) && k.indexOf('|', pre.length) < 0) out.push({ id: k.slice(pre.length), mtime: isCp(kind) ? v : 0 });
      return out;
    },
  };
})();
