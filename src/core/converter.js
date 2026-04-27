export function isInsidePre(node) {
    let parent = node.parentElement;
    while (parent) {
        if (parent.tagName.toLowerCase() === 'pre') return true;
        parent = parent.parentElement;
    }
    return false;
}

export function convertToMarkdown(element) {
    let result = '';

    function walk(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            result += node.textContent;
            return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return;

        const tag = node.tagName.toLowerCase();

        const copyText = node.getAttribute && node.getAttribute('copy-text');
        if (copyText !== null) {
            // Extract readable text from LaTeX formula like \(230\text{B} = 2300\)
            let cleaned = copyText
                .replace(/\\\((.*?)\\\)/, '$1')
                .replace(/\\\[\s*(.*?)\s*\\\]/g, '$1')
                .replace(/\$\$(.*?)\$\$/g, '$1')
                .replace(/\$(.*?)\$/g, '$1')
                // Handle LaTeX text commands: \text{...}, \mathbf{...}, \mathit{...}
                .replace(/\\text\s*\{([^}]*)\}/g, '$1')
                .replace(/\\mathbf\s*\{([^}]*)\}/g, '$1')
                .replace(/\\mathit\s*\{([^}]*)\}/g, '$1')
                .replace(/\\emph\s*\{([^}]*)\}/g, '$1')
                .replace(/\\textit\s*\{([^}]*)\}/g, '$1')
                .replace(/\\textbf\s*\{([^}]*)\}/g, '$1')
                .replace(/\\texttt\s*\{([^}]*)\}/g, '$1')
                // Remove remaining LaTeX commands with braces: \command{...}
                .replace(/\\[a-zA-Z]+\s*\{[^}]*\}/g, '')
                // Remove remaining LaTeX commands without braces
                .replace(/\\[,;:\!]/g, '')
                .replace(/\\ /g, ' ')
                .replace(/\\quad/g, ' ')
                .replace(/\\qquad/g, '  ');
            result += cleaned;
            return;
        }

        switch(tag) {
            case 'h1': result += '# '; node.childNodes.forEach(walk); result += '\n\n'; break;
            case 'h2': result += '## '; node.childNodes.forEach(walk); result += '\n\n'; break;
            case 'h3': result += '### '; node.childNodes.forEach(walk); result += '\n\n'; break;
            case 'h4': result += '#### '; node.childNodes.forEach(walk); result += '\n\n'; break;
            case 'h5': result += '##### '; node.childNodes.forEach(walk); result += '\n\n'; break;
            case 'h6': result += '###### '; node.childNodes.forEach(walk); result += '\n\n'; break;
            case 'p': case 'div': case 'span': node.childNodes.forEach(walk); result += '\n\n'; break;
            case 'br': result += '\n'; break;
            case 'strong':
            case 'b': result += '**'; node.childNodes.forEach(walk); result += '**'; break;
            case 'em':
            case 'i': result += '*'; node.childNodes.forEach(walk); result += '*'; break;
            case 'code':
                if (isInsidePre(node)) {
                    break;
                }
                result += '`';
                node.childNodes.forEach(walk);
                result += '`';
                break;
            case 'pre':
                const preCode = node.querySelector('code');
                let lang = '';
                if (preCode && preCode.className) {
                    const match = preCode.className.match(/language-(\w+)/);
                    if (match) lang = match[1];
                }
                result += '\n```' + lang + '\n' + node.textContent + '\n```\n\n';
                break;
            case 'ul': result += '\n'; node.childNodes.forEach(walk); result += '\n'; break;
            case 'ol': result += '\n'; node.childNodes.forEach(walk); result += '\n'; break;
            case 'li': result += '- '; node.childNodes.forEach(walk); result += '\n'; break;
            case 'a': result += '['; node.childNodes.forEach(walk); result += '](' + (node.href || '') + ')'; break;
            case 'img': result += '![' + (node.alt || 'image') + '](' + (node.src || '') + ')'; break;
            case 'blockquote': result += '> '; node.childNodes.forEach(walk); result += '\n\n'; break;
            case 'hr': result += '\n---\n\n'; break;
            case 'table': {
                const rows = [];
                const trs = node.querySelectorAll('tr');
                trs.forEach(tr => {
                    const cells = tr.querySelectorAll('th, td');
                    const rowText = '| ' + Array.from(cells).map(cell => {
                        // Extract text content, preserve inline formatting
                        let text = '';
                        cell.childNodes.forEach(child => {
                            if (child.nodeType === Node.TEXT_NODE) {
                                text += child.textContent;
                            } else if (child.nodeType === Node.ELEMENT_NODE) {
                                const tag = child.tagName.toLowerCase();
                                if (tag === 'strong' || tag === 'b') {
                                    text += '**' + child.textContent + '**';
                                } else if (tag === 'em' || tag === 'i') {
                                    text += '*' + child.textContent + '*';
                                } else if (tag === 'code') {
                                    text += '`' + child.textContent + '`';
                                } else {
                                    text += child.textContent;
                                }
                            }
                        });
                        return text.trim().replace(/\s+/g, ' ');
                    }).join(' | ') + ' |';
                    rows.push(rowText);
                });

                if (rows.length > 0) {
                    const colCount = rows[0].split('|').length - 2; // subtract leading/trailing empty parts
                    const separator = '| ' + '--- | '.repeat(colCount - 1) + '--- |';
                    result += '\n' + rows[0] + '\n' + separator + '\n';
                    if (rows.length > 1) {
                        result += rows.slice(1).join('\n') + '\n';
                    }
                    result += '\n';
                }
                break;
            }
            default: node.childNodes.forEach(walk);
        }
    }

    walk(element);

    let md = result.replace(/\n{3,}/g, '\n\n').trim();
    const h1Match = md.match(/^#+\s/m);
    const highestLevel = h1Match ? h1Match[0].replace('#', '').length : 0;

    if (highestLevel === 1 || highestLevel === 3) {
        const offset = highestLevel === 1 ? 1 : -1;
        md = md.replace(/^(#{1,6})\s/gm, function(match, hashes) {
            const newLevel = Math.max(1, Math.min(6, hashes.length + offset));
            return '#'.repeat(newLevel) + ' ';
        });
    }

    return md;
}

export function htmlToMarkdown(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return convertToMarkdown(temp);
}
