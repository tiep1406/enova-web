import sanitizeHtml from 'sanitize-html'

import { ALLOWED_STYLES } from './rich-style'

// Lọc HTML do người không phải quản trị viên soạn: giữ định dạng, bỏ mã chạy được
// (script, sự kiện on*, javascript:, iframe, form…).
export const cleanHtml = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'figure', 'figcaption', 'h1', 'h2', 'u', 's', 'sub', 'sup', 'del', 'ins'],
    allowedAttributes: {
      '*': ['class', 'style', 'id', 'title', 'align', 'data-fmt'],
      a: ['href', 'target', 'rel', 'name'],
      img: ['src', 'alt', 'width', 'height', 'loading', 'decoding'],
      table: ['border', 'cellpadding', 'cellspacing', 'width'],
      th: ['colspan', 'rowspan', 'scope', 'width'],
      td: ['colspan', 'rowspan', 'width'],
      ol: ['start', 'type'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesAppliedToAttributes: ['href', 'src'],
    allowProtocolRelative: false,
    parseStyleAttributes: false,
    transformTags: {
      a: (tagName, attribs) => ({ tagName, attribs: attribs.target === '_blank' ? { ...attribs, rel: 'noopener noreferrer' } : attribs }),
    },
  })

// Lọc mô tả sản phẩm khi hiển thị: như trên nhưng cho nhúng video YouTube.
export const cleanDescription = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'figure', 'figcaption', 'h2', 'u', 'sub', 'sup', 'iframe'],
    allowedAttributes: {
      '*': ['style', 'data-fmt'],
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
      iframe: ['src', 'width', 'height', 'allowfullscreen', 'loading', 'title'],
      th: ['colspan', 'rowspan'],
      td: ['colspan', 'rowspan'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedIframeHostnames: ['www.youtube.com', 'www.youtube-nocookie.com'],
    allowProtocolRelative: false,
    // Chỉ giữ style trên phần tử do nút định dạng tạo ra (có data-fmt), và chỉ vài thuộc tính chữ.
    allowedStyles: { '*': ALLOWED_STYLES },
    transformTags: {
      '*': (tagName, attribs) => {
        if (!('data-fmt' in attribs)) delete attribs.style
        return { tagName, attribs }
      },
    },
  })
