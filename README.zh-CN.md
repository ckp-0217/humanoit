# Humanoit 简体中文版（最小侵入式本地化）

本仓库基于 [azakhary/humanoit](https://github.com/azakhary/humanoit) Fork，提供**最小侵入式简体中文界面本地化**与实时中/英文切换能力。

## 架构特点（最小侵入）

- **上游文件仅改动 1 行**：仅在 `src/start.js` 首行引入 `import './i18n/index.js'`，其余所有上游 UI、着色器、解算器与构建配置文件均保持原样，最大化降低同步 `upstream/main` 时的合并冲突风险。
- **独立隔离目录**：全部本地化引擎、动态匹配规则、样式与分模块词典位于 `src/i18n/`：
  - `src/i18n/index.js` — 入口初始化
  - `src/i18n/engine.js` — 运行时 DOM 本地化引擎、逻辑保护与双语搜索增强
  - `src/i18n/patterns.js` — 动态插值与复合文案翻译规则
  - `src/i18n/i18n.css` — 中文字体回退、语言切换控件样式与零抖动视觉覆盖层
  - `src/i18n/locales/zh-CN/` — 按功能域拆分的简体中文词典（通用、身体、面部、眼睛、头发、手足、外观、服装、动作）
- **实时中/英文切换**：
  - 默认以简体中文显示，可通过顶部栏语言按钮、欢迎页左下角按钮或 **设置 → 编辑器 → 界面语言** 随时在「简体中文 / English」之间无刷新切换。
  - 也支持通过 URL 参数强制指定语言：`?lang=zh-CN` 或 `?lang=en`。
- **双语检索**：控制项筛选框与设置搜索框同时支持中文与英文关键词搜索。
- **零逻辑破坏**：对依赖 `textContent` / `aria-label` 进行状态比对或高频 60fps 刷新的 DOM 节点做了保护，避免触发状态错乱或不必要的重绘。

## 本地运行

需要 **Node.js 22.12+**（或兼容版本）：

```sh
npm ci
npm run dev
```

打开 `http://127.0.0.1:5848/editor` 即可使用（首次运行需按界面提示连接 Humanoit Companion 并下载角色数据包）。

## 同步上游更新

由于仅修改了 `src/start.js` 中的 1 行导入，合并上游更新非常轻松：

```sh
git fetch upstream
git merge upstream/main
```

如有新增英文界面文案，只需在 `src/i18n/locales/zh-CN/` 对应领域词典中补充条目即可。
