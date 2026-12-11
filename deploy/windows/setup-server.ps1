<#
.SYNOPSIS
  Chuẩn bị máy chủ: thư mục, tệp cấu hình .env, dịch vụ Windows, tường lửa, sao lưu hằng đêm.

.DESCRIPTION
  Thường được install.ps1 gọi, không cần chạy tay. Chạy bằng tay (PowerShell "Run as Administrator") khi muốn tự quản
  lý Node.js/PostgreSQL. An toàn khi chạy lại: không ghi đè .env đã có.

  Chỉ tạo dịch vụ enova-web (+ enova-postgres, enova-caddy khi cần) và quy tắc tường lửa tên "ENOVA ...".
  Không dừng, khởi động lại hay sửa bất cứ dịch vụ nào khác. Chưa khởi động website: chạy deploy.ps1 để triển khai.

.EXAMPLE
  .\setup-server.ps1 -AdminEmail quantri@example.com -DatabaseUri postgres://enova:matkhau@127.0.0.1:5432/enova
#>
[CmdletBinding()]
param(
  [string]$Root = 'C:\enova',
  [Parameter(Mandatory)][string]$AdminEmail,
  # Chuỗi kết nối cơ sở dữ liệu đã tạo sẵn. Bỏ trống: tạo chuỗi trỏ vào PostgreSQL cổng 5432 của máy (kèm -CreateDatabase để tạo luôn).
  [string]$DatabaseUri = '',
  [switch]$CreateDatabase,
  # Tên miền công khai. Có tên miền thì mới cài Caddy (HTTPS) và mở cổng 80/443. Bỏ trống: không đụng tới cổng 80/443.
  [string]$Domain = '',
  # Tên miền phụ cần chuyển hướng về $Domain, ví dụ tên miền gốc không có www.
  [string]$RedirectDomain = '',
  [int]$Port = 3000,
  # Địa chỉ website lắng nghe: 127.0.0.1 (chỉ trên máy chủ) hoặc 0.0.0.0 (cả mạng, nên kèm -ExposePort).
  [string]$BindAddress = '127.0.0.1',
  # Mở đúng cổng $Port trên tường lửa Windows.
  [switch]$ExposePort,
  # Dùng PostgreSQL riêng do install.ps1 tạo (<Root>\pgdata) thay vì PostgreSQL có sẵn.
  [switch]$LocalPostgres,
  [string]$PostgresService = 'postgresql-x64-17',
  # Cho phép Google lập chỉ mục. Mặc định chặn, bật khi đã sẵn sàng ra mắt.
  [switch]$AllowIndexing,
  # Chỉ tạo thư mục và .env, không đụng tới dịch vụ, tường lửa, quyền truy cập (để thử trên máy phát triển).
  [switch]$SkipServices
)

. "$PSScriptRoot\lib.ps1"

# Phiên bản ghim kèm mã băm, để tệp tải về không bị thay thế âm thầm.
$WinSW = @{
  Url    = 'https://github.com/winsw/winsw/releases/download/v2.14.2/WinSW.NET462.exe'
  Sha256 = '362b15af2f8914e56f79b47f464b3ed3b51e11c7aba13a3d33cb536e7e0cdb69'
}
$Caddy = @{
  Url    = 'https://github.com/caddyserver/caddy/releases/download/v2.11.9/caddy_2.11.9_windows_amd64.zip'
  Sha512 = '98753d5d42650383d00619ac70917a217141f9e92314185bf6c1b8b439cfcfdf8393da0ebb4675c8cb3b23d29a19aabe99dc5aca64fa1bfc3a1ba22509b06871'
}
$LocalServiceSid = '*S-1-5-19'
$AdministratorsSid = '*S-1-5-32-544'
$SystemSid = '*S-1-5-18'

