import { defineConfig } from 'astro/config';

// Khi có tên miền riêng: đổi `site`, bỏ `base`, thêm public/CNAME.
export default defineConfig({
  site: 'https://dart-photo.github.io',
  base: '/landing-page',
  trailingSlash: 'always',
});
