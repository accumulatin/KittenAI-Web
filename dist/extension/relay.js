(function () {
  'use strict';
  document.documentElement.setAttribute('data-ka-relay', chrome.runtime.getManifest().version);
  const ports = new Map();
  const reply = (id, m) => window.postMessage(Object.assign({ __ka: 'res', id }, m), location.origin);
  window.addEventListener('message', (ev) => {
    const d = ev.data;
    if (ev.source !== window || !d || d.__ka !== 'req') return;
    if (d.op === 'abort') {
      const p = ports.get(d.id);
      if (p) { ports.delete(d.id); try { p.postMessage({ abort: true }); p.disconnect(); } catch (e) {} }
      return;
    }
    if (d.op !== 'fetch') return;
    let port;
    try { port = chrome.runtime.connect({ name: 'ka-fetch' }); } catch (e) { return reply(d.id, { error: '浏览器扩展已更新或被停用，请刷新页面' }); }
    ports.set(d.id, port);
    // An idle extension service worker is stopped after ~30 s; long model thinking can be silent that long.
    const ping = setInterval(() => { try { port.postMessage({ ping: true }); } catch (e) {} }, 15000);
    const end = () => { clearInterval(ping); ports.delete(d.id); };
    port.onMessage.addListener((m) => {
      reply(d.id, m);
      if (m.done || m.error) { end(); try { port.disconnect(); } catch (e) {} }
    });
    port.onDisconnect.addListener(() => { if (ports.has(d.id)) { end(); reply(d.id, { error: '与浏览器扩展的连接中断' }); } });
    port.postMessage({ url: d.url, method: d.method, headers: d.headers, body: d.body });
  });
})();