function Install-WinSWService([string]$Id, [string]$XmlTemplate, [hashtable]$Tokens, [string]$WinSWExe, [hashtable]$RawTokens = @{}) {
  $dir = Join-Path $Root 'services'
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $exe = Join-Path $dir "$Id.exe"
  $existing = Get-Service -Name $Id -ErrorAction SilentlyContinue
  if ($existing) {
    if ($existing.Status -ne 'Stopped') { Stop-Service -Name $Id -Force }
    & $exe uninstall | Out-Null
  }
  Copy-Item -LiteralPath $WinSWExe -Destination $exe -Force
  $xml = $XmlTemplate
  # $Tokens được escape XML; $RawTokens chèn nguyên văn (dành cho đoạn XML có sẵn).
  foreach ($key in $Tokens.Keys) { $xml = $xml.Replace("@@$key@@", [System.Security.SecurityElement]::Escape([string]$Tokens[$key])) }
  foreach ($key in $RawTokens.Keys) { $xml = $xml.Replace("@@$key@@", [string]$RawTokens[$key]) }
  [System.IO.File]::WriteAllText((Join-Path $dir "$Id.xml"), $xml, (New-Object System.Text.UTF8Encoding($false)))
  Invoke-Native $exe @('install')
  # Chạy bằng tài khoản dịch vụ cục bộ quyền thấp, không dùng LocalSystem.
  Invoke-Native sc.exe @('config', $Id, 'obj=', 'NT AUTHORITY\LocalService')
}

function Read-Template([string]$Name) { Get-Content -LiteralPath (Join-Path $PSScriptRoot $Name) -Raw -Encoding UTF8 }

# ---------------------------------------------------------------------------
Write-Step 'Kiểm tra'
if (-not $SkipServices) {
  $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $isAdmin) { throw 'Cần chạy PowerShell bằng quyền Administrator.' }
}
Use-ProjectRuntime $Root
Assert-NodeVersion
$nodeCommand = Get-Command node
if ($Domain -and $Domain -notmatch '^[A-Za-z0-9.-]+$') { throw "Tên miền không hợp lệ: $Domain" }
if ($BindAddress -notmatch '^\d{1,3}(\.\d{1,3}){3}$') { throw "Địa chỉ lắng nghe không hợp lệ: $BindAddress" }

$paths = Get-AppPaths $Root
Write-Step "Tạo thư mục $Root"
foreach ($dir in $Root, $paths.Releases, $paths.Shared, $paths.Media, $paths.Cache, $paths.Backups, $paths.Logs) {
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
}
if ($Domain) { foreach ($dir in (Join-Path $Root 'caddy\data'), (Join-Path $Root 'caddy\config')) { New-Item -ItemType Directory -Force -Path $dir | Out-Null } }

