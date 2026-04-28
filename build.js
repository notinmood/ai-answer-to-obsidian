import { readFileSync } from 'fs';
import { build } from 'esbuild';

const header = readFileSync('src/header.js', 'utf-8').trim();

await build({
    entryPoints: ['src/core/main.ts'],
    bundle: true,
    outfile: 'ai-answer-to-obsidian.user.js',
    format: 'esm',
    banner: { js: header + '\n\n(function() {\n"use strict";\n' },
    footer: { js: '\n})();' },
    target: ['chrome70'],
    minify: false,
    logLevel: 'info',
});
