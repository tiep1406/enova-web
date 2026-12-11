# Triển khai trên Windows Server 2022 (không dùng Docker)

Dành cho đội vận hành máy chủ. Triển khai bằng Docker trên Linux xem [DEPLOYMENT.md](DEPLOYMENT.md).

## Cài nhanh bằng install.bat

Dành cho máy chủ **đang chạy các dự án khác**: bộ cài tự đóng gói mọi thứ riêng cho ENOVA, không đụng tới phần còn lại của máy.

1. Tải mã nguồn về một thư mục bất kỳ (`git clone` hoặc giải nén file zip), ví dụ `D:\src\enova-web`.
2. Bấm đúp **`install.bat`** (sẽ hiện hộp thoại xin quyền Administrator, chọn Yes).
3. Trả lời vài câu hỏi: email quản trị, dùng PostgreSQL riêng hay có sẵn, tên miền (bỏ trống nếu chưa có).
4. Chờ 10–20 phút (tải công cụ, build). Cuối cùng màn hình hiện địa chỉ website, trang quản trị và lệnh xem mật khẩu ban đầu.

Máy chủ cần ra được Internet tới `nodejs.org`, `get.enterprisedb.com`, `registry.npmjs.org`, `github.com` (và `aka.ms` nếu thiếu Visual C++ Runtime). Cần tối thiểu 6 GB ổ đĩa trống và khoảng 4 GB RAM trống lúc build.

### Cam kết không ảnh hưởng dự án khác

| Vấn đề                 | Cách xử lý                                                                                                                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js                | Dùng bản Node.js **riêng** đặt trong `C:\enova\runtime\node`. Không cài Node.js vào hệ thống, không sửa PATH; Node.js của dự án khác giữ nguyên.                                                                                    |
| PostgreSQL             | Mặc định chạy PostgreSQL **riêng** (cổng tự chọn từ 54329, chỉ nghe 127.0.0.1, dữ liệu ở `C:\enova\pgdata`). Nếu chọn dùng PostgreSQL có sẵn, chỉ tạo thêm một database mới và từ chối nếu tên đã tồn tại, không sửa database khác. |
| Cổng mạng              | Tự chọn cổng website còn trống (từ 3000). Chỉ nghe `127.0.0.1` trừ khi thêm `-Expose`. **Không dùng cổng 80/443** trừ khi khai báo tên miền và hai cổng đó còn trống.                                                               |
| IIS và website khác    | Không thay đổi cấu hình IIS hay bất kỳ dịch vụ nào đang chạy. Muốn công khai qua IIS, đặt một site chuyển tiếp (reverse proxy) về `http://127.0.0.1:<cổng>`.                                                                        |
| Tài nguyên             | Build chạy mức ưu tiên thấp. Website giới hạn bộ nhớ Node 1,5 GB, PostgreSQL riêng dùng ít bộ nhớ (128 MB bộ đệm).                                                                                                                  |
| Quyền                  | Dịch vụ chạy bằng tài khoản `LocalService` quyền thấp. Thư mục `C:\enova` chỉ Administrators/SYSTEM toàn quyền.                                                                                                                     |
| Những gì được tạo thêm | Thư mục `C:\enova`; dịch vụ `enova-web` (+ `enova-postgres`, `enova-caddy` nếu chọn); quy tắc tường lửa tên `ENOVA ...` (chỉ khi mở cổng); tác vụ `ENOVA backup` lúc 02:00. Không có gì khác.                                       |
| Gỡ bỏ                  | `uninstall.bat` gỡ đúng những thứ trên; thêm `-RemoveData` để xóa luôn dữ liệu.                                                                                                                                                     |

Nếu máy chưa có Microsoft Visual C++ Runtime (thành phần dùng chung của Microsoft, PostgreSQL cần), bộ cài sẽ tải bản chính thức, kiểm tra chữ ký số rồi cài. Đây là thành phần duy nhất cài vào hệ thống.

### Tùy chọn

Chạy trong cửa sổ cmd/PowerShell, thêm vào sau `install.bat`:

