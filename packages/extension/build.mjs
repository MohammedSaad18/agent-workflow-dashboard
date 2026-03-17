import * as esbuild from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const watch = process.argv.includes('--watch');

console.log('[1/4] Building extension host...');
/** @type {esbuild.BuildOptions} */
const hostOptions = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  outfile: 'dist/extension.js',
  external: ['vscode'],
  format: 'cjs',
  platform: 'node',
  target: 'node18',
  sourcemap: true,
  minify: !watch,
};

if (watch) {
  const ctx = await esbuild.context(hostOptions);
  await ctx.watch();
  console.log('  Watching extension host...');
} else {
  await esbuild.build(hostOptions);
  console.log('  ✓ dist/extension.js');
}

// ── 2. MCP Server CLI (standalone, bundled with all deps) ────
console.log('[2/4] Building MCP server CLI...');
await esbuild.build({
  entryPoints: [path.resolve(__dirname, '../mcp-server/src/cli.ts')],
  bundle: true,
  outfile: path.resolve(__dirname, 'dist/mcp-server.js'),
  format: 'cjs',
  platform: 'node',
  target: 'node18',
  sourcemap: false,
  minify: true,
  absWorkingDir: path.resolve(__dirname, '../mcp-server'),
});
console.log('  ✓ dist/mcp-server.js');

// ── 3. Webview JS (React dashboard, browser bundle) ──────────
console.log('[3/4] Building webview JS...');
fs.mkdirSync('dist/webview', { recursive: true });

await esbuild.build({
  entryPoints: ['webview/src/main.tsx'],
  bundle: true,
  outfile: 'dist/webview/main.js',
  format: 'esm',
  platform: 'browser',
  target: 'es2020',
  minify: !watch,
  sourcemap: watch,
  jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': watch ? '"development"' : '"production"',
  },
  alias: {
    '@agent-dash/ui': path.resolve(__dirname, '../ui/src'),
    '@agent-dash/core': path.resolve(__dirname, '../core/src'),
  },
  loader: {
    '.tsx': 'tsx',
    '.ts': 'ts',
    '.css': 'empty', // CSS is handled separately by Tailwind
  },
});
console.log('  ✓ dist/webview/main.js');

// ── 4. Webview CSS (Tailwind + globals) ──────────────────────
console.log('[4/4] Building webview CSS...');
const cssInput = fs.readFileSync(path.resolve(__dirname, 'webview/src/index.css'), 'utf-8');
const tailwindConfig = require(path.resolve(__dirname, 'tailwind.config.cjs'));

const result = await postcss([
  tailwindcss(tailwindConfig),
  autoprefixer,
]).process(cssInput, {
  from: path.resolve(__dirname, 'webview/src/index.css'),
  to: path.resolve(__dirname, 'dist/webview/style.css'),
});
fs.writeFileSync('dist/webview/style.css', result.css);
console.log('  ✓ dist/webview/style.css');

// Copy React Flow CSS
try {
  const reactFlowCssPath = require.resolve('@xyflow/react/dist/style.css');
  fs.copyFileSync(reactFlowCssPath, 'dist/webview/reactflow.css');
  console.log('  ✓ dist/webview/reactflow.css');
} catch (err) {
  console.warn('  ⚠ Could not copy React Flow CSS:', err.message);
}

console.log('\nBuild complete.');
