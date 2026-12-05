(function () {
  if (window.KittenAgent && window.KittenAgent.loaded) return;
  const self = document.currentScript && document.currentScript.src;
  const base = self ? self.replace(/[^/]*$/, '') : './kitten_agent/';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  KA.loaded = true;
  KA.version = '1.8.1';
  KA.cssHref = base + 'agent.css?v=' + KA.version;
  if (!document.getElementById('kitten-agent-style')) {
    const link = document.createElement('link');
    link.id = 'kitten-agent-style';
    link.rel = 'stylesheet';
    link.href = KA.cssHref;
    document.head.appendChild(link);
  }
  const files = ['bridge.js', 'llm.js', 'runtime.js', 'validator.js', 'context.js', 'memory.js', 'planner.js', 'tools.js', 'orchestrator.js', 'agent.js', 'ui.js'];
  const load = (i) => {
    if (i >= files.length) return waitAndMount();
    const s = document.createElement('script');
    s.src = base + files[i] + '?v=' + KA.version;
    s.onload = () => load(i + 1);
    s.onerror = () => console.error('[KittenAgent] 加载失败: ' + files[i]);
    document.body.appendChild(s);
  };
  function waitAndMount() {
    const started = Date.now();
    const timer = setInterval(() => {
      let ready = false;
      try { ready = KA.bridge.isReady() && !!document.getElementById('kitten_header'); } catch (e) { ready = false; }
      if (ready) {
        clearInterval(timer);
        try { KA.ui.mount(); } catch (e) { console.error('[KittenAgent] mount', e); }
      } else if (Date.now() - started > 10 * 60 * 1000) {
        clearInterval(timer);
      }
    }, 500);
  }
  load(0);
})();
