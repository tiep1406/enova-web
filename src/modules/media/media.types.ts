/** Một ảnh trong Thư viện, ở dạng gọn cho giao diện quản trị. */
export type MediaItem = { id: number; url: string; thumb: string; filename: string; alt: string }

export const toMediaItem = (m: any): MediaItem => ({
  id: m.id,
  url: m.url,
  thumb: m.sizes?.thumb?.url || m.url,
  filename: m.filename,
  alt: m.alt || '',
})
