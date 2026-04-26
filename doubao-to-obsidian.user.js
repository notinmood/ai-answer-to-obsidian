// ==UserScript==
// @name         Doubao to Obsidian
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  将豆包回答保存到Obsidian
// @author       You
// @match        https://www.doubao.com/*
// @require      https://cdn.jsdelivr.net/npm/turndown@7.1.1/dist/turndown.js
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @connect      localhost
// ==/UserScript==

(function() {
    'use strict';

    // 配置
    const CONFIG = {
        apiKey: '', // 从Tampermonkey存储读取，首次使用时设置
        apiBaseUrl: 'http://127.0.0.1:27123',
        savePath: 'Inbox/doubao',
        buttonText: '保存到Obsidian',
        buttonTextSaving: '保存中...',
        buttonTextSaved: '已保存',
        buttonTextFailed: '保存失败'
    };

    // 初始化配置
    function initConfig() {
        const savedKey = GM_getValue('obsidian_api_key', '');
        if (savedKey) {
            CONFIG.apiKey = savedKey;
        }
    }

    initConfig();
})();
