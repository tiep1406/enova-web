/** Tiện ích sinh HTML an toàn, dùng chung cho mọi nơi dựng chuỗi HTML ở máy chủ. */

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Thoát ký tự đặc biệt cho nội dung văn bản và giá trị thuộc tính. */
export const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c])

/** Đường dẫn do người dùng nhập: chỉ cho phép nội bộ, http(s), tel, mailto, neo trong trang. */
export const safeUrl = (value: unknown, fallback = '/') => {
  const s = String(value || '').trim()
  return esc(/^(\/(?!\/)|https?:\/\/|tel:|mailto:|#)/i.test(s) ? s : fallback)
}

/** Thuộc tính mở tab mới cho liên kết ra ngoài. */
export const externalAttrs = (href: string) => (/^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '')

/** Thẻ dữ liệu có cấu trúc (JSON-LD). Ký tự "<" được mã hóa để không thể đóng thẻ script. */
export const jsonLdScript = (data: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
