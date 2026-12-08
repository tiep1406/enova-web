# Kiến trúc

## Tổng quan

Một ứng dụng Next.js duy nhất phục vụ cả ba mặt:

```
Trình duyệt khách ──► /(site)/[[...slug]]  ──► site/router ──► module ──► Payload Local API ──► PostgreSQL
Người quản trị    ──► /admin (React)       ──► Server Actions ──► module ──┘
Quản trị nâng cao ──► /cms (Payload)       ──────────────────────────────────┘
```

Website công khai là **chuỗi HTML dựng ở máy chủ**, kèm CSS và JavaScript tĩnh trong `public/`. React chỉ dùng cho trang quản trị. Lý do: giữ nguyên giao diện hiện có, tải nhanh trên di động, nội dung do người dùng soạn (HTML) được ghép trực tiếp.

## Phân lớp và chiều phụ thuộc

```
app  ──►  site, admin, modules  ──►  shared
```

- `app/` chỉ định tuyến và kiểm tra quyền truy cập trang.
- `modules/<miền>/` chứa mọi thứ của một miền: mô hình dữ liệu (`*.collection.ts`, `*.global.ts`), truy vấn (`*.repository.ts`), thao tác (`actions.ts`), hiển thị (`views/`, `components/`).
- `shared/` không phụ thuộc module nào, trừ các hàm quyền dùng trong `shared/payload`.
- `modules/registry.ts` là nơi duy nhất khai báo collection và global cho Payload.

## Mẫu thiết kế đang dùng

| Mẫu                         | Ở đâu                                                                                                                               | Vấn đề giải quyết                                                                                  |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **Repository**              | `content/content.repository.ts`, `catalog/catalog.repository.ts`, `appearance/appearance.repository.ts`, `calculator/repository.ts` | Truy vấn và cache gom một chỗ; phần dựng HTML không biết cách lấy dữ liệu                          |
| **Chain of Responsibility** | `site/router.ts`                                                                                                                    | Mỗi loại trang là một bộ xử lý độc lập; trang 404 là mặt xích cuối                                 |
| **Strategy (registry)**     | `page-builder/blocks/render.ts`, `site/tokens.ts`, `admin/form-readers.ts`                                                          | Thêm loại khối, mã nội dung hoặc kiểu trường mới mà không sửa chuỗi `if`                           |
| **Pipeline**                | `site/document.ts`                                                                                                                  | HTML đi qua các bước hậu xử lý theo thứ tự: ẩn tính năng, thông tin liên hệ, giao diện, tối ưu ảnh |
| **Decorator**               | `shared/actions.ts` (`attempt`), `auth/session.ts` (`requireAdmin`)                                                                 | Xử lý lỗi và kiểm tra quyền thống nhất cho Server Action                                           |
| **Declarative CRUD**        | `admin/resources.ts`                                                                                                                | Danh sách, form và thao tác lưu của đa số mục quản trị sinh từ một khai báo                        |

## Mô hình dữ liệu

| Collection                       | Nội dung                                               | Ai sửa                    |
| -------------------------------- | ------------------------------------------------------ | ------------------------- |
| `pages`                          | Trang nội dung (HTML), bản nháp, 50 phiên bản gần nhất | Quản trị viên             |
| `posts`                          | Bài viết, nháp, hẹn giờ                                | Quản trị viên, biên tập   |
| `products`, `product-categories` | Catalog; sản phẩm thuộc nhiều danh mục                 | Quản trị viên, biên tập   |
| `projects`                       | Công trình đã thi công                                 | Quản trị viên, biên tập   |
| `media`                          | Ảnh tải lên                                            | Quản trị viên, biên tập   |
| `customer-leads`                 | Khách đăng ký                                          | Quản trị viên, kinh doanh |
| `users`                          | Tài khoản                                              | Quản trị viên             |
| `page-views`                     | Lượt xem (không lưu IP)                                | Hệ thống                  |

| Global     | Nội dung                                                   |
| ---------- | ---------------------------------------------------------- |
| `settings` | Hotline, email, địa chỉ                                    |
| `menu`     | Menu website                                               |
| `theme`    | Logo, màu, phông, cỡ chữ                                   |
| `home`     | Bố cục trang chủ định dạng cũ (chỉ đọc khi chuyển đổi)     |
| `calc`     | Bảng giá công cụ ước tính (**chỉ quản trị viên đọc được**) |

Migration tự áp dụng khi ứng dụng khởi động (`prodMigrations`).

## Nội dung trang

Thân trang là HTML. Hai cơ chế chèn dữ liệu động:

1. **Mã nội dung** `{{POSTS:latest=3}}`, `{{PROJECTS}}`, `{{PRODUCTS:…}}`, `{{ENOVA_CALC}}` — phân giải trong `site/tokens.ts`.
2. **Khối động** `<div data-sx-block="{JSON}"></div>` (slider, nhóm banner, nhóm sản phẩm) — dữ liệu được kiểm tra bằng `normalizeHome` rồi dựng bởi `page-builder/blocks/renderers/`.

Trình sửa trực quan dựng trang thật trong `iframe` không chạy script (`page-builder/preview.ts`), khóa phần tự động, và khi lưu trả nội dung về đúng dạng gốc.

## Cache

`shared/cache.ts` là cache trong bộ nhớ, thời hạn 60 giây, được xóa ngay khi nội dung thay đổi (hook `afterChange`). Đủ cho một tiến trình web. Chạy nhiều bản sao cần thay bằng cache dùng chung.

## Bảo mật

- Quyền được kiểm soát ở **collection/global** (Payload access); giao diện chỉ ẩn/hiện.
- HTML do người không phải quản trị viên nhập được lọc trước khi lưu; mô tả sản phẩm được lọc thêm khi hiển thị (`shared/html/sanitize.ts`).
- Đường dẫn người dùng nhập chỉ chấp nhận nội bộ, `http(s)`, `tel`, `mailto`.
- Form công khai: giới hạn tần suất theo IP, trường bẫy bot, bắt buộc đồng ý chính sách. Cần reverse proxy ghi đè `X-Real-IP`.
- Giá nhập và hệ số lời không bao giờ được gửi tới trình duyệt khách; API công khai chỉ trả các trường được liệt kê.
- Không xóa được ảnh còn đang dùng, không xóa được trang chủ.

## Giới hạn đã biết

- CSS của website là CSS toàn cục kế thừa từ giao diện hiện có; chưa chia theo thành phần.
- Một số tầng dữ liệu còn dùng `any` thay cho kiểu sinh bởi Payload.
- Chưa cấu hình dịch vụ email (không gửi được thư quên mật khẩu).
- Bảng `page_views` chưa có cơ chế dọn định kỳ.
- Trợ lý chat đang tắt bằng cờ `SHOW_AI_ASSISTANT` (`shared/features.ts`).
