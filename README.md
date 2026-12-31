# DartNow landing page

Trang giới thiệu [DartNow](https://github.com/dart-photo/booking) và các trang pháp lý. Astro, xuất HTML tĩnh, chạy trên GitHub Pages: <https://dart-photo.github.io/landing-page/>.

```bash
npm install
npm run dev                      # http://localhost:4321/landing-page/
npm run build && npm run check   # build rồi kiểm tra liên kết, ảnh, tiêu đề
```

Đẩy lên `main` là tự triển khai.

## Trước khi ra mắt

1. Điền các giá trị `null` trong [src/site.ts](src/site.ts): đơn vị vận hành, địa chỉ, mã số thuế, email, đơn vị giữ tiền, nơi đặt máy chủ, link cửa hàng. Nhãn "Chưa có: …" tự mất.
2. Bổ sung mục 4 (phí, thanh toán, hoàn tiền) trong `src/pages/dieu-khoan.astro`. Trang không nêu tiền và giá ở nơi nào khác.
3. Nhờ luật sư rà soát ba trang pháp lý. Khi các trường bắt buộc đã đủ, nhãn "Bản nháp" và `noindex` tự mất, nên chỉ điền sau khi văn bản đã được duyệt.

## Nguồn nội dung

Quy định lấy từ `docs/legal/terms-and-help-notes.md` trong repo `booking`. Khi quy định ở đó đổi, sửa trang tương ứng và `legalUpdated` trong `src/site.ts`. Màn hình trong `src/assets/screens/` chụp từ `docs/design/ui-mock.html` của repo `booking`, nền sáng.

## Nền sáng, nền tối và cảnh 3D

- Màu khai báo ở đầu `src/styles/global.css`. Mặc định theo máy, nút ở đầu trang ghi đè và lưu trong trình duyệt.
- Mỗi màn hình app có hai tệp trong `src/assets/screens`: `ten.webp` và `ten-dark.webp`.
- Cảnh Three.js nằm ở `src/scripts` (`hero`, `rate-scene`, `terrain`), chỉ tải khi sắp cuộn tới, dừng khi khuất màn hình và đứng yên khi máy bật giảm chuyển động. Không có WebGL thì trang dùng hình phẳng.
