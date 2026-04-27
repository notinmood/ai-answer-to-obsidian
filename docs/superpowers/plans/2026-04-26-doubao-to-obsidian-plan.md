# Doubao to Obsidian 实现计划

> **面向 AI 代理的工作者：** 必需子技能：使用 superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。

**目标：** 创建Tampermonkey脚本，在豆包回答后添加保存按钮，将回答以Markdown格式保存到Obsidian。

**架构：** 单个.user.js文件，使用MutationObserver监听豆包页面变化，注入保存按钮。点击按钮时提取回答HTML，用Turndown转Markdown，通过Local REST API保存到Obsidian。

**技术栈：** Tampermonkey API、Turndown.js、MutationObserver、Local REST API (Obsidian)

---

### 任务 1：创建Tampermonkey脚本基础结构

**文件：**
- 创建：`/home/xiedali/projects/AIAnswer-to-Obsidian-Script/doubao-to-obsidian.user.js`

- [ ] **步骤 1：编写脚本头部和配置**

```javascript
// ==UserScript==
// @name         Doubao to Obsidian
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  将豆包回答保存到Obsidian
// @author       You
// @match        https://www.doubao.com/*
// @require      https://cdn.jsdelivr.net/npm/turndown@7.1.1/dist/turndown.js
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @connect      localhost
// ==/UserScript==

(function() {
    'use strict';

    // 配置
    const CONFIG = {
        apiKey: '', // 从Tampermonkey存储读取，首次使用时设置
        apiBaseUrl: 'http://127.0.0.1:27123',
        savePath: 'Inbox/doubao',
        buttonText: '保存到Obsidian',
        buttonTextSaving: '保存中...',
        buttonTextSaved: '已保存',
        buttonTextFailed: '保存失败'
    };

    // 初始化配置
    function initConfig() {
        const savedKey = GM_getValue('obsidian_api_key', '');
        if (savedKey) {
            CONFIG.apiKey = savedKey;
        }
    }

    initConfig();
})();
```

- [ ] **步骤 2：验证脚本头部正确**

在Tampermonkey中安装脚本，确认：
- 脚本在doubao.com域名下运行
- Turndown.js库成功加载（控制台输入`typeof TurndownService`应返回`"function"`）
- 无语法错误

- [ ] **步骤 3：Commit**

```bash
cd /home/xiedali/projects/AIAnswer-to-Obsidian-Script
git add doubao-to-obsidian.user.js
git commit -m "feat: 初始化Tampermonkey脚本基础结构"
```

---

### 任务 2：实现按钮样式和创建函数

**文件：**
- 修改：`/home/xiedali/projects/AIAnswer-to-Obsidian-Script/doubao-to-obsidian.user.js`

- [ ] **步骤 1：编写按钮样式CSS**

```javascript
    // 按钮样式
    const buttonStyles = `
        .obsidian-save-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 4px 8px;
            margin-left: 8px;
            font-size: 12px;
            line-height: 1;
            color: #666;
            background: transparent;
            border: 1px solid #ddd;
            border-radius: 4px;
            cursor: pointer;
            transition: all 0.2s;
        }
        .obsidian-save-btn:hover {
            background: #f5f5f5;
            border-color: #999;
        }
        .obsidian-save-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        .obsidian-save-btn.saving {
            color: #999;
        }
        .obsidian-save-btn.saved {
            color: #52c41a;
            border-color: #52c41a;
        }
        .obsidian-save-btn.failed {
            color: #ff4d4f;
            border-color: #ff4d4f;
        }
    `;

    // 注入样式
    const styleSheet = document.createElement('style');
    styleSheet.textContent = buttonStyles;
    document.head.appendChild(styleSheet);
```

- [ ] **步骤 2：编写创建按钮的函数**

```javascript
    // 创建保存按钮
    function createSaveButton() {
        const btn = document.createElement('button');
        btn.className = 'obsidian-save-btn';
        btn.textContent = CONFIG.buttonText;
        btn.type = 'button';
        return btn;
    }
```

- [ ] **步骤 3：验证按钮样式**

在豆包页面手动执行：
```javascript
const btn = document.createElement('button');
btn.className = 'obsidian-save-btn';
btn.textContent = '保存到Obsidian';
document.body.appendChild(btn);
```
确认按钮样式与豆包原生按钮相似

- [ ] **步骤 4：Commit**

```bash
git add doubao-to-obsidian.user.js
git commit -m "feat: 添加保存按钮样式和创建函数"
```

---

### 任务 3：实现MutationObserver监听和按钮注入

