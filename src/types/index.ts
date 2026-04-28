// 油猴 API 类型声明
// Tampermonkey/Greasemonkey global functions

declare const GM_xmlhttpRequest: (options: GMXmlHttpRequestOptions) => void;
declare const GM_setValue: (name: string, value: string) => void;
declare const GM_getValue: (name: string, defaultValue?: string) => string;

interface GMXmlHttpRequestOptions {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'HEAD' | 'OPTIONS';
    url: string;
    headers?: Record<string, string>;
    data?: string | FormData | Document | Blob;
    timeout?: number;
    onload?: (response: GMXmlHttpRequestResponse) => void;
    onerror?: () => void;
    ontimeout?: () => void;
}

interface GMXmlHttpRequestResponse {
    status: number;
    statusText: string;
    responseText: string;
    responseHeaders?: string;
    readyState: number;
}