| Tham số                                    | Ý nghĩa                                                                                                          |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `-Expose`                                  | Cho máy khác trong mạng truy cập (mở đúng một cổng của website trên tường lửa)                                   |
| `-Domain www.example.com`                  | Bật HTTPS tự động bằng Caddy (cần cổng 80/443 trống); `-RedirectDomain example.com` để chuyển hướng tên miền gốc |
| `-Port 8081`                               | Chọn cổng thay vì để tự chọn                                                                                     |
| `-DbMode Existing -DbHost ... -DbPort ...` | Dùng PostgreSQL có sẵn (hỏi mật khẩu quản trị; hoặc đặt trước `$env:PGPASSWORD`)                                 |
| `-Root D:\enova`                           | Cài vào thư mục khác (mặc định `C:\enova`)                                                                       |
| `-Yes -AdminEmail a@b.com`                 | Chạy không hỏi (dùng khi tự động hóa)                                                                            |

Chạy lại `install.bat` trên máy đã cài sẽ **cập nhật**: giữ nguyên dữ liệu, cổng và cấu hình, sao lưu trước, tự quay lại bản cũ nếu bản mới không chạy.

Mọi lần cài đều ghi nhật ký vào `C:\enova\logs\install-*.log`.

## Kiến trúc sau khi cài

```
(tùy chọn) Internet ─► Caddy (enova-caddy, cổng 80/443, chứng chỉ HTTPS tự động)
                          └─► ┐
Máy khác trong mạng / IIS ──► Node.js + Next.js (enova-web, cổng đã chọn)
                                └─► PostgreSQL (enova-postgres riêng, hoặc PostgreSQL có sẵn)
```

Thư mục dữ liệu (mặc định `C:\enova`):

```
C:\enova
├── runtime\node, runtime\pgsql        Node.js và công cụ PostgreSQL riêng
├── pgdata\                            Dữ liệu PostgreSQL riêng
├── releases\<ngày-giờ>-<phiên bản>\   Mỗi lần triển khai là một thư mục riêng (giữ 5 bản gần nhất)
├── current                            Liên kết tới bản đang chạy; đổi liên kết = chuyển bản
├── shared\
│   ├── .env                           Cấu hình và mật khẩu (không nằm trong git)
│   ├── calculator.defaults.json       Giá nhập thật của công cụ ước tính (tùy chọn, không nằm trong git)
│   ├── media\                         Ảnh người dùng tải lên
│   ├── next-cache\                    Cache ảnh đã tối ưu
│   ├── backups\                       Bản sao lưu cơ sở dữ liệu và ảnh
│   └── postgres-admin.txt             Mật khẩu quản trị PostgreSQL riêng (chỉ có khi chọn PostgreSQL riêng)
├── caddy\                             Chỉ có khi khai báo tên miền
├── services\                          Định nghĩa dịch vụ Windows (WinSW)
└── logs\
```

Dữ liệu (`shared`, `pgdata`) tách khỏi mã (`releases`) nên cập nhật hay quay lại bản cũ không mất dữ liệu.

## Vận hành hằng ngày

