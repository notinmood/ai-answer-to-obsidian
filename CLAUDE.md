# 项目：Doubao to Obsidian

油猴脚本，将豆包 AI 回答一键保存为 Markdown 到 Obsidian。

## 技术栈

- Tampermonkey 用户脚本
- 自包含 HTML→Markdown 转换（不依赖 Turndown，脚本自带转换函数）
- Obsidian Local REST API 插件

## 关键文件

- `doubao-to-obsidian.user.js` — 唯一的脚本文件，包含所有逻辑

## 架构要点

- 使用 MutationObserver 监听豆包页面 DOM 变化，动态注入保存按钮
- `findAnswerContainer` 通过向上遍历 + 向下搜索的策略定位回答内容，不依赖固定 DOM 层级
- 操作栏 class 名带哈希后缀（如 `message-action-bar-raqbg0`），可能随豆包版本变化
- API Key 存储在 GM_setValue 中，首次使用时可通过脚本 CONFIG 或 prompt 设置

## 编码规范

- 单文件油猴脚本，所有代码在 IIFE 内
- 配置集中在顶部 CONFIG 对象
- 中文注释和 UI 文案
