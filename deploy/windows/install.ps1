<#
.SYNOPSIS
  Cài đặt ENOVA lên Windows Server bằng một lệnh, không ảnh hưởng các dự án đang chạy trên máy.

.DESCRIPTION
  Chạy qua install.bat ở thư mục gốc của mã nguồn (bấm đúp là chạy).

  Nguyên tắc cách ly:
    - Mọi thứ nằm trong một thư mục (mặc định C:\enova): Node.js riêng, PostgreSQL riêng, dữ liệu, nhật ký.
    - Không đổi PATH, registry, IIS, Node.js/PostgreSQL có sẵn, cũng không dừng/khởi động lại dịch vụ nào của dự án khác.
    - Tự chọn cổng còn trống; mặc định chỉ nghe trên 127.0.0.1. Không mở cổng 80/443 trừ khi khai báo tên miền.
    - Dịch vụ Windows mới: enova-web, enova-postgres (nếu chọn PostgreSQL riêng), enova-caddy (nếu có tên miền).
      Chạy bằng tài khoản LocalService quyền thấp.
  Gỡ cài đặt: uninstall.bat.

.EXAMPLE
  .\install.ps1                         # hỏi từng bước
  .\install.ps1 -Yes -AdminEmail quantri@example.com -DbMode Own -Expose
#>
[CmdletBinding()]
param(
  [string]$Root = 'C:\enova',
  # Cổng của website. 0 = tự chọn cổng trống từ 3000.
  [int]$Port = 0,
  # Cho máy khác trong mạng truy cập (mở cổng trên tường lửa). Mặc định chỉ truy cập được trên chính máy chủ.
  [switch]$Expose,
  # Có tên miền công khai và cổng 80/443 còn trống thì cài thêm Caddy để có HTTPS.
  [string]$Domain = '',
  [string]$RedirectDomain = '',
  [string]$AdminEmail = '',
  # Own = PostgreSQL riêng của ENOVA (khuyến nghị); Existing = dùng PostgreSQL đã có trên mạng/máy.
  [ValidateSet('', 'Own', 'Existing')][string]$DbMode = '',
  [string]$DbHost = '127.0.0.1',
  [int]$DbPort = 5432,
  [string]$DbAdminUser = 'postgres',
  [string]$DbName = 'enova',
  # Không hỏi lại, dùng giá trị mặc định.
  [switch]$Yes,
  # Chạy thử không đăng ký dịch vụ/tường lửa (không cần quyền Administrator).
  [switch]$NoService,
  [string]$DownloadDir = '',
  [switch]$KeepDownloads
)

. "$PSScriptRoot\lib.ps1"