# --- .env ---
if (Test-Path -LiteralPath $paths.Env) {
  Write-Host "Giữ nguyên $($paths.Env) đã có."
} else {
  Write-Step 'Tạo tệp cấu hình .env với khóa ngẫu nhiên'
  $adminPassword = New-Secret 10
  $siteUrl = if ($Domain) { "https://$Domain" } else { "http://localhost:$Port" }
  if (-not $DatabaseUri) {
    $dbPassword = New-Secret 16
    if ($CreateDatabase) {
      $psql = Find-PgTool 'psql' $Root
      if (-not $psql) { throw 'Không tìm thấy psql. Cài PostgreSQL hoặc tạo cơ sở dữ liệu bằng tay rồi chạy lại không có -CreateDatabase.' }
      if (-not $env:PGPASSWORD) { throw 'Đặt $env:PGPASSWORD là mật khẩu tài khoản postgres trước khi dùng -CreateDatabase.' }
      New-AppDatabase $psql '127.0.0.1' 5432 'postgres' $env:PGPASSWORD 'enova' $dbPassword
    } else {
      Write-Warn 'Chưa tạo cơ sở dữ liệu: tạo role/database "enova" với mật khẩu trong DATABASE_URI, hoặc sửa DATABASE_URI cho đúng.'
    }
    $DatabaseUri = "postgres://enova:$dbPassword@127.0.0.1:5432/enova"
  }
  $mediaDir = $paths.Media.Replace('\', '/')
  $envLines = @(
    '# Cấu hình ứng dụng. KHÔNG đưa tệp này lên git. Triển khai sẽ chép nó vào từng bản phát hành.',
    "DATABASE_URI=$DatabaseUri",
    "PAYLOAD_SECRET=$(New-Secret 32)",
    "SITE_URL=$siteUrl",
    "ADMIN_EMAIL=$AdminEmail",
    "ADMIN_PASSWORD=$adminPassword",
    'SEED_ON_START=true',
    "MEDIA_DIR=$mediaDir",
    'LEAD_WEBHOOK_URL='
  )
  [System.IO.File]::WriteAllText($paths.Env, ($envLines -join "`r`n") + "`r`n", (New-Object System.Text.UTF8Encoding($false)))
  Write-Host "Đã tạo $($paths.Env). Mật khẩu quản trị ban đầu nằm trong tệp đó; hãy đổi sau khi đăng nhập lần đầu." -ForegroundColor Yellow
}

if ($SkipServices) { Write-Host "`nĐã bỏ qua dịch vụ, quyền truy cập, tường lửa (-SkipServices)." -ForegroundColor Yellow; $global:LASTEXITCODE = 0; return }

# --- Quyền truy cập: chỉ Administrators/SYSTEM toàn quyền, tài khoản dịch vụ đọc được mã và ghi được dữ liệu ---
Write-Step 'Đặt quyền truy cập thư mục'
Invoke-Native icacls.exe @($Root, '/inheritance:r', '/grant', "${AdministratorsSid}:(OI)(CI)F", "${SystemSid}:(OI)(CI)F", "${LocalServiceSid}:(OI)(CI)RX")
$writable = @($paths.Media, $paths.Cache, $paths.Logs)
if ($Domain) { $writable += (Join-Path $Root 'caddy\data'), (Join-Path $Root 'caddy\config') }
if ($LocalPostgres) { $writable += (Join-Path $Root 'pgdata') }
foreach ($dir in $writable) { Invoke-Native icacls.exe @($dir, '/grant', "${LocalServiceSid}:(OI)(CI)M") }

# --- Tải công cụ ---
$download = Join-Path $env:TEMP ('enova-setup-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $download | Out-Null
try {
  Write-Step 'Tải WinSW (chạy ứng dụng như dịch vụ Windows)'
  $winswExe = Join-Path $download 'winsw.exe'
  Get-Verified $WinSW.Url $winswExe 'SHA256' $WinSW.Sha256

  # --- PostgreSQL riêng ---
  $dependency = ''
  if ($LocalPostgres) {
    Write-Step 'Cài dịch vụ PostgreSQL riêng (enova-postgres)'
    Install-WinSWService 'enova-postgres' (Read-Template 'enova-postgres.xml') @{ ROOT = $Root } $winswExe
    $dependency = '<depend>enova-postgres</depend>'
  } elseif (Get-Service -Name $PostgresService -ErrorAction SilentlyContinue) {
    $dependency = "<depend>$PostgresService</depend>"
  }

  # --- Caddy: chỉ khi có tên miền ---
  if ($Domain) {
    $caddyExe = Join-Path $Root 'caddy\caddy.exe'
    if (-not (Test-Path -LiteralPath $caddyExe)) {
      Write-Step 'Tải Caddy (HTTPS tự động)'
      $zip = Join-Path $download 'caddy.zip'
      Get-Verified $Caddy.Url $zip 'SHA512' $Caddy.Sha512
      Expand-Zip $zip (Join-Path $download 'caddy')
      Copy-Item -LiteralPath (Join-Path $download 'caddy\caddy.exe') -Destination $caddyExe
    }
    Write-Step 'Tạo Caddyfile'
    $robots = if ($AllowIndexing) { '' } else { "`r`n`t`tX-Robots-Tag `"noindex, nofollow`"" }
    $site = @'
(site) {
	encode zstd gzip
	header {@@ROBOTS@@
		Strict-Transport-Security "max-age=86400"
		X-Content-Type-Options "nosniff"
		X-Frame-Options "SAMEORIGIN"
		Referrer-Policy "strict-origin-when-cross-origin"
		-Server
	}
	reverse_proxy 127.0.0.1:@@PORT@@ {
		# Ghi đè để khách không giả được địa chỉ IP (dùng cho chống spam và đếm khách).
		header_up X-Real-IP {remote_host}
	}
}

'@.Replace('@@ROBOTS@@', $robots).Replace('@@PORT@@', "$Port")
    $caddyfile = $site + "$Domain {`r`n`timport site`r`n}`r`n"
    if ($RedirectDomain) { $caddyfile += "`r`n$RedirectDomain {`r`n`tredir https://${Domain}{uri} permanent`r`n}`r`n" }
    [System.IO.File]::WriteAllText((Join-Path $Root 'caddy\Caddyfile'), $caddyfile, (New-Object System.Text.UTF8Encoding($false)))
    Invoke-Native $caddyExe @('validate', '--config', (Join-Path $Root 'caddy\Caddyfile'), '--adapter', 'caddyfile')
    Write-Step 'Cài dịch vụ Caddy (enova-caddy)'
    Install-WinSWService 'enova-caddy' (Read-Template 'enova-caddy.xml') @{ ROOT = $Root } $winswExe
  }

  Write-Step 'Cài dịch vụ website (enova-web)'
  if (-not $dependency) { Write-Warn "Không thấy dịch vụ PostgreSQL '$PostgresService': website sẽ không tự chờ PostgreSQL khi khởi động máy. Dùng -PostgresService để chỉ đúng tên." }
  Install-WinSWService 'enova-web' (Read-Template 'enova-web.xml') @{ ROOT = $Root; NODE = $nodeCommand.Source; PORT = "$Port"; HOST = $BindAddress } $winswExe @{ DEPEND = $dependency }
} finally {
  Remove-Item -LiteralPath $download -Recurse -Force -ErrorAction SilentlyContinue
}

# --- Tường lửa: chỉ mở đúng những cổng cần dùng ---
function Set-FirewallPorts([string]$Name, [int[]]$Ports) {
  if (Get-NetFirewallRule -DisplayName $Name -ErrorAction SilentlyContinue) { Remove-NetFirewallRule -DisplayName $Name }
  New-NetFirewallRule -DisplayName $Name -Direction Inbound -Protocol TCP -LocalPort $Ports -Action Allow | Out-Null
}
if ($Domain) { Write-Step 'Mở cổng 80 và 443 trên tường lửa Windows'; Set-FirewallPorts 'ENOVA HTTP/HTTPS' @(80, 443) }
if ($ExposePort) { Write-Step "Mở cổng $Port trên tường lửa Windows"; Set-FirewallPorts 'ENOVA website' @($Port) }

# --- Sao lưu hằng đêm ---
Write-Step 'Đăng ký sao lưu hằng đêm lúc 02:00'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$Root\current\deploy\windows\backup.ps1`" -Root `"$Root`""
$trigger = New-ScheduledTaskTrigger -Daily -At '02:00'
Register-ScheduledTask -TaskName 'ENOVA backup' -Action $action -Trigger $trigger -User 'SYSTEM' -RunLevel Highest -Force | Out-Null

if ($LocalPostgres) {
  Write-Step 'Khởi động PostgreSQL riêng'
  Start-Service -Name 'enova-postgres'
}

Write-Host @"

Cài đặt xong. Các bước tiếp theo:
  1. (Tùy chọn) Chép số liệu giá thật vào $($paths.Shared)\calculator.defaults.json
  2. Triển khai bản đầu tiên:  .\deploy.ps1 -SourceDir <thư mục mã nguồn>
  3. Kiểm tra:                 .\verify.ps1
"@ -ForegroundColor Green
$global:LASTEXITCODE = 0
