// Adapter 接口将在 src/adapters/index.ts 中定义
// 这里使用临时类型，避免循环依赖
export interface Adapter {
    findAnswerContainer(actionBar: HTMLElement): HTMLElement | null;
    extractQuestionTitle(): string;
}

export function findAnswerContainer(actionBar: HTMLElement, adapter: Adapter): HTMLElement | null {
    return adapter.findAnswerContainer(actionBar);
}

export function extractQuestionTitle(adapter: Adapter): string {
    return adapter.extractQuestionTitle();
}