function Test-Administrator {
  ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# Cần quyền Administrator để cài dịch vụ: tự mở lại cửa sổ với quyền đó.
if (-not $NoService -and -not (Test-Administrator)) {
  Write-Host 'Cần quyền Administrator, đang xin quyền (hãy bấm Yes ở hộp thoại)...'
  $relaunch = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"")
  foreach ($key in $PSBoundParameters.Keys) {
    $value = $PSBoundParameters[$key]
    if ($value -is [switch]) { if ($value) { $relaunch += "-$key" } } else { $relaunch += "-$key"; $relaunch += "`"$value`"" }
  }
  Start-Process -FilePath 'powershell.exe' -ArgumentList $relaunch -Verb RunAs -Wait
  exit 0
}

function Read-Answer([string]$Question, [string]$Default = '') {
  if ($Yes) { return $Default }
  $suffix = if ($Default) { " [$Default]" } else { '' }
  $answer = Read-Host "$Question$suffix"
  if ($answer) { $answer.Trim() } else { $Default }
}

function Wait-BeforeClose { if (-not $Yes) { Read-Host "`nNhấn Enter để đóng cửa sổ" | Out-Null } }

$repoRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$paths = Get-AppPaths $Root
$started = $false

try {
  New-Item -ItemType Directory -Force -Path $paths.Logs | Out-Null
  Start-Transcript -Path (Join-Path $paths.Logs ("install-{0:yyyyMMdd-HHmmss}.log" -f (Get-Date))) | Out-Null
  $started = $true

  Write-Host @"

=== Cài đặt ENOVA ===

Script này chỉ tạo và dùng thư mục:  $Root
Dịch vụ Windows mới:                 enova-web (+ enova-postgres, enova-caddy nếu chọn)
KHÔNG thay đổi: Node.js, PostgreSQL, IIS, PATH, dịch vụ hay website khác đang chạy trên máy.
Gỡ bỏ hoàn toàn bất cứ lúc nào bằng uninstall.bat.

"@

  Write-Step 'Kiểm tra máy chủ'
  if (-not [Environment]::Is64BitOperatingSystem) { throw 'Cần Windows 64-bit.' }
  $driveName = $Root.Substring(0, 1)
  $drive = Get-PSDrive -Name $driveName -ErrorAction SilentlyContinue
  if ($drive -and ($drive.Free / 1GB) -lt 6) { throw ("Ổ {0}: chỉ còn {1:N1} GB trống, cần ít nhất 6 GB." -f $driveName, ($drive.Free / 1GB)) }
  $upgrade = Test-Path -LiteralPath $paths.Env
  Write-Host $(if ($upgrade) { "Đã có bản cài tại ${Root}: sẽ cập nhật, giữ nguyên dữ liệu và cấu hình." } else { "Cài mới vào $Root." })

  if (-not $Yes -and (Read-Host 'Tiếp tục? [Y/n]') -match '^[nN]') { Write-Host 'Đã hủy, chưa thay đổi gì.'; Wait-BeforeClose; exit 0 }

  if (-not $upgrade) {
    if (-not $AdminEmail) { $AdminEmail = Read-Answer 'Email tài khoản quản trị website' 'admin@localhost.local' }
    if ($AdminEmail -notmatch '^[^@\s]+@[^@\s]+$') { throw "Email không hợp lệ: $AdminEmail" }
    if (-not $DbMode) {
      Write-Host "`nCơ sở dữ liệu:`n  1) PostgreSQL RIÊNG của ENOVA, cổng riêng, độc lập (khuyến nghị)`n  2) Dùng máy chủ PostgreSQL đã có (sẽ tạo thêm database '$DbName', không đụng tới database khác)"
      $DbMode = if ((Read-Answer 'Chọn 1 hoặc 2' '1') -eq '2') { 'Existing' } else { 'Own' }
    }
    if (-not $Domain -and -not $Yes) {
      $Domain = Read-Answer "`nTên miền công khai để bật HTTPS (bỏ trống nếu chưa có hoặc cổng 80/443 đang do website khác dùng)" ''
    }
  }
  if ($Domain -and -not ((Test-PortFree 80) -and (Test-PortFree 443))) {
    Write-Warn 'Cổng 80 hoặc 443 đang có chương trình khác sử dụng: bỏ qua HTTPS để không ảnh hưởng chương trình đó. Hãy đặt website đó chuyển tiếp về cổng của ENOVA.'
    $Domain = ''; $RedirectDomain = ''
  }
  if ($Port -eq 0) {
    # Cập nhật thì giữ cổng cũ; cài mới thì tự chọn cổng trống.
    $portFile = Join-Path $Root 'shared\port.txt'
    $Port = if ($upgrade -and (Test-Path -LiteralPath $portFile)) { [int](Get-Content -LiteralPath $portFile) } else { Find-FreePort 3000 }
  } elseif (-not $upgrade -and -not (Test-PortFree $Port)) { throw "Cổng $Port đang được dùng. Bỏ tham số -Port để tự chọn cổng trống." }
  Write-Host "Website sẽ dùng cổng $Port."

  foreach ($dir in $Root, $paths.Shared, (Join-Path $Root 'runtime')) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $cacheDir = if ($DownloadDir) { $DownloadDir } else { Join-Path $Root 'downloads' }
  New-Item -ItemType Directory -Force -Path $cacheDir | Out-Null

  Install-VcRuntime $cacheDir
  Install-PortableNode $Root $cacheDir
  Install-PostgresBinaries $Root $cacheDir
  Use-ProjectRuntime $Root
  Assert-NodeVersion
  $psql = Join-Path $Root 'runtime\pgsql\bin\psql.exe'

  $setup = @{ Root = $Root; Port = $Port }
  if ($NoService) { $setup.SkipServices = $true }
  if ($Expose) { $setup.ExposePort = $true; $setup.BindAddress = '0.0.0.0' }
  if ($Domain) { $setup.Domain = $Domain; if ($RedirectDomain) { $setup.RedirectDomain = $RedirectDomain } }

  if (-not $upgrade) {
    $appPassword = New-Secret 16
    if ($DbMode -eq 'Own') {
      $pgPort = Find-FreePort 54329
      $adminPassword = New-Secret 16
      Initialize-LocalPostgres $Root $pgPort $adminPassword
      Start-LocalPostgres $Root $pgPort
      try { New-AppDatabase $psql '127.0.0.1' $pgPort 'enova_admin' $adminPassword $DbName $appPassword }
      finally { if (-not $NoService) { Stop-LocalPostgres $Root } }
      [System.IO.File]::WriteAllText((Join-Path $paths.Shared 'postgres-admin.txt'), "Tài khoản quản trị PostgreSQL riêng của ENOVA (cổng $pgPort, chỉ nghe 127.0.0.1)`r`nuser: enova_admin`r`npassword: $adminPassword`r`n", (New-Object System.Text.UTF8Encoding($false)))
      $setup.DatabaseUri = "postgres://${DbName}:$appPassword@127.0.0.1:$pgPort/$DbName"
      $setup.LocalPostgres = $true
    } else {
      $DbHost = Read-Answer 'Địa chỉ máy chủ PostgreSQL' $DbHost
      $DbPort = [int](Read-Answer 'Cổng' "$DbPort")
      $DbAdminUser = Read-Answer 'Tài khoản quản trị (có quyền tạo database)' $DbAdminUser
      $plain = $env:PGPASSWORD   # cho phép chạy không cần hỏi: đặt $env:PGPASSWORD trước
      if (-not $plain) {
        $secure = Read-Host "Mật khẩu của $DbAdminUser" -AsSecureString
        $plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
      }
      New-AppDatabase $psql $DbHost $DbPort $DbAdminUser $plain $DbName $appPassword
      $setup.DatabaseUri = "postgres://${DbName}:$appPassword@${DbHost}:$DbPort/$DbName"
    }
    $setup.AdminEmail = $AdminEmail
  } else {
    $setup.AdminEmail = 'giu-nguyen@example.com'   # bị bỏ qua vì .env đã có
    if (Test-Path -LiteralPath (Join-Path $Root 'pgdata\PG_VERSION')) { $setup.LocalPostgres = $true }
  }
  Set-Content -LiteralPath (Join-Path $paths.Shared 'port.txt') -Value $Port

  Write-Step 'Cấu hình thư mục, dịch vụ'
  & (Join-Path $PSScriptRoot 'setup-server.ps1') @setup
  if ($LASTEXITCODE -ne 0) { throw 'setup-server.ps1 thất bại.' }

  Write-Step 'Triển khai ứng dụng (build mất vài phút)'
  & (Join-Path $PSScriptRoot 'deploy.ps1') -SourceDir $repoRoot -Root $Root -Port $Port -NoService:$NoService
  if ($LASTEXITCODE -ne 0) { throw 'deploy.ps1 thất bại (xem thông báo ở trên).' }

  Write-Step 'Kiểm tra'
  & (Join-Path $PSScriptRoot 'verify.ps1') -Root $Root -Port $Port -NoService:$NoService

  $address = if ($Domain) { "https://$Domain" } elseif ($Expose) { "http://$((Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1).IPAddress):$Port" } else { "http://localhost:$Port" }
  Write-Host @"

=== CÀI ĐẶT XONG ===
Website:     $address
Quản trị:    $address/admin   (email: $(if ($upgrade) { 'như cũ' } else { $AdminEmail }))
Mật khẩu:    lệnh sau hiển thị mật khẩu ban đầu (hãy đổi sau khi đăng nhập):
             findstr ADMIN_PASSWORD "$($paths.Env)"
Dữ liệu:     $Root   (sao lưu tự động lúc 02:00 vào $($paths.Backups))
Nhật ký cài: $($paths.Logs)
Gỡ bỏ:       uninstall.bat
"@ -ForegroundColor Green
  if (-not $Expose -and -not $Domain) { Write-Host "Website hiện chỉ mở được ngay trên máy chủ. Muốn máy khác truy cập: chạy lại install.ps1 -Expose, hoặc đặt IIS/proxy sẵn có chuyển tiếp về http://127.0.0.1:$Port." -ForegroundColor Yellow }
  if (-not $KeepDownloads -and -not $DownloadDir) { Remove-Item -LiteralPath $cacheDir -Recurse -Force -ErrorAction SilentlyContinue }
  Wait-BeforeClose
  exit 0
} catch {
  Write-Host "`nCÀI ĐẶT THẤT BẠI: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host 'Các dự án khác trên máy không bị ảnh hưởng. Có thể chạy lại install.bat sau khi xử lý lỗi, hoặc gỡ phần đã cài bằng uninstall.bat.' -ForegroundColor Yellow
  Wait-BeforeClose
  exit 1
} finally {
  if ($started) { Stop-Transcript | Out-Null }
}
