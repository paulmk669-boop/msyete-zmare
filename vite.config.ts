import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import esbuild from 'esbuild';
import fs from 'fs';
import { transform as lightningTransform } from 'lightningcss';
import path from 'path';
import postcss from 'postcss';
import { defineConfig, type Plugin } from 'vite';

function addAndroid7CssFallbacks(rawCss: string): string {
  const root = postcss.parse(rawCss);

  // 1. Unwrap @layer blocks in source order so pre-Chrome-99 browsers (Android 7.1) apply utilities
  root.walkAtRules('layer', (atRule) => {
    if (atRule.nodes && atRule.nodes.length > 0) {
      atRule.replaceWith(atRule.nodes);
    } else {
      atRule.remove();
    }
  });

  // 2. Add physical property fallbacks before logical/modern CSS declarations
  root.walkDecls((decl) => {
    if (decl.prop === 'inset') {
      const parts = decl.value.trim().split(/\s+/);
      const t = parts[0];
      const r = parts[1] ?? t;
      const b = parts[2] ?? t;
      const l = parts[3] ?? r;
      decl.cloneBefore({ prop: 'top', value: t });
      decl.cloneBefore({ prop: 'right', value: r });
      decl.cloneBefore({ prop: 'bottom', value: b });
      decl.cloneBefore({ prop: 'left', value: l });
    } else if (decl.prop === 'inset-inline') {
      const parts = decl.value.trim().split(/\s+/);
      decl.cloneBefore({ prop: 'left', value: parts[0] });
      decl.cloneBefore({ prop: 'right', value: parts[1] ?? parts[0] });
    } else if (decl.prop === 'inset-block') {
      const parts = decl.value.trim().split(/\s+/);
      decl.cloneBefore({ prop: 'top', value: parts[0] });
      decl.cloneBefore({ prop: 'bottom', value: parts[1] ?? parts[0] });
    } else if (decl.value.includes('dvh')) {
      decl.cloneBefore({ value: decl.value.replace(/(\d+(?:\.\d+)?)dvh/g, '$1vh') });
    }
  });

  const transformed = lightningTransform({
    filename: 'misete-style.css',
    code: Buffer.from(root.toString()),
    minify: true,
    targets: {
      chrome: 52 << 16,
      android: 52 << 16,
    },
  });

  return transformed.code.toString();
}

function miseteAndroid7CompatPlugin(): Plugin {
  return {
    name: 'misete-android7-compat',
    apply: 'build',
    generateBundle(_options, bundle) {
      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type === 'chunk' && fileName.endsWith('.js')) {
          const result = esbuild.transformSync(item.code, {
            loader: 'js',
            format: 'iife',
            target: ['chrome52', 'safari11'],
            minify: true,
          });
          item.code = result.code;
        } else if (item.type === 'asset' && fileName.endsWith('.css')) {
          const sourceText =
            typeof item.source === 'string'
              ? item.source
              : Buffer.from(item.source).toString('utf8');
          item.source = addAndroid7CssFallbacks(sourceText);
        }
      }
    },
    transformIndexHtml(html) {
      return html
        .replace(
          /<script\s+type="module"(?:\s+crossorigin)?\s+src="([^"]+)">\s*<\/script>/gi,
          '<script defer src="$1"></script>'
        )
        .replace(
          /<link\s+rel="stylesheet"\s+crossorigin\s+href="([^"]+)">/gi,
          '<link rel="stylesheet" href="$1">'
        );
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      miseteAndroid7CompatPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      target: ['es2015', 'chrome52', 'safari11'],
      cssCodeSplit: false,
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
