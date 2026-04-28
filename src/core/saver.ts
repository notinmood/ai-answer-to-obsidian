import { CONFIG } from './config.js';

export function saveToObsidian(content: string, filename: string, adapter: { savePath: string }): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        const path = adapter.savePath + '/' + filename + '.md';
        const url = CONFIG.apiBaseUrl + '/vault/' + encodeURIComponent(path);

        if (!CONFIG.apiKey) {
            const key = prompt('请输入Obsidian Local REST API的API Key：');
            if (key) {
                CONFIG.apiKey = key;
                GM_setValue('obsidian_api_key', key);
            } else {
                reject(new Error('未设置API Key'));
                return;
            }
        }

        const headers: Record<string, string> = {
            'Content-Type': 'text/plain',
            'Authorization': 'Bearer ' + CONFIG.apiKey
        };

        GM_xmlhttpRequest({
            method: 'PUT',
            url: url,
            headers: headers,
            data: content,
            onload: function(response) {
                if (response.status === 200 || response.status === 201 || response.status === 204) {
                    resolve(response.responseText);
                } else if (response.status === 401) {
                    reject(new Error('API Key无效，请重新设置'));
                    CONFIG.apiKey = '';
                    GM_setValue('obsidian_api_key', '');
                } else {
                    reject(new Error('保存失败: HTTP ' + response.status));
                }
            },
            onerror: function() {
                reject(new Error('无法连接到Obsidian，请确认插件已启用'));
            }
        });
    });
}
