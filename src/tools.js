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
