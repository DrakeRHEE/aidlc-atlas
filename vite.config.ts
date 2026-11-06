import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiPort = process.env.ATLAS_PORT ?? '4780';

/**
 * U4 (cicd-pipeline.md item 5, NFR9.11): react-markdown, remark-gfm and every package they pull
 * in, read from package-lock.json so the list follows the installed tree. These go into one
 * chunk named `markdown`, reached only through the viewer's dynamic import().
 */
function markdownPackages(): ReadonlySet<string> {
  const lock = JSON.parse(
    readFileSync(new URL('./package-lock.json', import.meta.url), 'utf8'),
  ) as {
    packages: Record<string, { dependencies?: Record<string, string> }>;
  };
  const found = new Set<string>();
  const queue = ['react-markdown', 'remark-gfm'];
  while (queue.length > 0) {
    const name = queue.pop()!;
    const entry = lock.packages[`node_modules/${name}`];
    if (found.has(name) || !entry) continue;
    found.add(name);
    queue.push(...Object.keys(entry.dependencies ?? {}));
  }
  return found;
}

const MARKDOWN_PACKAGES = markdownPackages();

/** U8 (NFR1.67): the export libraries of the `report-export` chunk. */
const REPORT_EXPORT_PACKAGES: ReadonlySet<string> = new Set(['html-to-image', 'jspdf']);

/** The package name of a module id inside node_modules, or null. */
function packageOf(id: string): string | null {
  const normalized = id.split('\\').join('/');
  const at = normalized.lastIndexOf('/node_modules/');
  if (at === -1) return null;
  const parts = normalized.slice(at + '/node_modules/'.length).split('/');
  const first = parts[0] ?? '';
  return first.startsWith('@') ? `${first}/${parts[1] ?? ''}` : first;
}

// Web UI build (performance-design.md, security-design.md):
// - assetsInlineLimit 0: the build generates no data: URIs; the CSP's only image exception
//   (img-src data:) is for the U8 report export, whose pictures are made in the browser;
// - hashed asset names (Vite default) allow one-year caching of /assets/*;
// - U4: a manifest (dist/web/.vite/manifest.json) for scripts/check-bundle.mjs, and the
//   markdown packages in their own `markdown` chunk (Vite 8 / Rolldown codeSplitting groups,
//   the successor of Rollup's manualChunks);
// - the dev server stays on 127.0.0.1 and forwards /api to Fastify with the Host header
//   unchanged (Fastify allows the Vite origin only when ATLAS_DEV=1).
export default defineConfig({
  root: 'src/web',
  plugins: [react()],
  build: {
    outDir: '../../dist/web',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    sourcemap: false,
    manifest: true,
    // Served from this computer only; there is no bundle-size target for the first screen
    // (performance-requirements.md); the markdown chunk has its own limit (check:bundle).
    chunkSizeWarningLimit: 4096,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'markdown',
              // Only the markdown packages themselves: their shared dependencies (React)
              // stay where the app's first screen already has them.
              includeDependenciesRecursively: false,
              test: (id: string) => {
                const pkg = packageOf(id);
                return pkg !== null && MARKDOWN_PACKAGES.has(pkg);
              },
            },
            {
              // U8 (NFR1.67): the two export libraries, reached only through the report
              // screen's import() of export/render.ts. Their own optional imports (jsPDF's
              // html2canvas, dompurify, canvg) stay separate lazy chunks nobody loads.
              name: 'report-export',
              includeDependenciesRecursively: false,
              test: (id: string) => {
                const pkg = packageOf(id);
                return pkg !== null && REPORT_EXPORT_PACKAGES.has(pkg);
              },
            },
            {
              // U9 (NFR10.31, NFR10.33): every module the first screen already loads (Rolldown's
              // '$initial' tag) stays with the entry. Without this, the shared modules of the
              // first lazy screens that use Cloudscape parts (button, space-between) became
              // separate common chunks with their own CSS, and the entry load grew from 3 to
              // 10 files (+12.5 KB gzip). Lowest priority, so markdown and report-export
              // above still take their packages first; the U9 screens stay lazy chunks.
              name: 'initial',
              tags: ['$initial'],
              priority: -1,
            },
          ],
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false },
    },
  },
});
