// Các mẫu khối có sẵn. Khối tĩnh sửa trực tiếp trên bản xem trước; khối động sửa bằng form.
import type { DynamicBlock } from '@/modules/page-builder/blocks/codec'

const section = (inner: string, cls = '') => `<section class="hb-section container${cls}">${inner}</section>`
const IMAGE = '/assets/hero/01_trang_chu.webp'

export const STATIC_TEMPLATES: { name: string; hint: string; html: string }[] = [
  {
    name: 'Tiêu đề và đoạn văn',
    hint: 'Một tiêu đề, bên dưới là nội dung chữ.',
    html: section(
      '<div class="hb-text"><h2>Tiêu đề mới</h2><p>Bấm vào đây để nhập nội dung.</p><p>Thêm đoạn thứ hai bằng nút “Nhân bản”.</p></div>',
    ),
  },
  {
    name: 'Ảnh kèm chữ',
    hint: 'Ảnh bên trái, chữ và nút bên phải.',
    html: section(
      `<div class="hb-about"><img src="${IMAGE}" alt="Ảnh minh họa" loading="lazy" width="800" height="600"><div><h2>Tiêu đề giới thiệu</h2><p>Bấm vào đoạn này để nhập nội dung. Bấm vào ảnh để đổi ảnh.</p><a class="btn btn-gold" href="/lien-he">Liên hệ ngay →</a></div></div>`,
    ),
  },
  {
    name: 'Ba cột ưu điểm',
    hint: 'Ba ô nội dung xếp ngang.',
    html: section(
      `<h2 class="hb-heading">Vì sao chọn chúng tôi</h2><div class="hb-cards">${[1, 2, 3].map((n) => `<div class="hb-card"><h3>Ưu điểm ${n}</h3><p>Mô tả ngắn gọn ưu điểm này.</p></div>`).join('')}</div>`,
    ),
  },
  {
    name: 'Hỏi đáp',
    hint: 'Câu hỏi bấm vào mở câu trả lời.',
    html: section(
      `<h2 class="hb-heading">Câu hỏi thường gặp</h2><div class="hb-faq">${[1, 2].map((n) => `<details${n === 1 ? ' open=""' : ''}><summary>Câu hỏi số ${n}?</summary><p>Nhập câu trả lời ở đây.</p></details>`).join('')}</div>`,
    ),
  },
  {
    name: 'Dải kêu gọi liên hệ',
    hint: 'Nền đậm, có nút bấm ở giữa.',
    html: section(
      '<div class="hb-cta"><h2>Bạn cần tư vấn?</h2><p>Để lại thông tin, đội ngũ kỹ thuật sẽ liên hệ lại với bạn.</p><a class="btn btn-gold" href="/dat-lich-khao-sat">Đăng ký tư vấn →</a></div>',
    ),
  },
  {
    name: 'Ảnh lớn có chú thích',
    hint: 'Một ảnh rộng toàn khối.',
    html: section(
      `<figure class="hb-figure"><img src="${IMAGE}" alt="Ảnh" loading="lazy" width="1280" height="720"><figcaption>Chú thích ảnh</figcaption></figure>`,
    ),
  },
  {
    name: 'Bảng thông số',
    hint: 'Bảng nền sáng, thêm hàng bằng “Nhân bản”.',
    html: section(
      '<h2 class="hb-heading">Bảng thông số</h2><div class="enova-prose"><table><thead><tr><th>Hạng mục</th><th>Thông số</th></tr></thead><tbody><tr><td>Công suất</td><td>Nhập giá trị</td></tr><tr><td>Bảo hành</td><td>Nhập giá trị</td></tr></tbody></table></div>',
    ),
  },
]

export const NEWS_TEMPLATE = section(
  '<h2 class="hb-heading">Tin tức mới</h2><div class="cards-grid news-cards-grid">{{POSTS:latest=3}}</div>',
)

export const DYNAMIC_TEMPLATES: { type: DynamicBlock['type']; name: string; hint: string }[] = [
  { type: 'slider', name: 'Banner slider', hint: 'Nhiều ảnh tự chuyển.' },
  { type: 'banners', name: 'Nhóm banner', hint: 'Vài ảnh xếp ngang, có chữ và liên kết.' },
  { type: 'products', name: 'Nhóm sản phẩm', hint: 'Tự lấy sản phẩm theo danh mục, khuyến mãi hoặc tự chọn.' },
]
