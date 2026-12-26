# Thiết kế landing page DartNow

Ngày 2026-12-26. Chủ dự án duyệt hướng làm trong chat cùng ngày.

- **Mục tiêu:** giới thiệu app cho khách và thợ, có đủ thông tin sản phẩm, điều khoản, quyền riêng tư, hoàn huỷ, xoá tài khoản.
- **Không làm:** đăng ký tài khoản, biểu mẫu, theo dõi người xem, số liệu hay lời khen chưa có thật.
- **Chủ dự án quyết:** repo `dart-photo/landing-page`; câu mở đầu "Bạn alo là có ngay photo" (thay slogan cũ, chỉ trên trang này).
- **Cách làm:** Astro xuất HTML tĩnh (chọn). HTML thuần thì lặp header, footer; Next.js thì thừa cho trang tĩnh.
- **Giao diện:** token nền sáng của `booking/design-system`, chữ Fraunces và Be Vietnam Pro như app. Điểm nhấn: cánh chuồn chuồn của logo sau hai điện thoại ở phần mở đầu; phần tiền theo mốc trên nền tối. Gợi ý bảng màu đen trắng của ui-ux-pro-max không dùng, để khớp thương hiệu.
- **Thông tin thiếu:** tập trung ở `src/site.ts`, hiện thành nhãn "Chưa có: …".
- **Bên giữ tiền (chủ dự án quyết 2026-12-26):** đối tác trung gian thanh toán, không phải DartNow. Còn thiếu tên đối tác.
- **Đề xuất cần luật sư xem:** đồng ý của người giám hộ, giới hạn trách nhiệm, quyền dùng ảnh, luật áp dụng. Các mục này không có trong quy định gốc.
