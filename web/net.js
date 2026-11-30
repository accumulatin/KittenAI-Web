(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  if (typeof window.require === 'function' || KA.webFetch) return;

  // The extension's isolated-world relay marks the page; requests the page itself may not make
  // (CORS) are sent through it and executed by the extension's background worker.
  const available = () => document.documentElement.hasAttribute('data-ka-relay');
  const pending = new Map();
  let seq = 0;
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.__ka !== 'res') return;
    const p = pending.get(ev.data.id);
    if (p) p(ev.data);
  });

  function webFetch(url, init) {
    const id = 'f' + Date.now().toString(36) + (++seq);
    const signal = init && init.signal;
    return new Promise((resolve, reject) => {
      let ctrl = null;
      let settled = false;
      const abortErr = () => Object.assign(new Error('已停止'), { name: 'AbortError' });
      const finish = () => { pending.delete(id); if (signal) signal.removeEventListener('abort', onAbort); };
      const fail = (e) => { finish(); if (!settled) { settled = true; reject(e); } else if (ctrl) { try { ctrl.error(e); } catch (x) {} } };
      function onAbort() { window.postMessage({ __ka: 'req', op: 'abort', id }, location.origin); fail(abortErr()); }
      if (signal) { if (signal.aborted) return reject(abortErr()); signal.addEventListener('abort', onAbort); }
      const stream = new ReadableStream({ start(c) { ctrl = c; } });
      const enc = new TextEncoder();
      pending.set(id, (m) => {
        if (m.error) return fail(new Error(m.error));
        if (m.status != null && !settled) { settled = true; resolve(new Response(stream, { status: m.status })); }
        if (m.chunk) ctrl.enqueue(enc.encode(m.chunk));
        if (m.done) { finish(); try { ctrl.close(); } catch (x) {} }
      });
      window.postMessage({ __ka: 'req', op: 'fetch', id, url, method: (init && init.method) || 'GET', headers: (init && init.headers) || {}, body: init && init.body }, location.origin);
    });
  }
  webFetch.available = available;
  KA.webFetch = webFetch;
})();