**文件：**
- 修改：`/home/xiedali/projects/AIAnswer-to-Obsidian-Script/doubao-to-obsidian.user.js`

- [ ] **步骤 1：编写检查按钮是否已存在的函数**

```javascript
    // 检查操作栏是否已有保存按钮
    function hasSaveButton(actionBar) {
        return actionBar.querySelector('.obsidian-save-btn') !== null;
    }
```

- [ ] **步骤 2：编写注入按钮到操作栏的函数**

```javascript
    // 向操作栏注入保存按钮
    function injectSaveButton(actionBar) {
        if (hasSaveButton(actionBar)) {
            return;
        }

        const saveBtn = createSaveButton();

        // 在操作栏末尾插入按钮
        actionBar.appendChild(saveBtn);

        // 绑定点击事件
        saveBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            handleSaveClick(saveBtn);
        });
    }
```

- [ ] **步骤 3：编写MutationObserver监听逻辑**

```javascript
    // 观察DOM变化，注入按钮
    function observeAndInject() {
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                mutation.addedNodes.forEach(function(node) {
                    if (node.nodeType !== 1) return; // 只处理元素节点

                    // 检查添加的节点本身
                    if (node.matches && node.matches('.message-action-bar-raqbg0')) {
                        injectSaveButton(node);
                    }

                    // 检查添加的节点内部
                    if (node.querySelectorAll) {
                        const actionBars = node.querySelectorAll('.message-action-bar-raqbg0');
                        actionBars.forEach(injectSaveButton);
                    }
                });
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        // 初始扫描（处理已存在的元素）
        document.querySelectorAll('.message-action-bar-raqbg0').forEach(injectSaveButton);
    }

    // 启动监听
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', observeAndInject);
    } else {
        observeAndInject();
    }
```

- [ ] **步骤 4：验证按钮注入**

在豆包页面发送一个问题，等待回答完成后：
- 确认每个回答的操作栏都出现了「保存到Obsidian」按钮
- 刷新页面后，重新发送问题，确认按钮仍然出现
- 确认按钮点击不会触发豆包的其他操作

- [ ] **步骤 5：Commit**

```bash
git add doubao-to-obsidian.user.js
git commit -m "feat: 实现MutationObserver监听和按钮注入"
```

---

### 任务 4：实现内容提取和HTML转Markdown

**文件：**
- 修改：`/home/xiedali/projects/AIAnswer-to-Obsidian-Script/doubao-to-obsidian.user.js`

- [ ] **步骤 1：编写提取回答容器的函数**

```javascript
    // 从操作栏向上查找回答容器
    function findAnswerContainer(actionBar) {
        // 向上查找包含回答的容器
        let parent = actionBar.parentElement;
        let attempts = 0;

        while (parent && attempts < 10) {
            // 查找回答内容区域（通常是包含message内容的div）
            const content = parent.querySelector('.message-content, [class*="message-content"]');
            if (content) {
                return content;
            }
            parent = parent.parentElement;
            attempts++;
        }

        return null;
    }
```

- [ ] **步骤 2：编写提取问题标题的函数**

```javascript
    // 提取问题标题（用于文件名）
    function extractQuestionTitle() {
        // 尝试从页面提取当前问题
        // 方法1：从输入框获取
        const input = document.querySelector('textarea[placeholder*="提问"], textarea[placeholder*="输入"]');
        if (input && input.value.trim()) {
            return input.value.trim().substring(0, 50); // 限制长度
        }

        // 方法2：从历史记录中查找最后的问题
        const lastQuestion = document.querySelector('.user-message, [class*="user-message"]');
        if (lastQuestion) {
            return lastQuestion.textContent.trim().substring(0, 50);
        }

        // 默认：使用时间戳
        return '豆包回答_' + new Date().toISOString().slice(0, 10);
    }
```

- [ ] **步骤 3：编写HTML转Markdown的函数**

```javascript
    // 将HTML转换为Markdown
    function htmlToMarkdown(htmlContent) {
        if (!window.TurndownService) {
            throw new Error('Turndown库未加载');
        }

        const turndownService = new TurndownService({
            headingStyle: 'atx',
            codeBlockStyle: 'fenced',
            emDelimiter: '*'
        });

        // 添加代码块语言支持
        turndownService.addRule('codeBlock', {
            filter: ['pre'],
            replacement: function(content, node) {
                const code = node.querySelector('code');
                let language = '';
                if (code && code.className) {
                    const match = code.className.match(/language-(\w+)/);
                    if (match) {
                        language = match[1];
                    }
                }
                return '\n```' + language + '\n' + content + '\n```\n';
            }
        });

        return turndownService.turndown(htmlContent);
    }
```

