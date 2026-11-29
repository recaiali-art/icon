import { defineConfig, type Plugin } from 'vite';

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
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1200 },
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  plugins: [precache()],
});
