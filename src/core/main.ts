import { adapters } from '../adapters/index.js';
import { CONFIG, initConfig } from './config.js';
import { buttonStyles, injectSaveButton, type ButtonClickHandler } from './ui.js';
import { findAnswerContainer, extractQuestionTitle } from './extractor.js';
import { htmlToMarkdown } from './converter.js';
import { sanitizeFilename } from './filename.js';
import { saveToObsidian } from './saver.js';

// ========== Detect site adapter ==========

interface Adapter {
    name: string;
    savePath: string;
    logPrefix: string;
    fallbackTitle: string;
    selectors: {
        actionBar: string;
        answerContent: string[];
        questionInput: string;
        chatTitle: string;
        activeSidebarChat: string;
        sidebarTitle: string;
        firstUserMsg: string;
    };
    matchUrl(hostname: string): boolean;
    findAnswerContainer(actionBar: HTMLElement): HTMLElement | null;
    extractQuestionTitle(): string;
}

function detectAdapter(): Adapter | null {
    const hostname = location.hostname;
    for (const adapter of adapters) {
        if (adapter.matchUrl(hostname)) return adapter;
    }
    return null;
}

const adapter = detectAdapter();
if (!adapter) { /* Not a supported site — exit */ }

if (adapter) {

// ========== Main Logic ==========

function handleSaveClick(btn: HTMLButtonElement, adapter: Adapter): void {
    if (btn.disabled) return;

    btn.disabled = true;
    btn.textContent = CONFIG.buttonTextSaving;
    btn.className = 'obsidian-save-btn saving';

    try {
        const actionBar = btn.closest(adapter.selectors.actionBar);
        if (!actionBar) throw new Error('未找到操作栏');

        const answerContainer = findAnswerContainer(actionBar, adapter);
        console.log(adapter.logPrefix, 'answerContainer:', answerContainer ? answerContainer.className : 'null');
        console.log(adapter.logPrefix, 'innerHTML length:', answerContainer ? answerContainer.innerHTML.length : 0);
        console.log(adapter.logPrefix, 'innerText:', answerContainer ? answerContainer.innerText.substring(0, 100) : 'null');
        if (!answerContainer) throw new Error('未找到回答内容');

        const questionTitle = extractQuestionTitle(adapter);
        const filename = sanitizeFilename(questionTitle);
        const content = htmlToMarkdown(answerContainer.innerHTML);
        console.log(adapter.logPrefix, 'markdown length:', content.length);
        console.log(adapter.logPrefix, 'markdown preview:', content.substring(0, 200));

        const pad = (n: number) => n.toString().padStart(2, '0');
        const now = new Date();
        const ts = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate())
            + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
        const finalFilename = ts + '-【' + filename + '】';

        saveToObsidian(content, finalFilename, adapter)
            .then(function() {
                btn.textContent = CONFIG.buttonTextSaved;
                btn.className = 'obsidian-save-btn saved';
                setTimeout(function() {
                    btn.disabled = false;
                    btn.textContent = CONFIG.buttonText;
                    btn.className = 'obsidian-save-btn';
                }, 2000);
            })
            .catch(function(error: unknown) {
                const errorMsg = error instanceof Error ? error.message : String(error);
                btn.textContent = CONFIG.buttonTextFailed;
                btn.className = 'obsidian-save-btn failed';
                btn.title = errorMsg;
                console.error(adapter.logPrefix, '保存失败:', error);
                setTimeout(function() {
                    btn.disabled = false;
                    btn.textContent = CONFIG.buttonText;
                    btn.className = 'obsidian-save-btn';
                    btn.title = '';
                }, 3000);
            });

    } catch (error: unknown) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        btn.textContent = CONFIG.buttonTextFailed;
        btn.className = 'obsidian-save-btn failed';
        btn.title = errorMsg;
        console.error(adapter.logPrefix, '保存失败:', error);
        setTimeout(function() {
            btn.disabled = false;
            btn.textContent = CONFIG.buttonText;
            btn.className = 'obsidian-save-btn';
            btn.title = '';
        }, 3000);
    }
}

function observeAndInject(): void {
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;

                const nodeEl = node as Element;
                if (nodeEl.matches && nodeEl.matches(adapter.selectors.actionBar)) {
                    injectSaveButton(nodeEl as HTMLElement, adapter, handleSaveClick);
                }

                if (nodeEl.querySelectorAll) {
                    const actionBars = nodeEl.querySelectorAll(adapter.selectors.actionBar);
                    actionBars.forEach(function(bar) { injectSaveButton(bar as HTMLElement, adapter, handleSaveClick); });
                }
            });
        });
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    document.querySelectorAll(adapter.selectors.actionBar).forEach(function(bar) {
        injectSaveButton(bar as HTMLElement, adapter, handleSaveClick);
    });
}

// ========== Initialize ==========

initConfig();

const styleSheet = document.createElement('style');
styleSheet.textContent = buttonStyles;
document.head.appendChild(styleSheet);

// Test connection on page load
setTimeout(function() {
    if (CONFIG.apiKey) {
        GM_xmlhttpRequest({
            method: 'GET',
            url: CONFIG.apiBaseUrl + '/',
            headers: { 'Authorization': 'Bearer ' + CONFIG.apiKey },
            onload: function(response) {
                if (response.status !== 200) {
                    console.warn(adapter.logPrefix, 'API连接异常');
                }
            },
            onerror: function() {
                console.warn(adapter.logPrefix, '无法连接到Obsidian');
            }
        });
    }
}, 5000);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observeAndInject);
} else {
    observeAndInject();
}

} // end if (adapter)
