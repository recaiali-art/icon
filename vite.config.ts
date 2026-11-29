import { defineConfig, type Plugin, type UserConfig } from 'vite';

/** Derlenen tüm dosyaların listesini precache.json olarak yazar; service worker bunları önbelleğe alır. */
function precache(): Plugin {
  return {
    name: 'icon-precache',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html');
      this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify(files) });
    },
  };
}

// Relative base so the build works under any GitHub Pages path.
// Icon-library weights are deliberately large lazy chunks (~180 KB gzipped each).
// `test` alanı Vitest içindir; Vite'ın türlerinde yok.
export default defineConfig({
  base: './',
  // paperjs-offset 'paper' içe aktarır; editörle aynı Paper örneğini (paper-core) kullansın.
  resolve: { alias: [{ find: /^paper$/, replacement: 'paper/dist/paper-core' }] },
  build: { chunkSizeWarningLimit: 1200 },
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  plugins: [precache()],
  // Testlerde de paperjs-offset aynı Paper örneğini görsün (yukarıdaki takma ad uygulansın).
  test: { server: { deps: { inline: ['paperjs-offset'] } } },
} as UserConfig);
