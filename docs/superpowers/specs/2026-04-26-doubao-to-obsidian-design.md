# Doubao to Obsidian - 设计规格

## 概述
Tampermonkey脚本，在豆包回答后添加保存按钮，将回答保存到Obsidian。

## 技术方案
**方案A：纯Tampermonkey脚本**

## 功能设计

### 1. 按钮注入
- 使用MutationObserver监听`.message-action-bar-raqbg0`元素
- 检查是否已添加按钮（避免重复）
- 按钮样式模仿豆包原生按钮（小尺寸、透明背景、hover效果）
- 按钮文字：「保存到Obsidian」

### 2. 内容提取
- 点击按钮时，向上查找最近的回答容器
- 提取回答内容的HTML
- 使用Turndown.js转换为Markdown
- 清理多余空行和格式

### 3. Obsidian保存
- 使用Local REST API插件
- API地址：<http://127.0.0.1:27123>
- 需要API Key认证（Header: `Authorization: Bearer {key}`）
- 调用 `PUT /vault/{path}` 创建笔记
- 保存路径：`Inbox/doubao/{问题标题}.md`
- 问题标题从页面提取（豆包的问题输入框或历史记录）

### 4. 用户反馈
- 按钮状态变化：
  - 初始：「保存到Obsidian」
  - 点击后：「保存中...」
  - 成功：「已保存」（2秒后恢复）
  - 失败：「保存失败」（tooltip显示错误）

### 5. 配置
- API Key存储在Tampermonkey脚本顶部（用户需自行配置）
- 保存路径前缀可配置（默认：`Inbox/doubao/`）

## 技术依赖
- Turndown.js（CDN引入）：HTML转Markdown
- Local REST API插件：Obsidian端API服务

## 边界条件
- 豆包页面结构变化可能导致选择器失效
- Obsidian未启动或API未启用时显示错误
- 文件名非法字符处理（替换`/\?*:|"<>'`为`-`）
