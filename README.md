# ENOVA Web

Website công khai và hệ quản trị nội dung cho doanh nghiệp điện mặt trời: giới thiệu giải pháp, catalog sản phẩm, công cụ ước tính đầu tư, thu thập khách hàng tiềm năng.

**Công nghệ:** Next.js 16 · Payload CMS 3 · PostgreSQL 17 · TypeScript · Docker

## Tính năng

| Nhóm                | Nội dung                                                                                                               |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Website             | HTML dựng ở máy chủ (khách không tải React), SEO (canonical, JSON-LD, sitemap, RSS), ảnh WebP theo kích thước màn hình |
| Catalog             | Sản phẩm, danh mục, tìm kiếm, lọc, sắp xếp, khuyến mãi, yêu cầu báo giá                                                |
| Công cụ ước tính    | Đề xuất cấu hình, giá, tiền tiết kiệm và hoàn vốn; bảng giá sửa trong admin, giá nhập chỉ nằm ở máy chủ                |
| Sửa trang trực quan | Gõ trực tiếp trên bản xem trước, kéo thả khối, bản nháp, xuất bản, lịch sử phiên bản                                   |
| Quản trị            | Khách đăng ký, bài viết, dự án, thư viện ảnh, menu, màu sắc và phông chữ, thống kê truy cập tự vận hành                |
| Phân quyền          | Quản trị viên, biên tập, kinh doanh                                                                                    |

## Chạy trên máy

Yêu cầu: Docker và Docker Compose.

```bash
cp .env.example .env        # điền POSTGRES_PASSWORD, PAYLOAD_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
docker compose up -d --build
```

|                             | Địa chỉ                     |
| --------------------------- | --------------------------- |
| Website                     | http://localhost:3000       |
| Quản trị                    | http://localhost:3000/admin |
| Quản trị nâng cao (Payload) | http://localhost:3000/cms   |

Lần chạy đầu tự tạo cấu trúc cơ sở dữ liệu, tài khoản quản trị và các trang mẫu. Catalog sản phẩm ban đầu trống; nạp dữ liệu mẫu bằng:

```bash
docker compose exec web node_modules/.bin/payload run src/seed/import-catalog.ts
```

Lệnh này tải ảnh từ Internet nên mất vài phút.

## Cài trên Windows Server (không dùng Docker)

Bấm đúp **`install.bat`** ở thư mục gốc. Bộ cài tự chuẩn bị Node.js và PostgreSQL **riêng** trong `C:\enova`, tự chọn cổng trống, không sửa PATH, IIS hay dịch vụ nào đang chạy trên máy, nên an toàn khi máy đang chạy các dự án khác. Gỡ bằng `uninstall.bat`. Chi tiết, CI/CD và vận hành: [docs/DEPLOYMENT-WINDOWS.md](docs/DEPLOYMENT-WINDOWS.md).

## Phát triển

Yêu cầu thêm Node.js 24.

```bash
npm ci
docker compose up -d db
npm run dev                  # cần DATABASE_URI và PAYLOAD_SECRET trong .env
```

| Lệnh                                             | Việc làm                                                         |
| ------------------------------------------------ | ---------------------------------------------------------------- |
| `npm run check`                                  | Kiểm tra kiểu, định dạng và unit test                            |
| `npm test`                                       | Unit test (không cần cơ sở dữ liệu)                              |
| `npm run test:e2e`                               | Test trên trình duyệt với ứng dụng đang chạy (cần Google Chrome) |
| `npm run format`                                 | Định dạng mã nguồn                                               |
| `npm run payload -- migrate:create ten_thay_doi` | Tạo migration sau khi đổi mô hình dữ liệu                        |
| `npm run payload -- generate:types`              | Sinh lại `src/payload-types.ts`                                  |

Test trình duyệt tạo rồi xóa dữ liệu, nên mặc định chỉ chạy với `localhost`:

```bash
E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npm run test:e2e
```

## Cấu trúc

```
src/
├── app/         Định tuyến Next.js (mỏng, chỉ nối đường dẫn với module)
├── modules/     Nghiệp vụ, mỗi thư mục một miền
│   ├── analytics/     thống kê truy cập
│   ├── appearance/    thông tin chung, menu, giao diện
│   ├── auth/          tài khoản, phiên đăng nhập, quyền
│   ├── calculator/    công cụ ước tính và bảng giá
│   ├── catalog/       sản phẩm, danh mục, trang bán hàng
│   ├── content/       trang, bài viết, dự án
│   ├── leads/         khách đăng ký
│   ├── media/         thư viện ảnh
│   └── page-builder/  khối nội dung và trình sửa trực quan
├── site/        Dựng website công khai: định tuyến, bố cục, mã nội dung
├── admin/       Khung trang quản trị dùng chung
├── shared/      Tiện ích không thuộc miền nào
├── migrations/  Migration cơ sở dữ liệu
└── seed/        Nạp dữ liệu
```

Chi tiết thiết kế: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · Triển khai: [Windows Server](docs/DEPLOYMENT-WINDOWS.md), [Docker/Linux](docs/DEPLOYMENT.md) · Quy ước viết mã: [CONTRIBUTING.md](CONTRIBUTING.md)

## Thành phần bên thứ ba

- Giao diện quản trị dựa trên [TailAdmin Free](https://github.com/TailAdmin/tailadmin-free-tailwind-dashboard-template) (MIT, xem `src/admin/TAILADMIN-LICENSE.txt`).
- Phông Be Vietnam Pro (SIL Open Font License).
