// ==UserScript==
// @name         Doubao to Obsidian
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  将豆包回答保存到Obsidian
// @author       You
// @match        https://www.doubao.com/*
// @require      https://unpkg.com/turndown@7.1.2/dist/turndown.js
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @connect      localhost
// @connect      127.0.0.1
// ==/UserScript==

(function() {
    'use strict';

    // 配置
    const CONFIG = {
        apiKey: 'e648dc3391038dd7caa51ef9c612264a575fbb73fa0b805e58ebb46a0806f577', // 默认API Key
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

    // Button styles CSS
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

    // Inject style tag
    const styleSheet = document.createElement('style');
    styleSheet.textContent = buttonStyles;
    document.head.appendChild(styleSheet);

    // Create Save Button function
    function createSaveButton() {
        const btn = document.createElement('button');
        btn.className = 'obsidian-save-btn';
        btn.textContent = CONFIG.buttonText;
        btn.type = 'button';
        return btn;
    }
 
    // Step 1: Check if the save button already exists on the given action bar
    function hasSaveButton(actionBar) {
        return actionBar.querySelector('.obsidian-save-btn') !== null;
    }

    // Step 2: Inject the save button into the action bar
    function injectSaveButton(actionBar) {
        if (hasSaveButton(actionBar)) {
            return;
        }

        const saveBtn = createSaveButton();

        // Append to the end of the action bar
        actionBar.appendChild(saveBtn);

        // Bind click handler
        saveBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            handleSaveClick(saveBtn);
        });
    }

    // Step 3: MutationObserver logic to monitor DOM and inject the button
    function observeAndInject() {
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                mutation.addedNodes.forEach(function(node) {
                    if (node.nodeType !== 1) return; // Only element nodes

                    // Check if the added node itself is a target action bar
                    if (node.matches && node.matches('.message-action-bar-raqbg0')) {
                        injectSaveButton(node);
                    }

                    // Or if it contains one or more action bars inside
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

        // Initial scan for existing bars
        document.querySelectorAll('.message-action-bar-raqbg0').forEach(injectSaveButton);
    }

    // ========== Task 4: Content Extraction and HTML to Markdown ==========

    // Find the answer content - traverse up to find a container that includes the answer text
    function findAnswerContainer(actionBar) {
        // Strategy: walk up from the action bar to find a meaningful ancestor,
        // then search DOWN within it for the actual answer content element.
        // The action bar's parent containers typically look like:
        //   actionBar -> wrapper (footer area) -> message-bottom -> message-body -> message-root
        // We need to go up high enough to encompass the answer text, then find the content div.

        let ancestor = actionBar;
        // Walk up 5 levels max to find a container large enough to contain the answer text
        for (let i = 0; i < 6; i++) {
            ancestor = ancestor.parentElement;
            if (!ancestor) return null;

            // Try to find the answer content element within this ancestor.
            // Doubao uses various class patterns for the markdown-rendered answer body.
            const contentEl = ancestor.querySelector(
                '[class*="message-content"], ' +
                '[class*="markdown"], ' +
                '[class*="answer-content"], ' +
                '[class*="bot-content"], ' +
                '[class*="assistant-message"]'
            );
            if (contentEl) {
                return contentEl;
            }

            // If the ancestor has substantial text but no specific content class,
            // check if it's the right container by looking for child elements
            // that look like answer content (paragraphs, headings, code blocks)
            const hasAnswerContent = ancestor.querySelector('p, h1, h2, h3, pre, ul, ol');
            const hasActionBar = ancestor.querySelector('.message-action-bar-raqbg0');
            if (hasAnswerContent && hasActionBar) {
                // This ancestor contains both the answer text and the action bar.
                // Clone it and remove non-content elements so we only get the answer text.
                const clone = ancestor.cloneNode(true);
                // Remove action bars, buttons, and our injected elements
                clone.querySelectorAll('.message-action-bar-raqbg0, .obsidian-save-btn, [class*="action-bar"], [class*="message-footer"]').forEach(el => el.remove());
                return clone;
            }
        }

        return null;
    }

    function extractQuestionTitle() {
        const input = document.querySelector('textarea[placeholder*="提问"], textarea[placeholder*="输入"], input[placeholder*="提问"]');
        if (input && input.value.trim()) {
            return input.value.trim().substring(0, 50);
        }

        const titleEl = document.querySelector(
            '[class*="chat-title"], [class*="conversation-title"], [class*="message-title"], ' +
            '.chat-header h1, .chat-header h2, [class*="header-title"]'
        );
        if (titleEl) {
            const t = titleEl.textContent.trim();
            if (t && t.length > 2) return t.substring(0, 50);
        }

        const sidebarChat = document.querySelector(
            '[class*="chat-list"] [class*="active"], [class*="conversation-list"] [class*="active"], ' +
            '[class*="chat-item"][class*="selected"], [class*="conversation-item"][class*="active"]'
        );
        if (sidebarChat) {
            const t = sidebarChat.textContent.trim();
            if (t && t.length > 2) return t.substring(0, 50);
        }

        const sidebarTitle = document.querySelector(
            '.sidebar [class*="title"], .sidebar [class*="name"], ' +
            '[class*="sidebar"] [class*="active"] [class*="title"], ' +
            '[class*="sidebar"] [class*="active"] [class*="name"]'
        );
        if (sidebarTitle) {
            const t = sidebarTitle.textContent.trim();
            if (t && t.length > 2) return t.substring(0, 50);
        }

        const pageTitle = document.querySelector('title');
        if (pageTitle) {
            const t = pageTitle.textContent.trim().split('-')[0].trim();
            if (t && t.length > 2 && t.length < 60) return t.substring(0, 50);
        }

        const firstUserMsg = document.querySelector(
            '[class*="user-message"]:first-child, [class*="user Msg"]:first-child, [role="user"]:first-child'
        );
        if (firstUserMsg) {
            return firstUserMsg.textContent.trim().substring(0, 50);
        }

        return '豆包回答_' + new Date().toISOString().slice(0, 10);
    }

    // Convert HTML to Markdown (self-contained, no external library needed)
    function htmlToMarkdown(html) {
        const temp = document.createElement('div');
        temp.innerHTML = html;
        return convertToMarkdown(temp);
    }

    function convertToMarkdown(element) {
        let result = '';

        function walk(node) {
            if (node.nodeType === Node.TEXT_NODE) {
                result += node.textContent;
                return;
            }

            if (node.nodeType !== Node.ELEMENT_NODE) return;

            const tag = node.tagName.toLowerCase();

            switch(tag) {
                case 'h1': result += '# '; node.childNodes.forEach(walk); result += '\n\n'; break;
                case 'h2': result += '## '; node.childNodes.forEach(walk); result += '\n\n'; break;
                case 'h3': result += '### '; node.childNodes.forEach(walk); result += '\n\n'; break;
                case 'h4': result += '#### '; node.childNodes.forEach(walk); result += '\n\n'; break;
                case 'h5': result += '##### '; node.childNodes.forEach(walk); result += '\n\n'; break;
                case 'h6': result += '###### '; node.childNodes.forEach(walk); result += '\n\n'; break;
                case 'p': case 'div': case 'span': node.childNodes.forEach(walk); result += '\n\n'; break;
                case 'br': result += '\n'; break;
                case 'strong':
                case 'b': result += '**'; node.childNodes.forEach(walk); result += '**'; break;
                case 'em':
                case 'i': result += '*'; node.childNodes.forEach(walk); result += '*'; break;
                case 'code':
                    let parent = node.parentElement;
                    while (parent && parent.tagName.toLowerCase() !== 'pre') {
                        parent = parent.parentElement;
                    }
                    if (parent) {
                        node.childNodes.forEach(walk);
                    } else {
                        result += '`';
                        node.childNodes.forEach(walk);
                        result += '`';
                    }
                    break;
                // case 'code': node.childNodes.forEach(walk); break;
                case 'pre':
                    const code = node.querySelector('code');
                    let lang = '';
                    if (code && code.className) {
                        const match = code.className.match(/language-(\w+)/);
                        if (match) lang = match[1];
                    }
                    result += '\n```' + lang + '\n'; node.childNodes.forEach(walk); result += '\n```\n\n';
                    break;
                case 'ul': result += '\n'; node.childNodes.forEach(walk); result += '\n'; break;
                case 'ol': result += '\n'; node.childNodes.forEach(walk); result += '\n'; break;
                case 'li': result += '- '; node.childNodes.forEach(walk); result += '\n'; break;
                case 'a': result += '['; node.childNodes.forEach(walk); result += '](' + (node.href || '') + ')'; break;
                case 'img': result += '![' + (node.alt || 'image') + '](' + (node.src || '') + ')'; break;
                case 'blockquote': result += '> '; node.childNodes.forEach(walk); result += '\n\n'; break;
                case 'hr': result += '\n---\n\n'; break;
                default: node.childNodes.forEach(walk);
            }
        }

        walk(element);

        let md = result.replace(/\n{3,}/g, '\n\n').trim();
        const h1Match = md.match(/^#+\s/m);
        const highestLevel = h1Match ? h1Match[0].replace('#', '').length : 0;

        if (highestLevel === 1) {
            md = md.replace(/^#{1}\s/g, '## ').replace(/^#{2}\s/g, '### ').replace(/^#{3}\s/g, '#### ')
                .replace(/^#{4}\s/g, '##### ').replace(/^#{5}\s/g, '###### ').replace(/^#{6}\s/g, '####### ');
        } else if (highestLevel === 3) {
            md = md.replace(/^#{3}\s/g, '## ').replace(/^#{4}\s/g, '### ').replace(/^#{5}\s/g, '#### ')
                .replace(/^#{6}\s/g, '##### ').replace(/^#{2}\s/g, '# ').replace(/^#{1}\s/g, '# ');
        }

        return md;
    }

    // ========== Task 5: Save to Obsidian ==========

    // Sanitize filename - replace illegal characters
    function sanitizeFilename(name) {
        return name
            .replace(/[\/\\?*:|"<>]/g, '-')
            .replace(/\s+/g, '_')
            .substring(0, 100);
    }

    // Save content to Obsidian via Local REST API
    function saveToObsidian(content, filename) {
        return new Promise(function(resolve, reject) {
            const path = CONFIG.savePath + '/' + filename + '.md';
            const url = CONFIG.apiBaseUrl + '/vault/' + encodeURIComponent(path);

            // Check if API key exists
            if (!CONFIG.apiKey) {
                const key = prompt('请输入Obsidian Local REST API的API Key：');
                if (key) {
                    CONFIG.apiKey = key;
                    GM_setValue('obsidian_api_key', key);
                } else {
                    reject(new Error('未设置API Key'));
                    return;
                }
            }

            const headers = {
                'Content-Type': 'text/plain',
                'Authorization': 'Bearer ' + CONFIG.apiKey
            };

            GM_xmlhttpRequest({
                method: 'PUT',
                url: url,
                headers: headers,
                data: content,
                onload: function(response) {
                    if (response.status === 200 || response.status === 201 || response.status === 204) {
                        resolve(response.responseText);
                    } else if (response.status === 401) {
                        reject(new Error('API Key无效，请重新设置'));
                        CONFIG.apiKey = '';
                        GM_setValue('obsidian_api_key', '');
                    } else {
                        reject(new Error('保存失败: HTTP ' + response.status));
                    }
                },
                onerror: function() {
                    reject(new Error('无法连接到Obsidian，请确认插件已启用'));
                }
            });
        });
    }

    // Full save click handler with button state management
    function handleSaveClick(btn) {
        if (btn.disabled) return;

        btn.disabled = true;
        btn.textContent = CONFIG.buttonTextSaving;
        btn.className = 'obsidian-save-btn saving';

        try {
            const actionBar = btn.closest('.message-action-bar-raqbg0');
            if (!actionBar) throw new Error('未找到操作栏');

            const answerContainer = findAnswerContainer(actionBar);
            console.log('[Doubao to Obsidian] answerContainer:', answerContainer ? answerContainer.className : 'null');
            console.log('[Doubao to Obsidian] innerHTML length:', answerContainer ? answerContainer.innerHTML.length : 0);
            console.log('[Doubao to Obsidian] innerText:', answerContainer ? answerContainer.innerText.substring(0, 100) : 'null');
            if (!answerContainer) throw new Error('未找到回答内容');

            const questionTitle = extractQuestionTitle();
            const filename = sanitizeFilename(questionTitle);
            const content = htmlToMarkdown(answerContainer.innerHTML);
            console.log('[Doubao to Obsidian] markdown length:', content.length);
            console.log('[Doubao to Obsidian] markdown preview:', content.substring(0, 200));

            const pad = n => n.toString().padStart(2, '0');
            const now = new Date();
            const ts = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate())
                + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
            const finalFilename = ts + '-【' + filename + '】';

            saveToObsidian(content, finalFilename)
                .then(function() {
                    btn.textContent = CONFIG.buttonTextSaved;
                    btn.className = 'obsidian-save-btn saved';
                    setTimeout(function() {
                        btn.disabled = false;
                        btn.textContent = CONFIG.buttonText;
                        btn.className = 'obsidian-save-btn';
                    }, 2000);
                })
                .catch(function(error) {
                    btn.textContent = CONFIG.buttonTextFailed;
                    btn.className = 'obsidian-save-btn failed';
                    btn.title = error.message;
                    console.error('[Doubao to Obsidian] 保存失败:', error);
                    setTimeout(function() {
                        btn.disabled = false;
                        btn.textContent = CONFIG.buttonText;
                        btn.className = 'obsidian-save-btn';
                        btn.title = '';
                    }, 3000);
                });

        } catch (error) {
            btn.textContent = CONFIG.buttonTextFailed;
            btn.className = 'obsidian-save-btn failed';
            btn.title = error.message;
            console.error('[Doubao to Obsidian] 保存失败:', error);
            setTimeout(function() {
                btn.disabled = false;
                btn.textContent = CONFIG.buttonText;
                btn.className = 'obsidian-save-btn';
                btn.title = '';
            }, 3000);
        }
    }

    // ========== Task 6: Error Handling ==========
    // (Already included in handleSaveClick - error handling, API key reset on 401)

    // Test connection on page load (optional - delayed to not block page)
    setTimeout(function() {
        if (CONFIG.apiKey) {
            GM_xmlhttpRequest({
                method: 'GET',
                url: CONFIG.apiBaseUrl + '/',
                headers: { 'Authorization': 'Bearer ' + CONFIG.apiKey },
                onload: function(response) {
                    if (response.status !== 200) {
                        console.warn('[Doubao to Obsidian] API连接异常');
                    }
                },
                onerror: function() {
                    console.warn('[Doubao to Obsidian] 无法连接到Obsidian');
                }
            });
        }
    }, 5000);

    // Start observing after DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', observeAndInject);
    } else {
        observeAndInject();
    }

})();
