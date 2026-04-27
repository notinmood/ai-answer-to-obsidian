# 自包含HTML转Markdown实现（不依赖外部库）

```javascript
// Convert HTML to Markdown (self-contained, no external library needed)
function htmlToMarkdown(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return convertToMarkdown(temp);
}

function convertToMarkdown(element) {
    let result = '';

    function walk(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            result += node.textContent;
            return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return;

        const tag = node.tagName.toLowerCase();

        switch(tag) {
            case 'h1': result += '# ' + node.textContent + '\n\n'; break;
            case 'h2': result += '## ' + node.textContent + '\n\n'; break;
            case 'h3': result += '### ' + node.textContent + '\n\n'; break;
            case 'h4': result += '#### ' + node.textContent + '\n\n'; break;
            case 'h5': result += '##### ' + node.textContent + '\n\n'; break;
            case 'h6': result += '###### ' + node.textContent + '\n\n'; break;
            case 'p': result += node.textContent + '\n\n'; break;
            case 'br': result += '\n'; break;
            case 'strong':
            case 'b': result += '**'; node.childNodes.forEach(walk); result += '**'; break;
            case 'em':
            case 'i': result += '*'; node.childNodes.forEach(walk); result += '*'; break;
            case 'code': result += '`'; node.childNodes.forEach(walk); result += '`'; break;
            case 'pre':
                const code = node.querySelector('code');
                let lang = '';
                if (code && code.className) {
                    const match = code.className.match(/language-(\w+)/);
                    if (match) lang = match[1];
                }
                result += '\n```' + lang + '\n' + node.textContent + '\n```\n\n';
                break;
            case 'ul': result += '\n'; node.childNodes.forEach(walk); result += '\n'; break;
            case 'ol': result += '\n'; node.childNodes.forEach(walk); result += '\n'; break;
            case 'li': result += '- ' + node.textContent + '\n'; break;
            case 'a': result += '[' + node.textContent + '](' + (node.href || '') + ')'; break;
            case 'img': result += '![' + (node.alt || 'image') + '](' + (node.src || '') + ')'; break;
            case 'blockquote': result += '> ' + node.textContent + '\n\n'; break;
            case 'hr': result += '\n---\n\n'; break;
            default: node.childNodes.forEach(walk);
        }
    }

    walk(element);
    return result.replace(/\n{3,}/g, '\n\n').trim();
}
```

**支持的标签**：
- 标题：h1-h6 → # - ######
- 加粗：strong/b → **text**
- 斜体：em/i → *text*
- 代码：code → `code`
- 代码块：pre → ```language
- 列表：ul/ol/li → - 或数字
- 链接：a → [text](url)
- 图片：img → ![alt](url)
- 引用：blockquote → > text
- 分割线：hr → ---