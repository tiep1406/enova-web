# Triển khai bằng Docker (Linux)

> Máy chủ **Windows Server** (không dùng Docker): xem [DEPLOYMENT-WINDOWS.md](DEPLOYMENT-WINDOWS.md).

Cấu hình sẵn cho một máy chủ Linux chạy Docker: ứng dụng, PostgreSQL và Caddy (HTTPS tự động).

## Yêu cầu

- 2 vCPU, 4 GB RAM trở lên (build ảnh cần nhiều RAM nhất).
- Docker Engine và Docker Compose v2.
- Tên miền đã trỏ bản ghi A về máy chủ; mở cổng 80 và 443.

## Cài đặt lần đầu

```bash
git clone <repo> /opt/enova && cd /opt/enova
cp .env.example .env && chmod 600 .env
```

Điền trong `.env`:

```ini
POSTGRES_PASSWORD=<ngẫu nhiên>
PAYLOAD_SECRET=<ngẫu nhiên, tối thiểu 32 ký tự>
ADMIN_EMAIL=<email quản trị>
ADMIN_PASSWORD=<mật khẩu mạnh>
SITE_URL=https://www.example.com
DOMAIN=example.com
COMPOSE_FILE=docker-compose.yml:deploy/docker-compose.prod.yml
```

Số liệu thật của công cụ ước tính: tạo `config/calculator.defaults.json` (xem `config/README.md`) **trước khi build**, hoặc nhập sau tại `/admin/bang-gia`.

```bash
docker compose up -d --build
docker compose logs -f web     # chờ "healthy"
```

`deploy/Caddyfile` đang gửi header `X-Robots-Tag: noindex`. Bỏ dòng này khi muốn công cụ tìm kiếm lập chỉ mục.

## Cập nhật phiên bản

```bash
# 1. Sao lưu
docker compose exec -T db pg_dump -U solar -Fc solar > backup-$(date +%F).dump
docker tag enova-web:latest enova-web:previous

# 2. Build và khởi động lại riêng ứng dụng
git pull
docker compose build web
docker compose up -d --no-deps web
```

Migration tự chạy khi ứng dụng khởi động.

**Quay lại bản trước:** `docker tag enova-web:previous enova-web:latest && docker compose up -d --no-deps web`. Nếu phiên bản mới có migration làm đổi dữ liệu, khôi phục thêm bản sao lưu.

## Máy chủ dùng chung

`deploy/docker-compose.prod.yml` giới hạn CPU/RAM và hạ `cpu_shares` để không tranh tài nguyên với dịch vụ khác. Khi build trên máy đang phục vụ, dùng builder có giới hạn:

```bash
docker buildx create --name limited --driver docker-container --driver-opt cpuset-cpus=0-2 --driver-opt memory=6g
docker buildx build --builder limited -t enova-web:latest --load .
docker buildx rm limited
```

## Sao lưu và khôi phục

```bash
docker compose exec -T db pg_dump -U solar -Fc solar > db.dump
docker compose cp web:/app/media ./media-backup

docker compose exec -T db pg_restore -U solar -d solar --clean --if-exists < db.dump
docker compose cp ./media-backup/. web:/app/media
```

Hệ thống không tự sao lưu. Hãy đặt lịch (cron) và định kỳ thử khôi phục.
