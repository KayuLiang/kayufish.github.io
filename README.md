# KayuFish / kayufish.link

卡鱼（Kayu）的个人主页、项目档案与 Blog。首版使用 Astro、Markdown / MDX、Astro Content Collections、原生 CSS 和少量原生 JavaScript，静态部署到 GitHub Pages。

## 本地开发

```bash
npm install
npm run dev
```

检查与构建：

```bash
npm run build
npm run qa:visual
```

### 布局调整模式（仅本地开发）

启动开发服务器后打开：

```text
http://localhost:4321/?layout=edit#about-kayu
```

开发模式下也可以点击网站左上角的“排版”按钮进入。进入后左侧是图层树与新建工具，右侧是所选图层的具体属性，网站会按中间可用区域自动等比缩小，不会被工具面板遮挡。可以直接选择或拖动画面图层，双击图层名称进行重命名，调整 X / Y / Z、旋转、水平或垂直翻转、W × H 像素尺寸、宽高比例联锁与缩放锚点；多选后可组合并整体缩放/旋转/翻转，也可执行六向对齐、水平或垂直等距分布。拖动时默认吸附其他对象的边缘与中心并显示参考线，Alt 可临时关闭吸附。图层支持复制、粘贴和快速副本，对应快捷键为 Ctrl / ⌘ + C、V、D。也可以新建文字、正方形/长方形/三角形、本地图片图层，设置字体、字号、字重与颜色。

编辑工具可显示像素标尺，并从上方或左侧标尺拖出可移动的手动参考线；参考线会进入撤销/重做、自动保存和 JSON 文档，也可通过按钮快速新增或清空。当前静态画布可以直接导出 PNG，选中的单层、多层或组合可以复制为 CSS。进入布局调整模式后，原网页的链接、按钮、表单、滚轮场景切换、触摸滑动、键盘导航、媒体播放和 CSS 动画会被冻结，只保留排版工作台本身的编辑交互。

“合成与特效”支持混合模式、不透明度、模糊、半色调、饱和度、亮度、对比度、灰度、反相、褐色、色相旋转、双色调方案、0–100% 连续色调分离、噪点、扫描线、边缘处理与波浪扭曲、描边、硬阴影，以及“0–360° 角度 + 0–100% 强度”的连续渐隐蒙版；强度为 0% 时蒙版关闭。带 `%`、`px` 或角度单位的参数既可以拖动滑杆，也可以双击当前数值后直接输入；输入会自动限制在合法范围并按该参数步进吸附。所有效果均为实时、非破坏性处理，并进入撤销/重做、自动保存与 JSON 导入导出。“特效工作流”可以将当前效果保存为跨图层预设，复制/粘贴整套效果，用一次性格式刷点选目标图层，或一键清除当前图层的全部效果；这些操作不会改动图层的位置、尺寸、层级、内容和素材。锁定、隐藏、删除自建图层、替换图片与 8px 吸附同样可用。修改按桌面、平板、手机断点分别保存在当前浏览器；本地图片保存在浏览器 IndexedDB 中，不会写入仓库。该工作台只在 `npm run dev` 中提供，生产构建不显示。

## 内容目录

- `src/content/blog/`：Blog 文章，可放 `.md` 或 `.mdx`
- `src/content/projects/`：项目概述
- `src/content/archives/`：项目内可分享的世界观档案
- `public/images/`：文章封面、项目海报、档案图与角色图

### 从 Notion 导入文章

1. 在 Notion 将页面导出为 Markdown。
2. 将正文 `.md` 放入 `src/content/blog/`，图片放入 `public/images/`。
3. 把 Markdown 中的图片路径改为 `/images/文件名`。
4. 在文件顶部加入以下 frontmatter：

```yaml
---
title: "文章标题"
description: "不超过四行的摘要"
pubDate: 2026-08-04
categories: [创作存档, 开发日志]
tags: [标签一, 标签二]
cover: /images/cover.svg
coverAlt: 封面图的内容描述
---
```

`categories` 允许同时选择：`创作存档`、`开发日志`、`卡鱼的碎碎念`。

## 部署

`.github/workflows/deploy.yml` 已配置 GitHub Pages，`public/CNAME` 已写入 `kayufish.link`。仓库 Pages 来源需在 GitHub 设置中选择 **GitHub Actions**，并在域名服务商处完成 DNS 配置。

## 素材说明

`public/images/kayu-character.png` 是用户提供的卡鱼角色原始立绘。网站 UI、SVG 海报和几何图形均为本项目原创实现，不包含鹰角网络的 Logo、角色图或生产资源。
