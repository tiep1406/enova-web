// Ánh xạ đường dẫn của web cũ (Haravan) sang web mới, để link đã lưu và link trên Google không bị hỏng.
const PAGES = {
  'about-us': '/gioi-thieu',
  'lien-he': '/lien-he',
  'chinh-sach-bao-mat': '/chinh-sach/bao-mat',
  'chinh-sach-doi-tra': '/chinh-sach/ban-hang',
  'dieu-khoan-dich-vu': '/chinh-sach/dieu-khoan',
  'big-sale': '/khuyen-mai',
}

/** Trả về đường dẫn mới, hoặc null nếu không phải đường dẫn của web cũ. */
export function redirectOldPath(path) {
  let m
  if ((m = path.match(/^\/(?:collections\/[^/]+\/)?products\/([^/]+)$/))) return `/sp/${m[1]}`
  if ((m = path.match(/^\/collections(?:\/([^/]+))?$/))) return !m[1] || m[1] === 'all' ? '/san-pham' : `/danh-muc/${m[1]}`
  if (path === '/blogs/cac-du-an-thuc-hien') return '/du-an'
  if ((m = path.match(/^\/blogs\/[^/]+\/([^/]+)$/))) return `/kien-thuc/${m[1]}`
  if (/^\/blogs(\/[^/]+)?$/.test(path)) return '/kien-thuc'
  if ((m = path.match(/^\/pages\/([^/]+)$/))) return PAGES[m[1]] || '/'
  if (/^\/(cart|checkout|account|search)(\/.*)?$/.test(path)) return '/san-pham'
  return null
}

/** Đổi link nằm trong nội dung cũ. */
export function mapOldUrl(href) {
  const m = String(href).match(/^(?:https?:)?(?:\/\/(?:www\.)?codiensmart\.com(?:\.vn)?)?(\/[^?#]*)/i)
  if (!m || (href.startsWith('//') && !/^\/\/(www\.)?codiensmart/i.test(href))) return href
  return redirectOldPath(m[1].replace(/\/$/, '') || '/') || m[1]
}
