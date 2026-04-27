export const CONFIG = {
    apiKey: 'e648dc3391038dd7caa51ef9c612264a575fbb73fa0b805e58ebb46a0806f577',
    apiBaseUrl: 'http://127.0.0.1:27123',
    savePath: 'Inbox/doubao',
    buttonText: '保存到Obsidian',
    buttonTextSaving: '保存中...',
    buttonTextSaved: '已保存',
    buttonTextFailed: '保存失败'
};

export function initConfig() {
    const savedKey = GM_getValue('obsidian_api_key', '');
    if (savedKey) {
        CONFIG.apiKey = savedKey;
    }
}
