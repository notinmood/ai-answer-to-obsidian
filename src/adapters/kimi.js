export const kimiAdapter = {
    name: 'kimi',
    savePath: 'Inbox/kimi',
    logPrefix: '[Kimi to Obsidian]',
    fallbackTitle: 'Kimi回答',

    matchUrl(hostname) {
        return hostname.includes('kimi.com') || hostname.includes('kimi.moonshot.cn');
    },

    selectors: {
        actionBar: '.segment-assistant-actions-content',
        answerContent: [
            '.markdown-container'
        ],
        questionInput: 'textarea',
        chatTitle: '[class*="chat-title"], [class*="conversation-title"]',
        activeSidebarChat: '[class*="chat-list"] [class*="active"], [class*="conversation-list"] [class*="active"]',
        sidebarTitle: '[class*="sidebar"] [class*="active"] [class*="title"], [class*="sidebar"] [class*="active"] [class*="name"]',
        firstUserMsg: '.user-content'
    },

    findAnswerContainer(actionBar) {
        let ancestor = actionBar;
        for (let i = 0; i < 6; i++) {
            ancestor = ancestor.parentElement;
            if (!ancestor) return null;

            for (const sel of this.selectors.answerContent) {
                const el = ancestor.querySelector(sel);
                if (el) return el;
            }
        }
        return null;
    },

    extractQuestionTitle() {
        const input = document.querySelector(this.selectors.questionInput);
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