Các script nằm ở `C:\enova\current\deploy\windows\` (hoặc trong thư mục mã nguồn). Chạy bằng `powershell -ExecutionPolicy Bypass -File <script>`.

| Việc                  | Lệnh                                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Cập nhật phiên bản    | Lấy mã mới rồi chạy lại `install.bat`, hoặc `deploy.ps1 -SourceDir <mã nguồn>`, hoặc gắn tag (CI/CD bên dưới)         |
| Quay lại bản trước    | `rollback.ps1` (hoặc `-To <tên thư mục trong releases>`)                                                              |
| Kiểm tra tình trạng   | `verify.ps1`                                                                                                          |
| Sao lưu ngay          | `backup.ps1`                                                                                                          |
| Khởi động lại         | `Restart-Service enova-web`                                                                                           |
| Xem nhật ký           | `Get-Content C:\enova\logs\enova-web.err.log -Tail 100 -Wait`                                                         |
| Đổi cấu hình          | Sửa `C:\enova\shared\.env`, rồi triển khai lại (hoặc sửa thêm `C:\enova\current\.env` và `Restart-Service enova-web`) |
| Xem mật khẩu quản trị | `findstr ADMIN_PASSWORD C:\enova\shared\.env`                                                                         |

`deploy.ps1` làm theo thứ tự: chép mã vào bản mới → `npm ci` → build → sao lưu cơ sở dữ liệu → dừng website (vài chục giây) → đổi liên kết `current` → chạy lại → kiểm tra trang chủ trả 200.
**Nếu kiểm tra thất bại, tự quay lại bản trước và xóa bản lỗi.** Trong lúc build, bản cũ vẫn phục vụ khách bình thường.

### Quay lại bản cũ khi migration đã đổi dữ liệu

`rollback.ps1` chỉ đổi mã. Nếu bản mới đã thêm/xóa cột trong cơ sở dữ liệu và bản cũ không chạy được, khôi phục thêm dữ liệu:

```powershell
Stop-Service enova-web
$env:PGPASSWORD = '<mật khẩu enova trong .env>'
C:\enova\runtime\pgsql\bin\pg_restore.exe -h 127.0.0.1 -p <cổng trong DATABASE_URI> -U enova -d enova --clean --if-exists C:\enova\shared\backups\enova-<thời gian>.dump
.\rollback.ps1
```

### Sao lưu

- Mỗi đêm 02:00 (tác vụ `ENOVA backup`) và trước mỗi lần cập nhật: cơ sở dữ liệu vào `shared\backups` (giữ 14 bản), ảnh chép thêm vào `shared\backups\media`.
- Bản sao nằm cùng ổ đĩa với dữ liệu. **Hãy chép định kỳ sang ổ khác hoặc nơi lưu trữ ngoài máy chủ**, và thử khôi phục thỉnh thoảng.

### Chứng chỉ HTTPS (khi dùng `-Domain`)

Caddy tự xin và gia hạn chứng chỉ (Let's Encrypt) khi tên miền đã trỏ đúng và cổng 80/443 mở ra Internet. Chứng chỉ lưu ở `C:\enova\caddy\data`. Mặc định website gửi header `noindex` để Google chưa lập chỉ mục; khi ra mắt, chạy lại `install.ps1 -Domain ... -AllowIndexing`.

## CI/CD với GitHub Actions

```
git tag v1.2.0 && git push --tags
        │
        ▼
 [GitHub] verify: typecheck, định dạng, test           (ubuntu)
        │  đạt
        ▼
 [Người duyệt bấm Approve]                              (environment "production")
        │
        ▼
 [Máy chủ Windows] runner tự cài → deploy.ps1 → verify.ps1
