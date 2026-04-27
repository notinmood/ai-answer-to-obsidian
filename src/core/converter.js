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
