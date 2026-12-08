/** Định dạng hiển thị theo tiếng Việt. */

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(
    new Date(iso),
  )

export const formatMoney = (value: number) => Math.round(value).toLocaleString('vi-VN') + '₫'
