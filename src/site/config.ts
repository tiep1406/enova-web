/** Hằng số của website công khai. */

export const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

/** Địa chỉ viết sẵn trong thẻ <head> của nội dung; được thay bằng SITE_URL khi hiển thị. */
export const BASE_PLACEHOLDER = 'https://enovatech.com.vn'

/** Nạp sau cùng để ghi đè CSS gốc. Tăng số ?v= mỗi khi sửa file. */
export const OVERRIDE_STYLESHEETS =
  '<link rel="stylesheet" href="/assets/css/mobile.css?v=4"><link rel="stylesheet" href="/assets/css/enova.css?v=7">'

/** Chuyển trang mượt: tải trước trang khi rê chuột và hiệu ứng chuyển cảnh. */
export const SMOOTH_NAVIGATION =
  '<style>@view-transition{navigation:auto}@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}}</style>' +
  '<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/admin*"}},{"not":{"href_matches":"/cms*"}},{"not":{"href_matches":"/api/*"}},{"not":{"href_matches":"/assets/*"}}]},"eagerness":"moderate"}]}</script>'