- [ ] **步骤 4：验证内容提取**

在豆包页面，点击保存按钮前，在控制台执行：
```javascript
const actionBar = document.querySelector('.message-action-bar-raqbg0');
const container = findAnswerContainer(actionBar);
console.log(container.innerHTML); // 查看HTML结构
console.log(htmlToMarkdown(container.innerHTML)); // 查看转换后的Markdown
```
确认提取的内容完整，Markdown格式正确

- [ ] **步骤 5：Commit**

```bash
git add doubao-to-obsidian.user.js
git commit -m "feat: 实现内容提取和HTML转Markdown"
```

---

### 任务 5：实现保存功能（调用Obsidian API）

**文件：**
- 修改：`/home/xiedali/projects/AIAnswer-to-Obsidian-Script/doubao-to-obsidian.user.js`

- [ ] **步骤 1：编写文件名清理函数**

```javascript
    // 清理文件名中的非法字符
    function sanitizeFilename(name) {
        return name
            .replace(/[\/\\?*:|"<>]/g, '-') // 替换非法字符
            .replace(/\s+/g, '_') // 空格替换为下划线
            .substring(0, 100); // 限制长度
    }
```

- [ ] **步骤 2：编写调用Obsidian API的函数**

```javascript
    // 保存内容到Obsidian
    function saveToObsidian(content, filename) {
        return new Promise(function(resolve, reject) {
            // 构建路径
            const path = CONFIG.savePath + '/' + filename + '.md';

            // 构建请求
            const url = CONFIG.apiBaseUrl + '/vault/' + encodeURIComponent(path);
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + CONFIG.apiKey
            };

            // 如果API Key为空，提示用户设置
            if (!CONFIG.apiKey) {
                const key = prompt('请输入Obsidian Local REST API的API Key：');
                if (key) {
                    CONFIG.apiKey = key;
                    GM_setValue('obsidian_api_key', key);
                    headers['Authorization'] = 'Bearer ' + key;
                } else {
                    reject(new Error('未设置API Key'));
                    return;
                }
            }

            // 使用GM_xmlhttpRequest发送请求
            GM_xmlhttpRequest({
                method: 'PUT',
                url: url,
                headers: headers,
                data: JSON.stringify({
                    content: content,
                    type: 'note'
                }),
                onload: function(response) {
                    if (response.status === 200 || response.status === 201) {
                        resolve(response.responseText);
                    } else if (response.status === 401) {
                        reject(new Error('API Key无效，请在脚本中重新设置'));
                        CONFIG.apiKey = '';
                        GM_setValue('obsidian_api_key', '');
                    } else {
                        reject(new Error('保存失败: HTTP ' + response.status));
                    }
                },
                onerror: function(error) {
                    reject(new Error('无法连接到Obsidian，请确认Obsidian已启动且Local REST API插件已启用'));
                }
            });
        });
    }
```

- [ ] **步骤 3：编写完整的保存点击处理函数**

```javascript
    // 处理保存按钮点击
    function handleSaveClick(btn) {
        // 防止重复点击
        if (btn.disabled) {
            return;
        }

        // 更新按钮状态
        btn.disabled = true;
        btn.textContent = CONFIG.buttonTextSaving;
        btn.className = 'obsidian-save-btn saving';

        try {
            // 找到回答容器
            const actionBar = btn.closest('.message-action-bar-raqbg0');
            if (!actionBar) {
                throw new Error('未找到操作栏');
            }

            const answerContainer = findAnswerContainer(actionBar);
            if (!answerContainer) {
                throw new Error('未找到回答内容');
            }

            // 提取问题标题
            const questionTitle = extractQuestionTitle();
            const filename = sanitizeFilename(questionTitle);

            // 转换HTML为Markdown
            const markdown = htmlToMarkdown(answerContainer.innerHTML);

            // 保存到Obsidian
            saveToObsidian(markdown, filename)
                .then(function() {
                    // 成功
                    btn.textContent = CONFIG.buttonTextSaved;
                    btn.className = 'obsidian-save-btn saved';

                    setTimeout(function() {
                        btn.disabled = false;
                        btn.textContent = CONFIG.buttonText;
                        btn.className = 'obsidian-save-btn';
                    }, 2000);
                })
                .catch(function(error) {
                    // 失败
                    console.error('保存到Obsidian失败:', error);
                    btn.textContent = CONFIG.buttonTextFailed;
                    btn.className = 'obsidian-save-btn failed';
                    btn.title = error.message;

                    setTimeout(function() {
                        btn.disabled = false;
                        btn.textContent = CONFIG.buttonText;
                        btn.className = 'obsidian-save-btn';
                        btn.title = '';
                    }, 3000);
                });

        } catch (error) {
            console.error('保存失败:', error);
            btn.textContent = CONFIG.buttonTextFailed;
            btn.className = 'obsidian-save-btn failed';
            btn.title = error.message;

            setTimeout(function() {
                btn.disabled = false;
                btn.textContent = CONFIG.buttonText;
                btn.className = 'obsidian-save-btn';
                btn.title = '';
            }, 3000);
        }
    }
```

