import { describe, it, expect } from 'vitest';
import { doubaoAdapter } from '../../src/adapters/doubao.ts';

describe('doubaoAdapter', () => {
    it('matches doubao.com hostname', () => {
        expect(doubaoAdapter.matchUrl('www.doubao.com')).toBe(true);
        expect(doubaoAdapter.matchUrl('doubao.com')).toBe(true);
    });

    it('does not match other hostnames', () => {
        expect(doubaoAdapter.matchUrl('kimi.moonshot.cn')).toBe(false);
        expect(doubaoAdapter.matchUrl('google.com')).toBe(false);
    });

    it('has required adapter properties', () => {
        expect(doubaoAdapter.name).toBe('doubao');
        expect(doubaoAdapter.savePath).toBe('Inbox/doubao');
        expect(doubaoAdapter.logPrefix).toBeTruthy();
        expect(doubaoAdapter.fallbackTitle).toBeTruthy();
        expect(typeof doubaoAdapter.matchUrl).toBe('function');
        expect(typeof doubaoAdapter.findAnswerContainer).toBe('function');
        expect(typeof doubaoAdapter.extractQuestionTitle).toBe('function');
    });

    it('has selectors defined', () => {
        expect(doubaoAdapter.selectors.actionBar).toBeTruthy();
        expect(doubaoAdapter.selectors.answerContent.length).toBeGreaterThan(0);
        expect(doubaoAdapter.selectors.questionInput).toBeTruthy();
    });
});
