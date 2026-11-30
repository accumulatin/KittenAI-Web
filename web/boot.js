(function () {
  'use strict';
  const KA = window.KittenAgent;
  if (!KA || KA.loaded) return;
  KA.loaded = true;
  const mount = () => {
    const started = Date.now();
    const timer = setInterval(() => {
      let ready = false;
      try { ready = KA.bridge.isReady() && !!document.getElementById('kitten_header'); } catch (e) { ready = false; }
      if (ready) {
        clearInterval(timer);
        try { KA.ui.mount(); } catch (e) { console.error('[KittenAgent] mount', e); }
      } else if (Date.now() - started > 10 * 60 * 1000) clearInterval(timer);
    }, 500);
  };
  (KA.webStorage ? KA.webStorage.init() : Promise.resolve()).then(mount, mount);
})();
