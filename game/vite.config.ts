import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  // Đường dẫn tương đối: chạy được ở thư mục con (GitHub Pages) lẫn server nội bộ.
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: {
    host: '127.0.0.1',
    // Hình, font nằm ở ../assets (dùng chung cho cả nhóm), ngoài thư mục game/.
    fs: { allow: ['..'] },
  },
  preview: { host: '127.0.0.1' },
  build: {
    target: 'es2022',
    // Phaser nạp hình và font bằng đường dẫn, nên không nhúng base64 vào JS.
    assetsInlineLimit: 0,
    // Riêng Phaser đã khoảng 1,2 MB sau khi nén mã.
    chunkSizeWarningLimit: 1600,
  },
});
