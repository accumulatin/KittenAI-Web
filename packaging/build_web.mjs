// Usage: node packaging/build_web.mjs [outDir]
// Builds the browser version for https://kitten4.codemao.cn: a Chrome/Edge extension and a userscript.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = 'accumulatin/KittenAI-Web';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
const web = path.join(root, 'web');
const outDir = path.resolve(process.argv[2] || path.join(root, 'dist'));
const read = (p) => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');

const loader = read(path.join(src, 'loader.js'));
const version = (loader.match(/KA\.version\s*=\s*'([^']+)'/) || [])[1];
const files = [...(loader.match(/const files\s*=\s*\[([^\]]*)\]/) || [])[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
if (!version || !files.length) throw new Error('loader.js 里找不到版本号或文件列表');

const parts = [path.join(web, 'store.js'), path.join(web, 'net.js'), ...files.map((f) => path.join(src, f)), path.join(web, 'boot.js')];
for (const p of parts) execFileSync(process.execPath, ['--check', p], { stdio: 'inherit' });
// The extension and the userscript may both be installed; only the first copy to run starts.
const bundle = `/* KittenAI 助手 网页版 v${version} */\nif (!(window.KittenAgent && window.KittenAgent.web)) {\nwindow.KittenAgent = window.KittenAgent || {};\nwindow.KittenAgent.version = '${version}';\nwindow.KittenAgent.web = true;\n` +
  parts.map((p) => read(p).trim()).join('\n;\n') + '\n}\n';
const css = read(path.join(src, 'agent.css'));

const ext = path.join(outDir, 'extension');
const userJs = path.join(outDir, 'kitten-agent.user.js');
const zipName = `KittenAI助手-网页版-v${version}`;
const zipPath = path.join(outDir, zipName + '.zip');
fs.rmSync(ext, { recursive: true, force: true });
fs.rmSync(zipPath, { force: true });
fs.mkdirSync(ext, { recursive: true });

const match = ['https://kitten4.codemao.cn/*'];
const manifest = {
  manifest_version: 3,
  name: 'KittenAI 助手（源码编辑器 4.0 网页版）',
  version,
  description: '在 kitten4.codemao.cn 网页版编辑器里使用 AI 助手：观察、修改、运行和验证作品。',
  homepage_url: `https://github.com/${REPO}`,
  minimum_chrome_version: '88',
  background: { service_worker: 'background.js' },
  host_permissions: ['https://*/*', 'http://127.0.0.1/*', 'http://localhost/*'],
  content_scripts: [
    { matches: match, js: ['relay.js'], run_at: 'document_start' },
    { matches: match, js: ['inject.js'], css: ['agent.css'], run_at: 'document_idle' },
  ],
  web_accessible_resources: [{ resources: ['kitten-agent.js'], matches: match }],
};
fs.writeFileSync(path.join(ext, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
// People load the downloaded repository folder itself, so the repository root is an extension too.
if (outDir === path.join(root, 'dist')) {
  const at = (f) => 'dist/extension/' + f;
  const rootManifest = Object.assign({}, manifest, {
    background: { service_worker: at(manifest.background.service_worker) },
    content_scripts: manifest.content_scripts.map((c) => Object.assign({}, c, { js: c.js.map(at), css: c.css && c.css.map(at) })),
    web_accessible_resources: manifest.web_accessible_resources.map((w) => Object.assign({}, w, { resources: w.resources.map(at) })),
  });
  fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify(rootManifest, null, 2) + '\n');
}
fs.writeFileSync(path.join(ext, 'kitten-agent.js'), bundle);
fs.writeFileSync(path.join(ext, 'agent.css'), css);
for (const f of ['relay.js', 'inject.js', 'background.js']) fs.copyFileSync(path.join(web, 'extension', f), path.join(ext, f));

const raw = `https://raw.githubusercontent.com/${REPO}/main/dist/kitten-agent.user.js`;
const header = [
  '// ==UserScript==',
  '// @name         KittenAI 助手（源码编辑器 4.0 网页版）',
  '// @namespace    kitten-agent',
  `// @version      ${version}`,
  '// @description  在 kitten4.codemao.cn 网页版编辑器里使用 AI 助手',
  `// @homepageURL  https://github.com/${REPO}`,
  `// @supportURL   https://github.com/${REPO}/issues`,
  `// @updateURL    ${raw}`,
  `// @downloadURL  ${raw}`,
  '// @license      MIT',
  ...match.map((m) => '// @match        ' + m),
  '// @run-at       document-idle',
  '// @grant        none',
  '// ==/UserScript==',
].join('\n');
const styleTag = `(function () {\n  if (document.getElementById('kitten-agent-style')) return;\n  const st = document.createElement('style');\n  st.id = 'kitten-agent-style';\n  st.textContent = ${JSON.stringify(css)};\n  document.head.appendChild(st);\n})();\n`;
fs.writeFileSync(userJs, header + '\n' + styleTag + bundle);

const readme = read(path.join(root, 'packaging', '网页版使用说明.txt')).replaceAll('{{VERSION}}', version).replaceAll('{{REPO}}', REPO);
const readmePath = path.join(outDir, '使用说明.txt');
fs.writeFileSync(readmePath, '\uFEFF' + readme.replace(/\r?\n/g, '\r\n'));

// Release archive: the same files under one top-level folder, for people who download from the Releases page.
const entries = [userJs, readmePath, ...fs.readdirSync(ext).map((f) => path.join(ext, f))];
const ps = `Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$out = '${outDir.replace(/'/g, "''")}'; $name = '${zipName}'
$zip = [IO.Compression.ZipFile]::Open('${zipPath.replace(/'/g, "''")}', 'Create')
try { foreach ($f in @(${entries.map((e) => `'${e.replace(/'/g, "''")}'`).join(',')})) { [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $f, $name + '/' + $f.Substring($out.Length + 1).Replace('\\', '/'), 'Optimal') } } finally { $zip.Dispose() }`;
execFileSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'inherit' });

const kb = (p) => Math.round(fs.statSync(p).size / 1024) + ' KB';
console.log('网页版 v' + version);
console.log('  扩展目录  ' + ext);
console.log('  油猴脚本  ' + userJs + '  ' + kb(userJs));
console.log('  压缩包    ' + zipPath + '  ' + kb(zipPath));
