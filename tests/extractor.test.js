import { describe, it, expect, beforeEach } from 'vitest';
import { extractQuestionTitle, findAnswerContainer } from '../src/extractor.js';

describe('extractQuestionTitle', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        const headTitles = document.head.querySelectorAll('title');
        headTitles.forEach(t => t.remove());
    });

    it('extracts from textarea input first', () => {
        const textarea = document.createElement('textarea');
        textarea.placeholder = '请提问';
        textarea.value = '如何使用Git';
        document.body.appendChild(textarea);

        // Also add a page title (lower priority)
        const title = document.createElement('title');
        title.textContent = 'Other Title';
        document.head.appendChild(title);

        expect(extractQuestionTitle()).toBe('如何使用Git');
    });

    it('extracts from chat title element', () => {
        const el = document.createElement('div');
        el.className = 'chat-title-abc';
        el.textContent = 'Python入门教程';
        document.body.appendChild(el);

        expect(extractQuestionTitle()).toBe('Python入门教程');
    });

    it('extracts from active sidebar chat', () => {
        const list = document.createElement('div');
        list.className = 'chat-list-def';
        const el = document.createElement('div');
        el.className = 'active';
        el.textContent = 'JavaScript基础';
        list.appendChild(el);
        document.body.appendChild(list);

        expect(extractQuestionTitle()).toBe('JavaScript基础');
    });

    it('extracts from page title', () => {
        const title = document.createElement('title');
        title.textContent = 'Vue3入门 - 豆包';
        document.head.appendChild(title);

        expect(extractQuestionTitle()).toBe('Vue3入门');
    });

    it('returns fallback when no title found', () => {
        const result = extractQuestionTitle();
        expect(result).toMatch(/^豆包回答_\d{4}-\d{2}-\d{2}$/);
    });

    it('truncates long titles to 50 characters', () => {
        const textarea = document.createElement('textarea');
        textarea.placeholder = '请提问';
        textarea.value = 'a'.repeat(80);
        document.body.appendChild(textarea);

        expect(extractQuestionTitle().length).toBe(50);
    });

    it('skips title elements with text too short (<=2)', () => {
        const el = document.createElement('div');
        el.className = 'chat-title-abc';
        el.textContent = 'AB';
        document.body.appendChild(el);

        // Should fall through to page title or fallback
        expect(extractQuestionTitle()).not.toBe('AB');
    });
});

describe('findAnswerContainer', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        const headTitles = document.head.querySelectorAll('title');
        headTitles.forEach(t => t.remove());
    });

    it('finds content element via class name', () => {
        // Build a DOM structure: root > ... > message-content + action-bar
        const root = document.createElement('div');
        const content = document.createElement('div');
        content.className = 'message-content-xyz';
        content.innerHTML = '<p>Answer text</p>';
        const actionBar = document.createElement('div');
        actionBar.className = 'message-action-bar-raqbg0';

        const wrapper = document.createElement('div');
        wrapper.appendChild(content);
        wrapper.appendChild(actionBar);
        root.appendChild(wrapper);
        document.body.appendChild(root);

        const result = findAnswerContainer(actionBar);
        expect(result).toBeTruthy();
        expect(result.textContent).toContain('Answer text');
    });

    it('returns null when no container found', () => {
        const actionBar = document.createElement('div');
        actionBar.className = 'message-action-bar-raqbg0';
        // No parent with answer content
        document.body.appendChild(actionBar);

        // actionBar has no parentElement chain with content
        // (it's directly under body, which has no answer-like children nearby)
        expect(findAnswerContainer(actionBar)).toBeNull();
    });

    it('uses clone fallback when no content class but has answer elements', () => {
        const root = document.createElement('div');
        const p = document.createElement('p');
        p.textContent = 'Some answer';
        const actionBar = document.createElement('div');
        actionBar.className = 'message-action-bar-raqbg0';

        const wrapper = document.createElement('div');
        wrapper.appendChild(p);
        wrapper.appendChild(actionBar);
        root.appendChild(wrapper);
        document.body.appendChild(root);

        const result = findAnswerContainer(actionBar);
        expect(result).toBeTruthy();
        expect(result.textContent).toContain('Some answer');
        // Action bar should be removed from clone
        expect(result.querySelector('.message-action-bar-raqbg0')).toBeNull();
    });
});
