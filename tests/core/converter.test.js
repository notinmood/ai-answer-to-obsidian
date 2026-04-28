import { describe, it, expect } from 'vitest';
import { convertToMarkdown, htmlToMarkdown, isInsidePre } from '../../src/core/converter.js';

describe('convertToMarkdown', () => {
    // Helper: create element from HTML string
    function toElement(html) {
        const div = document.createElement('div');
        div.innerHTML = html;
        return div;
    }

    // ===== Headings =====
    describe('headings', () => {
        it('converts h1-h6', () => {
            const el = toElement('<h1>A</h1><h2>B</h2><h3>C</h3><h4>D</h4><h5>E</h5><h6>F</h6>');
            const md = convertToMarkdown(el);
            expect(md).toContain('## A');   // h1 -> h2 (level adjustment, highest=h1 -> shift +1)
            expect(md).toContain('### B');  // h2 -> h3
            expect(md).toContain('#### C'); // h3 -> h4
            expect(md).toContain('##### D');// h4 -> h5
            expect(md).toContain('###### E');// h5 -> h6
            // h6+1 would be h7, clamped to h6
            expect(md).toContain('###### F');
        });

        it('does not adjust when highest level is h2', () => {
            const el = toElement('<h2>Title</h2><h3>Sub</h3>');
            const md = convertToMarkdown(el);
            expect(md).toContain('## Title');
            expect(md).toContain('### Sub');
        });
    });

    // ===== Heading level adjustment =====
    describe('heading level adjustment', () => {
        it('shifts all headings down when highest is h1', () => {
            const el = toElement('<h1>Main</h1><h2>Sub</h2><h3>Detail</h3>');
            const md = convertToMarkdown(el);
            expect(md).toContain('## Main');
            expect(md).toContain('### Sub');
            expect(md).toContain('#### Detail');
        });

        it('shifts all headings up when highest is h3', () => {
            const el = toElement('<h3>Section</h3><h4>Detail</h4>');
            const md = convertToMarkdown(el);
            expect(md).toContain('## Section');
            expect(md).toContain('### Detail');
        });

        it('clamps heading level to h6 minimum when shifting down from h6', () => {
            const el = toElement('<h1>A</h1><h6>Deep</h6>');
            const md = convertToMarkdown(el);
            expect(md).toContain('## A');
            // h6 + 1 = 7, clamped to 6
            expect(md).toContain('###### Deep');
        });

        it('no adjustment when highest is h2', () => {
            const el = toElement('<h2>A</h2><h3>B</h3>');
            const md = convertToMarkdown(el);
            expect(md).toContain('## A');
            expect(md).toContain('### B');
        });

        it('no adjustment when no headings exist', () => {
            const el = toElement('<p>Just a paragraph</p>');
            const md = convertToMarkdown(el);
            expect(md).toBe('Just a paragraph');
        });
    });

    // ===== Inline formatting =====
    describe('inline formatting', () => {
        it('converts bold', () => {
            const el = toElement('<p><strong>bold</strong></p>');
            const md = convertToMarkdown(el);
            expect(md).toContain('**bold**');
        });

        it('converts <b> as bold', () => {
            const el = toElement('<p><b>bold</b></p>');
            const md = convertToMarkdown(el);
            expect(md).toContain('**bold**');
        });

        it('converts italic', () => {
            const el = toElement('<p><em>italic</em></p>');
            const md = convertToMarkdown(el);
            expect(md).toContain('*italic*');
        });

        it('converts <i> as italic', () => {
            const el = toElement('<p><i>italic</i></p>');
            const md = convertToMarkdown(el);
            expect(md).toContain('*italic*');
        });

        it('converts inline code', () => {
            const el = toElement('<p>use <code>npm install</code> to install</p>');
            const md = convertToMarkdown(el);
            expect(md).toContain('`npm install`');
        });
    });

    // ===== Code blocks =====
    describe('code blocks', () => {
        it('converts pre>code with language', () => {
            const el = toElement('<pre><code class="language-javascript">const x = 1;</code></pre>');
            const md = convertToMarkdown(el);
            expect(md).toContain('```javascript');
            expect(md).toContain('const x = 1;');
            expect(md).toContain('```');
        });

        it('converts pre>code without language', () => {
            const el = toElement('<pre><code>plain text</code></pre>');
            const md = convertToMarkdown(el);
            expect(md).toContain('```\nplain text\n```');
        });

        it('preserves YAML content in code blocks (span inside pre>code)', () => {
            const html = '<pre><code class="language-yaml"><span>model</span>:\n  <span>default</span>: glm-5.1\n  <span>provider</span>: custom</code></pre>';
            const el = toElement(html);
            const md = convertToMarkdown(el);
            expect(md).toContain('```yaml');
            expect(md).toContain('model:');
            expect(md).toContain('default: glm-5.1');
            expect(md).toContain('provider: custom');
            // Should NOT have extra blank lines between key:value pairs
            expect(md).not.toMatch(/model:\n\n/);
        });

        it('preserves code block content using textContent (not walk)', () => {
            const html = '<pre><code class="language-python"><span class="hljs-keyword">def</span> <span class="hljs-title">foo</span>():\n    <span class="hljs-keyword">return</span> <span class="hljs-number">42</span></code></pre>';
            const el = toElement(html);
            const md = convertToMarkdown(el);
            expect(md).toContain('```python');
            expect(md).toContain('def foo():');
            expect(md).toContain('return 42');
        });

        it('handles Doubao code block container (skips header text like "bash" and "运行")', () => {
            // Doubao's real HTML structure: code-block container with header (language name + action buttons)
            // and content area with pre>code
            const html = `<div class="code-block-element-R6c8c0 light custom-code-block-container--bash">
                <div class="code-area-yxsM36 code-area">
                    <div class="header-wrapper-Mbk8s6">
                        <div class="header-IAeXdE">
                            <div class="title-TXcgFG"><div class="text-OkYU_0">bash</div></div>
                            <div class="action-ysQCxz"><div class="hoverable-kRHiX2">运行</div></div>
                        </div>
                    </div>
                    <div class="content-y8qlFa code-content">
                        <pre class="container-S2LAkl language-bash"><code class="language-bash"># settings.json
{
  "env": {
    "key": "value"
  }
}</code></pre>
                    </div>
                </div>
            </div>`;
            const el = toElement(html);
            const md = convertToMarkdown(el);
            // Should contain the code block with bash language
            expect(md).toContain('```bash');
            expect(md).toContain('# settings.json');
            expect(md).toContain('"key": "value"');
            // Should NOT contain header text "bash" and "运行"
            expect(md).not.toContain('运行');
            // Should not have duplicate code block markers
            const codeBlockCount = (md.match(/```/g) || []).length;
            expect(codeBlockCount).toBe(2); // opening and closing
        });

        it('handles Kimi code block container (skips header text like "bash" and "复制")', () => {
            // Kimi's real HTML structure: segment-code container with header (language name + copy button)
            // and content area with pre>code
            const html = `<div class="segment-code">
                <header class="segment-code-header">
                    <div class="segment-code-header-content">
                        <span class="segment-code-lang">bash</span>
                        <div class="simple-button size-medium">
                            <svg>...</svg>
                            <span>复制</span>
                        </div>
                    </div>
                </header>
                <div class="syntax-highlighter light segment-code-content">
                    <pre class="language-bash"><code class="language-bash">claude --provider openai \\
       --api-key "sk-dummy" \\
       --api-base-url "http://localhost:8080/v1" \\
       --model "claude-3-5-sonnet-20241022"</code></pre>
                </div>
            </div>`;
            const el = toElement(html);
            const md = convertToMarkdown(el);
            // Should contain the code block with bash language
            expect(md).toContain('```bash');
            expect(md).toContain('claude --provider openai');
            // Should NOT contain header text "bash" and "复制"
            expect(md).not.toContain('复制');
            // Should not have duplicate code block markers
            const codeBlockCount = (md.match(/```/g) || []).length;
            expect(codeBlockCount).toBe(2); // opening and closing
        });
    });

    // ===== Table wrappers (Kimi/Doubao) =====
    describe('table wrappers', () => {
        it('handles Kimi table container (skips header text like "表格")', () => {
            // Kimi's table HTML: wrapper div with header (title + buttons) and actual table
            const html = `<div class="table markdown-table">
                <header class="table-actions">
                    <div class="table-actions-content">
                        <span class="table-title">表格</span>
                        <div class="icon-button">复制</div>
                        <div class="icon-button">下载</div>
                    </div>
                </header>
                <div class="table-container">
                    <table>
                        <thead><tr><th>场景</th><th>Base URL</th></tr></thead>
                        <tbody>
                            <tr><td>OpenCode 内置 server</td><td><code class="segment-code-inline">http://localhost:8080/v1</code></td></tr>
                            <tr><td>LiteLLM 代理</td><td><code class="segment-code-inline">http://localhost:8080</code></td></tr>
                        </tbody>
                    </table>
                </div>
            </div>`;
            const el = toElement(html);
            const md = convertToMarkdown(el);
            // Should contain table content
            expect(md).toContain('| 场景 | Base URL |');
            expect(md).toContain('| OpenCode 内置 server |');
            expect(md).toContain('`http://localhost:8080/v1`');
            // Should NOT contain header text "表格", "复制", "下载"
            expect(md).not.toContain('表格');
            expect(md).not.toContain('复制');
            expect(md).not.toContain('下载');
        });
    });

    // ===== Lists =====
    describe('lists', () => {
        it('converts unordered list', () => {
            const el = toElement('<ul><li>item 1</li><li>item 2</li></ul>');
            const md = convertToMarkdown(el);
            expect(md).toContain('- item 1');
            expect(md).toContain('- item 2');
        });
    });

    // ===== Links and images =====
    describe('links and images', () => {
        it('converts links', () => {
            const el = toElement('<a href="https://example.com">click</a>');
            const md = convertToMarkdown(el);
            expect(md).toContain('[click](https://example.com/)');
        });

        it('converts images', () => {
            const el = toElement('<img src="https://example.com/img.png" alt="pic">');
            const md = convertToMarkdown(el);
            expect(md).toContain('![pic](https://example.com/img.png)');
        });
    });

    // ===== Blockquote and hr =====
    describe('blockquote and hr', () => {
        it('converts blockquote', () => {
            const el = toElement('<blockquote>quote text</blockquote>');
            const md = convertToMarkdown(el);
            expect(md).toContain('> quote text');
        });

        it('converts hr', () => {
            const el = toElement('<hr>');
            const md = convertToMarkdown(el);
            expect(md).toContain('---');
        });
    });

    // ===== Tables =====
    describe('tables', () => {
        it('converts basic table', () => {
            const html = `<table>
                <tr><th>方案</th><th>优点</th><th>缺点</th></tr>
                <tr><td>SyncNos</td><td>一键</td><td>需装插件</td></tr>
            </table>`;
            const el = toElement(html);
            const md = convertToMarkdown(el);
            expect(md).toContain('| 方案 | 优点 | 缺点 |');
            expect(md).toContain('| --- | --- | --- |');
            expect(md).toContain('| SyncNos | 一键 | 需装插件 |');
        });

        it('converts table with emoji content', () => {
            const html = `<table>
                <tr><th>方案</th><th>推荐</th></tr>
                <tr><td>SyncNos</td><td>✅ 首选</td></tr>
                <tr><td>Tampermonkey</td><td>✅ 备选</td></tr>
            </table>`;
            const el = toElement(html);
            const md = convertToMarkdown(el);
            expect(md).toContain('✅ 首选');
            expect(md).toContain('✅ 备选');
        });

        it('converts table with multiple body rows', () => {
            const html = `<table>
                <tr><th>A</th><th>B</th></tr>
                <tr><td>1</td><td>2</td></tr>
                <tr><td>3</td><td>4</td></tr>
            </table>`;
            const el = toElement(html);
            const md = convertToMarkdown(el);
            expect(md).toContain('| A | B |');
            expect(md).toContain('| 1 | 2 |');
            expect(md).toContain('| 3 | 4 |');
        });
    });

    // ===== KaTeX math =====
    describe('KaTeX math', () => {
        it('converts math-inline with copy-text attribute', () => {
            const html = `<span class="math-inline" copy-text="\\(230\\text{B} = 2300\\)">
                <span class="katex"><span class="katex-html">...</span></span>
            </span>`;
            const el = toElement(html);
            const md = convertToMarkdown(el);
            // Should be cleaned: \text{B} -> B
            expect(md).toBe('230B = 2300');
        });

        it('handles list items with KaTeX math', () => {
            const html = `<ul>
                <li><strong>B = Billion</strong>，十亿</li>
                <li><span class="math-inline" copy-text="\\(230\\text{B} = 2300\\)"><span class="katex">...</span></span> 亿参数</li>
                <li><span class="math-inline" copy-text="\\(10\\text{B} = 100\\)"><span class="katex">...</span></span> 亿参数</li>
            </ul>`;
            const el = toElement(html);
            const md = convertToMarkdown(el);
            expect(md).toContain('**B = Billion**，十亿');
            // \text{B} should be cleaned to just B
            expect(md).toContain('230B = 2300');
            expect(md).toContain('10B = 100');
        });
    });

    // ===== Whitespace handling =====
    describe('whitespace', () => {
        it('collapses excessive newlines', () => {
            const el = toElement('<p>A</p><p>B</p>');
            const md = convertToMarkdown(el);
            expect(md).not.toMatch(/\n{3,}/);
        });

        it('trims leading and trailing whitespace', () => {
            const el = toElement('<p>hello</p>');
            const md = convertToMarkdown(el);
            expect(md.startsWith('hello')).toBe(true);
            expect(md.endsWith('hello')).toBe(true);
        });
    });
});

describe('htmlToMarkdown', () => {
    it('converts HTML string to markdown', () => {
        const md = htmlToMarkdown('<h2>Title</h2><p>content</p>');
        expect(md).toContain('## Title');
        expect(md).toContain('content');
    });
});

describe('isInsidePre', () => {
    it('returns true for code inside pre', () => {
        const div = document.createElement('div');
        div.innerHTML = '<pre><code class="language-js">x</code></pre>';
        const code = div.querySelector('code');
        expect(isInsidePre(code)).toBe(true);
    });

    it('returns false for code not inside pre', () => {
        const div = document.createElement('div');
        div.innerHTML = '<p><code>inline</code></p>';
        const code = div.querySelector('code');
        expect(isInsidePre(code)).toBe(false);
    });
});
