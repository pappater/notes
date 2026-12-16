import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {assignShortCodes, parseIsoDateForPost, slugifyPostId} from './src/lib/shortCode.ts';

function collectMarkdownFiles(dir: string, rootDir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectMarkdownFiles(full, rootDir, out);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      out.push(path.relative(rootDir, full).replace(/\\/g, '/'));
    }
  }
  return out;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractPostMetaForRedirect(raw: string, relPath: string): {
  id: string;
  date: string;
  filename: string;
  title: string;
  excerpt: string;
} {
  const normalized = raw.replace(/^\uFEFF/, '');
  const fm = normalized.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  let rawTitle = '';
  let rawDate = '';
  let body = normalized;

  if (fm) {
    body = fm[2];
    for (const line of fm[1].split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
      if (!m) continue;
      const key = m[1].toLowerCase();
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key === 'title') rawTitle = val;
      if (key === 'date') rawDate = val;
    }
  }

  const filename = path.basename(relPath);
  const id = slugifyPostId(relPath, '_posts');
  const date = parseIsoDateForPost(rawDate, filename);
  const plain = body
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`[\]()-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const excerpt = plain.length > 160 ? `${plain.slice(0, 157).trim()}...` : plain;

  return {
    id,
    date,
    filename,
    title: rawTitle || filename.replace(/\.md$/i, ''),
    excerpt: excerpt || 'Essay from IN TRANSIT archive.',
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and generates permanent GitHub Pages short-URL redirect pages
      {
        name: 'copy-assets-and-short-urls',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          if (!fs.existsSync(distDir)) return;

          const postsDir = path.resolve(__dirname, '_posts');
          const relFiles = collectMarkdownFiles(postsDir, __dirname);
          const metas = relFiles.map((rel) =>
            extractPostMetaForRedirect(fs.readFileSync(path.resolve(__dirname, rel), 'utf8'), rel)
          );
          const codeById = assignShortCodes(metas);

          for (const meta of metas) {
            const code = codeById.get(meta.id);
            if (!code) continue;
            const slugDir = path.join(distDir, code);
            fs.mkdirSync(slugDir, {recursive: true});

            const safeTitle = escapeHtml(meta.title);
            const safeDesc = escapeHtml(meta.excerpt);
            const redirectUrl = `../?p=${encodeURIComponent(code)}`;

            const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" type="image/svg+xml" href="../favicon.svg" />
    <title>${safeTitle} — IN TRANSIT</title>
    <meta name="description" content="${safeDesc}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:type" content="article" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta http-equiv="refresh" content="0;url=${redirectUrl}" />
  </head>
  <body>
    <script>
      window.location.replace('${redirectUrl}' + window.location.hash);
    </script>
    <noscript>
      <p><a href="${redirectUrl}">Open essay: ${safeTitle}</a></p>
    </noscript>
  </body>
</html>
`;
            fs.writeFileSync(path.join(slugDir, 'index.html'), html, 'utf8');
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return;
            if (id.includes('/firebase/') || id.includes('@firebase/')) return 'vendor-firebase';
            if (
              id.includes('react-markdown') ||
              id.includes('remark-') ||
              id.includes('unified') ||
              id.includes('micromark') ||
              id.includes('mdast') ||
              id.includes('hast')
            ) {
              return 'vendor-markdown';
            }
            if (
              id.includes('/motion/') ||
              id.includes('framer-motion') ||
              id.includes('/gsap/') ||
              id.includes('/lenis/')
            ) {
              return 'vendor-motion';
            }
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('scheduler')) {
              return 'vendor-react';
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
