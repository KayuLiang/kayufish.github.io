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
