// Định dạng chữ mà trình soạn thảo được phép tạo. Dùng chung cho admin và website.
// Phần tử do nút định dạng tạo ra mang thuộc tính data-fmt; chỉ những phần tử này được giữ style
// khi hiển thị, nên style lạ trong dữ liệu cũ hoặc dán từ nơi khác không làm hỏng giao diện.

export const FONTS = [
  { key: 'bevietnam', label: 'Be Vietnam Pro (mặc định)', stack: '"Be Vietnam Pro", sans-serif' },
  { key: 'arial', label: 'Arial', stack: 'Arial, Helvetica, sans-serif' },
  { key: 'tahoma', label: 'Tahoma', stack: 'Tahoma, Geneva, sans-serif' },
  { key: 'verdana', label: 'Verdana', stack: 'Verdana, Geneva, sans-serif' },
  { key: 'segoe', label: 'Segoe UI / phông hệ thống', stack: '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif' },
  { key: 'times', label: 'Times New Roman', stack: '"Times New Roman", Times, serif' },
] as const

export const fontStack = (key?: string) => FONTS.find((f) => f.key === key)?.stack

export const FONT_SIZES = [13, 14, 16, 18, 20, 24, 28, 32, 40]

const COLOR = [/^#[0-9a-f]{3,8}$/i, /^rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*(,\s*[\d.]+\s*)?\)$/i]

export const ALLOWED_STYLES: Record<string, RegExp[]> = {
  color: COLOR,
  'background-color': COLOR,
  'font-size': [/^(1[0-9]|[2-5][0-9]|60)px$/],
  'font-family': [/^[\w\s"',-]{1,120}$/],
  'text-align': [/^(left|center|right|justify)$/],
}
