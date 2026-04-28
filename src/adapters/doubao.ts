import type { Adapter } from './index.js';

export const doubaoAdapter: Adapter = {
    name: 'doubao',
    savePath: 'Inbox/doubao',
    logPrefix: '[Doubao to Obsidian]',
    fallbackTitle: '豆包回答',

    matchUrl(hostname: string): boolean {
        return hostname.includes('doubao.com');
    },

    selectors: {
        actionBar: '.message-action-bar-raqbg0',
        answerContent: [
            '[class*="message-content"]',
            '[class*="markdown"]',
            '[class*="answer-content"]',
            '[class*="bot-content"]',
            '[class*="assistant-message"]'
        ],
        questionInput: 'textarea[placeholder*="提问"], textarea[placeholder*="输入"], input[placeholder*="提问"]',
        chatTitle: '[class*="chat-title"], [class*="conversation-title"], [class*="message-title"], .chat-header h1, .chat-header h2, [class*="header-title"]',
        activeSidebarChat: '[class*="chat-list"] [class*="active"], [class*="conversation-list"] [class*="active"], [class*="chat-item"][class*="selected"], [class*="conversation-item"][class*="active"]',
        sidebarTitle: '.sidebar [class*="title"], .sidebar [class*="name"], [class*="sidebar"] [class*="active"] [class*="title"], [class*="sidebar"] [class*="active"] [class*="name"]',
        firstUserMsg: '[class*="user-message"]:first-child, [class*="user Msg"]:first-child, [role="user"]:first-child'
    },

    findAnswerContainer(actionBar: HTMLElement): HTMLElement | null {
        let ancestor: HTMLElement | null = actionBar;
        for (let i = 0; i < 6; i++) {
            ancestor = ancestor!.parentElement;
            if (!ancestor) return null;

            for (const sel of this.selectors.answerContent) {
                const el = ancestor.querySelector(sel);
                if (el) return el as HTMLElement;
            }

            const hasAnswerContent = ancestor.querySelector('p, h1, h2, h3, pre, ul, ol');
            const hasActionBar = ancestor.querySelector(this.selectors.actionBar);
            if (hasAnswerContent && hasActionBar) {
                const clone = ancestor.cloneNode(true) as HTMLElement;
                clone.querySelectorAll(this.selectors.actionBar + ', .obsidian-save-btn, [class*="action-bar"], [class*="message-footer"]').forEach(el => el.remove());
                return clone;
            }
        }
        return null;
    },

    extractQuestionTitle(): string {
        const input = document.querySelector(this.selectors.questionInput) as HTMLInputElement | HTMLTextAreaElement;
        if (input && input.value.trim()) {
            return input.value.trim().substring(0, 50);
        }

        const titleEl = document.querySelector(this.selectors.chatTitle);
        if (titleEl) {
            const t = titleEl.textContent.trim();
            if (t && t.length > 2) return t.substring(0, 50);
        }

        const sidebarChat = document.querySelector(this.selectors.activeSidebarChat);
        if (sidebarChat) {
            const t = sidebarChat.textContent.trim();
            if (t && t.length > 2) return t.substring(0, 50);
        }

        const sidebarTitle = document.querySelector(this.selectors.sidebarTitle);
        if (sidebarTitle) {
            const t = sidebarTitle.textContent.trim();
            if (t && t.length > 2) return t.substring(0, 50);
        }

        const pageTitle = document.querySelector('title');
        if (pageTitle) {
            const t = pageTitle.textContent.trim().split('-')[0].trim();
            if (t && t.length > 2 && t.length < 60) return t.substring(0, 50);
        }

        const firstUserMsg = document.querySelector(this.selectors.firstUserMsg);
        if (firstUserMsg) {
            return firstUserMsg.textContent.trim().substring(0, 50);
        }

        return this.fallbackTitle + '_' + new Date().toISOString().slice(0, 10);
    }
};
