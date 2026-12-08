// Số điện thoại và email viết sẵn trong template/nội dung được thay bằng giá trị trong "Thông tin chung".
// Địa chỉ, giờ làm việc và mạng xã hội để trống thì không hiển thị.
export const DEFAULTS = {
  phoneDisplay: '0975 766 069',
  phoneIntl: '+84975766069',
  zaloPhone: '0975766069',
  email: 'info@enovatech.com.vn',
  addressLong: 'Tầng 6, Toà nhà Ford, 311-313 Trường Chinh, phường Phương Liệt, TP. Hà Nội',
  addressShort: '311-313 Trường Chinh, Phương Liệt, Hà Nội',
  hours: 'Thứ 2 đến Thứ 7 từ 8h đến 18h; Thứ 7 và Chủ nhật từ 8h00 đến 17h00',
  facebook: 'https://m.me/108520260558644',
  youtube: '',
}

export type SiteSettings = typeof DEFAULTS
