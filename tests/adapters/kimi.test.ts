import { describe, it, expect, beforeEach } from 'vitest';
import { kimiAdapter } from '../../src/adapters/kimi.ts';
import { findAnswerContainer, extractQuestionTitle } from '../../src/core/extractor.ts';

describe('kimiAdapter', () => {
    it('matches kimi.moonshot.cn hostname', () => {
        expect(kimiAdapter.matchUrl('kimi.moonshot.cn')).toBe(true);
    });

    it('does not match other hostnames', () => {
        expect(kimiAdapter.matchUrl('www.doubao.com')).toBe(false);
        expect(kimiAdapter.matchUrl('google.com')).toBe(false);
    });

    it('has required adapter properties', () => {
        expect(kimiAdapter.name).toBe('kimi');
        expect(kimiAdapter.savePath).toBe('Inbox/kimi');
        expect(kimiAdapter.logPrefix).toBeTruthy();
        expect(kimiAdapter.fallbackTitle).toBeTruthy();
        expect(typeof kimiAdapter.matchUrl).toBe('function');
        expect(typeof kimiAdapter.findAnswerContainer).toBe('function');
        expect(typeof kimiAdapter.extractQuestionTitle).toBe('function');
    });

    it('has selectors defined', () => {
        expect(kimiAdapter.selectors.actionBar).toBeTruthy();
        expect(kimiAdapter.selectors.answerContent.length).toBeGreaterThan(0);
        expect(kimiAdapter.selectors.firstUserMsg).toBeTruthy();
    });
});

describe('kimiAdapter - findAnswerContainer', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        const headTitles = document.head.querySelectorAll('title');
        headTitles.forEach(t => t.remove());
    });

    it('finds markdown-container from action bar', () => {
        // Simulate Kimi DOM structure:
        // segment-container > segment-content > segment-content-box > markdown-container
        // segment-container > segment-assistant-actions (action bar)
        const markdown = document.createElement('div');
        markdown.className = 'markdown-container';
        markdown.innerHTML = '<div class="markdown"><div class="paragraph">Answer text</div></div>';

        const actionBar = document.createElement('div');
        actionBar.className = 'segment-assistant-actions';

        const contentBox = document.createElement('div');
        contentBox.className = 'segment-content-box';
        contentBox.appendChild(markdown);

        const content = document.createElement('div');
        content.className = 'segment-content';
        content.appendChild(contentBox);

        const container = document.createElement('div');
        container.className = 'segment-container';
        container.appendChild(content);
        container.appendChild(actionBar);

        document.body.appendChild(container);

        const result = findAnswerContainer(actionBar, kimiAdapter);
        expect(result).toBeTruthy();
        expect(result.classList.contains('markdown-container')).toBe(true);
    });

    it('returns null when no container found', () => {
        const actionBar = document.createElement('div');
        actionBar.className = 'segment-assistant-actions';
        document.body.appendChild(actionBar);

        expect(findAnswerContainer(actionBar, kimiAdapter)).toBeNull();
    });
});

describe('kimiAdapter - extractQuestionTitle', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        const headTitles = document.head.querySelectorAll('title');
        headTitles.forEach(t => t.remove());
    });

    it('extracts from user-content element', () => {
        const userContent = document.createElement('div');
        userContent.className = 'user-content';
        userContent.textContent = '如何使用Git';
        document.body.appendChild(userContent);

        expect(extractQuestionTitle(kimiAdapter)).toBe('如何使用Git');
    });

    it('extracts from page title', () => {
        const title = document.createElement('title');
        title.textContent = 'TypeScript排序 - Kimi';
        document.head.appendChild(title);

        expect(extractQuestionTitle(kimiAdapter)).toBe('TypeScript排序');
    });

    it('returns fallback when no title found', () => {
        const result = extractQuestionTitle(kimiAdapter);
        expect(result).toMatch(/^Kimi回答_\d{4}-\d{2}-\d{2}$/);
    });
});
