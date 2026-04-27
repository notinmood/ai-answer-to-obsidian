import { describe, it, expect } from 'vitest';
import { sanitizeFilename } from '../../src/core/filename.js';

describe('sanitizeFilename', () => {
    it('replaces illegal characters with dash', () => {
        expect(sanitizeFilename('a/b\\c?d*e:f|g"h<i>j')).toBe('a-b-c-d-e-f-g-h-i-j');
    });

    it('replaces spaces with underscores', () => {
        expect(sanitizeFilename('hello world')).toBe('hello_world');
    });

    it('replaces multiple spaces with single underscore', () => {
        expect(sanitizeFilename('hello   world')).toBe('hello_world');
    });

    it('truncates to 100 characters', () => {
        const long = 'a'.repeat(150);
        expect(sanitizeFilename(long).length).toBe(100);
    });

    it('preserves Chinese characters', () => {
        expect(sanitizeFilename('如何使用Obsidian')).toBe('如何使用Obsidian');
    });

    it('handles mixed content', () => {
        expect(sanitizeFilename('什么是AI? 介绍与使用')).toBe('什么是AI-_介绍与使用');
    });

    it('handles empty string', () => {
        expect(sanitizeFilename('')).toBe('');
    });
});
