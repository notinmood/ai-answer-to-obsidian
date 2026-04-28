import { CONFIG } from './config.js';

export const buttonStyles: string = `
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

type ButtonClickHandler = (btn: HTMLButtonElement, adapter: any) => void;

export function createSaveButton(): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.className = 'obsidian-save-btn';
    btn.textContent = CONFIG.buttonText;
    btn.type = 'button';
    return btn;
}

export function hasSaveButton(actionBar: HTMLElement): boolean {
    return actionBar.querySelector('.obsidian-save-btn') !== null;
}

export function injectSaveButton(actionBar: HTMLElement, adapter: any, handleSaveClick: ButtonClickHandler): void {
    if (hasSaveButton(actionBar)) {
        return;
    }

    const saveBtn = createSaveButton();
    actionBar.appendChild(saveBtn);

    saveBtn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        handleSaveClick(saveBtn, adapter);
    });
}
