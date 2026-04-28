/**
 * 清理文件名，移除非法字符并限制长度
 */
export function sanitizeFilename(filename: string): string {
    // 替换非法字符为短横线
    let cleaned = filename.replace(/[\\/:*?"<>|]/g, '-');

    // 替换空格为下划线
    cleaned = cleaned.replace(/\s+/g, '_');

    // 截断到100个字符
    if (cleaned.length > 100) {
        cleaned = cleaned.substring(0, 100);
    }

    return cleaned;
}