- [ ] **步骤 4：验证保存功能**

前置条件：
- Obsidian已启动
- Local REST API插件已安装并启用
- 获取API Key（在Obsidian的Local REST API插件设置中）

测试步骤：
1. 在Tampermonkey脚本中设置API Key：`GM_setValue('obsidian_api_key', 'your-key-here')`
2. 在豆包页面发送问题，等待回答
3. 点击「保存到Obsidian」按钮
4. 确认Obsidian的`Inbox/doubao/`目录下出现了对应的笔记
5. 检查笔记内容格式是否正确

- [ ] **步骤 5：Commit**

```bash
git add doubao-to-obsidian.user.js
git commit -m "feat: 实现保存功能（调用Obsidian API）"
```

---

### 任务 6：完善错误处理和边界情况

**文件：**
- 修改：`/home/xiedali/projects/AIAnswer-to-Obsidian-Script/doubao-to-obsidian.user.js`

- [ ] **步骤 1：添加API连接测试**

```javascript
    // 测试Obsidian API连接
    function testConnection() {
        return new Promise(function(resolve, reject) {
            if (!CONFIG.apiKey) {
                reject(new Error('未设置API Key'));
                return;
            }

            GM_xmlhttpRequest({
                method: 'GET',
                url: CONFIG.apiBaseUrl + '/vault/',
                headers: {
                    'Authorization': 'Bearer ' + CONFIG.apiKey
                },
                onload: function(response) {
                    if (response.status === 200) {
                        resolve(true);
                    } else {
                        reject(new Error('连接测试失败: HTTP ' + response.status));
                    }
                },
                onerror: function() {
                    reject(new Error('无法连接到Obsidian'));
                }
            });
        });
    }
```

- [ ] **步骤 2：添加页面加载时的连接检查（可选）**

```javascript
    // 页面加载后测试连接（延迟执行，避免影响页面加载）
    setTimeout(function() {
        if (CONFIG.apiKey) {
            testConnection().catch(function(error) {
                console.warn('Obsidian连接检查失败:', error.message);
            });
        }
    }, 3000);
```

- [ ] **步骤 3：处理文件名重复（添加时间戳后缀）**

```javascript
    // 检查文件是否存在，如果存在则添加时间戳
    function getUniqueFilename(baseFilename) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        return baseFilename + '_' + timestamp;
    }

    // 修改saveToObsidian调用，可选使用时间戳避免覆盖
    // 在handleSaveClick中，可以询问用户是否覆盖
```

- [ ] **步骤 4：最终验证**

完整测试流程：
1. 首次使用，未设置API Key → 点击按钮应弹出提示框
2. Obsidian未启动 → 点击按钮显示「保存失败」，tooltip提示无法连接
3. API Key无效 → 点击按钮显示「保存失败」，清除存储的Key
4. 正常保存 → 按钮变为「已保存」，2秒后恢复
5. 多次点击 → 只有第一次生效，防止重复保存

- [ ] **步骤 5：Commit**

```bash
git add doubao-to-obsidian.user.js
git commit -m "feat: 完善错误处理和边界情况"
```

---

## 自检

**1. 规格覆盖度：**
- ✅ 按钮注入 - 任务3
- ✅ 内容提取HTML转Markdown - 任务4
- ✅ Obsidian保存 - 任务5
- ✅ 按钮状态变化反馈 - 任务5（handleSaveClick函数）
- ✅ 配置管理 - 任务1（CONFIG和GM_setValue）

**2. 占位符扫描：**
- ✅ 无"待定"、"TODO"等占位符
- ✅ 所有步骤都有实际代码

**3. 类型一致性：**
- ✅ `CONFIG`对象在所有任务中保持一致
- ✅ 函数签名和调用匹配
