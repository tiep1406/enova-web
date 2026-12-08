# Số liệu mặc định của công cụ ước tính

| Tệp | Nội dung | Lên git |
|---|---|---|
| `calculator.defaults.example.json` | Số liệu **giả** để chạy thử, không phải giá thị trường. | Có |
| `calculator.defaults.json` | Số liệu thật (giá nhập, hệ số lời). Tạo bằng cách sao chép tệp mẫu rồi sửa. | **Không** |

Thứ tự đọc: biến môi trường `CALC_DEFAULTS_FILE` → `calculator.defaults.json` → tệp mẫu.

Quản trị viên có thể sửa số liệu đang chạy tại `/admin/bang-gia` mà không cần sửa tệp hay build lại.
