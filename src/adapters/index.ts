// 适配器接口定义
export interface Adapter {
    name: string;
    savePath: string;
    logPrefix: string;
    fallbackTitle: string;
    selectors: {
        actionBar: string;
        answerContent: string[];
        questionInput: string;
        chatTitle: string;
        activeSidebarChat: string;
        sidebarTitle: string;
        firstUserMsg: string;
    };
    matchUrl(hostname: string): boolean;
    findAnswerContainer(actionBar: HTMLElement): HTMLElement | null;
    extractQuestionTitle(): string;
}

import { doubaoAdapter } from './doubao.js';
import { kimiAdapter } from './kimi.js';

export const adapters: Adapter[] = [doubaoAdapter as Adapter, kimiAdapter as Adapter];
