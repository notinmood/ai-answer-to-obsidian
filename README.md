# AI Answer to Obsidian

将 AI 平台的回答一键保存为 Markdown 笔记到 Obsidian。

目前支持：
- [豆包](https://www.doubao.com)
- [Kimi](https://kimi.moonshot.cn)

## 功能

- 在 AI 回答的操作栏中自动添加「保存到 Obsidian」按钮
- 点击按钮将回答内容转换为 Markdown 格式并保存到 Obsidian 指定目录
- 自动以问题标题命名文件，避免覆盖
- 支持代码块、列表、链接等常见 Markdown 格式
- 支持多个 AI 平台（豆包、Kimi）

## 前置条件

- [Obsidian](https://obsidian.md) 已安装并运行
- [Local REST API](https://github.com/cjscalese/obsidian-local-rest-api) 插件已安装并启用
- [Tampermonkey](https://www.tampermonkey.net/) 浏览器扩展已安装

## 安装

1. 安装 Tampermonkey 浏览器扩展
2. 从 GitHub 下载最新版本的 `doubao-to-obsidian.user.js`
3. 在 Tampermonkey 中创建新脚本，将下载的 JS 文件内容粘贴进去
4. 修改脚本中的 `CONFIG.apiKey` 为你自己的 API Key（见下方配置说明）
5. 保存脚本

## 配置 Local REST API

### 1. 安装插件

在 Obsidian 中：设置 → 第三方插件 → 浏览 → 搜索 **Local REST API** → 安装并启用。

### 2. 获取 API Key

1. 打开 Obsidian 设置 → 第三方插件 → Local REST API
2. 找到 **API Key** 字段，点击复制
3. 如果没有显示 API Key，点击「Regenerate」生成一个

### 3. 配置脚本

编辑 Tampermonkey 脚本，修改 `CONFIG` 对象中的以下字段：

```javascript
const CONFIG = {
    apiKey: '你的API Key',          // 粘贴从 Local REST API 插件复制的 Key
    apiBaseUrl: 'http://127.0.0.1:27123',  // 默认端口，如插件设置中修改了端口需同步修改
    savePath: 'Inbox/ai-answers',    // Obsidian 库中的保存路径
    // ...
};
```

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| `apiKey` | Local REST API 的认证 Key | 无（必须配置） |
| `apiBaseUrl` | Local REST API 的地址和端口 | `http://127.0.0.1:27123` |
| `savePath` | 笔记在 Obsidian 库中的保存目录 | `Inbox/ai-answers` |

### 4. 验证连接

1. 确保 Obsidian 正在运行且 Local REST API 插件已启用
2. 打开豆包或 Kimi 页面，发送一个问题
3. 点击回答下方的「保存到 Obsidian」按钮
4. 按钮变为「已保存」表示连接成功

## 使用

1. 打开 [豆包](https://www.doubao.com) 或 [Kimi](https://kimi.moonshot.cn) 并提问
2. 每条回答的操作栏中会出现「保存到 Obsidian」按钮
3. 点击按钮即可将回答保存为 Markdown 笔记

按钮状态说明：
- **保存到 Obsidian** — 就绪，可以点击
- **保存中...** — 正在保存
- **已保存** — 保存成功（2秒后恢复）
- **保存失败** — 保存失败，鼠标悬停查看原因（3秒后恢复）

## 架构说明

项目采用适配器模式：

```
src/
├── adapters/          # 站点适配器
│   ├── doubao.js      # 豆包特定逻辑
│   └── kimi.js        # Kimi 特定逻辑
└── core/              # 核心模块
    ├── config.js      # 配置管理
    ├── converter.js   # HTML 转 Markdown
    ├── extractor.js   # 内容提取
    ├── filename.js    # 文件命名
    ├── main.js        # 主入口
    ├── saver.js       # Obsidian API 保存
    └── ui.js          # UI 交互
```

新增支持的 AI 平台只需在 `adapters/` 目录下创建新的适配器文件。

## 故障排除

| 问题 | 解决方案 |
|------|----------|
| 点击无反应 | 检查 Tampermonkey 是否启用，脚本是否匹配对应网站 |
| 保存失败：无法连接 | 确保 Obsidian 正在运行，Local REST API 插件已启用 |
| 保存失败：API Key无效 | 重新从 Local REST API 插件设置中复制 Key 并更新脚本 |
| 内容不完整 | 对应网站 DOM 结构可能更新，需要调整对应适配器中的选择器 |

## 开发

```bash
# 安装依赖
npm install

# 运行测试
npm test

# 构建
npm run build
```

## License

MIT
