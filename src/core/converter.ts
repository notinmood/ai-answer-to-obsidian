export function isInsidePre(node: Node): boolean {
    let parent = node.parentElement;
    while (parent) {
        if (parent.tagName.toLowerCase() === 'pre') return true;
        parent = parent.parentElement;
    }
    return false;
}

export function convertToMarkdown(element: Element): string {
    let result = '';

    function walk(node: Node): void {
        if (node.nodeType === Node.TEXT_NODE) {
            result += node.textContent;
            return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return;

        const el = node as Element;
        const tag = el.tagName.toLowerCase();

        const copyText = el.getAttribute && el.getAttribute('copy-text');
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
            case 'p': case 'span': node.childNodes.forEach(walk); result += '\n\n'; break;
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
                // Check if pre has direct code child element (standard structure: pre > code)
                const preChildren = el.children;
                let hasDirectCodeChild = false;
                let codeEl: Element | null = null;
                for (const child of preChildren) {
                    if (child.tagName.toLowerCase() === 'code') {
                        hasDirectCodeChild = true;
                        codeEl = child;
                        break;
                    }
                }
                if (hasDirectCodeChild && codeEl) {
                    // Standard structure: pre > code - use code's textContent only
                    const codeText = codeEl.textContent || '';
                    const preCode = codeEl;
                    let lang = '';
                    if (preCode.className) {
                        const match = preCode.className.match(/language-(\w+)/);
                        if (match) lang = match[1];
                    }
                    result += '\n```' + lang + '\n' + codeText + '\n```\n\n';
                    break;
                }
                // For pre without direct code child (e.g., Doubao's nested structure with header),
                // fall through to default to skip this pre and let traversal handle inner pre>code
                node.childNodes.forEach(walk);
                break;
            case 'div': {
                // Check if this div is a code block wrapper (e.g., Doubao wraps pre>code in a container
                // with a header area showing language name and action buttons like "运行")
                // In such cases, only process pre subtree to avoid leaking header text into markdown
                const divClass = el.className || '';
                if (divClass && /\bcode[-_]?block|\bcode[-_]?area|\bcustom[-_]?code|\bsegment[-_]?code/i.test(divClass)) {
                    const preInDiv = el.querySelector('pre');
                    if (preInDiv) {
                        walk(preInDiv);
                        result += '\n\n';
                        break;
                    }
                }
                // Check if this div is a table wrapper (e.g., Kimi wraps table in a container
                // with a header showing "表格" title and copy/download buttons)
                if (divClass && /\bmarkdown[-_]?table|\btable[-_]?wrapper/i.test(divClass)) {
                    const tableInDiv = el.querySelector('table');
                    if (tableInDiv) {
                        walk(tableInDiv);
                        result += '\n\n';
                        break;
                    }
                }
                node.childNodes.forEach(walk);
                result += '\n\n';
                break;
            }
            case 'ul': result += '\n'; node.childNodes.forEach(walk); result += '\n'; break;
            case 'ol': result += '\n'; node.childNodes.forEach(walk); result += '\n'; break;
            case 'li': result += '- '; node.childNodes.forEach(walk); result += '\n'; break;
            case 'a': result += '['; node.childNodes.forEach(walk); result += '](' + ((node as HTMLAnchorElement).href || '') + ')'; break;
            case 'img': result += '![' + ((node as HTMLImageElement).alt || 'image') + '](' + ((node as HTMLImageElement).src || '') + ')'; break;
            case 'blockquote': result += '> '; node.childNodes.forEach(walk); result += '\n\n'; break;
            case 'hr': result += '\n---\n\n'; break;
            case 'table': {
                const rows: string[] = [];
                const trs = (node as HTMLTableElement).querySelectorAll('tr');
                trs.forEach((tr) => {
                    const cells = tr.querySelectorAll('th, td');
                    const rowText = '| ' + Array.from(cells).map((cell) => {
                        // Extract text content, preserve inline formatting
                        let text = '';
                        cell.childNodes.forEach((child) => {
                            if (child.nodeType === Node.TEXT_NODE) {
                                text += child.textContent;
                            } else if (child.nodeType === Node.ELEMENT_NODE) {
                                const childEl = child as Element;
                                const childTag = childEl.tagName.toLowerCase();
                                if (childTag === 'strong' || childTag === 'b') {
                                    text += '**' + child.textContent + '**';
                                } else if (childTag === 'em' || childTag === 'i') {
                                    text += '*' + child.textContent + '*';
                                } else if (childTag === 'code') {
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
        const offset = highestLevel === 1 ?1 : -1;
        md = md.replace(/^(#{1,6})\s/gm, function(match, hashes) {
            const newLevel = Math.max(1, Math.min(6, hashes.length + offset));
            return '#'.repeat(newLevel) + ' ';
        });
    }

    return md;
}

export function htmlToMarkdown(html: string): string {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return convertToMarkdown(temp);
}
