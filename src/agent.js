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
