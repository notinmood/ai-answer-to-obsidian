export function sanitizeFilename(name) {
    return name
        .replace(/[\/\\?*:|"<>]/g, '-')
        .replace(/\s+/g, '_')
        .substring(0, 100);
}
