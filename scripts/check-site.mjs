// Kiểm tra bản build: liên kết nội bộ và neo có thật, ảnh có alt, mỗi trang đúng một h1, id không trùng.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const base = '/landing-page/';
const pages = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'));
const read = (f) => readFileSync(join('dist', f), 'utf8');
const errors = [];

for (const page of pages) {
  const html = read(page);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  if (new Set(ids).size !== ids.length) errors.push(`${page}: trùng id`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) errors.push(`${page}: cần đúng một h1`);
  for (const [img] of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt(=|\s|>)/.test(img)) errors.push(`${page}: ảnh thiếu alt`);
  for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(url)) continue;
    const [path, hash] = url.split('#');
    let target = page;
    if (path) {
      if (!path.startsWith(base)) { errors.push(`${page}: thiếu base ở ${url}`); continue; }
      target = path.slice(base.length);
      if (target === '' || target.endsWith('/')) target += 'index.html';
      if (!existsSync(join('dist', target))) { errors.push(`${page}: liên kết hỏng ${url}`); continue; }
    }
    if (hash && !read(target).includes(`id="${hash}"`)) errors.push(`${page}: neo hỏng ${url}`);
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Đạt: ${pages.length} trang.`);