```

Workflow: [.github/workflows/deploy.yml](../.github/workflows/deploy.yml). CI cho mọi lần đẩy mã: [ci.yml](../.github/workflows/ci.yml) (gồm build thử trên `windows-2022`).

### Cài runner trên máy chủ (một lần, sau khi đã chạy `install.bat`)

1. Tạo tài khoản Windows riêng cho runner (ví dụ `svc-enova-deploy`), cho vào nhóm **Administrators** (cần quyền dừng/chạy dịch vụ và ghi `C:\enova`).
2. Trên GitHub: **Settings → Actions → Runners → New self-hosted runner → Windows**, làm theo lệnh tải runner. Khi cấu hình dùng nhãn `enova-prod` và chạy như dịch vụ:

   ```powershell
   .\config.cmd --url https://github.com/<tổ chức>/<kho> --token <TOKEN> --labels enova-prod --runasservice `
     --windowslogonaccount ".\svc-enova-deploy" --windowslogonpassword "<mật khẩu>"
   ```

3. **Settings → Environments → New environment** tên `production` → bật **Required reviewers** (người duyệt trước mỗi lần triển khai).
4. (Tùy chọn) **Settings → Secrets and variables → Actions → Variables**: đặt `ENOVA_ROOT` nếu không dùng `C:\enova`.

Runner tự dùng Node.js riêng của ENOVA (`deploy.ps1` ưu tiên `C:\enova\runtime\node`) nên máy không cần cài Node.js.

### Lưu ý an toàn khi dùng runner tự cài

Runner chạy mã của kho trên máy chủ production với quyền quản trị. Vì vậy:

- Dùng kho **private**. Với kho public, vào **Settings → Actions → General → Fork pull request workflows** chọn _Require approval for all outside collaborators_, và không dùng nhãn `enova-prod` ở workflow nào chạy từ `pull_request`. Workflow triển khai chỉ chạy khi có tag hoặc chạy tay.
- Chỉ người có quyền ghi vào kho mới đẩy được tag; bật _branch/tag protection_ cho `main` và `v*`.
- Không lưu mật khẩu trong GitHub: toàn bộ bí mật nằm ở `C:\enova\shared\.env` trên máy chủ.

Không muốn cài runner: cập nhật tay bằng cách lấy mã mới rồi chạy `install.bat` (hoặc `deploy.ps1`), kết quả giống hệt.

## Cài thủ công (nâng cao)

Dành cho đội muốn tự quản lý Node.js/PostgreSQL: cài Node.js 24 (từ 24.22.3) và PostgreSQL 17, rồi chạy `deploy\windows\setup-server.ps1 -AdminEmail ... -DatabaseUri postgres://...` (xem phần chú thích đầu script, các tham số `-Domain`, `-ExposePort`, `-BindAddress`), sau đó `deploy.ps1 -SourceDir .`. Script ưu tiên Node.js riêng trong `C:\enova\runtime\node` nếu có, nếu không dùng Node.js trên PATH.

## Xử lý sự cố

| Hiện tượng                                    | Kiểm tra                                                                                                                    |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Bộ cài báo không tải được tệp                 | Máy chủ chặn Internet/proxy tới các địa chỉ nêu ở trên; tải thủ công tệp vào thư mục tải (đúng tên, đúng mã băm)            |
| Bộ cài báo thiếu ổ đĩa                        | Cần 6 GB trống trên ổ cài; dùng `-Root D:\enova` để cài sang ổ khác                                                         |
| Build hết bộ nhớ                              | Cần khoảng 4 GB RAM trống; tạm dừng bớt dịch vụ khác khi build                                                              |
| Dịch vụ `enova-web` không lên                 | Xem `C:\enova\logs\enova-web.err.log`; thường do sai `DATABASE_URI` hoặc PostgreSQL chưa chạy                               |
| Ảnh sản phẩm trống hoặc lỗi 500 khi xem ảnh   | Cài Visual C++ Runtime; kiểm tra `shared\media` có quyền ghi cho `LocalService`                                             |
| Không lấy được chứng chỉ HTTPS                | Tên miền chưa trỏ đúng, hoặc cổng 80/443 bị chặn bởi tường lửa của nhà cung cấp                                             |
| Quên mật khẩu quản trị                        | Chưa có email nên không có thư đặt lại; quản trị viên khác đổi giúp tại `/admin/tai-khoan`, hoặc nhờ đội phát triển đặt lại |
| Chạy script báo "running scripts is disabled" | Chạy bằng `powershell -ExecutionPolicy Bypass -File ...` (install.bat đã làm sẵn)                                           |

## Giới hạn

- Đã chạy thử trên Windows với chế độ `-NoService`: cài đặt độc lập từ đầu (Node và PostgreSQL riêng), build, chuyển bản, tự quay lại khi lỗi, cập nhật, sao lưu, gỡ cài đặt. Các phần **cài dịch vụ Windows (WinSW), Caddy, tường lửa, tác vụ sao lưu 02:00 và GitHub runner chưa được chạy trên Windows Server thật**: sau lần cài đầu hãy chạy `verify.ps1` và báo lại đội phát triển nếu có mục lỗi.
- Một máy chủ web duy nhất: cache và giới hạn tần suất lưu trong bộ nhớ (xem [ARCHITECTURE.md](ARCHITECTURE.md)).
- Chưa cấu hình email nên không có thư quên mật khẩu.
