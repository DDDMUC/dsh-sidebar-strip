# dsh-sidebar-strip · 收起态图标列

网页版的 DSH 收起侧栏后会留一条 56px 的图标列；桌面版（Electron / macOS）收起是 0，整个消失。

这个插件把那条 56px 补回来。它不画任何自己的东西——只把布局的第一条 grid 轨道改回 56px，
DSH 自带的收起样式（内边距、隐藏文字、把 panel 列表竖起来）随即生效，于是桌面和网页看到的是同一条列。

只影响 `html[data-platform="darwin"]` 且侧栏处于收起态、且不是抽屉模式的情况。

## 安装

```sh
npm i dsh-sidebar-strip
```
## 鲸鱼的位置

收起态没有 brandMark，鲸鱼是侧栏 toggle 里的 railMark。插件按展开态 brandMark 的实测 top（默认 61）给 toggle 一个 `translateY`，只挪鲸鱼、不动整列 —— 新会话等其余元素保持 DSH 原生的收起态位置。

收起时主内容左上角的 leading 控件（展开侧栏、新建会话）是桌面版补的；窄条生效时隐藏整组，避免与侧栏自己那套重复。