/**
 * Mọi thông tin chưa chốt nằm ở đây. Để `null` thì trang hiện nhãn "Chưa có: …";
 * điền vào là nhãn tự mất trên mọi trang.
 */
export const site = {
  name: 'DartNow',
  headline: 'Bạn alo là có ngay photo',
  description:
    'DartNow giúp bạn gọi thợ ảnh ở gần tới chụp ngay, hoặc đặt lịch với thợ và studio đã xác minh. Tiền chỉ chuyển cho thợ theo từng mốc.',
  operator: 'Dart-Photo-Co' as string | null,
  address: null as string | null,
  taxCode: null as string | null,
  email: null as string | null,
  /** Đối tác trung gian thanh toán giữ tiền của khách, ghi đúng tên pháp lý. */
  paymentPartner: null as string | null,
  /** Nơi đặt máy chủ (quốc gia). */
  hosting: null as string | null,
  /** Link cửa hàng; có link thì trang chủ tự hiện nút tải. */
  android: null as string | null,
  ios: null as string | null,
  legalUpdated: '26/12/2026',
};

/** Còn thiếu thông tin bắt buộc thì trang pháp lý là bản nháp và không cho lập chỉ mục. */
export const legalIsDraft = [site.operator, site.address, site.email, site.paymentPartner, site.hosting].some((v) => v === null);

/** Đường dẫn nội bộ có kèm `base`. */
export const href = (path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}`;
