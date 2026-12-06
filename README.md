# KittenAI 助手 · 网页版

在 [源码编辑器 4.0 网页版](https://kitten4.codemao.cn)（编程猫 Kitten4）里使用的 AI 编程助手。用中文说出想做什么，它会直接在你的作品里拼积木、建角色、运行测试，做完还能一键撤销。

## 能做什么

- **写积木脚本**：查积木、拼脚本，自动检查连接和引用错误
- **做素材**：新建角色、造型、背景、场景、变量、列表、声音
- **自己测试**：运行作品、模拟点击和按键，对照验收标准反思修正
- **随时撤销**：每轮修改前自动存档，可一键回滚
- **自动保存**：改完自动保存到当前云端作品（可在设置里关闭）
- **聊天记录**：按账号和作品分开保存在浏览器里，刷新、关闭页面后都还在

## 安装

两种方式任选一种。**推荐用浏览器扩展**，所有模型服务都能用；油猴脚本安装更快，但部分模型服务会被浏览器拦截（见下文）。

### 方式一：浏览器扩展（Chrome / Edge）

支持内核版本 88 及以上的 Chrome、Edge，以及 360、QQ 等国产浏览器的极速模式。如果提示「requires Google Chrome version … or greater」，说明浏览器内核太旧：先升级浏览器，或改用下面的油猴脚本。

1. 下载本仓库：点 [这里](https://github.com/accumulatin/KittenAI-Web/archive/refs/heads/main.zip)（或页面上的 **Code → Download ZIP**），解压到一个固定的位置。之后不要删除或移动这个文件夹。
2. 在地址栏打开 `chrome://extensions`（Edge 打开 `edge://extensions`），打开 **开发者模式**（Chrome 在右上角，Edge 在左侧栏）。
3. 点 **加载已解压的扩展程序**，选择解压出来的 `KittenAI-Web-main` 文件夹，也就是里面能直接看到 `manifest.json` 的那一层。
   - Windows 的「全部解压缩」常会套两层同名文件夹（`KittenAI-Web-main\KittenAI-Web-main`），这时要选里面那一层。
   - 如果提示「清单文件缺失或不可读取」，说明选错了层级，换成含有 `manifest.json` 的文件夹再试。
4. 打开或刷新 `https://kitten4.codemao.cn/#作品id`，右上角出现「AI 助手」按钮就装好了。

**更新**：重新下载解压，覆盖旧文件夹，在扩展页面点该扩展的 **重新加载**，再刷新编辑器页面。

### 方式二：油猴脚本（Tampermonkey / Violentmonkey）

1. 先在浏览器里安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)。
   - Chrome / Edge 用 Tampermonkey 时，还需要在扩展详情里打开 **允许用户脚本**（或在扩展页面打开开发者模式），否则脚本不会运行。
2. 点击安装：[kitten-agent.user.js](https://raw.githubusercontent.com/accumulatin/KittenAI-Web/main/dist/kitten-agent.user.js)，在弹出的页面里点 **安装**。
3. 刷新 `https://kitten4.codemao.cn` 页面。

脚本管理器会按版本号自动检查更新。

> 油猴脚本只能使用允许网页直接访问的模型服务：DeepSeek、OpenAI、Anthropic、通义千问、硅基流动、OpenRouter、Gemini 等。火山方舟（豆包）、本地 Ollama 等会被浏览器拦截，请改用浏览器扩展。

## 第一次使用

1. 打开 `https://kitten4.codemao.cn/#作品id`，登录编程猫账号。
2. 点右上角「AI 助手」，在设置里 **添加模型**：选择服务商、填入你自己的 API Key，点「测试连接」。
3. 在输入框里说出需求，例如：「给角色加上跳一跳：点击屏幕时向上跳起再落回原位，在空中时不能再次起跳。」

支持 DeepSeek、通义千问、Kimi、智谱 GLM、豆包、OpenAI、Claude、Gemini、OpenRouter、本地 Ollama 等（OpenAI 兼容接口均可）。

## 注意事项

- 每个模型可以在「设置 → 编辑模型」里设置**上下文窗口（最大输入）**：模型能接受的输入 token 上限，对话超过它助手会自动压缩较早的上下文；留空按服务商默认（本地 Ollama 默认 24k，其它默认 64k）。设置页「高级」里还有一个对所有模型生效的默认值，单个模型单独设置时以模型为准。
- 作品内容会发送给你选择的模型服务，调用费用由该服务收取。
- API Key、设置和聊天记录只保存在当前浏览器里（kitten4.codemao.cn 的网站数据），不会上传到本项目的任何服务器。清除该网站的浏览数据会一并删除它们。
- 自动保存只更新云端作品，需要先登录；还没保存过的新作品要先手动保存一次。
- 页面在后台标签页时浏览器会降低速度，长任务建议让编辑器标签页保持在前台。
- 扩展申请了访问所有 HTTPS 网站的权限，用于替网页转发你配置的模型接口请求（网页本身不允许跨域访问的那些）。

## 从源码构建

需要 Node.js 18 及以上：

```bash
npm test          # 运行单元测试
npm run build     # 生成 dist/extension、dist/kitten-agent.user.js 和发布用的 zip
```

目录说明：`src/` 是助手本体（编辑器桥接、模型调用、工具、界面），`web/` 是网页版专用的存储、网络和启动代码，`packaging/build_web.mjs` 把它们打包成扩展和油猴脚本。

## 许可证

[MIT](LICENSE)。本项目与编程猫官方无关。
