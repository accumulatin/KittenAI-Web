(function () {
  'use strict';
  // Runs the agent in the page itself; content_scripts "world": "MAIN" would need Chrome 111+.
  const war = chrome.runtime.getManifest().web_accessible_resources || [];
  const file = war.length && war[0].resources.find((f) => /kitten-agent\.js$/.test(f));
  if (!file) return;
  const s = document.createElement('script');
  s.src = chrome.runtime.getURL(file);
  s.onload = () => s.remove();
  (document.head || document.documentElement).appendChild(s);
})();
