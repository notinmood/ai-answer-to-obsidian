export function findAnswerContainer(actionBar) {
    let ancestor = actionBar;
    for (let i = 0; i < 6; i++) {
        ancestor = ancestor.parentElement;
        if (!ancestor) return null;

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

        const hasAnswerContent = ancestor.querySelector('p, h1, h2, h3, pre, ul, ol');
        const hasActionBar = ancestor.querySelector('.message-action-bar-raqbg0');
        if (hasAnswerContent && hasActionBar) {
            const clone = ancestor.cloneNode(true);
            clone.querySelectorAll('.message-action-bar-raqbg0, .obsidian-save-btn, [class*="action-bar"], [class*="message-footer"]').forEach(el => el.remove());
            return clone;
        }
    }

    return null;
}

export function extractQuestionTitle() {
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
