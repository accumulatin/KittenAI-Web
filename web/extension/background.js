'use strict';

function allowed(url) {
  let u;
  try { u = new URL(url); } catch (e) { return false; }
  if (u.protocol === 'https:') return !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(u.hostname);
  return u.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname);
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'ka-fetch') return;
  const ctrl = new AbortController();
  let started = false;
  const send = (m) => { try { port.postMessage(m); } catch (e) { ctrl.abort(); } };
  port.onDisconnect.addListener(() => ctrl.abort());
  port.onMessage.addListener(async (m) => {
    if (m.ping) return;
    if (m.abort) return ctrl.abort();
    if (started) return;
    started = true;
    if (!allowed(m.url)) return send({ error: '扩展不允许访问这个地址：' + m.url });
    try {
      const res = await fetch(m.url, { method: m.method || 'POST', headers: m.headers || {}, body: m.body, signal: ctrl.signal, credentials: 'omit' });
      send({ status: res.status });
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        send({ chunk: dec.decode(value, { stream: true }) });
      }
      send({ done: true });
    } catch (e) {
      if (!ctrl.signal.aborted) send({ error: '网络错误：' + (e && e.message ? e.message : e) });
    }
  });
});
