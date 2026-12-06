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
