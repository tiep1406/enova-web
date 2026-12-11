# Quy ước làm việc

## Trước khi gửi thay đổi

```bash
npm run check        # kiểu, định dạng, unit test
npm run test:e2e     # khi đổi giao diện hoặc thao tác (cần ứng dụng đang chạy)
```

## Viết mã

- Đặt mã theo **miền nghiệp vụ** trong `src/modules/`. Chỉ đưa vào `shared/` khi từ hai miền trở lên cần dùng.
- Import khác thư mục dùng bí danh `@/`; cùng thư mục dùng `./`.
- Truy vấn dữ liệu cho website đặt trong repository, không gọi Payload từ hàm dựng HTML.
- Mọi giá trị đưa vào chuỗi HTML phải qua `esc` hoặc `safeUrl` (`shared/html/escape.ts`).
- Mọi Server Action tự kiểm tra quyền (`requireUser`, `requireAdmin`); không dựa vào việc giao diện ẩn nút.
- Chú thích giải thích **vì sao**, viết bằng tiếng Việt như phần còn lại của dự án.

## Đặt tên

| Loại            | Quy ước                                  | Ví dụ                   |
| --------------- | ---------------------------------------- | ----------------------- |
| Component React | PascalCase.tsx                           | `ComboPreview.tsx`      |
| Hook            | useXxx.ts                                | `useCalcDraft.ts`       |
| Mô hình dữ liệu | `<tên>.collection.ts`, `<tên>.global.ts` | `pages.collection.ts`   |
| Truy vấn        | `<miền>.repository.ts`                   | `catalog.repository.ts` |
| Các tệp khác    | kebab-case.ts                            | `media-usage.ts`        |

## Đổi mô hình dữ liệu

```bash
npm run payload -- migrate:create mo_ta_ngan
npm run payload -- generate:types
```

Đọc lại tệp migration trước khi commit: nếu migration xóa cột đang có dữ liệu, phải thêm bước chuyển dữ liệu trước đó. Không sửa migration đã chạy trên máy chủ.

## Script triển khai Windows

Các tệp `deploy/windows/*.ps1` chạy trên Windows PowerShell 5.1 (có sẵn trên Windows Server 2022), nên:

- Lưu UTF-8 **có BOM** (không có BOM thì tiếng Việt trong thông báo bị lỗi font).
- Không viết cú pháp của PowerShell 7 (`&&`, `?:`, `??`).
- Không truyền chuỗi chứa dấu ngoặc kép cho chương trình ngoài: PowerShell 5.1 làm mất chúng.
- Kiểm tra cú pháp: CI job `windows` làm việc này; thử thật bằng `deploy.ps1 -NoService`.

## Đổi CSS của website

Tăng số `?v=` tương ứng trong `src/site/config.ts` để trình duyệt tải bản mới.
