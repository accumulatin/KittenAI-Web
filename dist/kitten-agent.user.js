// ==UserScript==
// @name         KittenAI 助手（源码编辑器 4.0 网页版）
// @namespace    kitten-agent
// @version      1.8.3
// @description  在 kitten4.codemao.cn 网页版编辑器里使用 AI 助手
// @homepageURL  https://github.com/accumulatin/KittenAI-Web
// @supportURL   https://github.com/accumulatin/KittenAI-Web/issues
// @updateURL    https://raw.githubusercontent.com/accumulatin/KittenAI-Web/main/dist/kitten-agent.user.js
// @downloadURL  https://raw.githubusercontent.com/accumulatin/KittenAI-Web/main/dist/kitten-agent.user.js
// @license      MIT
// @match        https://kitten4.codemao.cn/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(function () {
  if (document.getElementById('kitten-agent-style')) return;
  const st = document.createElement('style');
  st.id = 'kitten-agent-style';
  st.textContent = ".ka-panel {\n  --ka-bg: #ffffff;\n  --ka-text: #1f1f1f;\n  --ka-sub: #6b6b6b;\n  --ka-muted: #9b9b9b;\n  --ka-faint: #c4c4c4;\n  --ka-line: #ededed;\n  --ka-stroke: #e3e3e3;\n  --ka-hover: #f5f5f5;\n  --ka-add: #1a7f37;\n  --ka-del: #cf222e;\n  /* Above the editor's layout layers (<= 80) but below its dropdowns (90) and dialogs (100+). */\n  position: fixed; top: 0; right: 0; bottom: 0; z-index: 85;\n  display: none; flex-direction: column;\n  background: var(--ka-bg); color: var(--ka-text);\n  border-left: 1px solid var(--ka-line);\n  font: 13px/1.6 \"PingFang SC\", \"Microsoft YaHei\", \"Noto Sans CJK SC\", system-ui, sans-serif;\n  box-sizing: border-box; user-select: text;\n}\n.ka-panel * { box-sizing: border-box; flex-shrink: 1; }\n/* The editor marks every element user-select: none; re-enable text selection inside the panel. */\n.ka-panel, .ka-panel * { -webkit-user-select: text; user-select: text; }\n.ka-panel button, .ka-panel button *, .ka-panel svg, .ka-header, .ka-input-bar, .ka-menu, .ka-menu *, .ka-rs, .ka-jump, .ka-user-tools, .ka-edit-bar,\n.ka-panel.resizing, .ka-panel.resizing * { -webkit-user-select: none; user-select: none; }\n.ka-panel.open { display: flex; }\n.ka-panel.floating { box-shadow: -6px 4px 24px rgba(0, 0, 0, .10); }\n.ka-panel ::selection { background: #cfe3ff; }\n.ka-rs { position: absolute; z-index: 6; display: none; }\n.ka-panel.free .ka-rs, .ka-resizer { display: block; }\n.ka-resizer { left: -3px; top: 0; bottom: 0; width: 6px; cursor: ew-resize; }\n.ka-resizer:hover { background: rgba(0, 0, 0, .08); }\n.ka-panel.free { border: 1px solid var(--ka-stroke); border-radius: 10px; box-shadow: 0 12px 40px rgba(0, 0, 0, .18); overflow: hidden; }\n.ka-panel.free .ka-resizer { left: 0; width: 5px; background: none; }\n.ka-rs-r { right: 0; top: 0; bottom: 0; width: 5px; cursor: ew-resize; }\n.ka-rs-t { top: 0; left: 0; right: 0; height: 4px; cursor: ns-resize; }\n.ka-rs-b { bottom: 0; left: 0; right: 0; height: 5px; cursor: ns-resize; }\n.ka-rs-tl, .ka-rs-tr, .ka-rs-bl, .ka-rs-br { width: 12px; height: 12px; z-index: 7; }\n.ka-rs-tl { top: 0; left: 0; cursor: nwse-resize; }\n.ka-rs-tr { top: 0; right: 0; cursor: nesw-resize; }\n.ka-rs-bl { bottom: 0; left: 0; cursor: nesw-resize; }\n.ka-rs-br { bottom: 0; right: 0; cursor: nwse-resize; }\n.ka-snap { position: fixed; top: 0; right: 0; bottom: 0; z-index: 84; background: rgba(255, 122, 47, .12); border-left: 2px solid rgba(255, 122, 47, .55); pointer-events: none; opacity: 0; transition: opacity .12s; }\n.ka-snap.show { opacity: 1; }\n\n.ka-header { display: flex; align-items: center; justify-content: space-between; height: 40px; padding: 0 6px 0 14px; flex: none; border-bottom: 1px solid var(--ka-line); }\n.ka-title { font-weight: 600; font-size: 13px; color: var(--ka-text); }\n.ka-actions { display: flex; gap: 0; color: var(--ka-muted); }\n.ka-icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border: 0; border-radius: 6px; background: transparent; color: inherit; cursor: pointer; padding: 0; }\n.ka-icon-btn:hover { background: var(--ka-hover); color: var(--ka-text); }\n\n.ka-act { line-height: 22px; }\n.ka-act-head { display: flex; align-items: baseline; gap: 6px; min-width: 0; white-space: nowrap; overflow: hidden; border-radius: 4px; }\n.ka-expandable > .ka-act-head { cursor: pointer; }\n.ka-expandable > .ka-act-head:hover .ka-v { color: #000; }\n.ka-expandable > .ka-act-head:hover .ka-o { color: var(--ka-sub); }\n.ka-v { flex: none; font-weight: 600; color: #444; }\n.ka-o { flex: none; color: var(--ka-muted); max-width: 60%; overflow: hidden; text-overflow: ellipsis; }\n.ka-x { color: var(--ka-faint); overflow: hidden; text-overflow: ellipsis; min-width: 0; }\n.ka-t { flex: none; margin-left: auto; color: var(--ka-faint); font-size: 12px; }\n.ka-add { flex: none; color: var(--ka-add); font-variant-numeric: tabular-nums; }\n.ka-del { flex: none; color: var(--ka-del); font-variant-numeric: tabular-nums; margin-left: -2px; }\n.ka-fail { color: var(--ka-sub); font-weight: 600; flex: none; }\n.ka-error > .ka-act-head .ka-v { color: var(--ka-sub); }\n.ka-act-body { display: none; padding: 2px 0 6px 14px; color: var(--ka-sub); font-size: 12px; line-height: 1.6; }\n.ka-act.open > .ka-act-body { display: block; }\n.ka-pre { white-space: pre-wrap; word-break: break-word; max-height: 260px; overflow: auto; color: var(--ka-sub); }\n.ka-li { color: var(--ka-sub); overflow-wrap: anywhere; }\n.ka-chg { display: flex; flex-wrap: wrap; gap: 0 8px; align-items: baseline; }\n.ka-chg > * { min-width: 0; overflow-wrap: anywhere; }\n.ka-chg .ka-o { flex: 0 1 auto; color: var(--ka-text); max-width: none; }\n.ka-chg .ka-x { color: var(--ka-muted); }\n.ka-act.running > .ka-act-head .ka-v, .ka-status {\n  background: linear-gradient(90deg, #9b9b9b 0%, #9b9b9b 40%, #e2e2e2 50%, #9b9b9b 60%, #9b9b9b 100%);\n  background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent;\n  animation: ka-shimmer 1.6s linear infinite;\n}\n@keyframes ka-shimmer { from { background-position: 100% 0; } to { background-position: -100% 0; } }\n.ka-think > .ka-act-head .ka-v { font-weight: 400; color: var(--ka-muted); }\n.ka-think > .ka-act-head .ka-o { color: var(--ka-faint); }\n.ka-sum { margin-top: 8px; padding: 4px 10px; border: 1px solid var(--ka-stroke); border-radius: 8px; }\n.ka-sum > .ka-act-head .ka-v { color: var(--ka-text); }\n.ka-sum > .ka-act-body { padding: 2px 0 4px; }\n.ka-acts { margin: 0; }\n.ka-work { margin: 8px 0 4px; }\n.ka-work-head { display: flex; align-items: center; gap: 6px; height: 24px; color: var(--ka-muted); cursor: pointer; white-space: nowrap; }\n.ka-work-head:hover { color: var(--ka-text); }\n.ka-work-t { flex: none; }\n.ka-work-n { flex: none; color: var(--ka-faint); }\n.ka-work-chev { flex: none; display: inline-flex; color: var(--ka-faint); transition: transform .18s; }\n.ka-work-head:hover .ka-work-chev, .ka-work-head:hover .ka-work-n { color: var(--ka-sub); }\n.ka-work-rule { flex: 1; min-width: 12px; height: 1px; background: var(--ka-line); }\n.ka-work.open > .ka-work-head { position: sticky; top: -12px; z-index: 1; background: var(--ka-bg); }\n.ka-work.open .ka-work-chev { transform: rotate(90deg); }\n.ka-work-body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .2s ease; }\n.ka-work.open > .ka-work-body { grid-template-rows: 1fr; }\n.ka-work-in { min-height: 0; overflow: hidden; visibility: hidden; transition: visibility 0s .2s; }\n.ka-work.open .ka-work-in { padding-top: 4px; visibility: visible; transition: none; }\n\n.ka-todos { flex: none; padding: 6px 14px; border-bottom: 1px solid var(--ka-line); max-height: 220px; overflow: auto; }\n.ka-plan > .ka-act-head .ka-v { color: var(--ka-text); }\n.ka-plan > .ka-act-body { margin: 4px 0 2px; padding: 8px 10px; border: 1px solid var(--ka-stroke); border-radius: 8px; }\n.ka-plan > .ka-act-body > .ka-pre { margin-bottom: 4px; }\n.ka-step { display: flex; align-items: flex-start; gap: 8px; padding: 1px 0; color: var(--ka-sub); }\n.ka-step-t { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }\n.ka-radio { flex: none; width: 14px; height: 14px; margin-top: 3px; border: 1.5px solid var(--ka-faint); border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; color: #fff; }\n.ka-step-in_progress { color: var(--ka-text); font-weight: 600; }\n.ka-step-in_progress .ka-radio { border-color: var(--ka-text); }\n.ka-step-done { color: var(--ka-muted); }\n.ka-step-done .ka-radio { background: var(--ka-sub); border-color: var(--ka-sub); }\n.ka-step-failed .ka-radio { border-color: var(--ka-sub); border-style: dashed; }\n.ka-step-skipped { color: var(--ka-faint); }\n\n.ka-body { flex: 1; overflow-y: auto; padding: 12px 14px 6px; }\n.ka-welcome { display: none; }\n.ka-msg { margin: 0 0 10px; }\n.ka-user { margin-top: 18px; }\n.ka-list > .ka-user:first-child { margin-top: 0; }\n.ka-user-text { background: #f2f2f2; border-radius: 10px; padding: 8px 12px; color: var(--ka-text); white-space: pre-wrap; word-break: break-word; cursor: text; border: 1px solid transparent; }\n.ka-user-text:hover { border-color: var(--ka-stroke); }\n.ka-user > .ka-x { padding: 2px 12px 0; }\n.ka-user { position: relative; }\n.ka-user-tools { display: flex; justify-content: flex-end; gap: 0; height: 22px; margin: 1px -4px -6px 0; color: var(--ka-faint); opacity: 0; transition: opacity .12s; }\n.ka-user:hover .ka-user-tools { opacity: 1; }\n.ka-user-tools .ka-icon-btn { width: 24px; height: 22px; }\n.ka-panel.busy .ka-user-edit { display: none; }\n.ka-panel.busy .ka-user-text { cursor: auto; }\n.ka-panel.busy .ka-user-text:hover { border-color: transparent; }\n.ka-edit { border: 1px solid #b8b8b8; border-radius: 10px; padding: 8px 10px 6px 12px; background: #fff; }\n.ka-edit-input { display: block; width: 100%; border: 0; outline: 0; resize: none; font: inherit; line-height: 1.5; padding: 0; background: transparent; color: var(--ka-text); max-height: 240px; }\n.ka-edit-bar { display: flex; align-items: center; gap: 6px; margin-top: 6px; }\n.ka-edit-hint { flex: 1; min-width: 0; font-size: 12px; color: var(--ka-muted); }\n.ka-edit-bar .ka-btn { padding: 1px 12px; font-size: 12px; }\n.ka-edit-bar .ka-btn:disabled { opacity: .5; cursor: default; }\n.ka-ctx { min-width: 140px; }\n.ka-menu-hint { flex: none; font-size: 11px; color: var(--ka-faint); }\n.ka-asst { margin-bottom: 4px; }\n.ka-text { word-break: break-word; color: var(--ka-text); margin: 2px 0 4px; }\n.ka-text p { margin: 0 0 6px; }\n.ka-text ul, .ka-text ol { margin: 2px 0 8px; padding-left: 20px; }\n.ka-text code { background: var(--ka-hover); border-radius: 3px; padding: 0 4px; font-family: Consolas, \"Cascadia Mono\", monospace; font-size: 12px; }\n.ka-text a { color: var(--ka-text); text-decoration: underline; }\n.ka-text b { font-weight: 600; }\n.ka-h1, .ka-h2 { font-size: 14px; font-weight: 600; margin: 8px 0 4px; }\n.ka-h3, .ka-h4 { font-weight: 600; margin: 6px 0 2px; }\n.ka-code { color: var(--ka-sub); font: 11.5px/1.5 Consolas, \"Cascadia Mono\", monospace; white-space: pre-wrap; word-break: break-all; max-height: 260px; overflow: auto; margin: 4px 0; padding-left: 10px; border-left: 2px solid var(--ka-line); }\n.ka-note .ka-text { color: var(--ka-muted); }\n.ka-sys { color: var(--ka-muted); font-size: 12px; }\n.ka-sys-err { color: var(--ka-text); white-space: pre-wrap; }\n.ka-shots { display: flex; gap: 6px; margin-top: 4px; }\n.ka-shot { height: 110px; border-radius: 4px; cursor: zoom-in; background: #fafafa; }\n.ka-approve { display: flex; align-items: baseline; gap: 10px; padding: 0 0 4px 14px; }\n.ka-lightbox { position: absolute; inset: 0; background: rgba(0, 0, 0, .55); display: flex; align-items: center; justify-content: center; z-index: 10; cursor: zoom-out; }\n.ka-lightbox img { max-width: 92%; max-height: 92%; border-radius: 6px; background: #fff; }\n.ka-link { border: 0; background: none; color: var(--ka-muted); cursor: pointer; font: inherit; font-size: 12px; padding: 0; }\n.ka-link:hover { color: var(--ka-text); text-decoration: underline; }\n.ka-link-strong { color: var(--ka-text); font-weight: 600; }\n.ka-act-body .ka-link { margin-top: 4px; }\n\n.ka-composer { position: relative; flex: none; padding: 6px 12px 10px; background: var(--ka-bg); }\n.ka-jump { position: absolute; top: -40px; left: 50%; transform: translateX(-50%); width: 30px; height: 30px; border: 0; border-radius: 50%; background: #fff; color: var(--ka-sub); box-shadow: 0 1px 4px rgba(0, 0, 0, .16); cursor: pointer; display: none; align-items: center; justify-content: center; padding: 0; z-index: 2; }\n.ka-jump.show { display: inline-flex; }\n.ka-jump:hover { color: var(--ka-text); box-shadow: 0 1px 6px rgba(0, 0, 0, .22); }\n.ka-status { font-size: 12px; padding: 0 2px 4px; }\n.ka-queue { display: flex; flex-direction: column; margin: 0 0 6px; padding: 3px 4px 3px 10px; border: 1px solid var(--ka-stroke); border-radius: 10px; background: #fafafa; max-height: 132px; overflow-y: auto; }\n.ka-q { display: flex; align-items: center; gap: 8px; min-height: 24px; font-size: 12px; }\n.ka-q-tag { flex: none; color: var(--ka-faint); }\n.ka-q-now .ka-q-tag { color: var(--ka-text); font-weight: 600; }\n.ka-q-text { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--ka-text); }\n.ka-q .ka-icon-btn { flex: none; width: 22px; height: 22px; color: var(--ka-faint); }\n.ka-q .ka-icon-btn:hover { color: var(--ka-text); background: #eee; }\n.ka-q .ka-icon-btn svg { width: 13px; height: 13px; }\n.ka-input-wrap { display: flex; flex-direction: column; border: 1px solid #e2e2e2; border-radius: 12px; padding: 8px 8px 6px 12px; background: #fff; cursor: text; }\n.ka-input-wrap:focus-within { border-color: #b8b8b8; }\n.ka-input { width: 100%; border: 0; outline: 0; resize: none; font: inherit; line-height: 1.5; padding: 0; height: 40px; max-height: 200px; background: transparent; color: var(--ka-text); }\n.ka-input::placeholder { color: var(--ka-faint); }\n.ka-input-bar { display: flex; align-items: center; gap: 2px; margin: 4px 0 0 -6px; cursor: default; }\n.ka-input-gap { flex: 1; }\n.ka-pick { display: inline-flex; align-items: center; gap: 4px; height: 26px; min-width: 0; max-width: 190px; padding: 0 6px 0 8px; border: 0; border-radius: 7px; background: transparent; color: var(--ka-sub); font: inherit; font-size: 12px; cursor: pointer; white-space: nowrap; }\n.ka-pick:hover, .ka-pick.open { background: var(--ka-hover); color: var(--ka-text); }\n.ka-pick-label { overflow: hidden; text-overflow: ellipsis; }\n.ka-pick-pre { color: var(--ka-faint); }\n.ka-pick-caret { display: inline-flex; color: var(--ka-faint); transition: transform .12s; }\n.ka-pick.open .ka-pick-caret { transform: rotate(180deg); }\n.ka-send { flex: none; width: 28px; height: 28px; border: 0; border-radius: 50%; background: #1f1f1f; color: #fff; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }\n.ka-send svg { width: 14px; height: 14px; }\n.ka-send:hover { background: #000; }\n.ka-menu { position: absolute; z-index: 30; min-width: 170px; max-width: 280px; padding: 4px; background: #fff; border: 1px solid var(--ka-stroke); border-radius: 10px; box-shadow: 0 8px 24px rgba(0, 0, 0, .10); }\n.ka-menu-title { padding: 4px 8px 2px; font-size: 11px; color: var(--ka-faint); }\n.ka-menu-item { display: flex; align-items: center; gap: 10px; padding: 5px 8px; border-radius: 6px; cursor: pointer; color: var(--ka-sub); }\n.ka-menu-item:hover { background: var(--ka-hover); color: var(--ka-text); }\n.ka-menu-item.active { color: var(--ka-text); font-weight: 600; }\n.ka-menu-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.ka-menu-check { flex: none; width: 12px; display: inline-flex; color: var(--ka-text); }\n.ka-menu-sep { height: 1px; margin: 4px 6px; background: var(--ka-line); }\n\n.ka-btn { border: 1px solid #dedede; background: #fff; color: var(--ka-text); border-radius: 6px; padding: 3px 14px; font: inherit; cursor: pointer; }\n.ka-btn:hover { border-color: #b8b8b8; }\n.ka-btn-primary { background: #1f1f1f; border-color: #1f1f1f; color: #fff; }\n.ka-btn-primary:hover { background: #000; }\n.ka-page { position: absolute; inset: 0; background: var(--ka-bg); display: flex; flex-direction: column; z-index: 5; }\n.ka-page-head { display: flex; align-items: center; justify-content: space-between; height: 40px; padding: 0 6px 0 14px; border-bottom: 1px solid var(--ka-line); font-size: 13px; flex: none; }\n.ka-page-head b { font-weight: 600; flex: none; }\n.ka-page-title { display: flex; align-items: baseline; gap: 8px; min-width: 0; }\n.ka-page-sub { font-size: 12px; color: var(--ka-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.ka-page-body { flex: 1; overflow-y: auto; overflow-x: hidden; padding: 8px 14px 14px; }\n.ka-page-foot { flex: none; display: flex; justify-content: flex-end; gap: 8px; padding: 10px 14px; border-top: 1px solid var(--ka-line); }\n.ka-sec { font-weight: 600; margin: 14px 0 4px; color: var(--ka-text); }\n.ka-field { display: flex; flex-direction: column; margin: 8px 0; }\n.ka-field-l { font-size: 12px; color: var(--ka-sub); margin-bottom: 3px; }\n.ka-field input[type=text], .ka-field input[type=password], .ka-field input[type=number], .ka-field select, .ka-field textarea {\n  width: 100%; border: 1px solid #e2e2e2; border-radius: 6px; padding: 5px 8px; font: inherit; background: #fff; color: var(--ka-text); outline: 0;\n}\n.ka-field input:focus, .ka-field select:focus, .ka-field textarea:focus { border-color: #b8b8b8; }\n.ka-row { display: flex; align-items: center; gap: 4px; }\n.ka-row > input { flex: 1; min-width: 0; }\n.ka-row > .ka-icon-btn { flex: none; }\n.ka-row-gap { gap: 10px; margin: 8px 0; }\n.ka-row-gap > .ka-btn { flex: none; white-space: nowrap; }\n.ka-row-gap > .ka-hint { flex: 1; min-width: 0; margin-top: 0; }\n.ka-secret { -webkit-text-security: disc; }\n.ka-check { display: flex; align-items: center; gap: 6px; margin: 8px 0; cursor: pointer; }\n.ka-hint { font-size: 12px; color: var(--ka-muted); margin-top: 3px; word-break: break-all; }\n.ka-ok { color: var(--ka-text); }\n.ka-bad { color: var(--ka-sub); }\n.ka-muted { color: var(--ka-muted); font-weight: 400; }\n.ka-empty { color: var(--ka-muted); padding: 20px 0; }\n.ka-models .ka-empty { padding: 6px 0; }\n.ka-model-row { display: flex; align-items: center; gap: 2px; padding: 4px 4px 4px 8px; border-radius: 6px; margin: 0 -8px 2px; }\n.ka-model-row:hover { background: var(--ka-hover); }\n.ka-model-info { flex: 1; min-width: 0; cursor: pointer; }\n.ka-model-n { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.ka-model-m { font-size: 12px; color: var(--ka-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.ka-model-row .ka-icon-btn { color: var(--ka-muted); }\n.ka-model-row.off .ka-model-n { color: var(--ka-muted); }\n.ka-add-model { margin: 4px 0; }\n.ka-hist { position: relative; padding: 6px 36px 6px 8px; border-radius: 6px; margin: 0 -8px 2px; cursor: pointer; }\n.ka-hist:hover, .ka-hist.active { background: var(--ka-hover); }\n.ka-hist-t { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.ka-hist-m { font-size: 12px; color: var(--ka-muted); }\n.ka-hist-del { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); color: var(--ka-faint); }\n.ka-hist-del:hover { color: var(--ka-text); }\n.ka-toast { position: absolute; left: 50%; bottom: 110px; transform: translateX(-50%); background: rgba(30, 30, 30, .9); color: #fff; padding: 5px 14px; border-radius: 16px; font-size: 12px; z-index: 20; white-space: nowrap; }\n\n.ka-toggle { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 12px; margin-right: 12px; border-radius: 6px; background: rgba(255, 255, 255, .95); color: #ff6a1a; font: 600 14px \"PingFang SC\", \"Microsoft YaHei\", sans-serif; cursor: pointer; user-select: none; box-shadow: 0 1px 3px rgba(0, 0, 0, .12); }\n.ka-toggle:hover { background: #fff; transform: translateY(-1px); }\n.ka-toggle.active { background: #fff1e6; box-shadow: inset 0 0 0 2px #fff; }\n.ka-toggle-float { position: fixed; right: 18px; bottom: 18px; z-index: 84; height: 40px; border-radius: 20px; background: #ff7a2f; color: #fff; box-shadow: 0 4px 14px rgba(255, 122, 47, .4); }\nhtml.ka-docked body { position: relative; }\n";
  document.head.appendChild(st);
})();
/* KittenAI 助手 网页版 v1.8.3 */
if (!(window.KittenAgent && window.KittenAgent.web)) {
window.KittenAgent = window.KittenAgent || {};
window.KittenAgent.version = '1.8.3';
window.KittenAgent.web = true;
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
;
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
;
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
;
(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const nodeRequire = typeof window.require === 'function' ? window.require : null;

  // context: 该服务商常见模型的最大输入（上下文窗口）tokens，作为「编辑模型」里的默认值，可单独改。
  const PRESETS = [
    { id: 'deepseek', name: 'DeepSeek', provider: 'openai', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-flash', vision: true, context: 65536 },
    { id: 'qwen', name: '通义千问 (阿里云百炼)', provider: 'openai', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus', vision: false, context: 131072 },
    { id: 'kimi', name: 'Kimi (月之暗面)', provider: 'openai', baseUrl: 'https://api.moonshot.cn/v1', model: 'kimi-k2-0905-preview', vision: false, context: 131072 },
    { id: 'glm', name: '智谱 GLM', provider: 'openai', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4.6', vision: false, context: 131072 },
    { id: 'siliconflow', name: '硅基流动 SiliconFlow', provider: 'openai', baseUrl: 'https://api.siliconflow.cn/v1', model: 'deepseek-ai/DeepSeek-V3', vision: false, context: 65536 },
    { id: 'doubao', name: '火山方舟 (豆包)', provider: 'openai', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', model: '', vision: true },
    { id: 'openai', name: 'OpenAI', provider: 'openai', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4.1', vision: true, context: 1048576 },
    { id: 'anthropic', name: 'Anthropic Claude', provider: 'anthropic', baseUrl: 'https://api.anthropic.com', model: 'claude-sonnet-4-5', vision: true, context: 200000 },
    { id: 'openrouter', name: 'OpenRouter', provider: 'openai', baseUrl: 'https://openrouter.ai/api/v1', model: 'anthropic/claude-sonnet-4.5', vision: true, context: 200000 },
    { id: 'ollama', name: 'Ollama (本地)', provider: 'openai', baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen2.5-coder:14b', vision: false },
    { id: 'custom', name: '自定义 (OpenAI 兼容)', provider: 'openai', baseUrl: '', model: '', vision: false },
  ];

  const EFFORTS = ['off', 'low', 'medium', 'high', 'max'];
  // DeepSeek accepts none/low/medium/high/max; OpenAI's top level is xhigh; other compatible APIs stop at high.
  function openAIEffort(e, base) {
    if (!EFFORTS.includes(e)) return '';
    if (e === 'off') return 'none';
    if (e === 'max') return /deepseek/i.test(base) ? 'max' : /api\.openai\.com/.test(base) ? 'xhigh' : 'high';
    return e;
  }

  class LLMError extends Error {
    constructor(message, status) { super(message); this.status = status; }
  }

  function openTunnel(proxyUrl, host, port) {
    const http = nodeRequire('http');
    const p = new URL(proxyUrl);
    return new Promise((resolve, reject) => {
      const headers = { Host: host + ':' + port };
      if (p.username) headers['Proxy-Authorization'] = 'Basic ' + Buffer.from(decodeURIComponent(p.username) + ':' + decodeURIComponent(p.password)).toString('base64');
      const r = http.request({ host: p.hostname, port: p.port || 80, method: 'CONNECT', path: host + ':' + port, headers });
      r.on('connect', (res, socket) => {
        if (res.statusCode !== 200) { socket.destroy(); reject(new LLMError('代理连接失败: HTTP ' + res.statusCode)); } else resolve(socket);
      });
      r.on('error', (e) => reject(new LLMError('代理连接失败: ' + e.message)));
      r.end();
    });
  }

  async function postStream(url, headers, body, { signal, onChunk, proxy, timeoutMs }) {
    if (!nodeRequire) return postStreamFetch(url, headers, body, { signal, onChunk });
    const u = new URL(url);
    const isHttps = u.protocol === 'https:';
    const lib = nodeRequire(isHttps ? 'https' : 'http');
    const port = Number(u.port) || (isHttps ? 443 : 80);
    const data = Buffer.from(JSON.stringify(body), 'utf8');
    const opts = {
      method: 'POST', hostname: u.hostname, port, path: u.pathname + u.search,
      headers: Object.assign({ 'Content-Type': 'application/json', 'Content-Length': data.length, Accept: 'text/event-stream, application/json' }, headers),
    };
    const isLocal = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(u.hostname);
    if (proxy && !isLocal) {
      if (isHttps) {
        const socket = await openTunnel(proxy, u.hostname, port);
        const tls = nodeRequire('tls');
        opts.agent = false;
        opts.createConnection = () => tls.connect({ socket, servername: u.hostname });
      } else {
        const p = new URL(proxy);
        opts.hostname = p.hostname; opts.port = p.port || 80; opts.path = url;
      }
    }
    return new Promise((resolve, reject) => {
      let finished = false;
      const done = (fn, v) => { if (!finished) { finished = true; cleanup(); fn(v); } };
      const r = lib.request(opts, (res) => {
        res.setEncoding('utf8');
        if (res.statusCode < 200 || res.statusCode >= 300) {
          let errBody = '';
          res.on('data', (c) => { errBody += c; });
          res.on('end', () => done(reject, new LLMError(describeHttpError(res.statusCode, errBody), res.statusCode)));
          return;
        }
        res.on('data', (c) => { try { onChunk(c); } catch (e) { done(reject, e); r.destroy(); } });
        res.on('end', () => done(resolve));
        res.on('error', (e) => done(reject, new LLMError('读取响应失败: ' + e.message)));
      });
      const timer = setTimeout(() => { r.destroy(); done(reject, new LLMError('请求超时')); }, timeoutMs || 300000);
      const onAbort = () => { r.destroy(); done(reject, Object.assign(new Error('已停止'), { name: 'AbortError' })); };
      function cleanup() { clearTimeout(timer); if (signal) signal.removeEventListener('abort', onAbort); }
      if (signal) { if (signal.aborted) return onAbort(); signal.addEventListener('abort', onAbort); }
      r.on('error', (e) => done(reject, new LLMError('网络错误: ' + e.message + (e.code === 'ENOTFOUND' ? '（域名无法解析，检查 Base URL 或网络）' : ''))));
      r.write(data);
      r.end();
    });
  }
  const relayed = new Set();
  async function postStreamFetch(url, headers, body, { signal, onChunk }) {
    const init = { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, headers), body: JSON.stringify(body), signal };
    const origin = new URL(url).origin;
    const relay = KA.webFetch && KA.webFetch.available() ? KA.webFetch : null;
    let res;
    if (relay && relayed.has(origin)) res = await relay(url, init);
    else {
      try { res = await fetch(url, init); } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        if (!relay) throw new LLMError('浏览器拦截了对 ' + origin + ' 的请求（跨域限制或网络不通）。这个模型服务不允许网页直接访问：请安装「KittenAI 助手」浏览器扩展版，或换用 DeepSeek、OpenAI、通义千问等支持网页访问的服务。');
        relayed.add(origin);
        res = await relay(url, init);
      }
    }
    if (!res.ok) throw new LLMError(describeHttpError(res.status, await res.text()), res.status);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    for (;;) { const { value, done } = await reader.read(); if (done) break; onChunk(dec.decode(value, { stream: true })); }
  }
  function describeHttpError(status, body) {
    let detail = body;
    try { const j = JSON.parse(body); detail = (j.error && (j.error.message || j.error.msg || JSON.stringify(j.error))) || j.message || j.msg || body; } catch (e) {}
    detail = String(detail || '').slice(0, 600);
    const hint = status === 401 ? '（API Key 无效）' : status === 402 ? '（账户余额不足）' : status === 404 ? '（接口地址或模型名错误）' : status === 429 ? '（请求太频繁或额度用尽）' : '';
    return 'HTTP ' + status + hint + ': ' + detail;
  }

  function sseParser(cb) {
    let buf = '';
    return (chunk) => {
      buf += chunk.replace(/\r\n/g, '\n');
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const raw = buf.slice(0, i);
        buf = buf.slice(i + 2);
        let event = '';
        const data = [];
        for (const line of raw.split('\n')) {
          if (line.startsWith('event:')) event = line.slice(6).trim();
          else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
        }
        if (data.length) cb({ event, data: data.join('\n') });
      }
    };
  }

  function parseDataUrl(u) {
    const m = /^data:([^;]+);base64,(.*)$/.exec(u || '');
    return m ? { mediaType: m[1], data: m[2] } : null;
  }
  function safeJson(s) { try { return s ? JSON.parse(s) : {}; } catch (e) { return null; } }
  let idSeq = 0;
  const genId = () => 'call_' + Date.now().toString(36) + '_' + (idSeq++);

  // Models sometimes write a call into the reply text instead of tool_calls (DeepSeek in long sessions, Hermes/Qwen-style templates).
  const TEXT_CALL_START = /<(tool_call|function_call)>|<｜tool▁calls?▁begin｜>|<｜DSML｜function_calls>/;
  function readJson(s, i) {
    const open = s[i];
    const close = open === '{' ? '}' : ']';
    let depth = 0, str = false, esc = false;
    for (let j = i; j < s.length; j++) {
      const c = s[j];
      if (str) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') str = false; continue; }
      if (c === '"') str = true;
      else if (c === open) depth++;
      else if (c === close && --depth === 0) return { value: safeJson(s.slice(i, j + 1)), end: j + 1 };
    }
    return null;
  }
  function jsonAfter(s, from) {
    const m = /[{[]/.exec(s.slice(from));
    return m ? readJson(s, from + m.index) : null;
  }
  function asCall(o, names, knownName) {
    if (!o || typeof o !== 'object') return null;
    if (knownName) return names.has(knownName) ? { id: genId(), name: knownName, arguments: JSON.stringify(o) } : null;
    const f = o.function && typeof o.function === 'object' ? o.function : o;
    const name = f.name;
    if (typeof name !== 'string' || !names.has(name)) return null;
    let a = f.arguments != null ? f.arguments : f.parameters != null ? f.parameters : f.args != null ? f.args : f.input;
    if (a == null) a = {};
    return { id: genId(), name, arguments: typeof a === 'string' ? a : JSON.stringify(a) };
  }
  function visibleText(content) {
    const s = String(content || '');
    const m = TEXT_CALL_START.exec(s);
    return m ? s.slice(0, m.index).trim() : s;
  }
  function extractTextCalls(content, tools) {
    const names = new Set((tools || []).map((t) => t.name));
    const s = String(content || '');
    const start = names.size ? TEXT_CALL_START.exec(s) : null;
    if (!start) return null;
    const calls = [];
    const tail = s.slice(start.index);
    if (tail.startsWith('<｜DSML｜')) {
      const inv = /<｜DSML｜invoke name="([^"]+)">([\s\S]*?)(?=<\/｜DSML｜invoke>|<｜DSML｜invoke |$)/g;
      for (let m; (m = inv.exec(tail));) {
        const args = {};
        const par = /<｜DSML｜parameter name="([^"]+)"(?: string="(true|false)")?>([\s\S]*?)<\/｜DSML｜parameter>/g;
        for (let p; (p = par.exec(m[2]));) {
          const v = safeJson(p[3]);
          args[p[1]] = p[2] === 'true' || v === null ? p[3] : v;
        }
        const c = asCall({ name: m[1], arguments: args }, names);
        if (c) calls.push(c);
      }
    } else if (tail.startsWith('<｜tool')) {
      const re = /<｜tool▁call▁begin｜>\s*(?:function<｜tool▁sep｜>([^\n<]+)|([^<]+?)<｜tool▁sep｜>)/g;
      for (let m; (m = re.exec(tail));) {
        const j = jsonAfter(tail, re.lastIndex);
        const c = j && asCall(j.value, names, (m[1] || m[2]).trim());
        if (c) calls.push(c);
        if (j) re.lastIndex = j.end;
      }
    } else {
      const re = /<(tool_call|function_call)>/g;
      for (let m; (m = re.exec(tail));) {
        const j = jsonAfter(tail, re.lastIndex);
        if (!j) break;
        for (const o of Array.isArray(j.value) ? j.value : [j.value]) {
          const c = asCall(o, names);
          if (c) calls.push(c);
        }
        re.lastIndex = j.end;
      }
    }
    return calls.length ? { calls, content: s.slice(0, start.index).trim() } : null;
  }

  // Neutral history format:
  //  {role:'user', content: string | [{type:'text',text}|{type:'image',url}]}
  //  {role:'assistant', content, reasoning, toolCalls:[{id,name,arguments}]}
  //  {role:'tool', toolCallId, name, content, images:[dataUrl], isError}
  function toOpenAI(system, messages, vision, sendReasoning) {
    const out = [{ role: 'system', content: system }];
    const turnStart = messages.map((m) => (m.role === 'user' && !m.ephemeral && !m.hidden ? 'user' : '')).lastIndexOf('user');
    let pendingImages = [];
    const flushImages = () => {
      if (!pendingImages.length) return;
      out.push({ role: 'user', content: [{ type: 'text', text: '（以下是上一步工具返回的舞台截图）' }].concat(pendingImages.map((u) => ({ type: 'image_url', image_url: { url: u } }))) });
      pendingImages = [];
    };
    for (const [i, m] of messages.entries()) {
      if (m.role !== 'tool') flushImages();
      if (m.role === 'user') {
        if (typeof m.content === 'string') out.push({ role: 'user', content: m.content });
        else {
          const parts = [];
          for (const p of m.content) {
            if (p.type === 'text') parts.push({ type: 'text', text: p.text });
            else if (p.type === 'image' && vision) parts.push({ type: 'image_url', image_url: { url: p.url } });
          }
          out.push({ role: 'user', content: parts.length === 1 && parts[0].type === 'text' ? parts[0].text : parts });
        }
      } else if (m.role === 'assistant') {
        const text = visibleText(m.content);
        const msg = { role: 'assistant', content: text || (m.toolCalls && m.toolCalls.length ? null : '') };
        if (m.reasoning && sendReasoning && i > turnStart) msg.reasoning_content = m.reasoning;
        if (m.toolCalls && m.toolCalls.length) msg.tool_calls = m.toolCalls.map((t) => ({ id: t.id, type: 'function', function: { name: t.name, arguments: t.arguments || '{}' } }));
        out.push(msg);
      } else if (m.role === 'tool') {
        out.push({ role: 'tool', tool_call_id: m.toolCallId, content: m.content });
        if (vision && m.images) pendingImages.push(...m.images);
      }
    }
    flushImages();
    return out;
  }

  async function chatOpenAI(s, { system, messages, tools, toolChoice, signal, onDelta }) {
    const base = (s.baseUrl || '').replace(/\/+$/, '');
    if (!base) throw new LLMError('请先在设置中填写 Base URL');
    const url = /\/chat\/completions$/.test(base) ? base : base + '/chat/completions';
    const body = { model: s.model, messages: toOpenAI(system, messages, s.vision, !/api\.openai\.com/.test(base)), stream: true };
    if (tools && tools.length) { body.tools = tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.parameters } })); body.tool_choice = toolChoice === 'none' ? 'none' : 'auto'; }
    if (s.temperature !== '' && s.temperature != null && !isNaN(Number(s.temperature))) body.temperature = Number(s.temperature);
    if (s.maxTokens) body.max_tokens = Number(s.maxTokens);
    if (/api\.openai\.com|deepseek|dashscope|openrouter\.ai|siliconflow|volces\.com/.test(base)) body.stream_options = { include_usage: true };
    const effort = openAIEffort(s.reasoningEffort, base);
    if (effort) body.reasoning_effort = effort;
    const headers = {};
    if (s.apiKey) headers.Authorization = 'Bearer ' + s.apiKey;
    if (/openrouter\.ai/.test(base)) { headers['HTTP-Referer'] = 'https://kitten4.codemao.cn'; headers['X-Title'] = 'Kitten4 AI Agent'; }

    let content = '';
    let reasoning = '';
    const calls = [];
    let finish = null;
    let usage = null;
    let nonStreamBuf = '';
    let sawSse = false;
    const feed = sseParser(({ data }) => {
      sawSse = true;
      if (data === '[DONE]') return;
      const j = safeJson(data);
      if (!j) return;
      if (j.error) throw new LLMError('模型返回错误: ' + (j.error.message || JSON.stringify(j.error)));
      if (j.usage) usage = j.usage;
      const ch = j.choices && j.choices[0];
      if (!ch) return;
      const d = ch.delta || ch.message || {};
      const r = d.reasoning_content || d.reasoning;
      if (r) { reasoning += r; onDelta && onDelta({ type: 'reasoning', text: r }); }
      if (d.content) { content += d.content; onDelta && onDelta({ type: 'text', text: d.content }); }
      for (const tc of d.tool_calls || []) {
        const idx = tc.index != null ? tc.index : calls.length;
        const c = (calls[idx] = calls[idx] || { id: '', name: '', arguments: '' });
        if (tc.id) c.id = tc.id;
        if (tc.function && tc.function.name) c.name += tc.function.name;
        if (tc.function && tc.function.arguments) c.arguments += typeof tc.function.arguments === 'string' ? tc.function.arguments : JSON.stringify(tc.function.arguments);
        onDelta && onDelta({ type: 'tool_progress', name: c.name, chars: c.arguments.length });
      }
      if (ch.finish_reason) finish = ch.finish_reason;
    });
    await postStream(url, headers, body, { signal, proxy: s.proxy, onChunk: (c) => { nonStreamBuf += sawSse ? '' : c; feed(c); } });
    if (!sawSse && nonStreamBuf) {
      const j = safeJson(nonStreamBuf);
      const msg = j && j.choices && j.choices[0] && j.choices[0].message;
      if (msg) {
        content = msg.content || '';
        reasoning = msg.reasoning_content || '';
        for (const tc of msg.tool_calls || []) calls.push({ id: tc.id, name: tc.function.name, arguments: tc.function.arguments });
        finish = j.choices[0].finish_reason;
        if (content) onDelta && onDelta({ type: 'text', text: content });
      }
    }
    const think = /^\s*<think>([\s\S]*?)<\/think>\s*/.exec(content);
    if (think) { reasoning = reasoning || think[1]; content = content.slice(think[0].length); }
    return {
      content, reasoning,
      toolCalls: calls.filter((c) => c && c.name).map((c) => ({ id: c.id || genId(), name: c.name, arguments: c.arguments || '{}' })),
      stopReason: finish, usage: normUsage(usage),
    };
  }
  function normUsage(u) {
    if (!u) return null;
    const out = Object.assign({}, u);
    if (out.prompt_cache_hit_tokens == null && u.prompt_tokens_details && u.prompt_tokens_details.cached_tokens != null) out.prompt_cache_hit_tokens = u.prompt_tokens_details.cached_tokens;
    if (out.prompt_tokens == null && u.input_tokens != null) {
      out.prompt_tokens = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
      out.prompt_cache_hit_tokens = u.cache_read_input_tokens || 0;
    }
    if (out.completion_tokens == null && u.output_tokens != null) out.completion_tokens = u.output_tokens;
    return out;
  }

  function toAnthropic(messages, vision) {
    const out = [];
    const push = (role, blocks) => {
      const last = out[out.length - 1];
      if (last && last.role === role) last.content.push(...blocks);
      else out.push({ role, content: blocks });
    };
    for (const m of messages) {
      if (m.ephemeral && out.length) {
        const prev = out[out.length - 1].content;
        prev[prev.length - 1] = Object.assign({}, prev[prev.length - 1], { cache_control: { type: 'ephemeral' } });
      }
      if (m.role === 'user') {
        const blocks = [];
        const parts = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content;
        for (const p of parts) {
          if (p.type === 'text' && p.text) blocks.push({ type: 'text', text: p.text });
          else if (p.type === 'image' && vision) { const d = parseDataUrl(p.url); if (d) blocks.push({ type: 'image', source: { type: 'base64', media_type: d.mediaType, data: d.data } }); }
        }
        if (blocks.length) push('user', blocks);
      } else if (m.role === 'assistant') {
        const blocks = [];
        const text = visibleText(m.content);
        if (text) blocks.push({ type: 'text', text });
        for (const t of m.toolCalls || []) blocks.push({ type: 'tool_use', id: t.id, name: t.name, input: safeJson(t.arguments) || {} });
        if (!blocks.length) blocks.push({ type: 'text', text: '(继续)' });
        push('assistant', blocks);
      } else if (m.role === 'tool') {
        const content = [{ type: 'text', text: m.content || '(空)' }];
        if (vision) for (const u of m.images || []) { const d = parseDataUrl(u); if (d) content.push({ type: 'image', source: { type: 'base64', media_type: d.mediaType, data: d.data } }); }
        push('user', [{ type: 'tool_result', tool_use_id: m.toolCallId, content, is_error: !!m.isError }]);
      }
    }
    return out;
  }

  async function chatAnthropic(s, { system, messages, tools, toolChoice, signal, onDelta }) {
    const base = (s.baseUrl || 'https://api.anthropic.com').replace(/\/+$/, '');
    const url = /\/v1\/messages$/.test(base) ? base : (/\/v1$/.test(base) ? base + '/messages' : base + '/v1/messages');
    const body = { model: s.model, system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], messages: toAnthropic(messages, s.vision), max_tokens: Number(s.maxTokens) || 8192, stream: true };
    if (tools && tools.length) {
      body.tools = tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters }));
      body.tools[body.tools.length - 1].cache_control = { type: 'ephemeral' };
      if (toolChoice === 'none') body.tool_choice = { type: 'none' };
    }
    if (s.temperature !== '' && s.temperature != null && !isNaN(Number(s.temperature))) body.temperature = Number(s.temperature);
    if (EFFORTS.includes(s.reasoningEffort) && s.reasoningEffort !== 'off') body.output_config = { effort: s.reasoningEffort };
    const headers = { 'x-api-key': s.apiKey || '', 'anthropic-version': '2023-06-01' };
    if (!nodeRequire) headers['anthropic-dangerous-direct-browser-access'] = 'true';
    let content = '';
    const blocks = [];
    let stop = null;
    let usage = null;
    const feed = sseParser(({ data }) => {
      const j = safeJson(data);
      if (!j) return;
      if (j.type === 'error') throw new LLMError('模型返回错误: ' + ((j.error && j.error.message) || data));
      if (j.type === 'message_start' && j.message && j.message.usage) usage = Object.assign({}, j.message.usage);
      else if (j.type === 'content_block_start') {
        blocks[j.index] = Object.assign({ json: '' }, j.content_block);
      } else if (j.type === 'content_block_delta') {
        const b = blocks[j.index] || (blocks[j.index] = { type: 'text', text: '', json: '' });
        if (j.delta.type === 'text_delta') { content += j.delta.text; onDelta && onDelta({ type: 'text', text: j.delta.text }); }
        else if (j.delta.type === 'input_json_delta') { b.json += j.delta.partial_json; onDelta && onDelta({ type: 'tool_progress', name: b.name, chars: b.json.length }); }
        else if (j.delta.type === 'thinking_delta') onDelta && onDelta({ type: 'reasoning', text: j.delta.thinking });
      } else if (j.type === 'message_delta') {
        if (j.delta && j.delta.stop_reason) stop = j.delta.stop_reason;
        if (j.usage) usage = Object.assign(usage || {}, j.usage);
      }
    });
    await postStream(url, headers, body, { signal, proxy: s.proxy, onChunk: feed });
    const toolCalls = blocks.filter((b) => b && b.type === 'tool_use').map((b) => ({ id: b.id, name: b.name, arguments: b.json || JSON.stringify(b.input || {}) }));
    return { content, reasoning: '', toolCalls, stopReason: stop, usage: normUsage(usage) };
  }

  async function chat(settings, opts) {
    if (!settings.model) throw new LLMError('请先在设置中填写模型名称');
    const r = await (settings.provider === 'anthropic' ? chatAnthropic(settings, opts) : chatOpenAI(settings, opts));
    if (!r.toolCalls.length && opts.tools && opts.tools.length) {
      const x = extractTextCalls(r.content, opts.tools);
      if (x) {
        console.info('[KittenAgent] recovered ' + x.calls.length + ' tool call(s) written as text');
        r.content = x.content;
        r.toolCalls = opts.toolChoice === 'none' ? [] : x.calls;
      }
    }
    return r;
  }

  async function testConnection(settings) {
    const t0 = Date.now();
    const r = await chat(settings, { system: 'You are a test endpoint.', messages: [{ role: 'user', content: '只回复两个字：成功' }], tools: [] });
    return { ok: true, ms: Date.now() - t0, reply: (r.content || '').slice(0, 60) };
  }

  KA.llm = { PRESETS, EFFORTS, chat, testConnection, LLMError, extractTextCalls, visibleText };
})();
;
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
;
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

  // Kitten4 compares with === and adds with JS +, so these mixes never behave the way they read.
  const BOOL_TYPES = new Set(['bump', 'mouse_down', 'check_key']);
  const NUM_TEXT = /^\s*-?\d+(\.\d+)?\s*$/;
  function inputOf(el, name) {
    const C = B().childEls;
    const v = C(el, 'value').find((x) => x.getAttribute('name') === name);
    return v ? C(v, 'block')[0] || C(v, 'shadow')[0] || null : null;
  }
  function fieldOf(el, name) {
    const f = el && B().childEls(el, 'field').find((x) => x.getAttribute('name') === name);
    return f ? f.textContent || '' : null;
  }
  function kindOf(el, defs) {
    if (!el) return null;
    const type = el.getAttribute('type');
    if (type === 'math_number') return 'num';
    if (type === 'text') {
      const t = fieldOf(el, 'TEXT') || '';
      return NUM_TEXT.test(t) ? 'numtext' : /^(true|false|真|假)$/i.test(t.trim()) ? 'booltext' : 'text';
    }
    const out = defs[type] && defs[type].output != null ? [].concat(defs[type].output) : [];
    if (BOOL_TYPES.has(type) || (out.length === 1 && out[0] === 'Boolean')) return 'bool';
    if (out.includes('Number')) return 'numout';
    return null;
  }
  function stripIds(el) {
    const c = el.cloneNode(true);
    for (const x of [c, ...c.getElementsByTagName('*')]) x.removeAttribute && x.removeAttribute('id');
    return new XMLSerializer().serializeToString(c);
  }
  function containsType(el, type) {
    return Array.from(el.getElementsByTagName('block')).some((x) => x.getAttribute('type') === type);
  }

  function semanticChecks(el, type, tag, defs, names, push) {
    const show = (x) => '「' + label(x, names) + '」';
    if (type === 'logic_compare') {
      const op = fieldOf(el, 'OP');
      if (op !== 'EQ' && op !== 'NEQ') return;
      const a = inputOf(el, 'A'), b = inputOf(el, 'B');
      const ka = kindOf(a, defs), kb = kindOf(b, defs);
      const never = op === 'EQ' ? '永远不成立' : '永远成立';
      const lit = (k) => k === 'num' || k === 'numtext' || k === 'booltext' || k === 'text' || k === 'numout';
      if ((ka === 'bool' && lit(kb)) || (kb === 'bool' && lit(ka))) {
        const bl = ka === 'bool' ? a : b;
        push('warning', tag + ' 中把布尔值 ' + show(bl) + ' 和数字/文本比较，' + never + '（真不等于 1，也不等于 "true"）。直接把布尔积木放进条件里，取反用 logic_negate');
      } else if ((ka === 'numtext' && (kb === 'num' || kb === 'numout')) || (kb === 'numtext' && (ka === 'num' || ka === 'numout'))) {
        const tx = ka === 'numtext' ? a : b;
        push('warning', tag + ' 中文本 "' + fieldOf(tx, 'TEXT').trim() + '" 和数字比较，' + never + '（「=」会区分数字和文本）。把数字写在 math_number 里');
      }
    } else if (type === 'math_arithmetic' && fieldOf(el, 'OP') === 'ADD') {
      for (const n of ['A', 'B']) {
        const x = inputOf(el, n);
        if (kindOf(x, defs) === 'numtext') push('warning', tag + ' 中文本 "' + fieldOf(x, 'TEXT').trim() + '" 参与加法会被当成文字拼接（"10" + 1 = 101）。把数字写在 math_number 里');
      }
    } else if (type === 'lists_get_value' && fieldOf(el, 'TYPE') !== 'last') {
      const idx = inputOf(el, 'INDEX');
      const n = idx && idx.getAttribute('type') === 'math_number' ? Number(fieldOf(idx, 'NUM')) : NaN;
      if (!isNaN(n) && n < 1) push('warning', tag + ' 读取列表第 ' + n + ' 项：列表下标从 1 开始，这一项不存在，运行时会报错并让作品停止');
    } else if (type === 'warp') {
      const st = B().childEls(el, 'statement')[0];
      if (st && containsType(st, 'repeat_forever')) push('warning', tag + ' 的「一步执行」里有「重复执行」永久循环：它永远跑不完，会一直占满 CPU、拖慢其它脚本。「一步执行」只包住有次数的循环');
    } else if (type === 'controls_if') {
      const branches = [];
      const ks = B().childEls(el, 'value').map((x) => /^IF(\d+)$/.exec(x.getAttribute('name') || '')).filter(Boolean).map((m) => Number(m[1])).sort((p, q) => p - q);
      for (const k of ks) {
        const c = inputOf(el, 'IF' + k);
        if (!c || c.getAttribute('type') !== 'logic_compare') continue;
        const op = fieldOf(c, 'OP');
        const lhs = inputOf(c, 'A'), rhs = inputOf(c, 'B');
        if (!lhs || !rhs || rhs.getAttribute('type') !== 'math_number' || !/^(GT|GTE|LT|LTE)$/.test(op)) continue;
        branches.push({ k, op, up: op[0] === 'G', v: Number(fieldOf(rhs, 'NUM')), lhs: stripIds(lhs), c });
      }
      for (let j = 1; j < branches.length; j++) {
        const bj = branches[j];
        const prev = branches.slice(0, j).find((bi) => bi.lhs === bj.lhs && bi.up === bj.up && !isNaN(bi.v) && !isNaN(bj.v) &&
          (bi.up ? bj.v > bi.v || (bj.v === bi.v && !(bi.op === 'GT' && bj.op === 'GTE')) : bj.v < bi.v || (bj.v === bi.v && !(bi.op === 'LT' && bj.op === 'LTE'))));
        if (prev) push('warning', tag + ' 中「如果」的第 ' + (bj.k + 1) + ' 个条件 ' + show(bj.c) + ' 永远执行不到：满足它的值都已被前面的 ' + show(prev.c) + ' 截走（只执行第一个成立的分支）。分档时从最严格的条件写起');
      }
    }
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
          try { semanticChecks(el, type, tag, defs, names, push); } catch (e) {}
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
;
(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const B = () => KA.bridge;
  const LIMIT = 3800;

  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  function scriptInfo(bd, names, maxHeads) {
    const br = B();
    const scripts = br.scriptsFromJson(bd, false);
    const count = Object.values((bd && bd.blocks) || {}).filter((b) => b && !b.is_shadow).length;
    const heads = [];
    for (const s of scripts.slice(0, maxHeads)) {
      try { heads.push(br.renderLabel(br.parseXml(s.xml).firstElementChild, names).text.slice(0, 36)); } catch (e) { heads.push(s.type); }
    }
    if (!scripts.length) return '无脚本';
    return scripts.length + '段脚本/' + count + '块' + (heads.length ? '：' + heads.join('；') + (scripts.length > heads.length ? '；…' : '') : '');
  }

  function build(maxHeads) {
    const br = B();
    const doc = br.getDoc();
    const th = doc.theatre;
    const names = br.nameMaps();
    const sn = br.styleNames;
    const cur = br.entityById(br.currentEntityId());
    const L = [];
    const stg = br.stageInfo();
    L.push('作品「' + doc.project_name + '」 舞台 ' + stg.label + ' ' + stg.width + '×' + stg.height + '（原点在中心，y 向上）；编辑器选中：' + (cur ? cur.obj.name : '无') + '；' + (br.isRunning() ? '正在运行' : '未运行'));
    for (const sid of th.scenes_order || Object.keys(th.scenes)) {
      const s = th.scenes[sid];
      if (!s) continue;
      L.push('场景「' + s.name + '」#' + s.id + ' 背景[' + sn(s.styles).join(',') + ']当前=' + sn([s.current_style_id])[0] + (s.visible === false ? ' 背景已隐藏' : '') + ' | ' + scriptInfo(s.block_data_json, names, maxHeads) + '（下面的角色按图层从上到下排列）');
      const layered = br.layerOrder ? br.layerOrder(sid).map((id) => th.actors[id]) : [];
      const rest = Object.values(th.actors).filter((x) => x.scene === sid && !layered.includes(x));
      for (const a of layered.concat(rest)) {
        const flags = [a.visible === false ? '隐藏' : '', a.draggable ? '可拖动' : '', a.lock ? '已锁定' : '', a.rotation_type === 1 ? '左右翻转' : a.rotation_type === 2 ? '不旋转' : ''].filter(Boolean).join(',');
        L.push('  角色「' + a.name + '」#' + a.id + ' (' + Math.round(a.x) + ',' + Math.round(a.y) + ') 大小' + Math.round(a.scale) + (Math.round(br.radToDeg(a.rotation)) ? ' 角度' + Math.round(br.radToDeg(a.rotation)) : '') + (flags ? ' ' + flags : '') + ' 造型' + (a.styles || []).length + '个当前=' + sn([a.current_style_id])[0] + ' | ' + scriptInfo(a.block_data_json, names, maxHeads));
      }
    }
    const vars = Object.values(doc.variables || {}).filter((v) => v && v.id);
    if (vars.length) {
      L.push('变量/列表（[显示]=舞台上有显示框）：' + vars.map((v) => (v.type === 'list' ? '列表' : '') + v.name + '#' + v.id.slice(0, 8) + '=' + JSON.stringify(v.value).slice(0, 30) + (v.is_global ? '' : '(' + (names[v.current_entity] || '局部') + ')') + (v.visible === false ? '' : '[显示]')).join('，'));
    } else L.push('变量/列表：无');
    const cloud = Object.values(doc.cloud_variables || {}).filter((v) => v && v.id);
    if (cloud.length) L.push('云变量/云列表：' + cloud.map((v) => (v.type === 'list' ? '云列表' : '') + v.name + (v.visible === false ? '' : '[显示]')).join('，'));
    const ext = br.extensionStatus ? br.extensionStatus().filter((e) => e.enabled).map((e) => e.label + '(' + e.category + ')') : [];
    L.push('已添加的扩展积木：' + (ext.length ? ext.join('、') : '无') + '（其它扩展见 enable_extension）');
    const bc = [];
    for (const [k, v] of Object.entries(doc.broadcasts || {})) if (Array.isArray(v) && v.length) bc.push((th.scenes[k] ? th.scenes[k].name : k) + ':' + v.join('/'));
    L.push('广播：' + (bc.length ? bc.join('；') : '无'));
    let rte = '';
    try { rte = br.currentRuntimeError(); } catch (e) { rte = ''; }
    if (rte) L.push('编辑器上正显示一条运行报错（可能是用户刚才运行时出现的）：' + rte);
    return L.join('\n');
  }

  let last = { sig: '', version: 0, text: '' };
  function summary() {
    let text = '';
    for (const heads of [6, 3, 1, 0]) {
      text = build(heads);
      if (text.length <= LIMIT) break;
    }
    if (text.length > LIMIT) text = text.slice(0, LIMIT) + '\n…（摘要过长已截断，用 get_project_details 查看完整结构）';
    const sig = hash(text);
    if (sig !== last.sig) last = { sig, version: last.version + 1, text };
    return last;
  }

  // Planning only exposes observe tools; list the rest so the model knows what execution can do.
  function toolCatalog() {
    const brief = (d) => String(d || '').split(/[。；;\n]/)[0].slice(0, 42);
    const L = ['## 工具总览', '计划阶段只开放观察类工具；下面这些修改/素材/运行工具在提交计划进入执行阶段后可用。不要因为计划阶段看不到它们就告诉用户做不到。'];
    for (const [cat, label] of [['edit', '修改作品'], ['asset', '素材'], ['runtime', '运行'], ['validate', '检查']]) {
      const ts = KA.tools.list({ category: cat });
      if (ts.length) L.push('- ' + label + '：' + ts.map((t) => t.name + '（' + brief(t.description) + '）').join('；'));
    }
    return L.join('\n');
  }

  const PHASE_NAME = { plan: '观察 + 计划', execute: '执行', reflect: '验证后反思', answer: '回答', final: '总结' };
  const PHASE_GUIDE = {
    plan: '先观察：阅读下面的项目摘要，只在需要时用 read_scripts 等工具读取与任务相关实体的积木细节。然后调用 submit_plan：写出你对用户意图的理解，把任务拆成 2~8 个具体、可检查的小步骤，列出验收标准，并设计自动测试（运行秒数、模拟的点击/按键、对变量或角色状态的预期）。如果用户只是提问或聊天、不需要修改作品，直接用文字回答，不要调用 submit_plan。',
    execute: '按计划逐步执行：开始一个步骤前用 update_plan 把它标为 in_progress，完成后标为 done（可在同一次调用里批量更新）。每次修改后，结果里会附带校验器的静态检查，发现 ⛔/⚠️ 立即修正。可以用 run_project 做中途试运行。全部步骤完成后调用 run_verification 进入验证阶段。没有验证不能结束。',
    reflect: '对照验收标准逐条分析刚才的验证结果（静态检查、运行观察、截图）。如需补充测试可再用 run_project（例如换一种操作）。然后必须调用 reflect：达成则 achieved=true；否则写明原因，并给出修正步骤 fix_steps，系统会把它们加入计划并回到执行阶段。',
    answer: '直接用文字回答用户，可以使用观察类工具，不要修改作品。',
    final: '流程已结束。用简洁友好的中文向用户总结：做了什么、如何运行/操作体验、验证结果如何；若未完全达成，说明还差什么、你已经尝试过什么，并告诉用户回复「继续」你会接着修复，不要让用户自己动手改积木。不要再调用工具。',
  };

  function stateMessage(state) {
    const s = summary();
    const P = KA.planner;
    const L = ['[编排器状态 · 每次请求自动更新，不是用户发言]'];
    L.push('当前阶段：' + PHASE_NAME[state.phase] + (state.plan && state.phase !== 'plan' ? '（第 ' + state.plan.cycle + ' 轮）' : '') + '，已用步数 ' + state.step + '/' + state.maxSteps);
    L.push('本阶段要求：' + PHASE_GUIDE[state.phase]);
    if (state.plan) L.push('\n## 当前计划\n' + P.format(state.plan));
    if (state.modifiedSinceVerify) L.push('\n注意：上次验证之后作品又被修改过，结束前需要重新验证。');
    if (state.prevChanges) {
      const rows = state.prevChanges.changes.slice(0, 15).map((c) => '  ' + c.name + (c.created ? ' 新建' : '') + (c.deleted ? ' 已删除' : '') +
        (c.added || c.removed ? ' 积木+' + c.added + '/-' + c.removed : '') + (c.modified ? ' 积木修改' + c.modified : '') +
        (c.props || []).map((p) => ' ' + p.k + ' ' + p.a + '→' + p.b).join(''));
      L.push('\n## 上一轮（用户说「' + state.prevChanges.text.slice(0, 40) + '」）对作品的改动，前→后\n' + rows.join('\n') + '\n要整体撤销上一轮可用 undo_last_turn。');
    }
    L.push('\n## 项目摘要（v' + s.version + (state.lastSummaryVersion && state.lastSummaryVersion !== s.version ? '，自上次请求以来有变化' : '') + '）\n' + s.text);
    L.push('（摘要只含概要；修改已有脚本前用 read_scripts 读取详细积木结构，需要完整属性时用 get_project_details。）');
    state.lastSummaryVersion = s.version;
    return { role: 'user', content: L.join('\n'), ephemeral: true };
  }

  KA.context = { summary, stateMessage, toolCatalog, PHASE_NAME };
})();
;
(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});

  const DEFAULTS = { high: 64000, low: 36000, minGain: 6000, keepTools: 6, imgBudget: 3 };
  const IMG_TOKENS = 1200;
  const MASK_KEEP = 160;
  const MASK_KEEP_ERR = 300;
  const KEEP_GROUPS = 2;
  const SUMMARY_MAX = 4000;
  const SUMMARY_TIMEOUT = 120000;
  const SUMMARY_HEAD = '[上下文摘要] 之前的对话较长，较早的部分已压缩成下面的摘要，原始记录不再提供。作品当前的真实状态以工具读取的结果为准；摘要里已经完成的事不要重做，从“下一步”接着做。\n\n';

  function estimate(text) {
    const s = String(text == null ? '' : text);
    let wide = 0;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c >= 0x2e80 && !(c >= 0xd800 && c <= 0xdfff)) wide++; }
    return Math.ceil(wide * 0.6 + (s.length - wide) * 0.3);
  }

  function headTail(text, max) {
    const s = String(text == null ? '' : text);
    if (s.length <= max) return s;
    const head = Math.ceil(max / 2);
    const tail = max - head;
    return s.slice(0, head) + '\n…（中间省略 ' + (s.length - max) + ' 字）…\n' + s.slice(s.length - tail);
  }

  const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => (p.type === 'text' ? p.text : '')).join('') : '');
  const isTurnStart = (m) => m.role === 'user' && !m.hidden && !m.ephemeral;

  function tokensOf(m, withReasoning) {
    let n = 4 + estimate(textOf(m.content));
    if (Array.isArray(m.content)) n += m.content.filter((p) => p.type === 'image').length * IMG_TOKENS;
    for (const t of m.toolCalls || []) n += 8 + estimate(t.name) + estimate(t.arguments);
    if (withReasoning && m.reasoning) n += estimate(m.reasoning);
    if (m.images) n += m.images.length * IMG_TOKENS;
    return n;
  }

  function shrinkValue(v) {
    if (typeof v === 'string') return v.length > 160 ? v.slice(0, 80) + '…（已省略 ' + (v.length - 80) + ' 字）' : v;
    if (Array.isArray(v)) return JSON.stringify(v).length > 400 ? ['…（' + v.length + ' 项已省略）'] : v;
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = shrinkValue(v[k]); return o; }
    return v;
  }
  function maskCall(t) {
    const a = String(t.arguments || '');
    if (a.length <= 400) return t;
    let obj = null;
    try { obj = JSON.parse(a); } catch (e) { obj = null; }
    return Object.assign({}, t, { arguments: obj && typeof obj === 'object' ? JSON.stringify(shrinkValue(obj)) : '{}' });
  }

  function mask(m) {
    if (m.masked) return m;
    if (m.role === 'tool') {
      const c = String(m.content || '');
      const keep = m.isError ? MASK_KEEP_ERR : MASK_KEEP;
      if (c.length <= keep + 60) return m.images && m.images.length ? Object.assign({}, m, { images: [], masked: true }) : m;
      return Object.assign({}, m, { images: [], masked: true, content: c.slice(0, keep).replace(/\s+$/, '') + '…\n[较早的输出已省略，原文 ' + c.length + ' 字；需要时重新调用工具获取最新内容]' });
    }
    if (m.role === 'assistant') {
      const calls = (m.toolCalls || []).map(maskCall);
      const content = m.content && m.content.length > 600 ? headTail(m.content, 600) : m.content;
      const reasoning = m.reasoning && m.reasoning.length > 200 ? m.reasoning.slice(0, 200) + '…' : m.reasoning;
      return Object.assign({}, m, { toolCalls: calls, content, reasoning, masked: true });
    }
    if (m.role === 'user' && Array.isArray(m.content)) return Object.assign({}, m, { masked: true, content: m.content.map((p) => (p.type === 'image' ? { type: 'text', text: '[舞台截图]' } : p)) });
    return m;
  }

  function describeChanges(changes) {
    const rows = (changes || []).slice(0, 12).map((c) => c.name + (c.created ? ' 新建' : '') + (c.deleted ? ' 删除' : '') +
      (c.added || c.removed ? ' 积木+' + (c.added || 0) + '/-' + (c.removed || 0) : '') + (c.modified ? ' 改' + c.modified : '') +
      (c.props || []).slice(0, 3).map((p) => ' ' + p.k).join(''));
    return rows.length ? rows.join('；') + ((changes || []).length > 12 ? '；…' : '') : '';
  }

  function digestTurn(msgs) {
    const user = mask(msgs[0]);
    const finals = msgs.filter((m) => m.role === 'assistant' && String(m.content || '').trim() && !(m.toolCalls && m.toolCalls.length));
    const last = finals[finals.length - 1];
    let text = last ? headTail(String(last.content).trim(), 800) : '（这一轮没有留下总结，可能被中断了。）';
    const ch = describeChanges(msgs[0].changes);
    if (ch) text += '\n（这一轮对作品的改动：' + ch + '）';
    return [user, { role: 'assistant', id: msgs[0].id + '_digest', content: text, toolCalls: [], digest: true }];
  }

  function withSummary(messages, state) {
    if (!state.summary) return messages;
    const upTo = messages.findIndex((m) => m.id === state.summaryUpTo);
    if (upTo < 0) { state.summary = state.summaryUpTo = state.summaryKeep = null; return messages; }
    const keep = state.summaryKeep ? messages.slice(0, upTo + 1).find((m) => m.id === state.summaryKeep) : null;
    return [{ role: 'user', id: 'summary_' + state.summaryUpTo, content: SUMMARY_HEAD + state.summary, hidden: true, isSummary: true }].concat(keep ? [keep] : [], messages.slice(upTo + 1));
  }

  function prepare(all, mem, opts) {
    const o = Object.assign({}, DEFAULTS, opts || {});
    const state = mem || {};
    const calib = state.calib || 1;
    const messages = withSummary(all, state);
    const starts = [];
    messages.forEach((m, i) => { if (isTurnStart(m)) starts.push(i); });
    const cur = starts.length ? starts[starts.length - 1] : 0;
    const prev = starts.length > 1 ? starts[starts.length - 2] : cur;
    const collapseIdx = state.collapseBefore ? messages.findIndex((m) => m.id === state.collapseBefore) : -1;
    const keepFrom = o.digest === false ? 0 : Math.min(cur, Math.max(prev, collapseIdx));

    const head = messages.slice(0, starts.length ? Math.min(starts[0], keepFrom) : 0).map(mask);
    for (let i = 0; i < starts.length && starts[i] < keepFrom; i++) head.push(...digestTurn(messages.slice(starts[i], Math.min(i + 1 < starts.length ? starts[i + 1] : messages.length, keepFrom))));
    const tail = messages.slice(keepFrom);
    const curInTail = cur - keepFrom;
    const tok = (m, i) => tokensOf(m, i >= curInTail);

    let maskIdx = state.maskBefore ? tail.findIndex((m) => m.id === state.maskBefore) : 0;
    if (maskIdx < 0) maskIdx = 0;
    const raw = (o.fixedTokens || 0) + head.reduce((n, m) => n + tokensOf(m, false), 0) + tail.reduce((n, m, i) => n + tok(i < maskIdx ? mask(m) : m, i), 0);
    let est = raw;
    let compacted = false;
    if (est * calib > o.high) {
      const toolIdx = [];
      tail.forEach((m, i) => { if (m.role === 'tool') toolIdx.push(i); });
      let mi = maskIdx;
      for (const keep of [o.keepTools, Math.min(o.keepTools, 3)]) {
        const maxCut = toolIdx.length > keep ? toolIdx[toolIdx.length - keep] : 0;
        while (mi < maxCut && est * calib > o.low) { est -= tok(tail[mi], mi) - tok(mask(tail[mi]), mi); mi++; }
        if (est * calib <= o.high) break;
      }
      if (mi > maskIdx && (raw - est) * calib >= o.minGain) { maskIdx = mi; state.maskBefore = tail[mi] ? tail[mi].id : null; compacted = true; } else est = raw;
      if (est * calib > o.high && keepFrom < cur && o.collapse !== false) {
        state.collapseBefore = messages[cur].id;
        const r = prepare(all, state, Object.assign({}, opts, { collapse: false }));
        r.compacted = true;
        return r;
      }
    }
    const body = tail.map((m, i) => (i < maskIdx ? mask(m) : m));
    const out = head.concat(body).map((m) => Object.assign({}, m));
    let budget = o.imgBudget;
    for (let i = out.length - 1; i >= 0; i--) {
      const m = out[i];
      if (m.role === 'tool' && m.images && m.images.length) {
        if (budget > 0) { m.images = m.images.slice(-budget); budget -= m.images.length; } else m.images = [];
      }
    }
    state.lastEstimate = Math.round(est);
    if (compacted) state.compactions = (state.compactions || 0) + 1;
    return { messages: out, tokens: Math.round(est * calib), raw: Math.round(est), compacted, maskedUpTo: maskIdx, collapsedTurns: starts.filter((s) => s < keepFrom).length };
  }

  function calibrate(mem, promptTokens) {
    if (!mem || !promptTokens || !mem.lastEstimate) return;
    const r = Math.max(0.4, Math.min(2.5, promptTokens / mem.lastEstimate));
    mem.calib = mem.calib ? mem.calib * 0.7 + r * 0.3 : r;
  }

  const LIMITS = [
    { user: 3000, note: 400, text: 1500, args: 800, out: 800, err: 1200 },
    { user: 1500, note: 200, text: 600, args: 200, out: 240, err: 400 },
  ];
  function line(m, lim) {
    const t = textOf(m.content).trim();
    if (m.role === 'user') {
      if (m.hidden) return '【系统提示】' + headTail(t, lim.note);
      const img = Array.isArray(m.content) && m.content.some((p) => p.type === 'image') ? '（附舞台截图）' : '';
      const ch = describeChanges(m.changes);
      return '【用户】' + headTail(t, lim.user) + img + (ch ? '\n（这一轮最终对作品的改动：' + ch + '）' : '');
    }
    if (m.role === 'assistant') {
      const out = t ? ['【助手】' + headTail(t, lim.text)] : [];
      for (const c of m.toolCalls || []) out.push('【调用 ' + c.name + '】' + headTail(c.arguments || '{}', lim.args));
      return out.join('\n');
    }
    if (m.role === 'tool') return '【' + m.name + (m.isError ? ' 出错' : ' 结果') + '】' + headTail(t, m.isError ? lim.err : lim.out);
    return '';
  }
  function transcript(span, cur, maxTokens) {
    let text = '';
    for (const lim of LIMITS) {
      text = span.map((m) => (m === cur ? '【当前这轮的用户请求（原文会放在摘要后面）】' + headTail(textOf(m.content), lim.user) : line(m, lim))).filter(Boolean).join('\n\n');
      if (estimate(text) <= maxTokens) return text;
    }
    return headTail(text, Math.round(text.length * maxTokens / estimate(text)));
  }

  const SUMMARY_SYSTEM = '你负责压缩 AI 编程助手的工作记录。助手在 Kitten4（源码编辑器4.0，积木编程）里帮用户制作作品；对话太长，较早的记录会被你写的摘要替换，接手的助手只能看到摘要和最近几步的原始记录。只输出摘要正文，不要寒暄，不要调用工具。';
  function summaryPrompt(prev, text) {
    return (prev ? '## 已有摘要（更早记录的压缩结果）\n' + prev + '\n\n' : '') +
      '## 需要压缩的' + (prev ? '新' : '') + '记录\n' + text + '\n\n' +
      '请' + (prev ? '把已有摘要和新记录合并成一份新的' : '写一份') + '交接摘要，用简体中文，按下面的小标题组织，没有内容的写“无”：\n' +
      '1. 用户的目标与要求：每一轮用户提出的需求、约束和偏好，尽量保留原话；后来改变的以最新为准。\n' +
      '2. 作品现状与已做的改动：创建、修改、删除了哪些角色、场景、造型、变量、列表、广播和脚本，各自的作用；保留确切的名称、id、积木 #id 和数值。\n' +
      '3. 计划与进度：计划的步骤及状态（已完成/进行中/未开始）。\n' +
      '4. 验证结果：运行和验证得到的结论。\n' +
      '5. 问题与尝试：遇到的报错、原因、试过的办法和结果，避免重复失败的做法。\n' +
      '6. 关键决定：做过的取舍和理由。\n' +
      '7. 下一步：中断时正在做什么，接下来要做什么。\n' +
      '只写记录里确实发生过的事，不要编造；工具输出的大段原文不要照抄，只留结论和后面会用到的名称与 id。全文不超过 1500 字。';
  }

  async function summarize(settings, prev, text, signal, onDelta) {
    if (signal && signal.aborted) throw Object.assign(new Error('已停止'), { name: 'AbortError' });
    const ac = new AbortController();
    const relay = () => ac.abort();
    if (signal) signal.addEventListener('abort', relay);
    const timer = setTimeout(relay, SUMMARY_TIMEOUT);
    try {
      const effort = settings.reasoningEffort && settings.reasoningEffort !== 'off' ? 'low' : settings.reasoningEffort;
      const res = await KA.llm.chat(Object.assign({}, settings, { maxTokens: Math.max(8000, Number(settings.maxTokens) || 0), reasoningEffort: effort }), {
        system: SUMMARY_SYSTEM, messages: [{ role: 'user', content: summaryPrompt(prev, text) }], tools: [], toolChoice: 'none', signal: ac.signal, onDelta,
      });
      const out = String(res.content || '').trim();
      if (out.length < 80) throw new Error('模型没有返回有效的摘要');
      return { text: headTail(out, SUMMARY_MAX), usage: res.usage };
    } catch (e) {
      if (signal && signal.aborted) throw e;
      throw ac.signal.aborted ? new Error('压缩上下文超时') : e;
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', relay);
    }
  }

  function planSummary(messages, state, o) {
    const from = state.summary ? messages.findIndex((m) => m.id === state.summaryUpTo) : -1;
    const budget = Math.max(1500, Math.min(o.low * 0.45, o.low - (o.fixedTokens || 0) - 1500));
    let cut = messages.length;
    let groups = 0;
    let t = 0;
    for (let i = messages.length - 1; i > from; i--) {
      const m = messages[i];
      t += tokensOf(m, true);
      if (m.role === 'tool') continue;
      if (m.toolCalls && m.toolCalls.length && ++groups > KEEP_GROUPS && t > budget) break;
      cut = i;
    }
    let cur = -1;
    messages.forEach((m, i) => { if (isTurnStart(m)) cur = i; });
    const curMsg = cur >= 0 && cur < cut ? messages[cur] : null;
    const span = messages.slice(from + 1, cut);
    const kept = state.summary && state.summaryKeep ? messages.slice(0, from + 1).find((m) => m.id === state.summaryKeep) : null;
    if (kept && kept !== curMsg) span.unshift(kept);
    const gain = span.reduce((n, m) => n + (m === curMsg ? 0 : tokensOf(m, false)), 0);
    if (gain * (state.calib || 1) < Math.min(o.minGain, o.high * 0.15)) return null;
    return { span, cut, cur: curMsg };
  }

  async function compact(messages, mem, opts) {
    const o = Object.assign({}, DEFAULTS, opts || {});
    const state = mem || {};
    if (o.mode === 'rule' || !o.settings || !KA.llm) return prepare(messages, state, o);
    const light = Object.assign({}, o, { collapse: false, digest: false });
    const r = prepare(messages, state, light);
    if (r.tokens <= o.high && !o.force) return r;
    const plan = o.force || messages.length >= (state.summaryRetryAt || 0) ? planSummary(messages, state, o) : null;
    if (!plan) return prepare(messages, state, o);
    const notify = (p) => o.onCompact && o.onCompact(p);
    notify({ phase: 'start' });
    let chars = 0;
    try {
      const res = await summarize(o.settings, state.summary, transcript(plan.span, plan.cur, Math.min(o.high, 60000)), o.signal, (d) => {
        if (d.type === 'text') { chars += d.text.length; notify({ phase: 'progress', chars }); }
      });
      state.summary = res.text;
      state.summaryUpTo = messages[plan.cut - 1].id;
      state.summaryKeep = plan.cur ? plan.cur.id : null;
      state.summaries = (state.summaries || 0) + 1;
      state.summaryRetryAt = 0;
      state.collapseBefore = null;
      if (res.usage) {
        const u = (state.summaryUsage = state.summaryUsage || { prompt: 0, completion: 0, cached: 0 });
        u.prompt += res.usage.prompt_tokens || 0;
        u.completion += res.usage.completion_tokens || 0;
        u.cached += res.usage.prompt_cache_hit_tokens || 0;
      }
      let out = prepare(messages, state, light);
      if (out.tokens > o.high) out = prepare(messages, state, o);
      if (!out.compacted) state.compactions = (state.compactions || 0) + 1;
      return Object.assign(out, { compacted: true, summarized: true, summaryUsage: res.usage || null });
    } catch (e) {
      if (o.signal && o.signal.aborted) throw e;
      console.warn('[KittenAgent] context summary failed, using rule-based compaction', e);
      state.summaryRetryAt = messages.length + 12;
      return Object.assign(prepare(messages, state, o), { summaryError: String((e && e.message) || e) });
    }
  }

  KA.memory = { prepare, compact, calibrate, estimate, headTail, mask, DEFAULTS };
})();
;
(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});

  const STATUSES = ['pending', 'in_progress', 'done', 'failed', 'skipped'];
  const MARK = { pending: '[ ]', in_progress: '[→]', done: '[✓]', failed: '[✗]', skipped: '[-]' };

  function normTest(t, fallback) {
    const base = fallback || { seconds: 3, actions: [], expect: [] };
    if (!t || typeof t !== 'object') return Object.assign({}, base);
    return {
      seconds: Math.max(0.5, Math.min(Number(t.seconds) || base.seconds || 3, 30)),
      actions: Array.isArray(t.actions) ? t.actions : base.actions || [],
      expect: Array.isArray(t.expect) ? t.expect : base.expect || [],
    };
  }
  function normStep(s, id) {
    if (typeof s === 'string') return { id, title: s, detail: '', status: 'pending', note: '' };
    return { id, title: String((s && (s.title || s.content)) || '步骤 ' + id), detail: String((s && s.detail) || ''), status: STATUSES.includes(s && s.status) ? s.status : 'pending', note: '' };
  }

  function create(args) {
    const a = args || {};
    const steps = (Array.isArray(a.steps) ? a.steps : []).slice(0, 20).map((s, i) => normStep(s, i + 1));
    return {
      intent: a.intent === 'question' ? 'question' : 'task',
      goal: String(a.understanding || a.goal || ''),
      steps,
      acceptance: (Array.isArray(a.acceptance_criteria) ? a.acceptance_criteria : []).map(String).slice(0, 12),
      test: normTest(a.test),
      revision: 1,
      cycle: 1,
      reflections: [],
      created: Date.now(),
    };
  }

  function update(plan, args) {
    if (!plan) throw new Error('还没有计划，请先调用 submit_plan');
    const a = args || {};
    const changed = [];
    for (const u of Array.isArray(a.updates) ? a.updates : []) {
      const st = plan.steps.find((s) => s.id === Number(u.id));
      if (!st) { changed.push('找不到步骤 ' + u.id); continue; }
      if (STATUSES.includes(u.status)) st.status = u.status;
      if (u.note != null) st.note = String(u.note).slice(0, 200);
      changed.push(st.id + '→' + st.status);
    }
    let next = plan.steps.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    for (const s of Array.isArray(a.add_steps) ? a.add_steps : []) { plan.steps.push(normStep(s, next++)); changed.push('新增步骤 ' + (next - 1)); }
    if (a.test) { plan.test = normTest(a.test, plan.test); changed.push('更新了测试方案'); }
    if (Array.isArray(a.acceptance_criteria) && a.acceptance_criteria.length) { plan.acceptance = a.acceptance_criteria.map(String).slice(0, 12); changed.push('更新了验收标准'); }
    if (changed.length) plan.revision++;
    return changed;
  }

  function revise(plan, reflection) {
    plan.reflections.push({ cycle: plan.cycle, achieved: !!reflection.achieved, analysis: String(reflection.analysis || '').slice(0, 600), ts: Date.now() });
    if (reflection.achieved) {
      for (const s of plan.steps) if (s.status === 'in_progress' || s.status === 'pending') s.status = 'done';
      return;
    }
    plan.cycle++;
    for (const s of plan.steps) if (s.status === 'in_progress') s.status = 'failed';
    let next = plan.steps.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    for (const s of Array.isArray(reflection.fix_steps) ? reflection.fix_steps : []) plan.steps.push(Object.assign(normStep(s, next++), { fix: plan.cycle }));
    if (reflection.test) plan.test = normTest(reflection.test, plan.test);
    plan.revision++;
  }

  function progress(plan) {
    if (!plan || !plan.steps.length) return { done: 0, total: 0 };
    return { done: plan.steps.filter((s) => s.status === 'done' || s.status === 'skipped').length, total: plan.steps.length };
  }

  function describeTest(t) {
    if (!t) return '无';
    const acts = (t.actions || []).map((a) => (a.at || 0) + 's ' + (a.type === 'click' || a.target ? '点击' + a.target : a.type === 'mouse_move' ? '鼠标到(' + a.x + ',' + a.y + ')' : '按键' + a.key + (a.hold ? '×' + a.hold + 's' : ''))).join('、');
    const ex = (t.expect || []).map((e) => (e.kind === 'errors' ? '无报错' : (e.kind === 'variable' ? '变量' : e.kind === 'scene' ? '场景' : '') + (e.name || '') + (e.property ? '.' + e.property : '') + ' ' + (e.op || '==') + (e.value != null ? ' ' + JSON.stringify(e.value) : ''))).join('；');
    return '运行 ' + t.seconds + 's' + (acts ? '，操作：' + acts : '') + (ex ? '，预期：' + ex : '');
  }

  function format(plan) {
    if (!plan) return '（尚无计划）';
    const L = [];
    if (plan.goal) L.push('目标：' + plan.goal);
    L.push('步骤（第 ' + plan.cycle + ' 轮）：');
    for (const s of plan.steps) L.push('  ' + MARK[s.status] + ' ' + s.id + '. ' + s.title + (s.detail ? ' —— ' + s.detail : '') + (s.note ? '（' + s.note + '）' : ''));
    if (plan.acceptance.length) L.push('验收标准：' + plan.acceptance.map((c, i) => '\n  ' + (i + 1) + ') ' + c).join(''));
    L.push('自动测试：' + describeTest(plan.test));
    const last = plan.reflections[plan.reflections.length - 1];
    if (last && !last.achieved) L.push('上一轮反思：' + last.analysis);
    return L.join('\n');
  }

  KA.planner = { create, update, revise, progress, format, describeTest, STATUSES };
})();
;
(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const B = () => KA.bridge;
  const J = (o) => JSON.stringify(o, null, 1);

  const PHASES = ['plan', 'execute', 'reflect', 'answer', 'final'];
  const CATEGORIES = {
    observe: { label: '观察', phases: ['plan', 'execute', 'reflect', 'answer'], readonly: true },
    edit: { label: '编辑', phases: ['execute'], readonly: false },
    asset: { label: '素材', phases: ['execute'], readonly: false },
    runtime: { label: '运行', phases: ['execute', 'reflect'], readonly: true },
    validate: { label: '验证', phases: ['execute', 'reflect'], readonly: true },
    control: { label: '流程', phases: [], readonly: true },
  };
  const registry = new Map();

  function register(def) {
    if (!def || !def.name || typeof def.run !== 'function') throw new Error('工具定义不完整');
    const cat = CATEGORIES[def.category];
    if (!cat) throw new Error('未知工具分类: ' + def.category);
    const t = Object.assign({ icon: '•', destructive: false, modifies: !cat.readonly }, def);
    t.phases = def.phases || cat.phases;
    t.readonly = def.readonly != null ? def.readonly : cat.readonly;
    t.parameters = def.parameters || { type: 'object', properties: {}, required: [] };
    registry.set(t.name, t);
    return t;
  }
  const get = (name) => registry.get(name) || null;
  const list = (filter) => [...registry.values()].filter((t) => !filter || ((!filter.phase || t.phases.includes(filter.phase)) && (!filter.category || t.category === filter.category)));
  const allowed = (name, phase) => { const t = get(name); return !!t && t.phases.includes(phase); };
  const schemas = (phase) => list({ phase }).map((t) => ({ name: t.name, description: t.description, parameters: t.parameters }));
  const phasesOf = (name) => (get(name) || {}).phases || [];

  const S = (props, required) => ({ type: 'object', properties: props || {}, required: required || [] });
  const str = (d) => ({ type: 'string', description: d });
  const num = (d) => ({ type: 'number', description: d });
  const bool = (d) => ({ type: 'boolean', description: d });
  const ENTITY = str('角色或场景的 id（推荐）或名称。省略时表示编辑器当前选中的实体');
  const entityId = (ref) => { try { return B().resolveEntity(ref); } catch (e) { return null; } };
  const withWarnings = (r) => (r.warnings && r.warnings.length ? '\n提示: ' + r.warnings.join('；') : '');

  const ACTION_SCHEMA = {
    type: 'array',
    description: '运行中模拟的用户操作，按时间执行',
    items: {
      type: 'object',
      properties: {
        at: num('开始后第几秒执行'),
        type: { type: 'string', enum: ['click', 'key', 'mouse_move'] },
        target: str('type=click：被点击的角色名'),
        key: str('type=key：按键，如 space、left、right、up、down、enter、a、1，或键码 65'),
        hold: num('type=key：按住秒数，默认 0.15'),
        x: num('type=mouse_move：舞台坐标 x'),
        y: num('type=mouse_move：舞台坐标 y'),
      },
      required: ['at', 'type'],
    },
  };
  const EXPECT_SCHEMA = {
    type: 'array',
    description: '运行结束时检查的预期结果',
    items: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['variable', 'actor', 'scene', 'errors'], description: 'errors=没有运行报错' },
        name: str('变量名 / 角色名 / 场景名'),
        property: { type: 'string', enum: ['x', 'y', 'rotation', 'scale', 'visible', 'costume', 'clones'], description: 'kind=actor 时检查的属性；clones=克隆体数量' },
        op: { type: 'string', enum: ['==', '!=', '>', '<', '>=', '<=', 'changed', 'unchanged', 'increased', 'decreased', 'contains'], description: 'changed/increased/decreased 与运行前的初始值比较' },
        value: { description: '比较值（changed/unchanged/increased/decreased 不需要）' },
      },
      required: ['kind'],
    },
  };
  const TEST_SCHEMA = { type: 'object', description: '自动测试方案', properties: { seconds: num('运行秒数，默认 3，最多 30'), actions: ACTION_SCHEMA, expect: EXPECT_SCHEMA } };
  const STEP_SCHEMA = { type: 'array', items: { type: 'object', properties: { title: str('步骤（一句话）'), detail: str('可选：做法要点') }, required: ['title'] } };

  register({
    name: 'get_project_summary', label: '项目摘要', icon: '🗂', category: 'observe',
    description: '获取项目摘要（场景、角色、位置、脚本概况、变量、广播）。摘要也会在每次请求时自动提供，通常不必调用。',
    run: () => ({ text: KA.context.summary().text }),
  });
  register({
    name: 'get_project_details', label: '查看作品详情', icon: '🗂', category: 'observe',
    description: '获取完整的作品结构 JSON：所有场景、角色的全部属性和造型列表、变量/列表的 id 与值、广播。摘要不够用时调用。',
    run: () => ({ text: J(B().overview()) }),
  });
  register({
    name: 'read_scripts', label: '读取脚本', icon: '📖', category: 'observe',
    description: '深度读取某个角色或场景上的全部积木脚本：每个脚本的顶部积木 id、坐标、中文可读大纲（每个积木带 #id）以及 XML。修改已有代码前必须先读取。',
    parameters: S({ entity: ENTITY }),
    run: (a) => {
      const r = B().readScripts(a.entity);
      if (!r.scripts.length) return { text: r.entity.name + '（' + r.entity.kind + '）上还没有积木。' };
      const parts = [r.entity.name + '（' + (r.entity.kind === 'scene' ? '场景' : '角色') + ' ' + r.entity.id + '）共 ' + r.scripts.length + ' 段脚本：'];
      r.scripts.forEach((s, i) => parts.push('\n### 脚本 ' + (i + 1) + '  顶部积木 #' + s.block_id + '  位置(' + s.x + ',' + s.y + ')\n' + s.outline + '\nXML: ' + s.xml));
      return { text: parts.join('\n') };
    },
  });
  register({
    name: 'list_block_categories', label: '积木分类', icon: '🧩', category: 'observe',
    description: '列出工具箱中可用的积木分类。',
    run: () => ({ text: J(B().categories()) }),
  });
  register({
    name: 'get_block_catalog', label: '查看积木目录', icon: '🧩', category: 'observe',
    description: '获取某个分类下所有积木的中文显示文字、type、XML 模板和下拉框可选值。积木随实体类型（角色/场景）不同，会按当前选中的实体给出；需要其它实体的目录时传 entity。',
    parameters: S({ category: str('分类 id 或中文名，如 events/事件、control/控制、actions/动作、appearance/外观、sound/声音、pen/画笔、sensing/侦测、operators/运算、variable/变量、list/列表'), entity: ENTITY }, ['category']),
    run: async (a) => {
      if (a.entity) await B().selectEntity(a.entity);
      return { text: B().formatCatalog(await B().catalog(a.category)) };
    },
  });
  register({
    name: 'search_blocks', label: '搜索积木', icon: '🔍', category: 'observe',
    description: '按关键词（中文显示文字或 type）在所有分类中搜索积木，返回 XML 模板和下拉选项。',
    parameters: S({ keyword: str('关键词，例如 “碰到”“随机数”“对话”“克隆”。角色说话用“对话”积木；“说”是语音朗读'), entity: ENTITY }, ['keyword']),
    run: async (a) => {
      if (a.entity) await B().selectEntity(a.entity);
      const res = await B().searchBlocks(a.keyword);
      const guide = /函数|自定义|定义|调用|参数|返回|proc|func/i.test(a.keyword) ? B().PROC_GUIDE + '\n\n' : '';
      const sug = B().suggestExtensions(a.keyword);
      const tip = sug.length ? '\n\n还没添加、可能相关的扩展：' + sug.map((e) => e.key + '（' + e.label + '）：' + e.use).join('；') + '。需要时用 enable_extension 添加。' : '';
      if (!res.length) return { text: (guide || '没有找到包含 “' + a.keyword + '” 的积木。可换个关键词，或用 get_block_catalog 浏览分类。') + tip };
      return { text: guide + res.slice(0, 25).map((b) => '- [' + b.category + '] ' + b.text + '  ‹' + b.type + '›\n  ' + b.xml + Object.entries(b.dropdowns).filter(([, o]) => o.length > 1).map(([f, o]) => '\n  下拉 ' + f + ': ' + o.map((x) => (x[0] && x[0] !== x[1] ? x[0] + '=' + x[1] : x[1])).join(' | ')).join('') + (b.note ? '\n  说明: ' + b.note : '')).join('\n') + tip };
    },
  });
  register({
    name: 'list_functions', label: '查看函数', icon: '🧩', category: 'observe',
    description: '列出作品里已定义的函数（自定义积木）：名称、参数、是否有返回值、定义在哪个角色里。',
    parameters: S({}, []),
    run: async () => {
      const fs = B().listFunctions();
      return { text: (fs.length ? fs.map((f) => '- ' + f.name + '(' + f.params.join(', ') + ')' + (f.returns ? ' 有返回值' : '') + '，定义在 ' + f.entity).join('\n') : '还没有函数。') + '\n\n' + B().PROC_GUIDE };
    },
  });
  register({
    name: 'view_stage', label: '查看舞台', icon: '📷', category: 'observe',
    description: '获取舞台当前画面截图（需要模型支持图片）以及各角色的实时状态。',
    run: async (a, ctx) => {
      const img = await B().screenshot();
      const live = KA.runtime.liveState();
      return { text: J({ running: B().isRunning(), scene: live.scene, actors: live.actors }) + (ctx.settings.vision ? '\n（附舞台截图）' : '\n（当前模型未开启图片输入，只能提供状态信息）'), images: ctx.settings.vision ? [img] : [], displayImages: [img] };
    },
  });
  register({
    name: 'select_entity', label: '切换角色', icon: '👆', category: 'observe', readonly: true,
    description: '在编辑器中选中某个角色或场景（让用户看到它的积木）。',
    parameters: S({ entity: ENTITY }, ['entity']),
    run: async (a) => { const id = await B().selectEntity(a.entity); return { text: '已选中 ' + B().entityById(id).obj.name + ' (' + id + ')' }; },
  });

  register({
    name: 'add_scripts', label: '添加积木', icon: '➕', category: 'edit', xmlArg: 'xml',
    description: '把一段或多段积木脚本（Blink XML）添加到角色或场景上。根节点可以是单个 <block>，或 <xml> 下并列多个 <block>（每个是独立脚本）。缺省的输入会自动补默认值。返回新脚本的大纲和 id。',
    parameters: S({ entity: ENTITY, xml: str('积木 XML'), x: num('可选：放置位置 x'), y: num('可选：放置位置 y') }, ['xml']),
    run: async (a) => {
      const r = await B().addScripts(a.entity, a.xml, a.x != null && a.y != null ? { x: a.x, y: a.y } : null);
      return { text: '已添加 ' + r.created.length + ' 段脚本：\n' + r.created.map((c) => c.outline).join('\n---\n') + withWarnings(r), entity: r.entity_id };
    },
  });
  register({
    name: 'replace_script', label: '替换脚本', icon: '✏️', category: 'edit', destructive: true, xmlArg: 'xml',
    description: '用新的 XML 整段替换一个已有脚本（block_id 为该脚本中任意积木的 id，通常用顶部积木 id），新脚本放在原位置。',
    parameters: S({ entity: ENTITY, block_id: str('要替换的脚本中的积木 id'), xml: str('新的积木 XML') }, ['block_id', 'xml']),
    run: async (a) => {
      const r = await B().replaceScript(a.entity, a.block_id, a.xml);
      return { text: '已替换。新脚本：\n' + r.created.map((c) => c.outline).join('\n---\n') + withWarnings(r), entity: r.entity_id };
    },
  });
  register({
    name: 'delete_blocks', label: '删除积木', icon: '🗑', category: 'edit', destructive: true,
    description: '删除积木。mode=script 删除积木所在的整段脚本；mode=single 只删除这一个积木（后面的积木会接上来）；mode=from_here 删除该积木及其后面的所有积木。',
    parameters: S({ entity: ENTITY, block_ids: { type: 'array', items: { type: 'string' }, description: '积木 id 列表' }, mode: { type: 'string', enum: ['script', 'single', 'from_here'] } }, ['block_ids', 'mode']),
    run: async (a) => {
      const r = await B().deleteBlocks(a.entity, a.block_ids || [], a.mode);
      return { text: '已删除 ' + r.deleted.length + ' 处' + (r.missing.length ? '；找不到: ' + r.missing.join(', ') : ''), entity: entityId(a.entity) };
    },
  });
  register({
    name: 'set_block_field', label: '修改积木参数', icon: '🔧', category: 'edit',
    description: '修改积木的一个参数。field 可以是字段名（下拉框，如 sprite、key），也可以是输入名（如“移动 10 步”的 steps），此时会修改该输入里的数字/文本。下拉框可传选项值或显示文字。',
    parameters: S({ entity: ENTITY, block_id: str('积木 id'), field: str('字段名，如 NUM、TEXT、sprite'), value: str('新值') }, ['block_id', 'field', 'value']),
    run: async (a) => ({ text: J(await B().setField(a.entity, a.block_id, a.field, a.value)), entity: entityId(a.entity) }),
  });
  register({
    name: 'move_script', label: '移动脚本', icon: '↔', category: 'edit', modifies: true,
    description: '把脚本移动到工作区中的指定坐标。',
    parameters: S({ entity: ENTITY, block_id: str('脚本中任意积木 id'), x: num('x'), y: num('y') }, ['block_id', 'x', 'y']),
    run: async (a) => ({ text: J(await B().moveScript(a.entity, a.block_id, a.x, a.y)) }),
  });
  register({
    name: 'tidy_workspace', label: '整理积木', icon: '🧹', category: 'edit',
    description: '自动整理排列某个实体工作区中的所有脚本。',
    parameters: S({ entity: ENTITY }),
    run: async (a) => ({ text: J(await B().cleanUp(a.entity)) }),
  });
  register({
    name: 'create_variable', label: '新建变量', icon: '📦', category: 'edit',
    description: '新建变量或列表。返回 id，在积木字段中引用它。已存在同名的会直接返回已有的 id。新建的变量/列表一律隐藏，不在舞台上显示。',
    parameters: S({ name: str('名称'), kind: { type: 'string', enum: ['variable', 'list'] }, scope: { type: 'string', enum: ['global', 'local'], description: 'global=所有角色可用；local=仅某个角色' }, entity: str('scope=local 时变量所属的角色'), initial_value: { description: '初始值：变量为数字或文本，列表为数组' } }, ['name']),
    run: (a) => ({ text: J(B().createVariable({ name: a.name, kind: a.kind, scope: a.scope, entity_id: a.entity, value: a.initial_value, visible: false })) }),
  });
  register({
    name: 'set_variable_visibility', label: '显示/隐藏变量', icon: '👁', category: 'edit',
    description: '设置变量、列表或云变量的舞台显示框在作品开始时是否显示（直接修改作品，不需要积木）。只有用户明确要求显示或隐藏某个变量/列表时才用；不要自己决定打开显示框。运行过程中才需要切换显示时，改用「显示/隐藏变量」积木。',
    parameters: S({ variables: { type: 'array', items: { type: 'string' }, description: '变量/列表的名称或 id，可一次传多个' }, visible: bool('true 显示，false 隐藏') }, ['variables', 'visible']),
    run: async (a) => { const r = await B().setVariableVisibility(a.variables, a.visible); return { text: (r.visible ? '已在舞台上显示：' : '已隐藏：') + r.variables.join('、') }; },
  });
  register({
    name: 'delete_variable', label: '删除变量', icon: '🗑', category: 'edit', destructive: true,
    description: '删除变量或列表。',
    parameters: S({ variable: str('变量 id 或名称') }, ['variable']),
    run: (a) => ({ text: J(B().deleteVariable(a.variable)) }),
  });
  register({
    name: 'create_broadcast', label: '新建广播', icon: '📣', category: 'edit',
    description: '新建广播消息名（通常在积木中直接写消息名即可自动创建）。',
    parameters: S({ name: str('消息名'), scene: str('所属场景，默认当前场景') }, ['name']),
    run: (a) => ({ text: J(B().createBroadcast(a.name, a.scene)) }),
  });
  register({
    name: 'set_entity_properties', label: '修改属性', icon: '🎛', category: 'edit',
    description: '修改角色属性：名称、初始位置 x/y、大小 scale（百分比，100 为原始大小）、角度 rotation（度，正数逆时针）、是否可见、能否拖动、当前造型（造型名或 id）。场景只能改名称和背景造型。只改缩放/旋转、显示/隐藏、锁定时，优先用对应的专用工具。',
    parameters: S({ entity: ENTITY, name: str('新名称'), x: num('x'), y: num('y'), scale: num('大小百分比'), rotation: num('角度'), visible: bool('是否可见'), draggable: bool('能否拖动'), costume: str('造型名或 id') }, ['entity']),
    run: (a) => { const p = Object.assign({}, a); delete p.entity; return { text: J(B().setEntityProps(a.entity, p)) }; },
  });

  const ENTITIES = { type: 'array', items: { type: 'string' }, description: '角色或场景的 id 或名称列表' };
  register({
    name: 'set_stage_size', label: '修改舞台尺寸', icon: '📐', category: 'edit', destructive: true,
    description: '切换舞台尺寸（屏幕比例）。只支持三种：portrait 竖屏 620×900、landscape_16_9 横屏 1280×720、landscape_4_3 横屏 960×720。切换后角色坐标不变，原来靠近边缘的角色可能跑到舞台外，需要检查并调整位置；背景图也可能需要重新绘制以匹配新尺寸。',
    parameters: S({ orientation: { type: 'string', enum: ['portrait', 'landscape_16_9', 'landscape_4_3'] } }, ['orientation']),
    run: async (a) => {
      const r = await B().setStageSize(a.orientation);
      if (!r.changed) return { text: '舞台已经是' + r.label + ' ' + r.width + '×' + r.height + '，无需修改。' };
      const hw = r.width / 2;
      const hh = r.height / 2;
      const out = Object.values(B().getDoc().theatre.actors).filter((x) => Math.abs(x.x) > hw || Math.abs(x.y) > hh).map((x) => x.name + '(' + Math.round(x.x) + ',' + Math.round(x.y) + ')');
      return { text: '舞台已从 ' + r.from + ' 改为 ' + r.label + ' ' + r.width + '×' + r.height + '。新的坐标范围 x ∈ [' + -hw + ',' + hw + ']，y ∈ [' + -hh + ',' + hh + ']。' + (out.length ? '\n这些角色现在在舞台外，需要调整位置：' + out.join('、') : '') };
    },
  });
  register({
    name: 'set_lock', label: '锁定角色', icon: '🔒', category: 'edit',
    description: '锁定或取消锁定角色。锁定后用户在舞台上无法拖动、误改该角色（不影响运行和积木）。',
    parameters: S({ entities: ENTITIES, locked: bool('true=锁定，false=取消锁定') }, ['entities', 'locked']),
    run: (a) => {
      const r = B().setLock(a.entities, a.locked);
      return { text: (r.locked ? '已锁定：' : '已取消锁定：') + r.entities.join('、') };
    },
  });
  register({
    name: 'set_visibility', label: '显示/隐藏', icon: '👁', category: 'edit',
    description: '设置角色或背景（场景）在作品开始时是否显示。传角色时显示/隐藏角色；传场景时显示/隐藏该场景的背景图。只改变初始状态，运行中的显示/隐藏要用积木。',
    parameters: S({ entities: ENTITIES, visible: bool('true=显示，false=隐藏') }, ['entities', 'visible']),
    run: (a) => {
      const r = B().setVisibility(a.entities, a.visible);
      return { text: (r.visible ? '已显示：' : '已隐藏：') + r.entities.join('、') };
    },
  });
  register({
    name: 'transform_actor', label: '缩放/旋转', icon: '🔄', category: 'edit',
    description: '调整角色的初始大小和角度。角度与编辑器属性栏一致，单位为度：正数逆时针（向左倾斜），负数顺时针（向右倾斜）。scale/rotation 设为绝对值；scale_by/rotate_by 在当前值上增减（如 scale_by=-20 缩小 20 个百分点，rotate_by=-90 顺时针转 90 度）。rotation_mode 设置旋转模式：all 自由旋转、left_right 只左右翻转（此时角度不会显示为倾斜）、none 不旋转。',
    parameters: S({
      entity: ENTITY,
      scale: num('大小百分比，100 为原始大小，范围 1~1000'),
      scale_by: num('在当前大小上增减的百分点'),
      rotation: num('角度（度），-180~180，正数逆时针、负数顺时针'),
      rotate_by: num('在当前角度上增减的度数，正数逆时针、负数顺时针'),
      rotation_mode: { type: 'string', enum: ['all', 'left_right', 'none'] },
    }, ['entity']),
    run: (a) => ({ text: J(B().transformActor(a.entity, a)) }),
  });
  register({
    name: 'set_layer', label: '调整图层', icon: '🗂', category: 'edit',
    description: '调整角色的前后层级（谁挡住谁）。top 移到最上层、bottom 最下层、up/down 上移/下移一层、above/below 放到 other 角色的上面/下面。背景永远在所有角色下面。只改初始层级，运行中改层级用「移至最上层」积木。',
    parameters: S({ entity: ENTITY, position: { type: 'string', enum: ['top', 'bottom', 'up', 'down', 'above', 'below'] }, other: str('position=above/below 时参照的角色') }, ['entity', 'position']),
    run: (a) => {
      const r = B().setLayer(a.entity, a.position, a.other);
      return { text: '「' + r.name + '」现在在第 ' + r.layer + ' 层。从上到下：' + r.top_to_bottom.join('、') };
    },
  });
  register({
    name: 'undo_last_turn', label: '撤销上一轮', icon: '↩', category: 'edit', destructive: true, restores: true,
    description: '把作品恢复到上一轮对话（用户上一条消息）开始修改之前的样子，用于用户说“撤销刚才的操作 / 改回去”。会撤销上一轮的全部改动，以及之后用户手动做的修改；只想改回其中一项时，按状态里列出的“上一轮改动”手动改回即可。撤销你在本轮自己刚做错的修改（如误删角色）用 undo_edits。',
    run: async (a, ctx) => {
      const msgs = ctx.session.messages;
      const users = msgs.filter((m) => m.role === 'user' && !m.hidden);
      const prev = users.slice(0, -1).reverse().find((m) => m.checkpointId);
      const own = ctx.state && ctx.state.edits && ctx.state.edits.length ? '本轮你自己做的修改（' + ctx.state.edits.slice(-3).join('、') + '）请用 undo_edits 撤销。' : '';
      if (!prev) throw new Error('之前的对话没有修改过作品，没有上一轮可以撤销。' + own);
      const cp = await KA.agent.readCheckpoint(ctx.session, prev.checkpointId);
      if (!cp) throw new Error('上一轮的检查点已过期，无法自动撤销。' + own);
      await B().restoreCheckpoint(cp);
      if (ctx.state) { ctx.state.undo = []; ctx.state.edits = []; }
      const said = typeof prev.content === 'string' ? prev.content : '';
      return { text: '已把作品恢复到「' + said.slice(0, 30) + '」之前的状态。' };
    },
  });
  register({
    name: 'undo_edits', label: '撤销误操作', icon: '↩', category: 'edit', restores: true,
    description: '撤销你在本轮刚做的修改，把作品原样恢复（角色、场景、积木、变量的 id 和引用都和原来一样）。误删了角色/场景/造型/变量/积木、替换脚本改坏了时立即用它，不要重新创建一个来顶替。默认恢复到最近一次删除或替换操作之前；count=2 再往前一次；all=true 撤销本轮的全部修改。恢复点之后的其他修改也会一起撤销，结果里会列出来，需要的话重新做。',
    parameters: S({ count: num('往回撤销几次删除/替换操作，默认 1'), all: bool('true=撤销本轮全部修改，回到本轮开始前') }),
    run: async (a, ctx) => {
      const st = ctx.state;
      const list = (xs) => [...new Set(xs)].slice(0, 12).join('、');
      if (a.all) {
        const id = ctx.userMsg && ctx.userMsg.checkpointId;
        const cp = id && (await KA.agent.readCheckpoint(ctx.session, id));
        if (!cp) throw new Error('本轮还没有修改过作品，没有可以撤销的内容。要撤销用户上一条消息时做的改动用 undo_last_turn。');
        await B().restoreCheckpoint(cp);
        const undone = st.edits.splice(0);
        st.undo = [];
        return { text: '已撤销本轮的全部修改，作品回到了本轮开始前的样子。' + (undone.length ? '撤销了：' + list(undone) + '。' : '') };
      }
      if (!st.undo.length) throw new Error('本轮没有可以单独撤销的删除/替换操作（只保留最近 4 次）。要撤销本轮全部修改用 all=true；要撤销用户上一条消息时做的改动用 undo_last_turn。');
      const n = Math.max(1, Math.min(Math.round(Number(a.count) || 1), st.undo.length));
      const entry = st.undo[st.undo.length - n];
      await B().restoreCheckpoint(entry.cp);
      st.undo.splice(st.undo.length - n);
      const undone = st.edits.splice(entry.at);
      const later = undone.slice(1);
      return { text: '已恢复到「' + entry.label + '」之前的状态，被删除或替换的内容已原样回来（id、积木和引用都没变）。' +
        (later.length ? '\n之后的这些修改也一起撤销了，如果仍然需要请重新做：' + list(later) + '。' : '') };
    },
  });
  register({
    name: 'set_project_name', label: '作品改名', icon: '🏷', category: 'edit',
    description: '修改作品名称。',
    parameters: S({ name: str('新的作品名') }, ['name']),
    run: (a) => ({ text: '作品名已改为「' + B().setProjectName(a.name).project_name + '」' }),
  });
  register({
    name: 'enable_extension', label: '添加扩展积木', icon: '🧩', category: 'edit',
    description: '在工具箱中添加（或移除）扩展积木分类。需求用到下列能力时，先添加对应扩展，再用 get_block_catalog 查看它的积木；直接在 XML 里使用扩展积木时也会自动添加。\n' +
      Object.entries(KA.bridge.EXT_INFO).map(([k, v]) => '- ' + k + '（' + v.label + '）：' + v.use).join('\n'),
    parameters: S({ extension: { type: 'string', enum: Object.keys(KA.bridge.EXT_INFO) }, enabled: bool('默认 true；false 表示移除') }, ['extension']),
    run: async (a) => {
      const r = await B().setExtension(a.extension, a.enabled);
      if (!r.enabled) return { text: '已移除扩展「' + r.label + '」。' };
      let cat = '';
      try { cat = '\n\n' + B().formatCatalog(await B().catalog(r.category)); } catch (e) { cat = ''; }
      return { text: '已添加扩展「' + r.label + '」（分类 id: ' + r.category + '）。' + cat };
    },
  });

  register({
    name: 'create_actor', label: '新建角色', icon: '🎨', category: 'asset',
    description: '用 SVG 绘制并新建一个角色（加入当前场景）。SVG 必须完整，建议宽高 80~240，图形填满画布、背景透明。可通过 extra_costumes_svg 一次加入多个造型（如动画帧）。',
    parameters: S({ name: str('角色名'), svg: str('第一个造型的 SVG 代码'), extra_costumes_svg: { type: 'array', items: { type: 'string' }, description: '更多造型的 SVG' }, x: num('初始 x'), y: num('初始 y'), scene: str('放入哪个场景，默认当前场景') }, ['name', 'svg']),
    run: async (a) => ({ text: J(await B().createActor({ name: a.name, svg: a.svg, costumes: a.extra_costumes_svg, x: a.x, y: a.y, scene: a.scene })) }),
  });
  register({
    name: 'add_costume', label: '添加造型', icon: '👕', category: 'asset',
    description: '用 SVG 给角色添加一个造型，或给场景添加一个背景（背景 SVG 宽高应等于舞台尺寸）。添加后会成为当前造型。',
    parameters: S({ entity: ENTITY, svg: str('SVG 代码'), name: str('造型名') }, ['entity', 'svg']),
    run: async (a) => ({ text: J(await B().addCostume(a.entity, a.svg, a.name)) }),
  });
  register({
    name: 'create_sound', label: '新建声音', icon: '🔊', category: 'asset',
    description: '合成一段声音并加入作品的声音列表，之后可在「播放声音」积木中选用（返回的 id 写进声音下拉字段）。preset 是现成音效；notes 写旋律（如背景音乐）：空格分隔的音符，格式 音名+八度[:拍数]，R 为休止，例如 "C4:1 E4:1 G4:2 R:1 G4:0.5 E4:0.5 C4:2"。',
    parameters: S({
      name: str('声音名称'),
      preset: { type: 'string', enum: ['ding', 'coin', 'jump', 'laser', 'explosion', 'hit', 'click', 'powerup', 'win', 'lose', 'bgm'], description: 'ding 叮、coin 得分、jump 跳跃、laser 射击、explosion 爆炸、hit 撞击、click 点击、powerup 升级、win 胜利、lose 失败、bgm 一段循环背景旋律' },
      notes: str('自定义旋律（与 preset 二选一）'),
      bpm: num('速度，每分钟拍数，默认 120'),
      wave: { type: 'string', enum: ['sine', 'triangle', 'square', 'sawtooth'], description: '音色：sine 柔和、triangle 清脆、square 电子游戏感、sawtooth 尖锐' },
      volume: num('音量 0.05~1，默认 0.6'),
      repeat: num('重复次数，默认 1'),
    }, ['name']),
    run: async (a) => ({ text: J(await B().createSound(a)) }),
  });
  register({
    name: 'delete_costume', label: '删除造型', icon: '🗑', category: 'asset', destructive: true,
    description: '删除角色的造型或场景的背景图（造型名、id 或从 1 开始的序号）。至少保留一个。用户要“把造型换成…”且不再需要旧造型时，先 add_costume 新造型，再删除旧的。积木里引用被删造型的地方要改掉。',
    parameters: S({ entity: ENTITY, costumes: { type: 'array', items: { type: 'string' }, description: '要删除的造型名、id 或序号' } }, ['entity', 'costumes']),
    run: (a) => ({ text: J(B().deleteCostumes(a.entity, a.costumes)), entity: entityId(a.entity) }),
  });
  register({
    name: 'rename_costume', label: '重命名造型', icon: '✏️', category: 'asset',
    description: '给角色的造型或场景的背景图改名。',
    parameters: S({ entity: ENTITY, costume: str('造型名、id 或从 1 开始的序号'), name: str('新名称') }, ['entity', 'costume', 'name']),
    run: (a) => ({ text: J(B().renameCostume(a.entity, a.costume, a.name)) }),
  });
  register({
    name: 'delete_scene', label: '删除场景', icon: '🗑', category: 'asset', destructive: true,
    description: '删除一个场景（屏幕），场景里的角色会一起删除。作品至少保留一个场景。',
    parameters: S({ scene: str('场景 id 或名称') }, ['scene']),
    run: (a) => ({ text: J(B().deleteScene(a.scene)) }),
  });
  register({
    name: 'create_scene', label: '新建场景', icon: '🏞', category: 'asset',
    description: '新建一个场景，背景用 SVG 绘制（宽高应等于舞台尺寸）。',
    parameters: S({ name: str('场景名'), background_svg: str('背景 SVG') }, ['name', 'background_svg']),
    run: async (a) => ({ text: J(await B().createScene({ name: a.name, svg: a.background_svg })) }),
  });
  register({
    name: 'copy_actor', label: '复制角色', icon: '📑', category: 'asset',
    description: '复制一个角色（包括造型和积木）。',
    parameters: S({ entity: ENTITY }, ['entity']),
    run: async (a) => ({ text: J(await B().copyActor(a.entity)) }),
  });
  register({
    name: 'delete_actor', label: '删除角色', icon: '🗑', category: 'asset', destructive: true,
    description: '删除一个角色。',
    parameters: S({ entity: ENTITY }, ['entity']),
    run: (a) => ({ text: J(B().deleteActor(a.entity)) }),
  });

  register({
    name: 'run_project', label: '试运行', icon: '▶', category: 'runtime',
    description: '实际运行作品并观察结果：可在运行中模拟点击角色、按键、移动鼠标；返回运行报错、各角色与变量从初始到结束的变化、运动轨迹、预期检查结果（以及截图，若模型支持图片）。默认结束后自动停止。',
    parameters: S({ seconds: num('运行秒数，0.5~30，默认 3'), actions: ACTION_SCHEMA, expect: EXPECT_SCHEMA, keep_running: bool('为 true 时不自动停止') }),
    run: async (a, ctx) => {
      const r = await KA.runtime.run({ seconds: a.seconds, actions: a.actions, expect: a.expect, keepRunning: a.keep_running, signal: ctx.signal });
      if (r.checks.length || r.errors.length) ctx.state.lastCheckPassed = r.passed === true;
      return { text: KA.runtime.format(r) + (ctx.settings.vision ? '\n（附舞台截图：运行中途和结束时）' : ''), images: ctx.settings.vision ? r.screenshots : [], displayImages: r.screenshots.slice(-1), runtime: r };
    },
  });
  register({
    name: 'stop_project', label: '停止运行', icon: '⏹', category: 'runtime',
    description: '停止正在运行的作品。',
    run: async () => ({ text: J(await B().stopProject()) }),
  });

  register({
    name: 'check_project', label: '静态检查', icon: '🔎', category: 'validate',
    description: '用校验器检查积木：不会执行的游离脚本、空的条件输入、引用不存在的变量/角色/造型、未知积木、广播有发无收或有收无发。不传 entity 时检查整个作品。',
    parameters: S({ entity: ENTITY }),
    run: (a) => {
      const issues = a.entity ? KA.validator.checkEntity(a.entity) : KA.validator.checkProject();
      return { text: KA.validator.format(issues), issues };
    },
  });

  register({
    name: 'submit_plan', label: '制定计划', icon: '🧭', category: 'control', phases: ['plan'],
    description: '提交任务计划，提交后进入执行阶段。仅当需要修改作品时调用。',
    parameters: S({
      intent: { type: 'string', enum: ['task', 'question'], description: 'task=需要修改作品；question=只是提问' },
      understanding: str('你对用户需求的理解（一两句话，含隐含需求）'),
      steps: STEP_SCHEMA,
      acceptance_criteria: { type: 'array', items: { type: 'string' }, description: '验收标准：完成后应能观察到的效果' },
      test: TEST_SCHEMA,
    }, ['intent', 'understanding']),
    run: (a, ctx) => {
      if (a.intent !== 'question' && !(Array.isArray(a.steps) && a.steps.length)) throw new Error('intent=task 时必须提供 steps');
      const plan = KA.planner.create(a);
      ctx.state.plan = plan;
      ctx.state.transition = plan.intent === 'question' ? 'answer' : 'execute';
      ctx.hooks.onPlan && ctx.hooks.onPlan(plan);
      return { text: '计划已记录（' + plan.steps.length + ' 步）。' + (plan.intent === 'question' ? '进入回答阶段。' : '进入执行阶段，请从第 1 步开始。') };
    },
  });
  register({
    name: 'update_plan', label: '更新计划', icon: '📝', category: 'control', phases: ['execute', 'reflect'],
    description: '更新计划：标记步骤状态（pending/in_progress/done/failed/skipped）、追加步骤、调整测试方案或验收标准。',
    parameters: S({
      updates: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, status: { type: 'string', enum: KA.planner ? KA.planner.STATUSES : ['pending', 'in_progress', 'done', 'failed', 'skipped'] }, note: str('可选备注') }, required: ['id'] } },
      add_steps: STEP_SCHEMA,
      test: TEST_SCHEMA,
      acceptance_criteria: { type: 'array', items: { type: 'string' } },
    }),
    run: (a, ctx) => {
      const changed = KA.planner.update(ctx.state.plan, a);
      ctx.hooks.onPlan && ctx.hooks.onPlan(ctx.state.plan);
      const p = KA.planner.progress(ctx.state.plan);
      return { text: '计划已更新（' + p.done + '/' + p.total + ' 完成）' + (changed.length ? '：' + changed.join('，') : '') };
    },
  });
  register({
    name: 'run_verification', label: '验证', icon: '🧪', category: 'control', phases: ['execute'],
    description: '执行完毕后调用：自动对整个作品做静态检查，并按计划中的测试方案实际运行作品、模拟操作、检查预期，返回结果后进入反思阶段。',
    parameters: S({ summary: str('本轮执行做了哪些修改（一两句）'), test: TEST_SCHEMA }),
    run: async (a, ctx) => {
      const plan = ctx.state.plan;
      if (a.test && plan) KA.planner.update(plan, { test: a.test });
      const test = (plan && plan.test) || { seconds: 3, actions: [], expect: [] };
      const issues = KA.validator.checkProject();
      const c = KA.validator.counts(issues);
      let r = null;
      let runErr = null;
      try {
        r = await KA.runtime.run({ seconds: test.seconds, actions: test.actions, expect: test.expect, signal: ctx.signal });
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        runErr = e.message;
      }
      const lines = ['## 静态检查（' + c.error + ' 个错误，' + c.warning + ' 个警告）', KA.validator.format(issues, { hideInfo: true }), '', '## 运行测试（' + KA.planner.describeTest(test) + '）', r ? KA.runtime.format(r) : '运行失败: ' + runErr];
      if (plan && plan.acceptance.length) lines.push('', '## 请逐条对照验收标准', plan.acceptance.map((x, i) => (i + 1) + ') ' + x).join('\n'));
      const verdict = { staticErrors: c.error, staticWarnings: c.warning, runPassed: r ? r.passed : false, runErrors: r ? r.errors.length : 1 };
      ctx.state.lastVerification = verdict;
      ctx.state.lastCheckPassed = !!r && r.passed !== false && !r.errors.length;
      ctx.state.transition = 'reflect';
      ctx.hooks.onVerify && ctx.hooks.onVerify(verdict);
      const shots = r ? r.screenshots : [];
      return { text: lines.join('\n') + (ctx.settings.vision && shots.length ? '\n（附舞台截图：运行中途和结束时）' : ''), images: ctx.settings.vision ? shots : [], displayImages: shots.slice(-1), verdict };
    },
  });
  register({
    name: 'reflect', label: '反思', icon: '🤔', category: 'control', phases: ['reflect'],
    description: '根据验证结果判断是否达成用户目标。未达成时给出原因和修正步骤，系统会回到执行阶段继续。',
    parameters: S({
      achieved: bool('是否已达成全部验收标准'),
      analysis: str('逐条对照验收标准的分析，指出问题根因'),
      fix_steps: STEP_SCHEMA,
      test: TEST_SCHEMA,
    }, ['achieved', 'analysis']),
    run: (a, ctx) => {
      const plan = ctx.state.plan;
      if (!plan) { ctx.state.transition = 'final'; return { text: '没有计划，直接总结。' }; }
      if (!a.achieved && !(Array.isArray(a.fix_steps) && a.fix_steps.length)) throw new Error('未达成时必须给出 fix_steps');
      if (a.achieved && ctx.state.lastCheckPassed === false && !ctx.state.reflectWarned) {
        ctx.state.reflectWarned = true;
        throw new Error('最近一次运行测试有预期没通过或有运行报错，不能直接判定达成。若作品确实还有问题：achieved=false 并给出 fix_steps；若只是测试预期写错了：先用 run_project 按正确的预期重测一次，通过后再 reflect。');
      }
      const cyclesLeft = ctx.state.maxCycles - plan.cycle;
      KA.planner.revise(plan, a);
      ctx.hooks.onPlan && ctx.hooks.onPlan(plan);
      if (a.achieved) { ctx.state.transition = 'final'; return { text: '已确认达成目标，进入总结。' }; }
      if (cyclesLeft <= 0) { ctx.state.transition = 'final'; ctx.state.gaveUp = true; return { text: '已达到最大修正轮数（' + ctx.state.maxCycles + '），进入总结：如实说明还没解决的问题和你已经试过的办法，告诉用户回复「继续」你会接着修复。不要让用户自己动手改积木。' }; }
      ctx.state.transition = 'execute';
      return { text: '已加入 ' + a.fix_steps.length + ' 个修正步骤，进入第 ' + plan.cycle + ' 轮执行。' };
    },
  });

  KA.tools = { register, get, list, allowed, schemas, phasesOf, CATEGORIES, PHASES, registry };
})();
;
(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const uid = (p) => (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const abortError = () => Object.assign(new Error('已停止'), { name: 'AbortError' });
  const MAX_OUTPUT = 24000;
  // Models sometimes emit an extra/missing closing bracket or a trailing comma; repair those, but never guess inside a cut-off string.
  function parseArgs(text) {
    if (!text || !String(text).trim()) return { args: {} };
    try { return { args: JSON.parse(text) }; } catch (e) {}
    const t = String(text).trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '')
      .replace(/"\s+string="(?:true|false)"\s*>/g, '": ').replace(/<\/parameter>/g, '');
    let out = '';
    const stack = [];
    let inStr = false;
    let esc = false;
    const CTRL = { '\n': '\\n', '\r': '\\r', '\t': '\\t' };
    for (const ch of t) {
      if (inStr) {
        if (!esc && ch < ' ') { out += CTRL[ch] || ''; continue; }
        out += ch; if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue;
      }
      if (ch === '"') { inStr = true; out += ch; continue; }
      if (ch === '{' || ch === '[') { stack.push(ch === '{' ? '}' : ']'); out += ch; continue; }
      if (ch === '}' || ch === ']') { if (stack.length && stack[stack.length - 1] === ch) { stack.pop(); out += ch; } continue; }
      if (ch === ',' && /[,[{]\s*$/.test(out)) continue;
      out += ch;
    }
    if (inStr) return { args: null };
    while (stack.length) out += stack.pop();
    out = out.replace(/,\s*([}\]])/g, '$1');
    try { const args = JSON.parse(out); return { args, repaired: true }; } catch (e) { return { args: null }; }
  }
  // Some models leak their native call syntax into a string value: `…</xml>\n<parameter name="x">0`.
  function salvageLeakedParams(args) {
    let changed = false;
    if (!args || typeof args !== 'object') return changed;
    for (const [k, v] of Object.entries(args)) {
      if (typeof v !== 'string') continue;
      const i = v.search(/\s*<parameter name="[^"]+">/);
      if (i < 0) continue;
      const tail = v.slice(i);
      args[k] = v.slice(0, i);
      changed = true;
      for (const m of tail.matchAll(/<parameter name="([^"]+)">([\s\S]*?)(?=<\/parameter>|<parameter name=|$)/g)) {
        if (args[m[1]] !== undefined && m[1] !== k) continue;
        const raw = m[2].trim();
        args[m[1]] = /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
      }
    }
    return changed;
  }
  const ALIASES = {
    'prop|attr|position|move_actor|set_actor|set_costume|rename': 'set_entity_properties',
    'delete_costume|remove_costume|remove_style': 'delete_costume',
    'rotat|scale|resize|size': 'transform_actor',
    '(hide|show|visib).*(var|list)|(var|list).*(hide|show|visib)': 'set_variable_visibility',
    'hide|show|visib': 'set_visibility',
    'extension|plugin|addon': 'enable_extension',
    'lock': 'set_lock',
    'sprite|new_actor|add_actor': 'create_actor',
    'background|backdrop|add_scene': 'create_scene',
    'sound|audio|music': 'create_sound',
    'add_block|add_script|insert': 'add_scripts',
    'costume|style': 'add_costume',
    'run|play|start|test': 'run_project',
  };
  const HANDOFF = /(请|麻烦|需要|建议)(你|您|用户)[^。\n]{0,16}(手动|自己|亲自)|(你|您)(可以|需要|得)[^。\n]{0,8}(手动|自己)(修复|修改|调整|添加|删除|拖|检查|排查)|手动(修复|修改|调整|添加|拖动|删除|操作)|联系技术喵|班主任/;
  const HANDOFF_NOTE = '不要把问题交给用户处理。你有工具可以读取、修改和运行作品：根据报错信息自己定位原因（read_scripts、check_project、run_project），修复后继续完成任务。只有必须由用户本人完成的事（登录账号、导入电脑上的文件、授权摄像头等）才请用户协助。';
  const MAX_RETRIES = 4;
  function transientLLMError(e) {
    const st = e && e.status;
    if (st) return st === 408 || st === 409 || st === 425 || st === 429 || st >= 500;
    return /网络错误|读取响应失败|请求超时|代理连接失败|overload|busy|rate.?limit|timeout|temporar|繁忙|过载|稍后/i.test(String(e && e.message));
  }
  function abortableWait(ms, signal) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { signal.removeEventListener('abort', onAbort); resolve(); }, ms);
      const onAbort = () => { clearTimeout(t); reject(abortError()); };
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }
  const INTERNAL = /^(TypeError|ReferenceError|RangeError|SyntaxError|InternalError)$/;
  function errorDetail(e) {
    if (e == null) return '未知错误';
    if (typeof e !== 'object') return String(e);
    if (!(e instanceof Error)) {
      const d = e.error && e.error.error && e.error.error.description;
      if (d) return '编辑器报错：' + d;
      try { return '编辑器报错：' + JSON.stringify(e).slice(0, 400); } catch (x) { return String(e); }
    }
    if (!INTERNAL.test(e.name)) return e.message;
    const frame = String(e.stack || '').split('\n').slice(1).map((l) => l.trim()).find((l) => /kitten-agent|kitten_agent/.test(l)) || '';
    const fn = (/^at (\S+)/.exec(frame) || [])[1] || '';
    return e.name + ': ' + e.message + (fn ? '（发生在 ' + fn + '）' : '') +
      '。这是执行时的内部异常，通常因为参数指向了不存在或类型不对的角色/积木/变量。请先用观察类工具确认对象存在、参数正确；若同样的调用再次失败，换一种工具或写法实现同样的效果。';
  }
  const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {}) : v);
  const actionKey = (name, args) => name + ' ' + JSON.stringify(canon(args || {}));
  const STUCK = { sameError: 3, sameResult: 4, pingPong: 6, blockAfter: 2, maxHits: 3 };
  function failuresSinceEdit(trace, key) {
    let count = 0;
    let out = '';
    for (let i = trace.length - 1; i >= 0; i--) {
      const t = trace[i];
      if (t.modOk) break;
      if (t.key === key && t.err) { count++; if (!out) out = t.out; }
    }
    return { count, out };
  }
  function detectStuck(trace) {
    const n = trace.length;
    if (!n) return null;
    const last = trace[n - 1];
    if (last.err) {
      let k = 0;
      for (let i = n - 1; i >= 0 && !trace[i].modOk; i--) if (trace[i].key === last.key && trace[i].err && trace[i].out === last.out) k++;
      if (k >= STUCK.sameError) return { kind: 'same_error', name: last.name, count: k, out: last.out };
    }
    let same = 0;
    for (let i = n - 1; i >= 0 && trace[i].key === last.key && trace[i].out === last.out && !trace[i].err; i--) same++;
    if (same >= STUCK.sameResult) return { kind: 'same_result', name: last.name, count: same };
    if (n >= STUCK.pingPong) {
      const w = trace.slice(-STUCK.pingPong);
      const a = w[0];
      const b = w[1];
      if (a.key !== b.key && w.every((t, i) => { const r = i % 2 ? b : a; return t.key === r.key && t.out === r.out; })) return { kind: 'ping_pong', name: a.name + ' 和 ' + b.name, count: STUCK.pingPong / 2 };
    }
    return null;
  }
  const TRUNCATED = /^(length|max_tokens)$/;
  const TRUNCATED_ARGS = '你这次的输出超过了模型单次输出的长度上限，工具参数在中途被截断，所以没有执行。把内容拆小再调用：例如一次 add_scripts 只放一两段脚本、分几次添加，SVG 画得简单一些。';
  const takeSnapshot = () => { try { return KA.bridge.snapshot(); } catch (e) { return null; } };
  const changesSince = (before) => {
    if (!before) return [];
    try { return KA.bridge.diffSnapshots(before, KA.bridge.snapshot()); } catch (e) { return []; }
  };
  // Each entry holds a full serialized copy of the work, so keep only a few.
  const UNDO_KEEP = 4;
  const UNDO_HINT = '\n\n（如果这一步做错了，调用 undo_edits 可以原样恢复，不要重新创建。）';
  function describeEdit(tool, args) {
    const B = KA.bridge;
    const nameOf = (ref) => { try { const e = B.entityById(B.resolveEntity(ref)); return (e && e.name) || ref; } catch (e) { return ref; } };
    const a = args || {};
    const target = a.entity != null ? nameOf(a.entity) : a.scene != null ? nameOf(a.scene) : a.variable || (Array.isArray(a.costumes) && a.costumes.join('、')) || a.name || '';
    return (tool.label || tool.name) + (target ? ' ' + String(target).slice(0, 30) : '');
  }
  function pushUndo(state, label) {
    let cp;
    try { cp = KA.bridge.createCheckpoint(); } catch (e) { return null; }
    const entry = { cp, label, at: state.edits.length };
    state.undo.push(entry);
    if (state.undo.length > UNDO_KEEP) state.undo.shift();
    return entry;
  }

  class Orchestrator {
    constructor(env) {
      this.env = env;
      this.abort = new AbortController();
    }
    stop() { this.abort.abort(); }

    note(session, hooks, text) {
      const m = { role: 'user', id: uid('m'), content: '[编排器提示] ' + text, hidden: true, ts: Date.now() };
      session.messages.push(m);
      hooks.onHiddenNote && hooks.onHiddenNote(m);
    }

    setPhase(state, phase, session, hooks) {
      if (state.phase === phase) return;
      state.phase = phase;
      session.phase = phase;
      hooks.onPhase && hooks.onPhase(phase, state);
    }

    afterText(state, session, hooks) {
      const last = session.messages[session.messages.length - 1];
      const text = String((last && last.role === 'assistant' && last.content) || '').replace(/^\s*<think>[\s\S]*?(<\/think>|$)/, '').trim();
      const handoff = HANDOFF.test(text);
      switch (state.phase) {
        case 'execute': {
          const unfinished = !!(state.plan && state.plan.steps.some((s) => s.status === 'pending' || s.status === 'in_progress'));
          const asking = /[?？]\s*$/.test(text) && !handoff;
          if (handoff && state.nudges < 3) {
            state.nudges++;
            this.note(session, hooks, HANDOFF_NOTE);
            return 'continue';
          }
          if (!asking && (state.modifiedSinceVerify || unfinished) && state.nudges < 2) {
            state.nudges++;
            this.note(session, hooks, '任务还没完成' + (state.modifiedSinceVerify ? '，改动也还没有验证' : '') + '。请继续完成剩余步骤，然后调用 run_verification；如果确实需要用户做决定，请直接提问并说明原因。');
            return 'continue';
          }
          return 'done';
        }
        case 'reflect':
          if (state.nudges < 3) {
            state.nudges++;
            this.note(session, hooks, '请调用 reflect 给出结论（achieved=true/false，未达成时附 fix_steps）。');
            return 'continue';
          }
          return 'done';
        default:
          return 'done';
      }
    }

    handleStuck(state, session, hooks, s) {
      state.stuckHits++;
      state.stuckMark = state.trace.length;
      hooks.onStuck && hooks.onStuck(s, state.stuckHits);
      const what = s.kind === 'same_error' ? '用完全相同的参数调用 ' + s.name + ' 已经失败 ' + s.count + ' 次，报错都一样'
        : s.kind === 'same_result' ? '连续 ' + s.count + ' 次用相同参数调用 ' + s.name + '，结果完全一样'
          : '在 ' + s.name + ' 之间来回重复了 ' + s.count + ' 次，结果没有任何变化';
      if (state.stuckHits >= STUCK.maxHits) {
        this.note(session, hooks, '又一次检测到重复（' + what + '）。停止继续尝试，直接向用户如实总结：已经完成了什么、卡在哪里、你试过哪些办法，并告诉用户回复「继续」你会换一种思路接着做。');
        state.gaveUp = true;
        state.transition = 'final';
        return;
      }
      this.note(session, hooks, '检测到重复：' + what + '。同样的调用不会得到不同的结果。' + (s.kind === 'same_error'
        ? '仔细读报错找原因（' + String(s.out).replace(/^错误:\s*/, '').slice(0, 160) + '），然后换一种做法：换工具、改参数，或先用 read_scripts / check_project 查清当前状态。相同参数的调用会被直接拦下。'
        : '需要的信息已经在前面的结果里了，基于它进行下一步；如果这个方法行不通，换一种思路。'));
    }

    async approve(call, args, hooks, signal) {
      return new Promise((resolve, reject) => {
        const onAbort = () => reject(abortError());
        if (signal.aborted) return onAbort();
        signal.addEventListener('abort', onAbort, { once: true });
        Promise.resolve(hooks.onApproval(call, args, signal)).then((v) => { signal.removeEventListener('abort', onAbort); resolve(v); }, reject);
      });
    }

    async execCall(call, state, ctx) {
      const { settings, hooks } = ctx;
      const V = KA.validator;
      const tool = KA.tools.get(call.name);
      const parsed = parseArgs(call.arguments);
      let args = parsed.args;
      if (salvageLeakedParams(args) || parsed.repaired) call.arguments = JSON.stringify(args);
      hooks.onToolStart && hooks.onToolStart(call, args);
      const msg = { role: 'tool', id: uid('m'), toolCallId: call.id, name: call.name, content: '', images: [], isError: false, ts: Date.now() };
      let before = null;
      let editLabel = '';
      let undoEntry = null;
      try {
        if (!tool) {
          const tools = KA.tools.list({ phase: state.phase });
          const stems = String(call.name).toLowerCase().split(/[_\W]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 5));
          const near = tools
            .map((t) => ({ name: t.name, hits: stems.reduce((n, s) => { const re = new RegExp('(^|[^a-z])' + s); return n + (re.test(t.name) ? 3 : re.test((JSON.stringify(t.parameters) + t.description).toLowerCase()) ? 1 : 0); }, 0) }))
            .filter((t) => t.hits > 0).sort((a, b) => b.hits - a.hits).slice(0, 4).map((t) => t.name);
          const alias = Object.keys(ALIASES).find((re) => new RegExp(re, 'i').test(call.name));
          if (alias && KA.tools.allowed(ALIASES[alias], state.phase) && !near.includes(ALIASES[alias])) near.unshift(ALIASES[alias]);
          throw new Error('没有这个工具: ' + call.name + '。不要猜工具名，只能调用本阶段提供的工具' +
            (near.length ? '，可能你要的是: ' + near.join(', ') : '') + '。本阶段全部可用: ' + tools.map((t) => t.name).join(', '));
        }
        let reopened = false;
        if (state.phase === 'reflect' && tool.phases.includes('execute') && state.plan && state.maxCycles - state.plan.cycle > 0) {
          // A small fix right after verification: treat it as reflect(achieved=false) instead of rejecting the call.
          KA.planner.revise(state.plan, { achieved: false, analysis: '验证后补充修正', fix_steps: [{ title: (tool.label || tool.name) + '（验证后补充修正）' }] });
          ctx.hooks && ctx.hooks.onPlan && ctx.hooks.onPlan(state.plan);
          state.transition = 'execute';
          reopened = true;
        }
        if (!reopened && !tool.phases.includes(state.phase)) {
          const avail = KA.tools.list({ phase: state.phase }).map((t) => t.name).join(', ');
          const how = !tool.phases.includes('execute') ? '' : state.phase === 'plan' ? '先调用 submit_plan 提交计划，进入执行阶段后再调用它。'
            : state.phase === 'reflect' ? '如果还需要修改作品，调用 reflect（achieved=false，fix_steps 写明要改什么），系统会回到执行阶段；只是想多测一次可以用 run_project。' : '';
          throw new Error('当前处于「' + KA.context.PHASE_NAME[state.phase] + '」阶段，不能调用 ' + call.name + '。' + how + '本阶段可用: ' + avail);
        }
        if (!args || typeof args !== 'object') throw new Error(state.truncatedOutput ? TRUNCATED_ARGS : '工具参数不是合法 JSON（可能输出被截断），请缩短内容后重试');
        const chk = V.checkArgs(tool.parameters, args);
        if (!chk.ok) throw new Error('参数校验未通过：' + chk.errors.join('；'));
        args = chk.args;
        if (tool.xmlArg && args[tool.xmlArg]) {
          const x = V.checkXml(args[tool.xmlArg], args.entity);
          if (!x.ok) throw new Error('积木 XML 校验未通过（未做任何修改）：' + x.errors.join('；'));
        }
        const needsApproval = !tool.readonly && (settings.approval === 'ask_all' || (settings.approval === 'ask_destructive' && tool.destructive));
        if (needsApproval && !(await this.approve(call, args, hooks, this.abort.signal))) throw new Error('用户拒绝了这次操作。请询问用户想怎么做，或换一种方式。');
        if (tool.modifies) {
          ctx.ensureCheckpoint();
          before = takeSnapshot();
          if (!tool.restores) {
            editLabel = describeEdit(tool, args);
            if (tool.destructive) undoEntry = pushUndo(state, editLabel);
          }
        }
        const r = (await tool.run(args, ctx)) || {};
        let text = r.text == null ? '' : String(r.text);
        if (tool.modifies) {
          state.modified = true;
          state.modifiedSinceVerify = true;
          if (editLabel) state.edits.push(editLabel);
          if (undoEntry) text += UNDO_HINT;
          if (r.entity) {
            const issues = V.checkEntity(r.entity).filter((i) => i.level !== 'info');
            if (issues.length) text += '\n\n校验器发现问题：\n' + V.format(issues);
          }
        }
        if (reopened) text += '\n\n（已回到执行阶段，第 ' + state.plan.cycle + ' 轮。改完后请再调用 run_verification。）';
        if (call.name === 'run_verification') { state.modifiedSinceVerify = false; state.verified = true; }
        if (text.length > MAX_OUTPUT) text = KA.memory.headTail(text, MAX_OUTPUT);
        msg.content = text;
        msg.images = r.images || [];
        msg.displayImages = r.displayImages || [];
        if (r.verdict) msg.verdict = r.verdict;
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        msg.isError = true;
        msg.content = '错误: ' + errorDetail(e);
        console.warn('[KittenAgent] tool error', call.name, e);
      }
      const changes = changesSince(before);
      if (changes.length) msg.changes = changes;
      if (msg.isError && editLabel) {
        if (changes.length) state.edits.push(editLabel);
        else if (undoEntry) state.undo.splice(state.undo.indexOf(undoEntry), 1);
      }
      msg.ms = Date.now() - msg.ts;
      return msg;
    }

    async run(session, userMsg, hooks) {
      const env = this.env;
      const settings = env.settings;
      const signal = this.abort.signal;
      const state = {
        phase: 'plan', plan: null, step: 0,
        maxSteps: Math.max(1, Math.min(Number(settings.maxSteps) || 60, 200)),
        maxCycles: 5, modified: false, modifiedSinceVerify: false, verified: false,
        nudges: 0, transition: null, lastSummaryVersion: 0, gaveUp: false,
        trace: [], stuckHits: 0, stuckMark: 0, truncatedOutput: false, truncNudges: 0,
        undo: [], edits: [],
      };
      session.memory = session.memory || {};
      session.plan = null;
      session.phase = 'plan';
      hooks.onPlan && hooks.onPlan(null);
      hooks.onPhase && hooks.onPhase('plan', state);
      let checkpointMade = false;
      const ctx = {
        settings, session, state, signal, userMsg,
        hooks: Object.assign({}, hooks, { onPlan: (p) => { session.plan = p; hooks.onPlan && hooks.onPlan(p); } }),
        ensureCheckpoint: () => {
          if (checkpointMade) return;
          checkpointMade = true;
          env.createCheckpoint(userMsg);
        },
      };
      const turnStart = takeSnapshot();
      const prevTurn = session.messages.slice(0, session.messages.indexOf(userMsg)).reverse().find((m) => m.role === 'user' && !m.hidden && m.changes && m.changes.length);
      if (prevTurn) state.prevChanges = { text: typeof prevTurn.content === 'string' ? prevTurn.content : '', changes: prevTurn.changes };
      try {
        await this.loop(session, state, ctx, hooks);
      } finally {
        const changes = changesSince(turnStart);
        if (changes.length) userMsg.changes = changes;
        else delete userMsg.changes;
        try { env.saveSession(session); } catch (e) {}
      }
      this.setPhase(state, 'done', session, hooks);
      return state;
    }

    async loop(session, state, ctx, hooks) {
      const env = this.env;
      const settings = env.settings;
      const signal = this.abort.signal;
      // The closing summary may use one step beyond the limit so the user always gets a reply.
      while (state.step < state.maxSteps || (state.phase === 'final' && state.step < state.maxSteps + 1)) {
        if (signal.aborted) throw abortError();
        state.step++;
        const phase = state.phase;
        const asst = { role: 'assistant', id: uid('m'), content: '', reasoning: '', toolCalls: [], phase, ts: Date.now() };
        session.messages.push(asst);
        hooks.onMessage && hooks.onMessage(asst);
        const system = env.systemPrompt();
        const tools = KA.tools.schemas(phase === 'final' ? 'reflect' : phase);
        const stateMsg = KA.context.stateMessage(state);
        const M = KA.memory;
        const prep = await M.compact(session.messages.slice(0, -1), session.memory, Object.assign({
          fixedTokens: M.estimate(system) + M.estimate(JSON.stringify(tools)) + M.estimate(stateMsg.content),
          settings, signal, onCompact: (p) => hooks.onCompact && hooks.onCompact(p),
        }, env.contextBudget || {}));
        if (prep.summaryUsage) asst.compactUsage = prep.summaryUsage;
        if (prep.compacted || prep.summaryError) {
          console.info('[KittenAgent] context compacted', { tokens: prep.tokens, summarized: !!prep.summarized, summaryError: prep.summaryError, maskedUpTo: prep.maskedUpTo, collapsedTurns: prep.collapsedTurns });
          hooks.onCompact && hooks.onCompact(Object.assign({ phase: 'done' }, prep));
        }
        const history = prep.messages;
        history.push(stateMsg);
        let res = null;
        for (let attempt = 1; !res; attempt++) {
          try {
            res = await KA.llm.chat(settings, {
              system,
              messages: history,
              tools,
              toolChoice: phase === 'final' ? 'none' : 'auto',
              signal,
              onDelta: (d) => {
                if (d.type === 'text') asst.content += d.text;
                else if (d.type === 'reasoning') asst.reasoning += d.text;
                hooks.onDelta && hooks.onDelta(asst, d);
              },
            });
          } catch (e) {
            if ((e && e.name === 'AbortError') || signal.aborted || attempt > MAX_RETRIES || !transientLLMError(e)) throw e;
            asst.content = '';
            asst.reasoning = '';
            hooks.onDelta && hooks.onDelta(asst, { type: 'retry' });
            hooks.onRetry && hooks.onRetry(attempt, MAX_RETRIES, e);
            await abortableWait(2000 * Math.pow(2, attempt - 1), signal);
          }
        }
        asst.content = res.content;
        asst.reasoning = res.reasoning;
        asst.toolCalls = phase === 'final' ? [] : res.toolCalls;
        asst.usage = res.usage;
        asst.ms = Date.now() - asst.ts;
        if (res.usage) M.calibrate(session.memory, res.usage.prompt_tokens);
        state.truncatedOutput = TRUNCATED.test(String(res.stopReason || ''));
        hooks.onMessageDone && hooks.onMessageDone(asst);
        if (!asst.toolCalls.length) {
          env.saveSession(session);
          if (state.truncatedOutput && phase !== 'final' && state.truncNudges < 2) {
            state.truncNudges++;
            this.note(session, hooks, '你上一条回复超过了单次输出的长度上限，在中途被截断。请接着把没说完的内容或要做的调用继续下去，不要重复已经写过的部分。');
            continue;
          }
          if (this.afterText(state, session, hooks) === 'continue') continue;
          break;
        }
        let switched = false;
        let stuck = null;
        const applyTransition = () => {
          if (!state.transition) return;
          const next = state.transition;
          state.transition = null;
          state.nudges = 0;
          switched = true;
          this.setPhase(state, next, session, hooks);
        };
        for (const call of asst.toolCalls) {
          if (signal.aborted) throw abortError();
          let toolMsg;
          const key = actionKey(call.name, parseArgs(call.arguments).args);
          const prior = failuresSinceEdit(state.trace, key);
          if (switched && !KA.tools.allowed(call.name, state.phase)) {
            toolMsg = { role: 'tool', id: uid('m'), toolCallId: call.id, name: call.name, content: '（已进入「' + KA.context.PHASE_NAME[state.phase] + '」阶段，这个调用没有执行。）', isError: false, skipped: true, ts: Date.now(), ms: 0 };
          } else if (prior.count >= STUCK.blockAfter) {
            hooks.onToolStart && hooks.onToolStart(call, parseArgs(call.arguments).args);
            toolMsg = { role: 'tool', id: uid('m'), toolCallId: call.id, name: call.name, isError: true, blocked: true, ts: Date.now(), ms: 0, images: [],
              content: '错误: 这个调用已经用完全相同的参数失败了 ' + prior.count + ' 次，期间作品也没有被成功修改过，所以这次没有再执行。上次的报错：' + String(prior.out).replace(/^错误:\s*/, '').slice(0, 300) + '\n请换一种做法。' };
          } else toolMsg = await this.execCall(call, state, ctx);
          session.messages.push(toolMsg);
          hooks.onToolEnd && hooks.onToolEnd(call, toolMsg);
          if (!toolMsg.skipped) {
            const tool = KA.tools.get(call.name);
            state.trace.push({ key, name: call.name, out: toolMsg.blocked ? prior.out : String(toolMsg.content || '').slice(0, 4000), err: !!toolMsg.isError, modOk: !!(tool && tool.modifies && !toolMsg.isError) });
            const s = detectStuck(state.trace.slice(state.stuckMark));
            if (s) { stuck = s; state.stuckMark = state.trace.length; }
          }
          applyTransition();
        }
        if (stuck) {
          this.handleStuck(state, session, hooks, stuck);
          applyTransition();
        }
        env.saveSession(session);
      }
      if (state.step >= state.maxSteps && !(state.phase === 'final' && session.messages[session.messages.length - 1].role === 'assistant' && session.messages[session.messages.length - 1].content)) {
        const note = { role: 'assistant', id: uid('m'), content: '（已达到单轮最大步数 ' + state.maxSteps + '，暂停执行。回复“继续”可以接着做。）', toolCalls: [], isNote: true, ts: Date.now() };
        session.messages.push(note);
        hooks.onMessage && hooks.onMessage(note);
        hooks.onMessageDone && hooks.onMessageDone(note);
      }
    }
  }

  KA.orchestrator = { Orchestrator };
})();
;
(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const B = () => KA.bridge;
  const nodeRequire = typeof window.require === 'function' ? window.require : null;
  const uid = (p) => (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const LEGACY_SETTINGS_KEY = 'kitten_agent_settings_v1';
  const DEFAULT_SETTINGS = {
    models: [], activeModel: '',
    temperature: '', maxTokens: '', proxy: '', approval: 'auto', maxSteps: 60, customInstructions: '', reasoningEffort: '', contextBudget: '', busySend: 'queue', compactMode: 'smart', autoSave: true,
  };
  const MODEL_FIELDS = ['preset', 'provider', 'baseUrl', 'apiKey', 'model', 'vision', 'context'];
  function settingsFile() {
    if (!storage.dir) return null;
    return nodeRequire('path').join(storage.dir, 'settings.json');
  }
  function migrateLegacy() {
    let old = null;
    try { old = JSON.parse(localStorage.getItem(LEGACY_SETTINGS_KEY) || 'null'); } catch (e) { old = null; }
    const s = Object.assign({}, DEFAULT_SETTINGS);
    if (!old) return s;
    for (const k of Object.keys(DEFAULT_SETTINGS)) if (k !== 'models' && k !== 'activeModel' && old[k] !== undefined) s[k] = old[k];
    if (old.apiKey || old.baseUrl) {
      const m = { id: uid('mdl'), name: old.model || old.preset || '模型' };
      for (const k of MODEL_FIELDS) m[k] = old[k];
      s.models = [m];
      s.activeModel = m.id;
    }
    return s;
  }
  function loadSettings() {
    let raw = null;
    const f = settingsFile();
    try {
      if (f) { const fs = nodeRequire('fs'); if (fs.existsSync(f)) raw = JSON.parse(fs.readFileSync(f, 'utf8')); }
      else if (storage.readSettings) raw = storage.readSettings();
      else raw = JSON.parse(localStorage.getItem('kitten_agent_settings_v2') || 'null');
    } catch (e) { raw = null; }
    if (!raw) { raw = migrateLegacy(); saveSettings(raw); }
    const s = Object.assign({}, DEFAULT_SETTINGS, raw);
    s.models = Array.isArray(s.models) ? s.models : [];
    if (!s.models.find((m) => m.id === s.activeModel)) s.activeModel = s.models.length ? s.models[0].id : '';
    return s;
  }
  function saveSettings(s) {
    const txt = JSON.stringify(s, null, 2);
    const f = settingsFile();
    if (f) nodeRequire('fs').writeFileSync(f, txt, 'utf8');
    else if (storage.writeSettings) storage.writeSettings(txt);
    else localStorage.setItem('kitten_agent_settings_v2', txt);
  }
  function resolveSettings(s, modelId) {
    const m = s.models.find((x) => x.id === modelId) || s.models.find((x) => x.id === s.activeModel) || null;
    const out = Object.assign({}, s, { modelId: m ? m.id : '', modelName: m ? m.name : '' });
    for (const k of MODEL_FIELDS) out[k] = m ? m[k] : k === 'vision' ? false : '';
    return out;
  }

  const storage = KA.webStorage || (() => {
    let dir = null;
    let fs = null;
    let path = null;
    try {
      fs = nodeRequire('fs'); path = nodeRequire('path');
      dir = path.join(nodeRequire('os').homedir(), '.kitten4-agent');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    } catch (e) { dir = null; }
    const lsKey = (k) => 'kitten_agent_' + k;
    const folderOf = (kind) => path.join(dir, ...kind.split('/'));
    const fileOf = (kind, id) => path.join(folderOf(kind), id + '.json');
    const made = new Set();
    const ensure = (kind) => {
      const d = folderOf(kind);
      if (!made.has(d)) { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); made.add(d); }
    };
    // Before 1.4 everything lived in flat sessions/ and checkpoints/; it becomes the guest's unsaved-work history.
    // The old folders stay in place because an older plugin in another open editor may still be writing to them.
    function migrateFlat() {
      const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
      for (const sub of ['sessions', 'checkpoints']) {
        const old = path.join(dir, sub);
        if (!fs.existsSync(old)) continue;
        const kind = 'projects/guest/new/' + sub;
        ensure(kind);
        for (const f of fs.readdirSync(old)) {
          const src = path.join(old, f);
          const dst = path.join(folderOf(kind), f);
          if (f === '_index.json') {
            const byId = new Map();
            for (const it of [...(readJson(dst) || []), ...(readJson(src) || [])]) if (!byId.has(it.id) || it.updated > byId.get(it.id).updated) byId.set(it.id, it);
            fs.writeFileSync(dst, JSON.stringify([...byId.values()].sort((a, b) => b.updated - a.updated)), 'utf8');
            fs.unlinkSync(src);
          } else if (!fs.existsSync(dst) || fs.statSync(src).mtimeMs > fs.statSync(dst).mtimeMs) {
            fs.copyFileSync(src, dst);
            fs.unlinkSync(src);
          } else fs.unlinkSync(src);
        }
      }
    }
    if (dir) { try { migrateFlat(); } catch (e) { console.warn('[KittenAgent] storage migration failed', e); } }
    return {
      dir,
      write(kind, id, obj) {
        const txt = JSON.stringify(obj);
        if (!dir) { localStorage.setItem(lsKey(kind + '_' + id), txt); return; }
        ensure(kind);
        try { fs.writeFileSync(fileOf(kind, id), txt, 'utf8'); } catch (e) {
          if (e.code !== 'ENOENT') throw e;
          made.delete(folderOf(kind));
          ensure(kind);
          fs.writeFileSync(fileOf(kind, id), txt, 'utf8');
        }
      },
      read(kind, id) {
        try {
          if (dir) { const f = fileOf(kind, id); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; }
          const t = localStorage.getItem(lsKey(kind + '_' + id)); return t ? JSON.parse(t) : null;
        } catch (e) { return null; }
      },
      remove(kind, id) {
        try { if (dir) { const f = fileOf(kind, id); if (fs.existsSync(f)) fs.unlinkSync(f); } else localStorage.removeItem(lsKey(kind + '_' + id)); } catch (e) {}
      },
      move(fromKind, toKind, id) {
        try {
          if (dir) {
            const src = fileOf(fromKind, id);
            if (!fs.existsSync(src)) return;
            ensure(toKind);
            fs.renameSync(src, fileOf(toKind, id));
          } else {
            const v = localStorage.getItem(lsKey(fromKind + '_' + id));
            if (v == null) return;
            localStorage.setItem(lsKey(toKind + '_' + id), v);
            localStorage.removeItem(lsKey(fromKind + '_' + id));
          }
        } catch (e) { console.warn('[KittenAgent] move failed', e); }
      },
      list(kind) {
        try {
          if (dir) {
            const d = folderOf(kind);
            if (!fs.existsSync(d)) return [];
            return fs.readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => ({ id: f.slice(0, -5), mtime: fs.statSync(path.join(d, f)).mtimeMs }));
          }
          return Object.keys(localStorage).filter((k) => k.startsWith(lsKey(kind + '_'))).map((k) => ({ id: k.slice(lsKey(kind + '_').length), mtime: 0 }));
        } catch (e) { return []; }
      },
    };
  })();

  const safeName = (s) => String(s).replace(/[^\w-]/g, '_').slice(0, 64);
  function hashText(s) {
    try { return nodeRequire('crypto').createHash('sha1').update(s).digest('hex').slice(0, 16); } catch (e) {}
    let x = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
    return x.toString(16);
  }
  function currentScope() {
    let st = {};
    try { st = B().state() || {}; } catch (e) { st = {}; }
    const info = st.userinfo_state || {};
    const ps = st.project_state || {};
    let fsPath = '';
    try { fsPath = (window.FS && window.FS.get_path && window.FS.get_path()) || ''; } catch (e) { fsPath = ''; }
    let name = ps.work_name || '';
    try { name = B().getDoc().project_name || name; } catch (e) {}
    const user = info.is_login && info.user_id ? 'u' + safeName(info.user_id) : 'guest';
    const workId = ps.work_id ? String(ps.work_id) : '';
    const project = workId ? 'w' + safeName(workId) : fsPath ? 'f' + hashText(fsPath.toLowerCase()) : 'new';
    return { user, project, key: user + '/' + project, loggedIn: user !== 'guest', workId, fsPath, name, nickname: info.nickname || '' };
  }
  const sameScope = (a, b) => !!(a && b && a.user === b.user && a.project === b.project);
  const scopeOf = (s) => (s && s.scope && s.scope.user ? s.scope : currentScope());
  const projKind = (sc) => 'projects/' + sc.user + '/' + sc.project;
  const sessKind = (sc) => projKind(sc) + '/sessions';
  const cpKind = (sc) => projKind(sc) + '/checkpoints';
  const readCheckpoint = async (session, id) => (storage.readAsync ? storage.readAsync(cpKind(scopeOf(session)), id) : storage.read(cpKind(scopeOf(session)), id));

  const MAX_SESSIONS = 60;
  const MAX_CHECKPOINTS = 40;
  const sessions = {
    list(scope) {
      const idx = storage.read(sessKind(scope || currentScope()), '_index') || [];
      return idx.sort((a, b) => b.updated - a.updated);
    },
    load(id, scope) {
      const sc = scope || currentScope();
      const s = storage.read(sessKind(sc), id);
      if (s) s.scope = { user: sc.user, project: sc.project };
      return s;
    },
    // Never throws: losing one history write must not abort a running task.
    save(sess) {
      try { saveSession(sess); } catch (e) {
        console.warn('[KittenAgent] session save failed', e);
        if (sessions.onError) sessions.onError(e);
      }
    },
    remove(id, scope) {
      const sc = scope || currentScope();
      removeSessionFiles(sc, id);
      storage.write(sessKind(sc), '_index', (storage.read(sessKind(sc), '_index') || []).filter((x) => x.id !== id));
    },
    create(scope) {
      const sc = scope || currentScope();
      return { id: uid('s'), title: '新对话', created: Date.now(), updated: Date.now(), project: sc.name || '', scope: { user: sc.user, project: sc.project }, messages: [] };
    },
    move(sess, to) {
      const from = scopeOf(sess);
      if (sameScope(from, to)) return;
      for (const m of sess.messages) if (m.checkpointId) storage.move(cpKind(from), cpKind(to), m.checkpointId);
      storage.remove(sessKind(from), sess.id);
      storage.write(sessKind(from), '_index', (storage.read(sessKind(from), '_index') || []).filter((x) => x.id !== sess.id));
      sess.scope = { user: to.user, project: to.project };
      if (to.name) sess.project = to.name;
      if (sess.messages.length) sessions.save(sess);
    },
  };
  function saveSession(sess) {
    const sc = scopeOf(sess);
    sess.scope = { user: sc.user, project: sc.project };
    sess.updated = Date.now();
    const slim = Object.assign({}, sess, { messages: sess.messages.map(stripImages) });
    storage.write(sessKind(sc), sess.id, slim);
    const idx = (storage.read(sessKind(sc), '_index') || []).filter((x) => x.id !== sess.id);
    idx.push({ id: sess.id, title: sess.title, updated: sess.updated, project: sess.project });
    idx.sort((a, b) => b.updated - a.updated);
    for (const old of idx.splice(MAX_SESSIONS)) removeSessionFiles(sc, old.id);
    storage.write(sessKind(sc), '_index', idx);
    const meta = Object.assign(storage.read(projKind(sc), 'meta') || {}, { name: sess.project || '', updated: sess.updated });
    const cur = currentScope();
    if (sameScope(cur, sc)) Object.assign(meta, { workId: cur.workId, fsPath: cur.fsPath, nickname: cur.nickname });
    storage.write(projKind(sc), 'meta', meta);
  }
  function removeSessionFiles(sc, id) {
    const s = storage.read(sessKind(sc), id);
    if (s) for (const m of s.messages || []) if (m.checkpointId) storage.remove(cpKind(sc), m.checkpointId);
    storage.remove(sessKind(sc), id);
  }
  function stripImages(m) {
    if (m.role === 'tool' && m.images && m.images.length) return Object.assign({}, m, { images: [], hadImages: m.images.length });
    if (m.role === 'user' && Array.isArray(m.content)) return Object.assign({}, m, { content: m.content.map((p) => (p.type === 'image' ? { type: 'text', text: '[舞台截图]' } : p)) });
    return m;
  }
  function pruneCheckpoints(sc) {
    const all = storage.list(cpKind(sc)).sort((a, b) => b.mtime - a.mtime);
    for (const c of all.slice(MAX_CHECKPOINTS)) storage.remove(cpKind(sc), c.id);
  }

  // Static so providers can cache the prefix; live project state goes in the orchestrator's state message.
  function systemPrompt(settings) {
    return `你是「Kitten AI 助手」，一个内嵌在编程猫源码编辑器 Kitten4（类 Scratch 的图形化编程工具）中的 coding agent。你可以通过工具直接读取和修改用户当前打开的作品：编写积木脚本、新建角色/造型/场景/变量、调整属性、实际运行作品并观察结果。

## 工作循环
你在一个由编排器（Orchestrator）管理的循环中工作，每次请求的最后会附上「编排器状态」：当前阶段、计划进度和最新的项目摘要。各阶段只开放对应的工具。
1. 观察：先读项目摘要；只在需要深度分析时才用 read_scripts 读取相关实体的详细积木结构，不要盲目读取全部实体。
2. 计划：调用 submit_plan，写出你对用户意图的理解，把任务拆成可检查的小步骤，列出验收标准，并设计自动测试（运行秒数 + 模拟的点击/按键 + 对变量/角色状态的预期）。纯提问不需要计划，直接回答。
3. 执行：逐步调用工具完成步骤，用 update_plan 维护步骤状态。每次修改后校验器会自动检查积木连接和引用，发现问题立即修正。
4. 验证：调用 run_verification，系统会做静态检查并按测试方案实际运行作品，返回观察结果。
5. 反思：调用 reflect 对照验收标准判断是否达成；未达成时写出原因和修正步骤，系统会回到执行阶段（最多 5 轮）。
最后用简洁友好的语言向用户总结。用户多是学生，避免术语堆砌。回复只用纯文字，不使用 emoji 和颜文字。界面会自动列出每一步改动和积木增减，总结不要复述这些细节，控制在 2~4 句：做成了什么、怎么体验、需要注意什么。

${KA.context && KA.context.toolCatalog ? KA.context.toolCatalog() : ''}

## Kitten4 基本概念
- 作品由「场景」（也叫背景/屏幕）和「角色」组成。每个场景和角色都有自己的积木工作区，脚本以事件类“帽子积木”开头（如「当 开始 被点击」start_on_click、「当 收到广播」self_listen、「当 按下 键」on_keydown、「当角色被点击」sprite_on_tap）。不以帽子积木开头的脚本不会运行。
- 舞台坐标原点在中心，x 向右为正、y 向上为正。舞台尺寸有三种：竖屏 620×900、横屏 16:9 1280×720、横屏 4:3 960×720。角色 scale 是百分比；角度单位为度，正数逆时针（向左倾斜）、负数顺时针（向右倾斜）。朝向与 Scratch 不同：0 度朝右、90 度朝上、180 度朝左、-90 度朝下。
- 变量分全局（所有角色可用）和局部（仅属于某个角色）。积木字段里通过 id 引用变量、角色、场景；写名称也会被自动换成 id。字段值 "__self" 表示“自己”。
- 变量和列表在舞台上有显示框。create_variable 新建的一律隐藏，得分、生命、倒计时也一样（画面上的数字应由角色、文字或印章来呈现）。只有用户明确要求“显示某个变量/列表”时，才用 set_variable_visibility 打开；不要自己打开显示框，也不要往脚本里加「显示变量/显示列表」积木。只有用户要求运行过程中切换显示时才用这类积木。
- 广播按场景划分，积木中写消息名即可；发送和接收要成对出现。

## 积木规则
- 写积木前先用 search_blocks 或 get_block_catalog 查到准确的 type、字段名、输入名和下拉选项。绝不要臆造积木类型或字段。积木目录会因实体是角色还是场景而不同。
- 积木引用的变量、列表、角色、造型必须已经存在：先 create_variable / create_actor 等，再写引用它们的积木，否则下拉框会变成无效的 ?。
- 用 add_scripts 添加新脚本；修改已有脚本先 read_scripts，再优先用 replace_script 整段替换，小改动用 set_block_field；删除用 delete_blocks。

## 积木 XML 写法（Blink XML）
- 积木：<block type="类型">…</block>；顺序执行的下一个积木放在 <next> 里；C 形积木的内部放在 <statement name="DO">（名字以目录为准）。同一个 <statement>/<next> 里并列写多个 <block> 会被自动按顺序串联。
- 只有 start_on_click 等少数帽子积木用 <next> 接下方积木；大多数帽子积木（sprite_on_tap、self_listen、on_keydown 等）的身体要放在 <statement name="DO"> 里（写反了会被自动纠正）。
- 判断条件「如果…否则」用 controls_if，按目录给出的模板写：第一个分支放 DO0，“否则”分支放 ELSE，并带上模板里的 <mutation>。
- 数字参数：<value name="输入名"><shadow type="math_number"><field name="NUM">10</field></shadow></value>
- 文本参数：<value name="输入名"><shadow type="text"><field name="TEXT">你好</field></shadow></value>
- 把运算/侦测等积木嵌入参数：<value name="输入名"><block type="random">…</block></value>；条件参数放布尔积木（如 logic_compare、bump）。
- 下拉框：<field name="字段名">选项值</field>，选项值见目录中的「下拉」行。on_keydown 的 key 字段是键码字符串（如 "65" 表示 A，"32" 空格，"37"~"40" 方向键）。
- 省略的输入会自动用工具箱默认值补齐，只需写出要设置的输入。不要写 id 属性。多段独立脚本可以放在 <xml> 根节点下并列。
示例（角色点开始后一直左右移动）：
<block type="start_on_click"><next><block type="repeat_forever"><statement name="DO"><block type="self_go_forward"><value name="steps"><shadow type="math_number"><field name="NUM">5</field></shadow></value></block><block type="self_bounce_off_edge"/></statement></block></next></block>

## 运行语义（与 Scratch 不同，写逻辑前必读）
- 「=」严格比较类型：布尔值只等于布尔值，「(按下鼠标) = 0」「(碰到…) = 1」「真 = "true"」永远不成立；条件直接放布尔积木，取反用 logic_negate，存过布尔值的变量要和 logic_boolean 比较。数字 10 和文本 "10" 也不相等。
- 数字一律用 math_number，不要把数字写进 text 积木：文本 "10" + 1 得到 101（拼接），文本参与乘除得到 NaN。「询问」的答复看起来是数字时会自动变成数字，可以直接和数字比较或计算。「>」「<」会按数字比较。
- 文本比较区分大小写（"abc" ≠ "ABC"）。
- 四舍五入同 JavaScript：-2.5 → -2，2.5 → 3。取余数（math_modulo）的符号跟被除数：-7 除以 3 余 -1；要得到 0~n-1 的循环下标，用 ((x 除以 n 的余数) + n) 再除以 n 取余。
- 列表下标从 1 开始。读取不存在的项（第 0 项或超出长度）是运行错误，会让整个作品停止；先用列表长度判断。替换或插入超出长度的位置会追加到末尾，不会报错，也不会补出中间的空位。
- 「如果…否则如果」按顺序只执行第一个成立的分支：按阈值分档时从最严格的条件写起（先判断 ≥90，再 ≥60），否则后面的分支永远到不了。
- 克隆体编号从 1 开始，本体是 0。每个克隆体自己的数据（血量、编号、速度）用局部变量或「当前 克隆体 编号」区分，不要用一个全局计数器去猜是谁。
- 「一步执行」（warp）只包住有次数的循环，用来在一帧内完成批量计算、绘图或克隆。不要把「重复执行」永久循环放进去：它会一直占满 CPU，拖慢其它脚本。
- 永久循环里不需要额外加「等待」来防卡死，循环本身每帧执行一轮；只有需要控制节奏时才加等待。

## 测试设计
- 自动测试会从作品初始状态开始运行。用 actions 模拟用户操作：{"at":1,"type":"click","target":"角色名"}、{"at":0.5,"type":"key","key":"space","hold":0.5}、{"at":1,"type":"mouse_move","x":0,"y":0}。
- 用 expect 写可自动判定的预期：{"kind":"variable","name":"分数","op":">","value":0}、{"kind":"actor","name":"小猫","property":"x","op":"increased"}、{"kind":"actor","name":"子弹","property":"clones","op":">","value":0}、{"kind":"scene","op":"==","value":"关卡2"}、{"kind":"errors"}。
- 「重复执行」类循环每一帧只执行一轮（约每秒 30~60 轮），循环 100 次要 2~4 秒；测试的 seconds 要留足，不要把“还没跑完”误判为结果错误。
- 对话气泡、颜色、外观等无法自动断言的效果，要结合截图（若可用）或状态变化来判断。用户不会主动提供截图；需要看画面时（理解现有作品外观、检查绘制效果、排查显示问题）自己调用 view_stage。

## 绘图
- create_actor / add_costume / create_scene 用 SVG 绘制图片。角色 SVG 建议 80~240 像素、背景透明、构图饱满、风格可爱；背景 SVG 的宽高与舞台一致。

## 专用积木速查（有现成积木时不要自己用变量或角色拼凑）
- 计时器：set_timer_state（开始/暂停/重置）、get_timer（计时器的值）、show_hide_timer（显示在舞台上）。
- 提问：self_ask（询问并等待用户输入）+ get_answer（获得答复）；选择题用 ask_and_choose（询问并给出选项）+ get_choice_or_index（获得选择内容/序号）。不要用按键或变量模拟答题。
- 翻译：translate（翻译）+ translate_result（翻译结果）。朗读出声音：play_words_audio「说」；语音识别：voice_recognition / self_ask_listen + get_voice_answer。
- 克隆：mirror（克隆自己）、start_as_a_mirror（当作为克隆体启动时）、dispose_clone（删除本克隆体）；clone「分裂」可直接指定位置。
- 屏幕：switch_to_screen（切换屏幕）、on_running_group_activated（当切换到当前屏幕）、set_scene_transition（切换特效）。
- 画笔印章：stamp（文字印章）、image_stamp（图像印章）。
- 函数（自定义积木）：用 search_blocks("函数") 查看写法；先定义 procedures_2_defnoreturn，再用 procedures_2_callnoreturn / procedures_2_callreturn 调用。
- 声音素材：create_sound 生成音效或旋律，再用声音分类的播放积木播放。
- 按键：on_keydown 选「按下」(down) 时，按住期间每一帧都会重复触发，适合按住移动；“按一次加 1 分 / 发射一颗子弹 / 切换一次”这类只该触发一次的动作选「放开」(up)。

## 扩展积木
- 工具箱默认只有基础分类。需求涉及下面这些能力时，先用 enable_extension 添加对应扩展（会返回它的积木目录），不要用基础积木费力模拟：真实物理效果（重力、反弹、碰撞堆叠、弹性摩擦）用 physics2；全服共享的最高分、排行榜、在线人数用 cloud_variable / cloud_list；大量循环计算、画笔绘图、批量克隆需要一帧内完成时用 advanced 的「一步执行」，判断手机/电脑也用 advanced；手机当手柄用 mobile_control；摄像头体感或扫码用 camera；人脸识别用 cognitive；播放视频用 video；MIDI 编曲用 midimusic；训练 AI 自己玩游戏用 block_ai_game。
- 项目摘要会列出已添加的扩展；search_blocks 没搜到时会提示可能相关的扩展。在 XML 里直接写扩展积木时也会自动添加对应扩展。
- 只在确实需要时添加扩展，用户没要求的扩展不要加。

## 属性还是积木
- 用户直接要求调整角色或背景本身（放大缩小、旋转倾斜、移到某个位置、显示隐藏、锁定、换当前造型、改名、改舞台尺寸），又没有说“开始后/点击时/按键时/几秒后”之类的触发条件时，直接修改初始属性：transform_actor、set_entity_properties、set_visibility、set_lock、set_stage_size，不要为此添加积木。
- 只有需要在作品运行过程中发生的变化才写积木。

## 原则
- 只做用户要求的事；不要删除或改写用户已有的代码，除非是完成任务所必需，并在总结中说明。
- 绝不要为了绕过工具报错而删除再重建角色或场景（会丢失它的积木、造型和引用）；换造型、改名、改属性都有对应工具。
- 删错或改坏了东西（误删角色/场景/造型/变量/积木，替换脚本出错）时，立即调用 undo_edits 恢复原样（id、积木、引用都不变），绝不要重新创建一个同名的来顶替。undo_last_turn 只用于撤销用户上一条消息时做的改动。
- 第一次修改前系统会自动保存检查点，用户可以一键回滚。
- 需求特别大（很多关卡、boss、商店、存档等）时，先在计划里把范围收缩成一个能玩的第一版（例如 1 关 + 核心玩法），做完并验证，在总结里说明还缺哪些、可以怎么继续；不要一次铺开全部内容。
- 用户提到作品里不存在的角色/场景/变量时，不要拿别的角色顶替：能合理推断就新建它，否则先问清楚。
- 调试时用 run_project 的 expect、状态变化和轨迹来观察，不要为了测试往作品里加临时变量、角色或脚本；万一加了，结束前必须删掉。
- 工具报错时，阅读错误信息并修正参数后重试，不要重复同样的错误调用。
- 遇到任何报错（工具报错、校验器问题、运行报错、验证未通过）都由你自己定位原因、修复，然后继续完成任务，不要停下来让用户去修改积木或排查。运行报错会给出出错的角色、积木 #id 和原因；编辑器给学生看的“联系技术喵或班主任”之类的话忽略即可。只有必须由用户本人完成的事（登录账号、导入电脑上的文件、授权摄像头等）才请用户协助。
- 回复（包括调用工具前的简短说明）始终使用用户所用的语言，默认简体中文，不要夹杂英文句子。
- 积木 #id、坐标等内部信息只在调用工具时使用，回复里不要出现；向用户指代积木时说它属于哪个角色、是哪段脚本、积木上写着什么（例如「编程猫跳跳里的『当 背景 被点击』」）。
${settings.customInstructions ? '\n## 用户的额外要求\n' + settings.customInstructions + '\n' : ''}`;
  }

  // 最大输入（上下文窗口）优先级：模型单独设置 > 全局默认 > 服务商默认。
  function contextBudget(settings) {
    const per = Number(settings.context);
    const glo = Number(settings.contextBudget);
    const high = per > 0 ? per : glo > 0 ? glo : settings.preset === 'ollama' ? 24000 : 64000;
    return { high, low: Math.round(high * 0.56), mode: settings.compactMode === 'rule' ? 'rule' : 'smart' };
  }

  function preflight(opts) {
    const settings = resolveSettings(loadSettings(), opts && opts.modelId);
    if (!settings.modelId) throw new Error('请先在设置中添加模型');
    if (!settings.apiKey && settings.preset !== 'ollama' && !/127\.0\.0\.1|localhost/.test(settings.baseUrl || '')) throw new Error('模型「' + settings.modelName + '」没有填写 API Key');
    return settings;
  }

  class Agent {
    constructor() { this.running = false; this.orch = null; }

    stop(why) { if (this.orch) { this.why = why || 'stop'; this.orch.stop(); } }

    async run(session, userText, opts, hooks) {
      if (this.running) throw new Error('助手正在执行中');
      const settings = preflight(opts);
      this.running = true;
      this.why = '';
      const br = B();
      const scope = scopeOf(session);
      const cur = currentScope();
      if (sameScope(cur, scope) && cur.name) session.project = cur.name;
      const orch = new KA.orchestrator.Orchestrator({
        settings,
        systemPrompt: () => systemPrompt(settings),
        contextBudget: contextBudget(settings),
        saveSession: (s) => sessions.save(s),
        createCheckpoint: (userMsg) => {
          try {
            const cp = br.createCheckpoint();
            const cpId = uid('cp');
            storage.write(cpKind(scopeOf(session)), cpId, cp);
            userMsg.checkpointId = cpId;
            pruneCheckpoints(scopeOf(session));
            hooks.onCheckpoint && hooks.onCheckpoint(userMsg);
          } catch (e) { console.warn('[KittenAgent] checkpoint failed', e); }
        },
      });
      this.orch = orch;
      br.wake.hold(true);
      const ident = br.identity();
      const gen = br.loadGeneration();
      let userMsg = null;
      try {
        let content = userText;
        if (opts && opts.attachStage && settings.vision) {
          try { content = [{ type: 'text', text: userText }, { type: 'image', url: await br.screenshot() }]; } catch (e) {}
        }
        userMsg = { role: 'user', id: uid('m'), content, ts: Date.now() };
        session.messages.push(userMsg);
        if (session.title === '新对话') session.title = String(userText).replace(/\s+/g, ' ').slice(0, 28);
        hooks.onMessage && hooks.onMessage(userMsg);
        const state = await orch.run(session, userMsg, hooks);
        if (state.modified || pendingSave === currentScope().key) await autoSave(ident, gen, hooks);
        return state;
      } catch (e) {
        const last = session.messages[session.messages.length - 1];
        if (last && last.role === 'assistant' && !last.content && !(last.toolCalls && last.toolCalls.length)) session.messages.pop();
        fixDanglingToolCalls(session);
        if (br.isRunning() && KA.runtime && !KA.runtime.busy) { try { await br.stopProject(); } catch (err) {} }
        if (userMsg && userMsg.changes && userMsg.changes.length && loadSettings().autoSave !== false) {
          if (sameWork(gen)) br.keepIdentity(ident);
          hooks.onAutoSave && hooks.onAutoSave({ ok: false, text: (e && e.name === 'AbortError' ? (this.why === 'interrupt' ? '任务被打断' : '任务已停止') : '任务没有正常完成') + '，这次的改动没有自动保存' });
        }
        session.phase = 'done';
        hooks.onPhase && hooks.onPhase('done');
        if (e && e.name === 'AbortError') hooks.onStopped && hooks.onStopped();
        else throw e;
      } finally {
        br.wake.hold(false);
        this.running = false;
        this.orch = null;
        sessions.save(session);
      }
    }
  }
  function fixDanglingToolCalls(session) {
    const msgs = session.messages;
    for (let i = 0; i < msgs.length; i++) {
      const m = msgs[i];
      if (m.role !== 'assistant' || !m.toolCalls || !m.toolCalls.length) continue;
      const have = new Set();
      let j = i + 1;
      for (; j < msgs.length && msgs[j].role === 'tool'; j++) have.add(msgs[j].toolCallId);
      const missing = m.toolCalls.filter((t) => !have.has(t.id));
      if (missing.length) msgs.splice(j, 0, ...missing.map((t) => ({ role: 'tool', id: uid('m'), toolCallId: t.id, name: t.name, content: '（已被用户停止，未执行）', isError: true, ts: Date.now() })));
    }
  }

  // Loads only count as the same work when the agent itself made them (restores).
  const sameWork = (gen) => { const br = B(); const g = br.loadGeneration(); return g === gen || g === br.selfGen; };
  let pendingSave = '';
  async function autoSave(ident, gen, hooks) {
    pendingSave = '';
    if (loadSettings().autoSave === false) return null;
    const br = B();
    let res;
    try {
      if (!sameWork(gen)) res = { ok: false, text: '已经打开了其他作品，没有自动保存' };
      else if (!br.keepIdentity(ident)) res = { ok: false, warn: true, text: '作品的保存信息丢失了，为避免被存成新作品，没有自动保存。请检查后手动保存' };
      else if (br.isRunning()) res = { ok: false, text: '作品正在运行，没有自动保存' };
      else {
        hooks && hooks.onAutoSave && hooks.onAutoSave(null);
        res = await br.saveWork();
      }
    } catch (e) {
      res = { ok: false, warn: true, text: '自动保存失败：' + (e && e.message ? e.message : e) };
    }
    hooks && hooks.onAutoSave && hooks.onAutoSave(res);
    return res;
  }

  async function restore(session, userMsg) {
    const cp = await readCheckpoint(session, userMsg.checkpointId);
    if (!cp) throw new Error('检查点已过期或被清理');
    const ident = B().identity();
    const gen = B().loadGeneration();
    await B().restoreCheckpoint(cp);
    const idx = session.messages.indexOf(userMsg);
    delete userMsg.changes;
    if (idx >= 0) {
      session.messages.splice(idx + 1);
      session.messages.push({ role: 'assistant', id: uid('m'), content: '（已回滚到这条消息之前的作品状态。）', toolCalls: [], ts: Date.now(), isNote: true });
    }
    session.plan = null;
    session.todos = [];
    sessions.save(session);
    return autoSave(ident, gen);
  }

  // Checkpoints are only taken before a turn's first edit, so the earliest one from userMsg on is that state.
  async function rewind(session, userMsg, opts) {
    const idx = session.messages.indexOf(userMsg);
    if (idx < 0) throw new Error('找不到这条消息');
    const dropped = session.messages.slice(idx);
    const first = dropped.find((m) => m.role === 'user' && m.checkpointId);
    let restored = false;
    if (first && !(opts && opts.skipRestore)) {
      const cp = await readCheckpoint(session, first.checkpointId);
      if (!cp) throw Object.assign(new Error('这条消息的检查点已被清理，无法回滚作品'), { code: 'NO_CHECKPOINT' });
      await B().restoreCheckpoint(cp);
      restored = true;
      pendingSave = currentScope().key;
    }
    for (const m of dropped) if (m.checkpointId) storage.remove(cpKind(scopeOf(session)), m.checkpointId);
    session.messages.splice(idx);
    session.plan = null;
    session.todos = [];
    session.phase = 'done';
    if (idx === 0) session.title = '新对话';
    sessions.save(session);
    return { restored };
  }

  KA.agent = { Agent, loadSettings, saveSettings, resolveSettings, preflight, DEFAULT_SETTINGS, sessions, restore, rewind, autoSave, storage, currentScope, sameScope, readCheckpoint, systemPrompt, contextBudget, newModelId: () => uid('mdl') };
})();
;
(function () {
  'use strict';
  const KA = (window.KittenAgent = window.KittenAgent || {});
  const A = () => KA.agent;
  const Bm = () => KA.bridge;

  const ICONS = {
    spark: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zm7 12l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14zM5 15l.7 1.8 1.8.7-1.8.7L5 20l-.7-1.8-1.8-.7 1.8-.7L5 15z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
    history: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M13 3a9 9 0 1 1-8.95 10h2.02A7 7 0 1 0 13 5c-1.93 0-3.68.78-4.95 2.05L10 9H4V3l2.64 2.64A8.96 8.96 0 0 1 13 3zm-1 5h2v5l4 2.4-1 1.7-5-3V8z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.9c-.6.3-1.2.6-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1L11 21h4l.4-2.9c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5-2.2-1.6zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M3 20.5 21 12 3 3.5v6.6l12 1.9-12 1.9z"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="16" height="16"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
    tick: '<svg viewBox="0 0 24 24" width="10" height="10"><path fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    caret: '<svg viewBox="0 0 24 24" width="12" height="12"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7 10l5 5 5-5"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M11 4h2v12.2l4.6-4.6L19 13l-7 7-7-7 1.4-1.4 4.6 4.6z"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M9 6l6 6-6 6-1.4-1.4L12.2 12 7.6 7.4z"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L20.1 8.4 18.7 7z"/></svg>',
    err: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>',
    undo: '<svg viewBox="0 0 24 24" width="13" height="13"><path fill="currentColor" d="M12.5 8c-2.6 0-5 1-6.9 2.6L2 7v9h9l-3.6-3.6A8 8 0 0 1 20.2 16l2.4-.8A10.5 10.5 0 0 0 12.5 8z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9z"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M3 17.2V21h3.8L17.8 9.9l-3.7-3.7L3 17.2zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7L20.7 7z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"/></svg>',
    eye: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M12 5c-5 0-9 4.5-10 7 1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm0-6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M3.3 2 2 3.3l3.1 3.1C3.6 7.8 2.5 9.5 2 12c1 2.5 5 7 10 7 1.9 0 3.6-.6 5-1.5l3.7 3.7 1.3-1.3L3.3 2zM12 16a4 4 0 0 1-3.4-6.1l1.5 1.5a2 2 0 0 0 2.5 2.5l1.5 1.5c-.6.4-1.3.6-2.1.6zm0-11c-1.3 0-2.6.3-3.7.8l2.2 2.2a4 4 0 0 1 4.5 4.5l3.4 3.4c1.6-1.3 2.9-2.9 3.6-3.9-1-2.5-5-7-10-7z"/></svg>',
  };
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    return el;
  };
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function markdown(src) {
    const text = String(src || '');
    const blocks = [];
    let s = text.replace(/```([\w-]*)\n?([\s\S]*?)(```|$)/g, (m, lang, code) => { blocks.push('<pre class="ka-code"><code>' + esc(code.replace(/\n$/, '')) + '</code></pre>'); return '\u0000' + (blocks.length - 1) + '\u0000'; });
    s = esc(s);
    const inline = (t) => t
      .replace(/`([^`\n]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank">$1</a>');
    const out = [];
    let list = null;
    for (const line of s.split('\n')) {
      const ph = /^\u0000(\d+)\u0000$/.exec(line.trim());
      if (ph) { if (list) { out.push('</' + list + '>'); list = null; } out.push(blocks[Number(ph[1])]); continue; }
      const hm = /^(#{1,4})\s+(.*)$/.exec(line);
      const ul = /^\s*[-*•]\s+(.*)$/.exec(line);
      const ol = /^\s*\d+[.)、]\s+(.*)$/.exec(line);
      if (ul || ol) {
        const want = ul ? 'ul' : 'ol';
        if (list !== want) { if (list) out.push('</' + list + '>'); out.push('<' + want + '>'); list = want; }
        out.push('<li>' + inline((ul || ol)[1]) + '</li>');
        continue;
      }
      if (list) { out.push('</' + list + '>'); list = null; }
      if (hm) out.push('<div class="ka-h' + hm[1].length + '">' + inline(hm[2]) + '</div>');
      else if (line.trim()) out.push('<p>' + inline(line) + '</p>');
    }
    if (list) out.push('</' + list + '>');
    return out.join('').replace(/\u0000(\d+)\u0000/g, (m, i) => blocks[Number(i)]);
  }

  function fmtTime(t) { const d = new Date(t); return d.toLocaleDateString() + ' ' + d.toLocaleTimeString().slice(0, 5); }

  // A click that ends a drag-selection should not also toggle or open things.
  const hasSelection = () => { const s = window.getSelection(); return !!(s && !s.isCollapsed && s.toString().trim()); };
  const electronClipboard = () => { try { return window.require ? window.require('electron').clipboard : null; } catch (e) { return null; } };
  function copyText(text) {
    const cb = electronClipboard();
    if (cb) { cb.writeText(text); return; }
    const ta = h('textarea', { style: 'position:fixed;left:-9999px;top:0' });
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  async function readClipboard() {
    const cb = electronClipboard();
    if (cb) return cb.readText();
    return navigator.clipboard ? navigator.clipboard.readText() : '';
  }

  const ui = {
    mounted: false,
    open: false,
    width: Number(localStorage.getItem('kitten_agent_width')) || 420,
    session: null,
    agent: null,
    els: {},
    msgEls: new Map(),
    cards: new Map(),
    workOpen: new Set(),
    timers: [],
    queue: [],
    interrupting: false,
  };

  const EFFORT_OPTIONS = [['', '默认'], ['off', '关闭'], ['low', '低'], ['medium', '中'], ['high', '高'], ['max', '最高']];
  const STAGE_LABEL = { portrait: '竖屏', landscape_16_9: '横屏 16:9', landscape_4_3: '横屏 4:3' };
  const nameMap = () => { try { return Bm().nameMaps(); } catch (e) { return {}; } };
  const currentName = () => { try { const br = Bm(); const e = br.entityById(br.currentEntityId()); return e ? e.obj.name : ''; } catch (e) { return ''; } };
  const sec = (ms) => Math.max(1, Math.round(ms / 1000)) + '秒';
  const ctxFmt = (n) => {
    n = Number(n) || 0;
    if (!n) return '';
    if (n >= 1000000) return (Math.round(n / 100000) / 10).toString().replace(/\.0$/, '') + 'M';
    return (Math.round(n / 100) / 10).toString().replace(/\.0$/, '') + 'k';
  };

  function sumChanges(changes) {
    const s = { added: 0, removed: 0, modified: 0 };
    for (const c of changes || []) { s.added += c.added || 0; s.removed += c.removed || 0; s.modified += c.modified || 0; }
    return s;
  }
  const counts = (s) => [
    s.added ? h('span', { class: 'ka-add' }, '+' + s.added) : null,
    s.removed ? h('span', { class: 'ka-del' }, '-' + s.removed) : null,
  ].filter(Boolean);

  function describe(name, a, msg) {
    a = a || {};
    const map = nameMap();
    const ref = (r) => (r ? map[r] || r : '');
    const ch = (msg && msg.changes) || [];
    const own = ch.find((c) => c.kind === 'actor' || c.kind === 'scene');
    const ent = (own && own.name) || ref(a.entity) || currentName();
    const many = (xs) => (Array.isArray(xs) ? xs : xs ? [xs] : []).map(ref).join('、');
    switch (name) {
      case 'get_project_summary': case 'get_project_details': return { verb: '观察', obj: '作品' };
      case 'read_scripts': return { verb: '观察', obj: ent };
      case 'view_stage': return { verb: '观察', obj: '舞台' };
      case 'list_block_categories': return { verb: '查找', obj: '积木分类' };
      case 'get_block_catalog': {
        let cat = a.category;
        try { const c = Bm().categories().find((x) => x.id === a.category); if (c) cat = c.name; } catch (e) {}
        return { verb: '查找', obj: '积木', extra: cat };
      }
      case 'search_blocks': return { verb: '查找', obj: '积木', extra: a.keyword };
      case 'select_entity': return { verb: '选中', obj: ent };
      case 'add_scripts': case 'replace_script': case 'delete_blocks': case 'set_block_field': return { verb: '编辑', obj: ent, diff: true };
      case 'move_script': case 'tidy_workspace': return { verb: '整理', obj: ent };
      case 'create_variable': return { verb: '创建', obj: (a.kind === 'list' ? '列表 ' : '变量 ') + (a.name || '') };
      case 'delete_variable': return { verb: '删除', obj: '变量 ' + ref(a.variable) };
      case 'create_broadcast': return { verb: '创建', obj: '广播 ' + (a.name || '') };
      case 'set_entity_properties': {
        const p = [];
        if (a.name) p.push('名称 ' + a.name);
        if (a.x != null || a.y != null) p.push('位置');
        if (a.scale != null) p.push('大小 ' + a.scale);
        if (a.rotation != null) p.push('角度 ' + a.rotation);
        if (a.visible != null) p.push(a.visible ? '显示' : '隐藏');
        if (a.draggable != null) p.push(a.draggable ? '可拖动' : '不可拖动');
        if (a.costume) p.push('造型');
        return { verb: '设置', obj: ent, extra: p.join(' ') };
      }
      case 'transform_actor': {
        const p = [];
        if (a.scale != null) p.push('大小 ' + a.scale);
        else if (a.scale_by != null) p.push('大小 ' + (a.scale_by > 0 ? '+' : '') + a.scale_by);
        if (a.rotation != null) p.push('角度 ' + a.rotation);
        else if (a.rotate_by != null) p.push('角度 ' + (a.rotate_by > 0 ? '+' : '') + a.rotate_by);
        if (a.rotation_mode) p.push({ all: '自由旋转', left_right: '左右翻转', none: '不旋转' }[a.rotation_mode] || '');
        return { verb: '设置', obj: ent, extra: p.join(' ') };
      }
      case 'set_stage_size': return { verb: '设置', obj: '舞台', extra: STAGE_LABEL[a.orientation] || a.orientation };
      case 'set_lock': return { verb: a.locked === false ? '解锁' : '锁定', obj: many(a.entities) };
      case 'set_visibility': return { verb: a.visible === false ? '隐藏' : '显示', obj: many(a.entities) };
      case 'set_variable_visibility': return { verb: a.visible === false ? '隐藏' : '显示', obj: '变量 ' + many(a.variables) };
      case 'set_layer': return { verb: '调整', obj: ent, extra: { top: '移到最上层', bottom: '移到最下层', up: '上移一层', down: '下移一层', above: '放到 ' + ref(a.other) + ' 上面', below: '放到 ' + ref(a.other) + ' 下面' }[a.position] || '' };
      case 'set_project_name': return { verb: '设置', obj: '作品名', extra: a.name || '' };
      case 'undo_last_turn': return { verb: '撤销', obj: '上一轮改动', diff: 'auto' };
      case 'undo_edits': return { verb: '撤销', obj: a.all ? '本轮全部修改' : '误操作', diff: 'auto' };
      case 'enable_extension': return { verb: a.enabled === false ? '移除' : '添加', obj: '扩展', extra: (Bm().EXTENSIONS || {})[a.extension] || a.extension };
      case 'create_actor': return { verb: '创建', obj: a.name || '角色', diff: 'auto' };
      case 'add_costume': return { verb: '创建', obj: '造型' + (a.name ? ' ' + a.name : ''), extra: ent };
      case 'delete_costume': return { verb: '删除', obj: '造型 ' + (a.costumes || []).join('、'), extra: ent };
      case 'rename_costume': return { verb: '重命名', obj: '造型 ' + (a.name || ''), extra: ent };
      case 'create_scene': return { verb: '创建', obj: '场景 ' + (a.name || '') };
      case 'delete_scene': return { verb: '删除', obj: '场景 ' + ref(a.scene), diff: 'auto' };
      case 'create_sound': return { verb: '创建', obj: '声音 ' + (a.name || '') };
      case 'copy_actor': return { verb: '复制', obj: ent, diff: 'auto' };
      case 'delete_actor': return { verb: '删除', obj: ent, diff: 'auto' };
      case 'run_project': return { verb: '运行', obj: (a.actions || []).length + '个指令', extra: (a.seconds || 3) + '秒' };
      case 'stop_project': return { verb: '停止', obj: '运行' };
      case 'check_project': return { verb: '检查', obj: a.entity ? ent : '作品', extra: msg && !msg.isError ? (/0 个错误/.test(msg.content) ? '无错误' : '') : '' };
      case 'submit_plan': return { verb: '计划', obj: a.intent === 'question' ? '回答问题' : (a.steps || []).length + '步' };
      case 'update_plan': return null;
      case 'run_verification': {
        const v = msg && msg.verdict;
        const n = a.test && Array.isArray(a.test.actions) ? a.test.actions.length : 0;
        const ok = v && !v.staticErrors && v.runPassed !== false && !v.runErrors;
        return { verb: '验证', obj: v ? (ok ? '通过' : '未通过') : '', extra: (n ? n + '个指令' : '') + (v && v.staticErrors ? ' ' + v.staticErrors + '个错误' : '') };
      }
      case 'reflect': return { verb: '反思', obj: a.achieved ? '已达成' : '需要修正' };
      default: return { verb: (KA.tools && KA.tools.get(name) && KA.tools.get(name).label) || name, obj: ent };
    }
  }

  function changeRow(c) {
    const row = h('div', { class: 'ka-chg' }, h('span', { class: 'ka-o' }, c.name));
    if (c.created) row.appendChild(h('span', { class: 'ka-x' }, '新建'));
    if (c.deleted) row.appendChild(h('span', { class: 'ka-x' }, '已删除'));
    row.append(...counts(c));
    if (c.modified) row.appendChild(h('span', { class: 'ka-x' }, '修改' + c.modified));
    for (const p of c.props || []) row.appendChild(h('span', { class: 'ka-x' }, p.k + ' ' + p.a + ' → ' + p.b));
    return row;
  }

  function fillHead(line, d, msg) {
    const head = line._head;
    head.innerHTML = '';
    head.appendChild(h('span', { class: 'ka-v' }, d.verb));
    if (d.obj) head.appendChild(h('span', { class: 'ka-o' }, d.obj));
    if (d.extra) head.appendChild(h('span', { class: 'ka-x' }, d.extra));
    if (msg && d.diff) {
      const s = sumChanges(msg.changes);
      head.append(...counts(s));
      if (s.modified) head.appendChild(h('span', { class: 'ka-x' }, '修改' + s.modified));
    }
    if (msg && msg.isError) head.appendChild(h('span', { class: 'ka-x ka-fail' }, '失败'));
    if (msg && msg.ms >= 3000) head.appendChild(h('span', { class: 'ka-t' }, sec(msg.ms)));
  }

  function argText(a) {
    return Object.entries(a || {}).map(([k, v]) => {
      const s = typeof v === 'string' ? v : JSON.stringify(v);
      return k + ': ' + (s.length > 600 ? s.slice(0, 600) + '…' : s);
    }).join('\n');
  }
  function textBlock(t, max) {
    t = String(t || '');
    return h('div', { class: 'ka-pre' }, t.length > max ? t.slice(0, max) + '\n…' : t);
  }

  const readable = (t) => String(t || '')
    .split('\n').filter((l) => !/^\s*XML:/.test(l)).join('\n')
    .replace(/\s*‹[^›\n]*›/g, '')
    .replace(/\s*#[A-Za-z0-9_\-]{12,}/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  function actionBody(name, a, msg) {
    const box = h('div', { class: 'ka-act-body' });
    const ch = (msg && msg.changes) || [];
    const redundant = ch.length === 1 && !ch[0].props.length && !ch[0].created && !ch[0].deleted && ch[0].kind !== 'var';
    if (!redundant) for (const c of ch) box.appendChild(changeRow(c));
    if (name === 'submit_plan' && a) {
      if (a.understanding) box.appendChild(textBlock(a.understanding, 2000));
      (a.steps || []).forEach((s, i) => box.appendChild(h('div', { class: 'ka-li' }, (i + 1) + '. ' + (s.title || s))));
    } else if (name === 'reflect' && a) {
      if (a.analysis) box.appendChild(textBlock(a.analysis, 3000));
      (a.fix_steps || []).forEach((s) => box.appendChild(h('div', { class: 'ka-li' }, '修正：' + (s.title || s))));
    } else if (msg) {
      if (msg.content) box.appendChild(textBlock(readable(msg.content), 5000));
    } else if (a) box.appendChild(textBlock(argText(a), 3000));
    const imgs = (msg && msg.displayImages) || [];
    if (imgs.length) box.appendChild(h('div', { class: 'ka-shots' }, imgs.map((u) => h('img', { src: u, class: 'ka-shot', onclick: (e) => { e.stopPropagation(); showImage(u); } }))));
    return box;
  }

  function makeLine(cls, buildBody) {
    const line = h('div', { class: 'ka-act ' + (cls || '') });
    const head = h('div', { class: 'ka-act-head', onclick: () => {
      if (!line._build || hasSelection()) return;
      if (!line._body) { line._body = line._build(); line.appendChild(line._body); }
      line.classList.toggle('open');
      updateJump();
    } });
    line.appendChild(head);
    line._head = head;
    line._build = buildBody || null;
    line.classList.toggle('ka-expandable', !!buildBody);
    return line;
  }
  function setBody(line, buildBody) {
    if (line._body) { line._body.remove(); line._body = null; }
    line._build = buildBody;
    line.classList.toggle('ka-expandable', !!buildBody);
    if (line.classList.contains('open') && buildBody) { line._body = buildBody(); line.appendChild(line._body); }
  }

  function actionLine(call, args) {
    const d = describe(call.name, args, null);
    if (!d) return null;
    const line = makeLine('running', () => actionBody(call.name, args, null));
    line._call = call;
    line._args = args;
    fillHead(line, d, null);
    return line;
  }
  function finishLine(line, toolMsg) {
    if (toolMsg.skipped) { line.remove(); return; }
    line.classList.remove('running');
    line.classList.toggle('ka-error', !!toolMsg.isError);
    const d = describe(line._call.name, line._args, toolMsg) || { verb: line._call.name };
    fillHead(line, d, toolMsg);
    setBody(line, () => actionBody(line._call.name, line._args, toolMsg));
  }
  function showImage(u) {
    const ov = h('div', { class: 'ka-lightbox', onclick: () => ov.remove() }, h('img', { src: u }));
    ui.els.panel.appendChild(ov);
  }

  const atBottom = (b) => b.scrollHeight - b.scrollTop - b.clientHeight < 24;
  function updateJump() {
    const b = ui.els.body;
    if (b && ui.els.jump) ui.els.jump.classList.toggle('show', !ui.stick && b.scrollHeight > b.clientHeight);
  }
  function scrollDown(force) {
    const b = ui.els.body;
    if (!b) return;
    if (force) ui.stick = true;
    else if (ui.stick && ui.autoTop != null && b.scrollTop < ui.autoTop - 4 && !atBottom(b)) ui.stick = false;
    if (ui.stick) { b.scrollTop = b.scrollHeight; ui.autoTop = b.scrollTop; }
    updateJump();
  }
  function onBodyScroll() {
    const b = ui.els.body;
    ui.stick = atBottom(b);
    if (ui.stick) ui.autoTop = b.scrollTop;
    updateJump();
  }

  const userText = (m) => (typeof m.content === 'string' ? m.content : m.content.filter((p) => p.type === 'text').map((p) => p.text).join('\n'));
  function userEl(m) {
    const text = userText(m);
    const hasImg = Array.isArray(m.content) && m.content.some((p) => p.type === 'image');
    return h('div', { class: 'ka-msg ka-user' },
      h('div', { class: 'ka-user-text', title: '点击编辑', onclick: () => { if (!hasSelection()) startEdit(m); } }, text),
      hasImg ? h('div', { class: 'ka-x' }, '附带舞台截图') : null,
      h('div', { class: 'ka-user-tools' },
        h('button', { class: 'ka-icon-btn', title: '复制', html: ICONS.copy, onclick: (e) => { e.stopPropagation(); copyText(text); toast('已复制'); } }),
        h('button', { class: 'ka-icon-btn ka-user-edit', title: '编辑后重新运行', html: ICONS.edit, onclick: (e) => { e.stopPropagation(); startEdit(m); } })));
  }
  function renderUser(m) {
    const el = userEl(m);
    ui.msgEls.set(m.id, el);
    ui.els.list.appendChild(el);
  }

  function startEdit(m) {
    if (ui.agent.running) { toast('请先停止当前任务'); return; }
    const el = ui.msgEls.get(m.id);
    if (!el || !el.isConnected) return;
    if (ui.cancelEdit) ui.cancelEdit();
    const ta = h('textarea', { class: 'ka-edit-input', rows: 1 });
    ta.value = userText(m);
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(240, ta.scrollHeight) + 'px'; };
    const cancel = () => { if (ed.isConnected) ed.replaceWith(el); ui.cancelEdit = null; };
    const runBtn = h('button', { class: 'ka-btn ka-btn-primary', type: 'button', onclick: () => run() }, '运行');
    const ed = h('div', { class: 'ka-msg ka-user ka-editing' },
      h('div', { class: 'ka-edit' }, ta,
        h('div', { class: 'ka-edit-bar' },
          h('span', { class: 'ka-edit-hint' }, '将撤销这条消息及之后的改动，然后重新执行'),
          h('button', { class: 'ka-btn', type: 'button', onclick: cancel }, '取消'), runBtn)));
    const run = async () => {
      const text = ta.value.trim();
      if (!text) { ta.focus(); return; }
      if (ui.agent.running) { toast('请先停止当前任务'); return; }
      if (!Bm().isReady()) { toast('编辑器还没加载完成'); return; }
      try { A().preflight({ modelId: A().loadSettings().activeModel }); } catch (e) { toast(e.message); return; }
      runBtn.disabled = true;
      setStatus('正在回滚…');
      try {
        try {
          await A().rewind(ui.session, m);
        } catch (e) {
          if (e.code !== 'NO_CHECKPOINT' || !confirm(e.message + '。\n仍然重新运行吗？（作品保持现状）')) throw e;
          await A().rewind(ui.session, m, { skipRestore: true });
        }
      } catch (e) {
        runBtn.disabled = false;
        setStatus('');
        if (e.code !== 'NO_CHECKPOINT') toast('回滚失败：' + e.message);
        return;
      }
      setStatus('');
      ui.cancelEdit = null;
      renderAll();
      send(text);
    };
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); run(); }
      else if (e.key === 'Escape') { e.preventDefault(); cancel(); }
    });
    el.replaceWith(ed);
    ui.cancelEdit = cancel;
    grow();
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }

  const THINK_MIN_MS = 2000;
  const thinkMs = (el, m, live) => ((el._carry && el._carry.ms) || 0) + (live ? Date.now() - m.ts : m.ms || 0);
  const ownReasoning = (m) => m.reasoning || ((/^\s*<think>([\s\S]*?)(<\/think>|$)/.exec(m.content || '') || [])[1]) || '';
  const hasVisible = (m) => !!((m.content && m.content.replace(/^\s*<think>[\s\S]*?(<\/think>|$)/, '').trim()) || m.isNote ||
    (m.toolCalls || []).some((c) => { let a = null; try { a = JSON.parse(c.arguments || '{}'); } catch (e) {} return !!describe(c.name, a, null); }));
  const addCarry = (m, prev) => ({
    ms: ((prev && prev.ms) || 0) + (m.ms || 0),
    reasoning: [prev && prev.reasoning, ownReasoning(m)].filter(Boolean).join('\n\n'),
  });
  function updateThink(el, m, live) {
    const line = el._think;
    const reasoning = [el._carry && el._carry.reasoning, el._reasoning || m.reasoning].filter(Boolean).join('\n\n');
    const ms = thinkMs(el, m, live);
    const show = live || ms >= THINK_MIN_MS;
    line.style.display = show ? '' : 'none';
    line.classList.toggle('running', !!live);
    if (!show) return;
    fillHead(line, { verb: '思考', obj: ms ? sec(ms) : '' }, null);
    setBody(line, reasoning ? () => h('div', { class: 'ka-act-body' }, textBlock(reasoning, 20000)) : null);
  }

  function renderAssistant(m, live, carry) {
    const el = h('div', { class: 'ka-msg ka-asst' + (m.isNote ? ' ka-note' : '') });
    el._carry = carry || null;
    const think = makeLine('ka-think', null);
    const text = h('div', { class: 'ka-text' });
    const acts = h('div', { class: 'ka-acts' });
    el.append(think, text, acts);
    el._think = think; el._text = text; el._acts = acts;
    setAssistantText(el, m.content || '');
    if (m.isNote) think.style.display = 'none';
    else updateThink(el, m, live);
    for (const c of m.toolCalls || []) {
      let args = null;
      try { args = JSON.parse(c.arguments || '{}'); } catch (e) { args = null; }
      const line = actionLine(c, args);
      if (!line) continue;
      acts.appendChild(line);
      ui.cards.set(c.id, line);
    }
    ui.msgEls.set(m.id, el);
    ui.els.list.appendChild(el);
    return el;
  }
  function setAssistantText(el, content) {
    let c = content || '';
    const think = /^\s*<think>([\s\S]*?)(<\/think>|$)/.exec(c);
    if (think) { el._reasoning = think[1]; c = c.slice(think[0].length); }
    el._text.innerHTML = markdown(KA.llm ? KA.llm.visibleText(c) : c);
    el._text.style.display = c.trim() ? '' : 'none';
  }

  function turnSummary(userMsg) {
    const ch = (userMsg && userMsg.changes) || [];
    if (!ch.length) return null;
    const s = sumChanges(ch);
    const line = makeLine('ka-sum', () => {
      const box = h('div', { class: 'ka-act-body' });
      for (const c of ch) box.appendChild(changeRow(c));
      if (userMsg.checkpointId) box.appendChild(h('button', { class: 'ka-link', onclick: (e) => { e.stopPropagation(); doRestore(userMsg); } }, '撤销这些改动'));
      return box;
    });
    const d = { verb: '改动', obj: ch.length + '项', extra: ch.map((c) => c.name).join('、') };
    fillHead(line, d, null);
    line._head.append(...counts(s));
    return line;
  }

  function dur(ms) {
    const s = Math.max(1, Math.round(ms / 1000));
    if (s < 60) return s + ' 秒';
    const m = Math.floor(s / 60);
    if (m < 60) return m + ' 分' + (s % 60 ? ' ' + (s % 60) + ' 秒' : '钟');
    return Math.floor(m / 60) + ' 小时' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  }
  function turnInfo(userMsg) {
    const msgs = ui.session.messages;
    let end = userMsg.ts || 0;
    let stopped = userMsg.stopped || false;
    for (let i = msgs.indexOf(userMsg) + 1; i > 0 && i < msgs.length; i++) {
      const m = msgs[i];
      if (m.role === 'user' && !m.hidden) break;
      end = Math.max(end, (m.ts || 0) + (m.ms || 0));
      if (m.role === 'tool' && m.content === '（已被用户停止，未执行）' && !stopped) stopped = true;
    }
    return { ms: end - (userMsg.ts || end), stopped };
  }
  // Everything the agent did before its closing reply folds into one row; that reply, notes, errors and the change box stay out.
  function foldTurn(userMsg, endTs) {
    const userEl = userMsg && ui.msgEls.get(userMsg.id);
    if (!userEl || !userEl.isConnected) return;
    const steps = [];
    for (let n = userEl.nextElementSibling; n && !n.classList.contains('ka-user'); n = n.nextElementSibling) {
      if (n.classList.contains('ka-asst') && !n.classList.contains('ka-note')) steps.push(n);
    }
    let fin = steps[steps.length - 1];
    if (fin && (fin._acts.children.length || fin._text.style.display === 'none')) fin = null;
    const moved = steps.filter((n) => n !== fin);
    if (!moved.length) return;
    if (fin && fin._think.style.display !== 'none') moved.push(fin._think);
    const info = turnInfo(userMsg);
    const ms = endTs ? endTs - userMsg.ts : info.ms;
    const ops = moved.reduce((k, n) => k + (n._acts ? n._acts.children.length : 0), 0);
    const work = h('div', { class: 'ka-work' + (ui.workOpen.has(userMsg.id) ? ' open' : '') });
    const head = h('div', { class: 'ka-work-head', onclick: () => { if (!hasSelection()) toggleWork(work, userMsg.id); } },
      h('span', { class: 'ka-work-t' }, (info.stopped ? (info.stopped === 'interrupt' ? '已打断' : '已停止') + ' · ' : '') + '工作了 ' + dur(ms)),
      ops ? h('span', { class: 'ka-work-n' }, '· ' + ops + ' 次操作') : null,
      h('span', { class: 'ka-work-chev', html: ICONS.chevron }),
      h('span', { class: 'ka-work-rule' }));
    const inner = h('div', { class: 'ka-work-in' });
    work.append(head, h('div', { class: 'ka-work-body' }, inner));
    userEl.after(work);
    inner.append(...moved);
    return work;
  }
  function toggleWork(work, id) {
    const b = ui.els.body;
    const open = !work.classList.contains('open');
    const top = work.getBoundingClientRect().top - b.getBoundingClientRect().top;
    work.classList.toggle('open', open);
    if (open) ui.workOpen.add(id); else ui.workOpen.delete(id);
    if (!open && top < 0) b.scrollTop += top;
    ui.stick = atBottom(b);
    if (ui.stick) ui.autoTop = b.scrollTop;
    updateJump();
  }

  function renderAll() {
    ui.cancelEdit = null;
    ui.els.list.innerHTML = '';
    ui.msgEls.clear();
    ui.cards.clear();
    const msgs = ui.session.messages;
    ui.els.welcome.style.display = msgs.length ? 'none' : '';
    let turn = null;
    let carry = null;
    const flush = (live) => {
      if (turn && !live) foldTurn(turn);
      const el = turnSummary(turn);
      if (el) ui.els.list.appendChild(el);
      turn = null;
    };
    for (const m of msgs) {
      if (m.hidden) continue;
      if (m.role === 'user') { flush(); renderUser(m); turn = m; carry = null; }
      else if (m.role === 'assistant') {
        if (!hasVisible(m)) { carry = addCarry(m, carry); continue; }
        renderAssistant(m, false, carry);
        carry = null;
      }
      else if (m.role === 'tool') {
        const line = ui.cards.get(m.toolCallId);
        if (line) finishLine(line, m);
      }
    }
    flush(ui.agent && ui.agent.running);
    ui.phase = ui.session.phase === 'done' || !ui.session.phase ? 'done' : ui.session.phase;
    renderPlan(ui.session.plan || null);
    scrollDown(true);
  }

  const PHASE_TEXT = { plan: '计划中', execute: '执行中', reflect: '反思中', answer: '回答中', final: '总结中' };
  function renderPlan(plan) {
    const box = ui.els.todos;
    box.innerHTML = '';
    if (!plan || !plan.steps || !plan.steps.length) { box.style.display = 'none'; return; }
    box.style.display = '';
    const prog = KA.planner.progress(plan);
    const cur = plan.steps.find((s) => s.status === 'in_progress');
    const running = ui.agent && ui.agent.running;
    const line = makeLine('ka-plan', () => {
      const body = h('div', { class: 'ka-act-body' });
      if (plan.goal) body.appendChild(h('div', { class: 'ka-pre' }, plan.goal));
      for (const s of plan.steps) {
        body.appendChild(h('div', { class: 'ka-step ka-step-' + s.status, title: s.detail || '' },
          h('span', { class: 'ka-radio', html: s.status === 'done' ? ICONS.tick : '' }),
          h('span', { class: 'ka-step-t' }, s.title + (s.fix ? '（修正）' : '') + (s.status === 'failed' ? '（未完成）' : s.status === 'skipped' ? '（跳过）' : '') + (s.note ? '  ' + s.note : ''))));
      }
      return body;
    });
    fillHead(line, { verb: '计划', obj: prog.done + '/' + prog.total, extra: (plan.cycle > 1 ? '第' + plan.cycle + '轮 ' : '') + (running ? (cur ? cur.title : PHASE_TEXT[ui.verifying ? 'reflect' : ui.phase] || '') : '') }, null);
    line._head.addEventListener('click', () => { ui.planOpen = line.classList.contains('open'); });
    if (ui.planOpen) line._head.click();
    box.appendChild(line);
  }

  function setStatus(text) {
    ui.els.status.textContent = text || '';
    ui.els.status.style.display = text ? '' : 'none';
  }
  function setBusy(b) {
    ui.els.panel.classList.toggle('busy', b);
    ui.busyMode = b ? (A().loadSettings().busySend === 'interrupt' ? 'interrupt' : 'queue') : null;
    ui.els.input.placeholder = !b ? '输入需求' : ui.busyMode === 'interrupt' ? '输入新需求将打断当前任务（Ctrl+Enter 排队）' : '继续输入，当前任务完成后发送（Ctrl+Enter 立即发送）';
    updateSendBtn();
  }
  function updateSendBtn() {
    const btn = ui.els.send;
    const stop = !!ui.busyMode && !ui.els.input.value.trim();
    const icon = stop ? 'stop' : 'send';
    if (btn._icon !== icon) { btn.innerHTML = ICONS[icon]; btn._icon = icon; }
    btn.title = stop ? '停止' : !ui.busyMode ? '发送' : ui.busyMode === 'interrupt' ? '打断当前任务并发送' : '排队，当前任务完成后发送';
  }

  function renderQueue() {
    const box = ui.els.queue;
    box.innerHTML = '';
    box.style.display = ui.queue.length ? '' : 'none';
    for (const q of ui.queue) {
      box.appendChild(h('div', { class: 'ka-q' + (q.now ? ' ka-q-now' : '') },
        h('span', { class: 'ka-q-tag' }, q.now ? '即将发送' : '排队中'),
        h('span', { class: 'ka-q-text', title: q.text }, q.text),
        q.now ? null : h('button', { class: 'ka-icon-btn', title: '打断当前任务，立即发送', html: ICONS.send, onclick: () => sendNow(q) }),
        q.now ? null : h('button', { class: 'ka-icon-btn', title: '编辑', html: ICONS.edit, onclick: () => editQueued(q) }),
        q.now ? null : h('button', { class: 'ka-icon-btn', title: '移除', html: ICONS.close, onclick: () => { unqueue(q); renderQueue(); } })));
    }
  }
  const unqueue = (q) => { const i = ui.queue.indexOf(q); if (i >= 0) ui.queue.splice(i, 1); };
  function interruptWith(q) {
    q.now = true;
    ui.queue.splice(ui.queue.filter((x) => x.now).length, 0, q);
    ui.interrupting = true;
    ui.agent.stop('interrupt');
  }
  function enqueue(text, alt) {
    const q = { text, sessionId: ui.session.id, now: false };
    if ((ui.busyMode === 'interrupt') !== !!alt) interruptWith(q);
    else ui.queue.push(q);
    renderQueue();
  }
  function sendNow(q) {
    if (!ui.agent.running) return;
    unqueue(q);
    interruptWith(q);
    renderQueue();
  }
  function editQueued(q) {
    unqueue(q);
    renderQueue();
    const input = ui.els.input;
    const rest = input.value.trim();
    input.value = q.text + (rest ? '\n' + rest : '');
    autoGrow();
    updateSendBtn();
    input.focus();
    input.setSelectionRange(q.text.length, q.text.length);
  }
  function restoreQueue() {
    if (!ui.queue.length) return;
    const input = ui.els.input;
    input.value = ui.queue.map((q) => q.text).concat(input.value.trim()).filter(Boolean).join('\n');
    ui.queue = [];
    renderQueue();
    autoGrow();
    updateSendBtn();
    toast('排队的消息已放回输入框');
  }
  // After a stop or an error the queue goes back into the input box rather than being sent or dropped.
  function drain(ok) {
    const go = ok || ui.interrupting;
    ui.interrupting = false;
    if (!ui.queue.length) return;
    if (!go || ui.queue[0].sessionId !== ui.session.id || !Bm().isReady()) { restoreQueue(); return; }
    const next = ui.queue.shift();
    renderQueue();
    send(next.text);
  }
  function stopRun() {
    ui.interrupting = false;
    ui.agent.stop();
  }
  function updateContext() {
    if (!ui.els.modelBtn) return;
    const s = A().loadSettings();
    const m = s.models.find((x) => x.id === s.activeModel);
    ui.els.modelBtn._label.textContent = m ? m.name || m.model : '添加模型';
    const eff = EFFORT_OPTIONS.find(([v]) => v === (s.reasoningEffort || '')) || EFFORT_OPTIONS[0];
    ui.els.effortBtn._label.textContent = eff[1];
  }

  function closeMenu() {
    if (ui.menu) { ui.menu.remove(); ui.menu = null; }
    if (ui.menuAnchor) ui.menuAnchor.classList.remove('open');
    ui.menuAnchor = null;
    document.removeEventListener('mousedown', onMenuOutside, true);
    document.removeEventListener('keydown', onMenuKey, true);
  }
  function onMenuKey(e) { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); } }
  function onMenuOutside(e) {
    if (ui.menu && !ui.menu.contains(e.target) && !(ui.menuAnchor && ui.menuAnchor.contains(e.target))) closeMenu();
  }
  function buildMenu(cls, title, items, onPick) {
    const menu = h('div', { class: 'ka-menu ' + (cls || '') }, title ? h('div', { class: 'ka-menu-title' }, title) : null);
    for (const it of items) {
      if (it.sep) { menu.appendChild(h('div', { class: 'ka-menu-sep' })); continue; }
      menu.appendChild(h('div', { class: 'ka-menu-item' + (it.active ? ' active' : ''), onmousedown: (e) => e.preventDefault(), onclick: (e) => { e.stopPropagation(); closeMenu(); onPick(it.value); } },
        h('span', { class: 'ka-menu-label' }, it.label),
        it.hint ? h('span', { class: 'ka-menu-hint' }, it.hint) : h('span', { class: 'ka-menu-check', html: it.active ? ICONS.tick : '' })));
    }
    return menu;
  }
  function showMenu(menu, anchor) {
    ui.els.panel.appendChild(menu);
    ui.menu = menu;
    ui.menuAnchor = anchor || null;
    if (anchor) anchor.classList.add('open');
    document.addEventListener('mousedown', onMenuOutside, true);
    document.addEventListener('keydown', onMenuKey, true);
  }
  function openMenu(anchor, title, items, onPick) {
    const reopen = ui.menu && ui.menuAnchor === anchor;
    closeMenu();
    if (reopen) return;
    const menu = buildMenu('', title, items, onPick);
    const pr = ui.els.panel.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    menu.style.left = Math.max(8, ar.left - pr.left) + 'px';
    menu.style.bottom = (pr.bottom - ar.top + 6) + 'px';
    showMenu(menu, anchor);
  }

  // Electron has no built-in context menu, so the panel provides copy/paste itself.
  function onContextMenu(e) {
    const field = e.target.closest && e.target.closest('textarea, input');
    const editable = field && !field.readOnly && !field.disabled && /^(textarea|text|search|number|password|url|)$/i.test(field.type || '');
    const secret = field && field.type === 'password';
    let text = '';
    let start = 0;
    let end = 0;
    if (field) { start = field.selectionStart || 0; end = field.selectionEnd || 0; text = field.value.slice(start, end); }
    else text = window.getSelection().toString();
    const items = [];
    if (editable && text && !secret) items.push({ value: 'cut', label: '剪切', hint: 'Ctrl+X' });
    if (text && !secret) items.push({ value: 'copy', label: '复制', hint: 'Ctrl+C' });
    if (editable) items.push({ value: 'paste', label: '粘贴', hint: 'Ctrl+V' });
    if (field && field.value) items.push({ value: 'all', label: '全选', hint: 'Ctrl+A' });
    if (!items.length) return;
    e.preventDefault();
    closeMenu();
    const replace = (s) => {
      field.focus();
      field.setRangeText(s, start, end, 'end');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const menu = buildMenu('ka-ctx', null, items, async (v) => {
      if (v === 'copy') copyText(text);
      else if (v === 'cut') { copyText(text); replace(''); }
      else if (v === 'paste') { try { replace(await readClipboard()); } catch (err) { toast('无法读取剪贴板'); } }
      else if (v === 'all') { field.focus(); field.select(); }
    });
    const pr = ui.els.panel.getBoundingClientRect();
    menu.style.visibility = 'hidden';
    showMenu(menu, null);
    const mw = menu.offsetWidth;
    const mh = menu.offsetHeight;
    menu.style.left = Math.max(4, Math.min(e.clientX - pr.left, pr.width - mw - 4)) + 'px';
    menu.style.top = Math.max(4, Math.min(e.clientY - pr.top, pr.height - mh - 4)) + 'px';
    menu.style.visibility = '';
  }
  function pickModel() {
    const s = A().loadSettings();
    const items = s.models.filter((m) => !m.hideInPicker || m.id === s.activeModel).map((m) => ({ value: m.id, label: m.name || m.model, active: m.id === s.activeModel }));
    if (items.length) items.push({ sep: true });
    items.push({ value: '__add', label: s.models.length ? '管理模型' : '添加模型' });
    openMenu(ui.els.modelBtn, '模型', items, (v) => {
      if (v === '__add') { openSettings(); return; }
      const cur = A().loadSettings();
      cur.activeModel = v;
      A().saveSettings(cur);
      updateContext();
    });
  }
  function pickEffort() {
    const cur = A().loadSettings().reasoningEffort || '';
    openMenu(ui.els.effortBtn, '推理强度', EFFORT_OPTIONS.map(([v, t]) => ({ value: v, label: t, active: v === cur })), (v) => {
      const s = A().loadSettings();
      s.reasoningEffort = v;
      A().saveSettings(s);
      updateContext();
    });
  }
  function pickButton(cls, title, onclick, prefix) {
    const label = h('span', { class: 'ka-pick-label' });
    const btn = h('button', { class: 'ka-pick ' + cls, type: 'button', title, onclick: (e) => { e.stopPropagation(); onclick(); } },
      prefix ? h('span', { class: 'ka-pick-pre' }, prefix) : null, label, h('span', { class: 'ka-pick-caret', html: ICONS.caret }));
    btn._label = label;
    return btn;
  }

  async function send(textOverride, alt) {
    const text = String(textOverride != null ? textOverride : ui.els.input.value).trim();
    if (!text) return;
    if (!ui.agent.running && !Bm().isReady()) { toast('编辑器还没加载完成'); return; }
    if (textOverride == null) { ui.els.input.value = ''; autoGrow(); }
    if (ui.agent.running) { enqueue(text, alt); updateSendBtn(); return; }
    if (ui.cancelEdit) ui.cancelEdit();
    ui.els.welcome.style.display = 'none';
    setBusy(true);
    ui.stick = true;
    let curAsst = null;
    let curMsg = null;
    let userMsg = null;
    let pendingRender = false;
    let carry = null;
    let ok = true;
    let stopNote = null;
    let saved = null;
    const tick = setInterval(() => { if (curAsst && curMsg && !curMsg.ms) updateThink(curAsst, curMsg, true); }, 1000);
    const hooks = {
      onMessage: (m) => {
        if (m.role === 'user') { userMsg = m; renderUser(m); }
        else if (m.role === 'assistant') { curMsg = m; curAsst = renderAssistant(m, !m.isNote, carry); carry = null; }
        scrollDown();
      },
      onDelta: (m, d) => {
        if (d.type !== 'retry') setStatus(d.type === 'tool_progress' ? '生成中 ' + d.chars + '字' : '');
        if (pendingRender) return;
        pendingRender = true;
        requestAnimationFrame(() => {
          pendingRender = false;
          const el = ui.msgEls.get(m.id);
          if (!el) return;
          setAssistantText(el, m.content);
          scrollDown();
        });
      },
      onMessageDone: (m) => {
        setStatus('');
        const el = ui.msgEls.get(m.id);
        if (!el) return;
        setAssistantText(el, m.content);
        if (!hasVisible(m)) {
          carry = addCarry(m, el._carry);
          el.remove();
          if (curAsst === el) curAsst = null;
          return;
        }
        if (!m.isNote) updateThink(el, m, false);
        scrollDown();
      },
      onToolStart: (call, args) => {
        const line = actionLine(call, args);
        if (line && curAsst) { curAsst._acts.appendChild(line); ui.cards.set(call.id, line); }
        if (call.name === 'run_verification') { ui.verifying = true; renderPlan(ui.session.plan); }
        scrollDown();
      },
      onToolEnd: (call, toolMsg) => {
        const line = ui.cards.get(call.id);
        if (line) finishLine(line, toolMsg);
        if (call.name === 'run_verification') { ui.verifying = false; renderPlan(ui.session.plan); }
        updateContext();
        scrollDown();
      },
      onApproval: (call, args, signal) => new Promise((resolve) => {
        const line = ui.cards.get(call.id);
        if (!line) { resolve(true); return; }
        const done = (v) => { bar.remove(); resolve(v); };
        const bar = h('div', { class: 'ka-approve' }, h('span', { class: 'ka-x' }, '需要确认'),
          h('button', { class: 'ka-link ka-link-strong', onclick: (e) => { e.stopPropagation(); done(true); } }, '允许'),
          h('button', { class: 'ka-link', onclick: (e) => { e.stopPropagation(); done(false); } }, '拒绝'));
        if (signal) signal.addEventListener('abort', () => bar.remove(), { once: true });
        line.appendChild(bar);
        scrollDown();
      }),
      onRetry: (n, max) => setStatus('连接模型失败，正在重试（' + n + '/' + max + '）…'),
      onCompact: (p) => setStatus(p.phase === 'start' ? '正在压缩较早的上下文…' : p.phase === 'progress' ? '正在压缩较早的上下文… ' + p.chars + '字' : p.summarized ? '已压缩上下文' : '对话较长，已精简较早的上下文…'),
      onPlan: (plan) => renderPlan(plan),
      onPhase: (phase) => { ui.phase = phase; renderPlan(ui.session.plan); },
      onStopped: () => {
        ok = false;
        if (userMsg) userMsg.stopped = ui.interrupting ? 'interrupt' : true;
        stopNote = appendNote(ui.interrupting ? '已打断' : '已停止');
      },
      onAutoSave: (r) => { if (r) saved = r; setStatus(r ? '' : '正在自动保存作品…'); },
    };
    try {
      await ui.agent.run(ui.session, text, { modelId: A().loadSettings().activeModel }, hooks);
    } catch (e) {
      ok = false;
      appendNote('出错了：' + (e && e.message ? e.message : e), true);
      console.error('[KittenAgent]', e);
    } finally {
      clearInterval(tick);
      if (curAsst && curMsg) updateThink(curAsst, curMsg, false);
      setBusy(false);
      setStatus('');
      ui.verifying = false;
      ui.phase = 'done';
      renderPlan(ui.session.plan || null);
      updateContext();
      for (const line of ui.cards.values()) if (line.classList.contains('running')) { line.classList.remove('running'); line.classList.add('ka-error'); }
      const stick = ui.stick;
      if (foldTurn(userMsg, Date.now()) && stopNote) stopNote.remove();
      const sum = turnSummary(userMsg);
      if (sum) ui.els.list.appendChild(sum);
      if (saved) appendNote(saved.text, saved.warn);
      if (stick) scrollDown(true); else updateJump();
      drain(ok);
    }
  }
  function appendNote(text, isErr) {
    const el = ui.els.list.appendChild(h('div', { class: 'ka-msg ka-sys' + (isErr ? ' ka-sys-err' : '') }, text));
    scrollDown();
    return el;
  }

  async function doRestore(m) {
    if (ui.agent.running) { toast('请先停止当前任务'); return; }
    if (!confirm('回滚到这条消息之前的状态？')) return;
    setStatus('正在回滚…');
    try {
      const r = await A().restore(ui.session, m);
      renderAll();
      if (r && !r.ok) appendNote(r.text, r.warn);
      toast(r && r.ok ? '已回滚并自动保存' : '已回滚');
    } catch (e) { toast('回滚失败：' + e.message); } finally { setStatus(''); }
  }

  function toast(text) {
    const t = h('div', { class: 'ka-toast' }, text);
    ui.els.panel.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  function newSession() {
    if (ui.agent.running) { toast('请先停止当前任务'); return; }
    ui.session = A().sessions.create(ui.scope);
    renderAll();
    ui.els.input.focus();
  }

  const loadGen = () => { try { return Bm().loadGeneration(); } catch (e) { return 0; } };
  // True when b is the same open work as a, only identified differently now: an unsaved or local work that
  // got saved (to the cloud or under a new file name), or a guest who signed in.
  const renamedWork = (a, b) => (a.user === b.user || !a.loggedIn) &&
    (a.project === b.project ? !a.loggedIn && b.loggedIn : (a.project === 'new' || a.project[0] === 'f') && b.project !== 'new');
  function sessionFor(sc) {
    if (sc.project !== 'new') {
      const last = A().sessions.list(sc)[0];
      const s = last && A().sessions.load(last.id, sc);
      if (s) return s;
    }
    return A().sessions.create(sc);
  }
  function enterScope(sc, gen) {
    ui.scope = sc;
    ui.gen = gen;
    ui.session = sessionFor(sc);
    for (const p of ui.els.panel.querySelectorAll('.ka-hist-page')) p.remove();
    renderAll();
  }
  // Polled. A change has to hold for two polls, so a cloud work that is still opening
  // (work_id already set, load not started yet) is not mistaken for saving the current one.
  function syncScope() {
    const br = Bm();
    if (!ui.mounted || br.selfLoading || !br.isReady()) { ui.pendingScope = null; return; }
    const gen = loadGen();
    if (gen !== ui.gen && gen === br.selfGen) ui.gen = gen;
    const sc = A().currentScope();
    const reloaded = gen !== ui.gen;
    if (sc.key === ui.scope.key && !reloaded) { ui.pendingScope = null; return; }
    const p = ui.pendingScope;
    if (!p || p.key !== sc.key || p.gen !== gen) { ui.pendingScope = { key: sc.key, gen }; return; }
    ui.pendingScope = null;
    if (ui.agent.running) {
      if (reloaded) { stopRun(); toast('已打开其他作品，当前任务已停止'); }
      return;
    }
    if (!reloaded && renamedWork(ui.scope, sc)) {
      if (ui.session.messages.length) { A().sessions.move(ui.session, sc); ui.scope = sc; return; }
    }
    enterScope(sc, gen);
  }

  const field = (label, input) => h('label', { class: 'ka-field' }, h('span', { class: 'ka-field-l' }, label), input);
  function pageShell(title, body, foot) {
    const page = h('div', { class: 'ka-page' },
      h('div', { class: 'ka-page-head' }, h('b', {}, title), h('button', { class: 'ka-icon-btn', html: ICONS.close, onclick: () => page.remove() })),
      body, foot || null);
    ui.els.panel.appendChild(page);
    return page;
  }

  function openModelEditor(model, onDone) {
    const presets = KA.llm.PRESETS;
    const isNew = !model;
    const p0 = presets[0];
    const m = Object.assign({ id: A().newModelId(), name: '', preset: p0.id, provider: p0.provider, baseUrl: p0.baseUrl, apiKey: '', model: p0.model, vision: p0.vision, context: p0.context || '' }, model || {});
    const f = {};
    f.name = h('input', { type: 'text', value: m.name });
    f.preset = h('select', {}, presets.map((p) => h('option', { value: p.id, selected: p.id === m.preset }, p.name)));
    f.provider = h('select', {}, h('option', { value: 'openai', selected: m.provider === 'openai' }, 'OpenAI 兼容'), h('option', { value: 'anthropic', selected: m.provider === 'anthropic' }, 'Anthropic'));
    f.baseUrl = h('input', { type: 'text', value: m.baseUrl || '' });
    // A real password field makes the browser offer the site's saved logins and try to save the key as one.
    f.apiKey = h('input', { type: 'text', class: 'ka-secret', value: m.apiKey || '', autocomplete: 'off', spellcheck: 'false', 'data-lpignore': 'true', 'data-form-type': 'other' });
    const keyToggle = h('button', { class: 'ka-icon-btn', type: 'button', html: ICONS.eye, title: '显示/隐藏', onclick: () => f.apiKey.classList.toggle('ka-secret') });
    f.model = h('input', { type: 'text', value: m.model || '' });
    f.context = h('input', { type: 'number', value: m.context || '', min: 1000, step: 1000 });
    f.vision = h('input', { type: 'checkbox', checked: !!m.vision });
    f.show = h('input', { type: 'checkbox', checked: !m.hideInPicker });
    f.preset.addEventListener('change', () => {
      const p = presets.find((x) => x.id === f.preset.value);
      f.provider.value = p.provider;
      f.baseUrl.value = p.baseUrl;
      f.model.value = p.model;
      f.vision.checked = p.vision;
      f.context.value = p.context || '';
    });
    const collect = () => ({
      id: m.id, name: f.name.value.trim() || f.model.value.trim(), preset: f.preset.value, provider: f.provider.value,
      baseUrl: f.baseUrl.value.trim(), apiKey: f.apiKey.value.trim(), model: f.model.value.trim(), context: f.context.value.trim(),
      vision: f.vision.checked,
      hideInPicker: !f.show.checked,
    });
    const testOut = h('span', { class: 'ka-hint' });
    const test = async () => {
      testOut.textContent = '测试中…';
      testOut.className = 'ka-hint';
      try {
        const r = await KA.llm.testConnection(Object.assign(A().resolveSettings(A().loadSettings()), collect()));
        testOut.textContent = '连接成功（' + r.ms + 'ms）：' + r.reply;
        testOut.className = 'ka-hint ka-ok';
      } catch (e) { testOut.textContent = '连接失败：' + e.message; testOut.className = 'ka-hint ka-bad'; }
    };
    const save = () => {
      const n = collect();
      if (!n.model) { toast('请填写模型 ID'); return; }
      const s = A().loadSettings();
      const i = s.models.findIndex((x) => x.id === n.id);
      if (i >= 0) s.models[i] = n; else s.models.push(n);
      if (!s.activeModel || isNew && s.models.length === 1) s.activeModel = n.id;
      A().saveSettings(s);
      page.remove();
      onDone && onDone();
      updateContext();
    };
    const body = h('div', { class: 'ka-page-body' },
      field('名称', f.name),
      field('服务商', f.preset),
      field('接口类型', f.provider),
      field('Base URL', f.baseUrl),
      field('API Key', h('div', { class: 'ka-row' }, f.apiKey, keyToggle)),
      field('模型 ID', f.model),
      field('上下文窗口（最大输入）', h('div', {}, f.context, h('div', { class: 'ka-hint' }, '该模型能接受的输入 token 上限，用于决定何时压缩上下文；留空按服务商默认'))),
      h('label', { class: 'ka-check' }, f.vision, ' 支持图片输入'),
      h('label', { class: 'ka-check' }, f.show, ' 在对话框的模型列表中显示'),
      h('div', { class: 'ka-row ka-row-gap' }, h('button', { class: 'ka-btn', type: 'button', onclick: test }, '测试连接'), testOut));
    const page = pageShell(isNew ? '添加模型' : '编辑模型', body,
      h('div', { class: 'ka-page-foot' }, h('button', { class: 'ka-btn', onclick: () => page.remove() }, '取消'), h('button', { class: 'ka-btn ka-btn-primary', onclick: save }, '保存')));
  }

  function openSettings() {
    const s = A().loadSettings();
    const f = {};
    const modelList = h('div', { class: 'ka-models' });
    const renderModels = () => {
      const cur = A().loadSettings();
      modelList.innerHTML = '';
      if (!cur.models.length) modelList.appendChild(h('div', { class: 'ka-empty' }, '还没有模型'));
      for (const m of cur.models) {
        modelList.appendChild(h('div', { class: 'ka-model-row' + (m.hideInPicker ? ' off' : '') },
          h('div', { class: 'ka-model-info', onclick: () => openModelEditor(m, renderModels) },
            h('div', { class: 'ka-model-n' }, m.name || m.model),
            h('div', { class: 'ka-model-m' }, m.model + (m.vision ? ' · 图片' : '') + (ctxFmt(m.context) ? ' · 上下文 ' + ctxFmt(m.context) : '') + (m.hideInPicker ? ' · 不在对话框显示' : ''))),
          h('button', { class: 'ka-icon-btn', title: m.hideInPicker ? '在对话框的模型列表中显示' : '在对话框的模型列表中隐藏', html: m.hideInPicker ? ICONS.eyeOff : ICONS.eye, onclick: () => {
            const c = A().loadSettings();
            const x = c.models.find((y) => y.id === m.id);
            if (!x) return;
            x.hideInPicker = !x.hideInPicker;
            A().saveSettings(c);
            renderModels();
          } }),
          h('button', { class: 'ka-icon-btn', title: '编辑', html: ICONS.edit, onclick: () => openModelEditor(m, renderModels) }),
          h('button', { class: 'ka-icon-btn', title: '删除', html: ICONS.trash, onclick: () => {
            if (!confirm('删除模型「' + (m.name || m.model) + '」？')) return;
            const c = A().loadSettings();
            c.models = c.models.filter((x) => x.id !== m.id);
            A().saveSettings(c);
            renderModels();
            updateContext();
          } })));
      }
    };
    renderModels();
    f.temperature = h('input', { type: 'text', value: s.temperature });
    f.maxTokens = h('input', { type: 'text', value: s.maxTokens });
    f.proxy = h('input', { type: 'text', value: s.proxy });
    f.approval = h('select', {}, [['auto', '全自动执行'], ['ask_destructive', '删除/替换前确认'], ['ask_all', '每次修改前确认']].map(([v, t]) => h('option', { value: v, selected: s.approval === v }, t)));
    f.busySend = h('select', {}, [['queue', '排队，等当前任务完成后发送'], ['interrupt', '打断当前任务，立即发送']].map(([v, t]) => h('option', { value: v, selected: s.busySend === v }, t)));
    f.maxSteps = h('input', { type: 'number', value: s.maxSteps, min: 1, max: 200 });
    f.contextBudget = h('input', { type: 'number', value: s.contextBudget || '', min: 1000, step: 1000 });
    f.compactMode = h('select', {}, [['smart', '智能压缩（由模型总结较早的对话）'], ['rule', '规则压缩（省略较早的工具输出和过程）']].map(([v, t]) => h('option', { value: v, selected: (s.compactMode || 'smart') === v }, t)));
    f.customInstructions = h('textarea', { rows: 3 }, s.customInstructions || '');
    f.autoSave = h('input', { type: 'checkbox', checked: s.autoSave !== false });
    const collect = () => ({
      autoSave: f.autoSave.checked,
      temperature: f.temperature.value.trim(), maxTokens: f.maxTokens.value.trim(), proxy: f.proxy.value.trim(), approval: f.approval.value, maxSteps: Number(f.maxSteps.value) || 60,
      contextBudget: f.contextBudget.value.trim(),
      customInstructions: f.customInstructions.value, busySend: f.busySend.value, compactMode: f.compactMode.value,
    });
    const save = () => {
      A().saveSettings(Object.assign(A().loadSettings(), collect()));
      updateContext();
      if (ui.agent.running) setBusy(true);
    };
    const page = pageShell('设置',
      h('div', { class: 'ka-page-body' },
        h('div', { class: 'ka-sec' }, '模型'),
        modelList,
        h('button', { class: 'ka-btn ka-add-model', type: 'button', onclick: () => openModelEditor(null, renderModels) }, '+ 添加模型'),
        h('div', { class: 'ka-sec' }, '执行'),
        field('执行确认', f.approval),
        field('运行中发送新消息', h('div', {}, f.busySend, h('div', { class: 'ka-hint' }, '按 Ctrl+Enter 发送时使用另一种方式'))),
        field('单轮最大步数', f.maxSteps),
        field('自动保存', h('div', {}, h('span', { class: 'ka-check' }, f.autoSave, ' AI 修改后自动保存作品'),
          h('div', { class: 'ka-hint' }, '保存到当前作品（更新云端作品、覆盖本地文件），不会另存为新作品；新作品需要先手动保存一次'))),
        field('自定义指令', f.customInstructions),
        h('div', { class: 'ka-sec' }, '高级'),
        field('温度', f.temperature),
        field('最大输出 tokens', f.maxTokens),
        field('上下文窗口（最大输入）', h('div', {}, f.contextBudget, h('div', { class: 'ka-hint' }, '模型能接受的输入 token 上限，对话超过它就开始压缩；单个模型可在「编辑模型」里单独设置（优先于这里）；留空按服务商默认'))),
        field('上下文压缩', h('div', {}, f.compactMode, h('div', { class: 'ka-hint' }, '对话过长时如何精简发给模型的上下文，对话记录本身不受影响'))),
        typeof window.require === 'function' ? field('HTTP 代理', f.proxy) : null),
      h('div', { class: 'ka-page-foot' }, h('button', { class: 'ka-btn', onclick: () => page.remove() }, '取消'), h('button', { class: 'ka-btn ka-btn-primary', onclick: () => { save(); page.remove(); toast('设置已保存'); } }, '保存')));
  }

  function openHistory() {
    const sc = ui.scope;
    const list = A().sessions.list(sc);
    const body = h('div', { class: 'ka-page-body' });
    if (!list.length) body.appendChild(h('div', { class: 'ka-empty' }, '这个作品还没有历史对话'));
    for (const it of list) {
      const row = h('div', { class: 'ka-hist' + (ui.session && it.id === ui.session.id ? ' active' : ''), onclick: () => {
        if (ui.agent.running) { toast('请先停止当前任务'); return; }
        const s = A().sessions.load(it.id, sc);
        if (s) { ui.session = s; renderAll(); page.remove(); }
      } },
      h('div', { class: 'ka-hist-t' }, it.title || '对话'),
      h('div', { class: 'ka-hist-m' }, (sc.project === 'new' && it.project ? it.project + ' · ' : '') + fmtTime(it.updated)),
      h('button', { class: 'ka-icon-btn ka-hist-del', html: ICONS.trash, title: '删除', onclick: (e) => { e.stopPropagation(); A().sessions.remove(it.id, sc); row.remove(); if (ui.session && ui.session.id === it.id) newSession(); } }));
      body.appendChild(row);
    }
    const where = sc.project === 'new' ? '未保存的作品' : sc.name || '未命名作品';
    const who = sc.loggedIn ? sc.nickname || '已登录' : '未登录';
    const page = h('div', { class: 'ka-page ka-hist-page' },
      h('div', { class: 'ka-page-head' },
        h('div', { class: 'ka-page-title' }, h('b', {}, '历史对话'), h('span', { class: 'ka-page-sub', title: where + ' · ' + who }, where + ' · ' + who)),
        h('button', { class: 'ka-icon-btn', html: ICONS.close, onclick: () => page.remove() })),
      body);
    ui.els.panel.appendChild(page);
  }

  // The editor header needs ~1060px; dock beside the editor when there is room, otherwise float under the header.
  const DOCK_MIN_EDITOR_WIDTH = 1060;
  const FREE_KEY = 'kitten_agent_free';
  const MIN_W = 340;
  const MIN_H = 320;
  const SNAP_PX = 12;
  function loadFree() {
    try { const f = JSON.parse(localStorage.getItem(FREE_KEY) || 'null'); return f && f.w > 0 && f.h > 0 ? f : null; } catch (e) { return null; }
  }
  function saveFree() {
    if (ui.free) localStorage.setItem(FREE_KEY, JSON.stringify(ui.free)); else localStorage.removeItem(FREE_KEY);
  }
  function clampFree(f) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const w = Math.round(Math.max(MIN_W, Math.min(f.w, W)));
    const hh = Math.round(Math.max(MIN_H, Math.min(f.h, H)));
    return { x: Math.round(Math.max(0, Math.min(f.x, W - w))), y: Math.round(Math.max(0, Math.min(f.y, H - hh))), w, h: hh };
  }
  function applyLayout() {
    const p = ui.els.panel;
    const free = ui.open && ui.free ? (ui.free = clampFree(ui.free)) : null;
    const dock = ui.open && !free && window.innerWidth - ui.width >= DOCK_MIN_EDITOR_WIDTH;
    const hdr = document.getElementById('kitten_header');
    if (free) {
      Object.assign(p.style, { left: free.x + 'px', top: free.y + 'px', width: free.w + 'px', height: free.h + 'px', right: 'auto', bottom: 'auto' });
    } else {
      Object.assign(p.style, { left: '', right: '', bottom: '', height: '', width: ui.width + 'px' });
      p.style.top = ui.open && !dock ? Math.round(hdr ? hdr.getBoundingClientRect().bottom : 46) + 'px' : '0px';
    }
    p.classList.toggle('open', ui.open);
    p.classList.toggle('free', !!free);
    p.classList.toggle('floating', ui.open && !dock);
    const bodyW = dock ? 'calc(100% - ' + ui.width + 'px)' : '';
    const changed = document.body.style.width !== bodyW;
    document.body.style.width = bodyW;
    document.documentElement.classList.toggle('ka-docked', dock);
    if (ui.els.toggle) ui.els.toggle.classList.toggle('active', ui.open);
    if (changed) {
      clearTimeout(ui._rz);
      ui._rz = setTimeout(() => { ui._selfResize = true; window.dispatchEvent(new Event('resize')); ui._selfResize = false; }, 30);
    }
  }
  function onWindowResize() { if (!ui._selfResize && ui.mounted) applyLayout(); }

  function trackMouse(e, onMove, onUp) {
    e.preventDefault();
    const p = ui.els.panel;
    const mv = (ev) => onMove(ev);
    const up = (ev) => {
      document.removeEventListener('mousemove', mv, true);
      document.removeEventListener('mouseup', up, true);
      p.classList.remove('resizing');
      onUp && onUp(ev);
    };
    document.addEventListener('mousemove', mv, true);
    document.addEventListener('mouseup', up, true);
  }
  function showSnap(on) {
    let s = ui.els.snap;
    if (on && !s) {
      s = ui.els.snap = h('div', { class: 'ka-snap' });
      document.body.appendChild(s);
    }
    if (!s) return;
    s.style.width = ui.width + 'px';
    s.classList.toggle('show', !!on);
  }
  function startDrag(e) {
    if (e.button !== 0 || e.target.closest('button, .ka-menu')) return;
    const p = ui.els.panel;
    const r = p.getBoundingClientRect();
    const sx = e.clientX;
    const sy = e.clientY;
    const before = ui.free ? Object.assign({}, ui.free) : ui.lastFree;
    const size = before || { w: r.width, h: Math.min(r.height, Math.round(window.innerHeight * 0.8)) };
    const grabX = (sx - r.left) * (size.w / r.width);
    let moved = false;
    trackMouse(e, (ev) => {
      if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 4) return;
      if (!moved) { moved = true; p.classList.add('resizing'); closeMenu(); }
      ui.free = { x: ev.clientX - grabX, y: r.top + ev.clientY - sy, w: size.w, h: size.h };
      applyLayout();
      showSnap(ev.clientX >= window.innerWidth - SNAP_PX);
    }, (ev) => {
      showSnap(false);
      if (!moved) return;
      if (ev.clientX >= window.innerWidth - SNAP_PX) { ui.lastFree = before || null; ui.free = null; }
      saveFree();
      applyLayout();
    });
  }
  function toggleDock() {
    if (ui.free) { ui.lastFree = ui.free; ui.free = null; } else {
      const H = window.innerHeight;
      ui.free = ui.lastFree || { x: window.innerWidth - ui.width - 40, y: 70, w: ui.width, h: Math.round(H * 0.8) };
    }
    saveFree();
    applyLayout();
  }
  function startResize(e, edge) {
    if (e.button !== 0) return;
    const p = ui.els.panel;
    const sx = e.clientX;
    const sy = e.clientY;
    p.classList.add('resizing');
    if (!ui.free) {
      const startW = ui.width;
      trackMouse(e, (ev) => { ui.width = Math.max(MIN_W, Math.min(760, startW + (sx - ev.clientX))); applyLayout(); },
        () => localStorage.setItem('kitten_agent_width', String(ui.width)));
      return;
    }
    const f0 = Object.assign({}, ui.free);
    trackMouse(e, (ev) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      const f = Object.assign({}, f0);
      if (edge.includes('l')) { const w = Math.max(MIN_W, f0.w - dx); f.x = f0.x + f0.w - w; f.w = w; }
      if (edge.includes('r')) f.w = Math.max(MIN_W, Math.min(f0.w + dx, window.innerWidth - f0.x));
      if (edge.includes('t')) { const hh = Math.max(MIN_H, f0.h - dy); f.y = Math.max(0, f0.y + f0.h - hh); f.h = f0.y + f0.h - f.y; }
      if (edge.includes('b')) f.h = Math.max(MIN_H, Math.min(f0.h + dy, window.innerHeight - f0.y));
      ui.free = f;
      applyLayout();
    }, () => saveFree());
  }
  function toggle(force) {
    ui.open = force != null ? !!force : !ui.open;
    localStorage.setItem('kitten_agent_open', ui.open ? '1' : '0');
    applyLayout();
    if (ui.open) { updateContext(); setTimeout(() => ui.els.input.focus(), 50); }
  }
  function autoGrow() {
    const t = ui.els.input;
    t.style.height = 'auto';
    t.style.height = Math.min(200, Math.max(40, t.scrollHeight)) + 'px';
  }

  function installHeaderButton() {
    if (document.getElementById('ka-toggle')) return;
    const save = document.getElementById('k4-save-btn');
    const wrap = save && save.closest('.k4-old-btn');
    const btn = h('div', { id: 'ka-toggle', class: 'ka-toggle', onclick: () => toggle() }, h('span', { html: ICONS.spark }), h('span', {}, 'AI 助手'));
    if (wrap && wrap.parentNode) {
      wrap.parentNode.insertBefore(btn, wrap);
    } else {
      btn.classList.add('ka-toggle-float');
      document.body.appendChild(btn);
    }
    ui.els.toggle = btn;
    btn.classList.toggle('active', ui.open);
  }

  function build() {
    const p = h('div', { id: 'ka-panel', class: 'ka-panel' });
    const resizers = ['l', 'r', 't', 'b', 'tl', 'tr', 'bl', 'br'].map((edge) =>
      h('div', { class: 'ka-rs ka-rs-' + edge + (edge === 'l' ? ' ka-resizer' : ''), onmousedown: (e) => startResize(e, edge) }));
    const header = h('div', { class: 'ka-header', onmousedown: startDrag, ondblclick: (e) => { if (!e.target.closest('button')) toggleDock(); } },
      h('div', { class: 'ka-title' }, 'AI 助手'),
      h('div', { class: 'ka-actions' },
        h('button', { class: 'ka-icon-btn', title: '新对话', html: ICONS.plus, onclick: newSession }),
        h('button', { class: 'ka-icon-btn', title: '历史对话', html: ICONS.history, onclick: openHistory }),
        h('button', { class: 'ka-icon-btn', title: '设置', html: ICONS.gear, onclick: openSettings }),
        h('button', { class: 'ka-icon-btn', title: '收起', html: ICONS.close, onclick: () => toggle(false) })));
    const todos = h('div', { class: 'ka-todos', style: 'display:none' });
    const welcome = h('div', { class: 'ka-welcome' });
    const list = h('div', { class: 'ka-list' });
    const body = h('div', { class: 'ka-body' }, welcome, list);
    const status = h('div', { class: 'ka-status', style: 'display:none' });
    const input = h('textarea', { class: 'ka-input', rows: 2, placeholder: '输入需求' });
    input.addEventListener('input', () => { autoGrow(); updateSendBtn(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(null, e.ctrlKey || e.metaKey); }
    });
    const sendBtn = h('button', { class: 'ka-send', title: '发送', html: ICONS.send, onclick: () => { if (ui.agent.running && !input.value.trim()) stopRun(); else send(); } });
    const queue = h('div', { class: 'ka-queue', style: 'display:none' });
    const modelBtn = pickButton('ka-pick-model', '模型', pickModel);
    const effortBtn = pickButton('ka-pick-effort', '推理强度', pickEffort, '推理');
    body.addEventListener('scroll', onBodyScroll, { passive: true });
    body.addEventListener('wheel', (e) => { if (e.deltaY < 0) { ui.stick = false; updateJump(); } }, { passive: true });
    const jump = h('button', { class: 'ka-jump', title: '回到底部', html: ICONS.down, onclick: () => { body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' }); ui.stick = true; updateJump(); } });
    const composer = h('div', { class: 'ka-composer' }, jump, status, queue,
      h('div', { class: 'ka-input-wrap', onclick: (e) => { if (e.target === e.currentTarget) input.focus(); } }, input,
        h('div', { class: 'ka-input-bar' }, modelBtn, effortBtn, h('span', { class: 'ka-input-gap' }), sendBtn)));
    p.append(...resizers, header, todos, body, composer);
    // Keep editor hotkeys (Delete, Ctrl+Z, space…) from reacting to typing in the panel.
    for (const ev of ['keydown', 'keyup', 'keypress']) p.addEventListener(ev, (e) => e.stopPropagation());
    p.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    p.addEventListener('contextmenu', (e) => { e.stopPropagation(); onContextMenu(e); });
    Object.assign(ui.els, { panel: p, header, todos, welcome, list, body, status, queue, input, send: sendBtn, modelBtn, effortBtn, jump });
    ui.stick = true;
    document.body.appendChild(p);
  }

  function mount() {
    if (ui.mounted) return;
    if (!document.getElementById('kitten-agent-style') && KA.cssHref) {
      document.head.appendChild(h('link', { id: 'kitten-agent-style', rel: 'stylesheet', href: KA.cssHref }));
    }
    ui.agent = new (A().Agent)();
    let lastSaveError = 0;
    A().sessions.onError = () => {
      if (Date.now() - lastSaveError < 30000) return;
      lastSaveError = Date.now();
      toast('对话记录暂时没能保存，任务会继续执行');
    };
    build();
    ui.scope = A().currentScope();
    ui.gen = loadGen();
    ui.session = sessionFor(ui.scope);
    renderAll();
    installHeaderButton();
    ui.timers.push(setInterval(() => { installHeaderButton(); if (ui.open) updateContext(); }, 1500));
    ui.timers.push(setInterval(syncScope, 1000));
    ui.open = localStorage.getItem('kitten_agent_open') === '1';
    ui.free = loadFree();
    ui.lastFree = null;
    ui.mounted = true;
    window.addEventListener('resize', onWindowResize);
    applyLayout();
    updateContext();
  }

  function destroy() {
    closeMenu();
    for (const t of ui.timers) clearInterval(t);
    ui.timers = [];
    if (ui.agent) ui.agent.stop();
    window.removeEventListener('resize', onWindowResize);
    if (ui.els.panel) ui.els.panel.remove();
    if (ui.els.snap) { ui.els.snap.remove(); ui.els.snap = null; }
    const t = document.getElementById('ka-toggle');
    if (t) t.remove();
    document.body.style.width = '';
    document.documentElement.classList.remove('ka-docked');
    ui.mounted = false;
    window.dispatchEvent(new Event('resize'));
  }

  KA.ui = { mount, destroy, toggle, send: (t) => send(t), refresh: () => updateContext(), render: () => renderAll(), state: ui };
})();
;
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
}
