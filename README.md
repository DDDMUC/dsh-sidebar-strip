# dsh-sidebar-strip · 收起态图标列

**0.0.1 正式版**：网页版 DSH 收起侧栏后会留一条 56px 的图标列；桌面版收起是 0，整个消失。这个插件把那条 56px 补回来，现在同时支持 **macOS 与 Windows 桌面版**。

它不画自己的列表——只把布局的第一条 grid 轨道改回 56px，让 DSH 自带的收起样式（内边距、隐藏文字、竖排 panel 图标）重新生效，于是桌面和网页看到的是同一条列。

## 支持范围

| 环境 | 收起态 | 说明 |
|---|---|---|
| 网页版（无 desktop 标记） | 原生 56px | 插件不介入 |
| macOS 桌面 `html[data-platform="darwin"]` | 56px | 保留上游 `0.0.1-alpha.3` 的原样式与测量逻辑：隐藏重复的 leading 控件、鲸鱼对齐展开态 brandMark |
| **Windows 桌面 `html[data-windows-titlebar]`** | **56px** | **40px 系统标题栏保留，标题栏下方显示鲸鱼 + 新会话 + 面板图标 + 底部账户入口的极简图标列** |

展开态与窄屏抽屉态不受影响。Windows 下右侧面板保持打开时收起左侧栏，右侧面板的轨道也会保留。

已验证基线：DeepSeek Harness Desktop `0.3.0-rc.2`（Windows 实测过程见仓库历史；发布环境为 Windows）。插件依赖该版本 `dsh-client-ui-layout` / `dsh-client-ui-sidebar` 的 DOM 与 CSS；DSH 升级后若这些结构变化，需要重新适配。

## Windows 上做了什么

Windows 原生收起方式与 macOS/网页不同：在 `data-windows-titlebar` 下，`AppFrame` 把收起宽度算成 0；DSH 的 Windows 规则还会把 toggle 和「新会话」固定到标题栏行（`position: fixed`），隐藏 `.panelList` / `.regionArea` / `.footArea`，且不渲染 `railMark`。所以只改 grid 轨道只会得到一条空列。

本插件在**仅 Windows 且处于收起静止态**（`[data-sidebar-collapsed]:not([data-sidebar-drawer])`）时：

- 用 `!important` 覆盖第一轨为 56px，并从 DSH 的内联网格模板读取剩余轨道（中心 + 右侧面板）。这项目前只在 Windows 分支启用；macOS 分支仍使用上游规则；
- 恢复侧栏根的 `8px 10px 6px` 内边距与 `.logoRow` 的 36px 高度。Windows 展开态的品牌在 40px 标题栏下比网页 rail 的默认位置高约 10px，所以整个列根从 8px 开始（不是网页 rail 的 18px），这样鲸鱼与展开态同线，新会话按钮紧跟其下，鲸鱼 → 新会话 → 面板图标保持统一的 48px 中心距；
- DSH 的 `sidebar` 插槽外面有一层 `display: contents` 的 `[data-slot="sidebar"]` 锚点：真正要加内边距的是从 toggle 往上找到的 `.root`（`logoRow` 的父节点），不是 `sidebarCol.firstElementChild`。测试夹具包含这层锚点，并断言 toggle / 新会话 / 面板 / 设置图标中心落在 56px 轨道正中（距左 28px）；
- 把 toggle / 新会话按钮从标题栏 `fixed` 拉回列内，恢复 36×36 的 rail 控件；
- 重新显示面板图标与设置/账户入口（图标内容仍由 DSH 按 `wide=false` 渲染）；收起态隐藏次要内容：工作区添加/搜索（`.regionArea`）和额外页脚动作（批量操作、插件命令、收起箭头等 `.footerActions`）不进入窄条，悬停鲸鱼展开全栏后仍可用；
- 因 Windows 下 DSH 不渲染 `railMark`，用 `::before` + CSS mask 画出同一枚 DSH 鲸鱼（继承 `currentColor`，不向 React 管理的按钮里插节点）；悬停时隐藏鲸鱼、显示 DSH 原生 `panelIcon`；
- 视觉收敛：右侧补一条细分隔线；面板图标静止用 secondary ink，悬停/当前面板恢复 primary ink；
- 鲸鱼相对列顶的位置：优先用展开态 `.brandMark` 的实测 top（Windows 约 17px），按平台分别存入 localStorage（`dsh-sidebar-strip:win-brand-top`），否则用默认 17px；用 inline `top !important` 覆盖首帧偏移；
- 标题栏左侧「应用 / 编辑」菜单保持展开态的位置（`--dsh-windows-menu-start: 48px`），不让标题栏按钮消失后菜单右跳到 84px；
- 与 `dsh-sidebar-rail@0.0.4` 的悬浮展开兼容：它在 Windows 上把浮层固定在 `top: 0`，会盖住 40px 标题栏和「应用 / 编辑」菜单。本插件在 `html[data-windows-titlebar][data-dsh-rail-hovered="on"]` 时把浮层 top 压到标题栏高度（40px），保持 `left/width/bottom/z-index` 不变；
- 收起期间只给当前 DOM 的 root / logoRow / panelList / regionArea / footArea / footerActions / newSession 加 `data-dsh-strip-*` 标注供 CSS 使用；`dispose` 时连同样式与 inline 位移一起清除。这些标注只在 Windows 分支添加。

macOS 的样式与测量逻辑保持上游 `0.0.1-alpha.3`（`d8bb305`）原样；新增样式全部限定在 `html[data-windows-titlebar]` 下。本次发布环境没有实体 Mac，macOS 回归由真实 Chromium 引擎的夹具覆盖。

未改动：DSH 安装目录、preload、标题栏拖拽区。

## 安装

```sh
npm i dsh-sidebar-strip@0.0.1
```

或在 DSH profile 中：

```sh
dsh plugin --profile desktop add dsh-sidebar-strip@0.0.1
```

## 测试

```sh
npm install
npm test
```

测试用 `playwright-core` 驱动本机无头 Chromium/Edge（可用 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 指定路径），在复刻 DSH `0.3.0-rc.2` `AppFrame` / `SidebarRoot` Windows 收起规则、slot 锚点以及 `dsh-sidebar-rail@0.0.4` 悬浮浮层的夹具上运行**真实** `src/client.js` 并量真实布局：56px 轨道、按钮/面板回流、鲸鱼 mask 与悬停切换、展开态实测对齐、右侧面板轨道保留、悬浮浮层不盖标题栏、极简模式与图标层次、macOS 回归、dispose 清理。夹具不是实际 DSH 窗口的截图。

## 鲸鱼的位置

收起态没有 `brandMark`，鲸鱼是 toggle 里的 railMark（Windows 上由本插件的 `::before` 绘制）。插件按展开态 `brandMark` 的实测 top（macOS 默认 61、Windows 默认 17）给 toggle 一个相对 `top` 偏移；macOS 只挪鲸鱼、不动整列，使用上游逻辑。Windows 则把整个列根的上内边距设为 8px，使鲸鱼、新会话、面板图标一起从同一水平线开始，并保持 48px 的中心距节奏。

收起时主内容左上角的 leading 控件（展开侧栏、新建会话）是 macOS 桌面版补的；窄条生效时隐藏整组，避免与侧栏自己那套重复。Windows 的这两个控件在标题栏内，由本插件移入图标列。

## 许可证

MIT（见 LICENSE）。鲸鱼路径取自 DSH 自身的 `FishLogo` 品牌图形，仅用于绘制 DSH 原生 railMark 在 Windows 上缺失的同一枚标记。上游版权归 DDDMUC。
