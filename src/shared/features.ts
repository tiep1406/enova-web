// Bật/tắt các tính năng của website.

// Trợ lý AI đang TẠM ẨN để hoàn thiện thêm.
// Muốn bật lại: đổi thành true rồi build và triển khai lại. Toàn bộ code AI vẫn được giữ nguyên
// (hộp chat trong templates/footer.html, public/assets/js/client.js, api/chat, trang /tro-ly-solar).
export const SHOW_AI_ASSISTANT: boolean = false

export const AI_PAGE = '/tro-ly-solar'

/** Bỏ mọi nút, hộp chat và liên kết tới trợ lý AI khỏi HTML gửi cho khách. */
export function hideAiAssistant(html: string) {
  if (SHOW_AI_ASSISTANT) return html
  return (
    html
      // Hộp chat nằm ngay trước thông báo cookie trong chân trang.
      .replace(/<div class="floating-chat-dialog" id="floating-chat-modal"[\s\S]*?(?=<div class="cookie-banner")/, '')
      // Nút nổi trên máy tính, nút ở thanh dưới trên điện thoại và nút mở chat trong trang.
      .replace(/<button\b[^>]*data-open-chat="true"[^>]*>(?:(?!<\/button>)[\s\S])*<\/button>/g, '')
      // Mọi liên kết tới trang trợ lý (gồm thẻ ở chân trang).
      .replace(new RegExp(`<a\\b[^>]*href="${AI_PAGE}"[^>]*>(?:(?!</a>)[\\s\\S])*</a>`, 'g'), '')
  )
}
