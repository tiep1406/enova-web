import { esc, externalAttrs } from '@/shared/html/escape'

/** Nút kêu gọi hành động; chỉ hiện khi có cả chữ và đường dẫn. */
export const button = (text?: string, link?: string) =>
  text && link ? `<a class="btn btn-gold" href="${esc(link)}"${externalAttrs(link)}>${esc(text)} →</a>` : ''
