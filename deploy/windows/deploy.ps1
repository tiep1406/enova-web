<#
.SYNOPSIS
  Triển khai một phiên bản mới lên Windows Server (không dùng Docker).

.DESCRIPTION
  1. Chép mã nguồn vào releases\<thời gian>, cài thư viện và build.
  2. Sao lưu cơ sở dữ liệu.
  3. Dừng dịch vụ, chuyển liên kết "current" sang bản mới, khởi động lại.
  4. Kiểm tra trang chủ trả về 200. Nếu không, tự quay lại bản trước.

  Bản cũ vẫn phục vụ khách trong lúc build, chỉ ngừng vài chục giây khi chuyển bản.
  Chạy bằng tay (RDP) hoặc từ GitHub Actions (xem .github/workflows/deploy.yml).

.EXAMPLE
  .\deploy\windows\deploy.ps1 -SourceDir C:\src\enova-web
#>
[CmdletBinding()]
param(
  # Thư mục chứa mã nguồn đã checkout (có package.json).
  [Parameter(Mandatory)][string]$SourceDir,
  [string]$Root = 'C:\enova',
  [string]$ServiceName = 'enova-web',
  [int]$Port = 3000,
  [int]$HealthTimeoutSec = 180,
  [int]$KeepReleases = 5,
  # Nhãn gắn vào tên thư mục bản phát hành, ví dụ v1.0.0. Mặc định lấy từ git.
  [string]$Label = '',
  # Chạy ứng dụng như tiến trình thường thay vì dịch vụ Windows (chỉ để thử trên máy phát triển).
  [switch]$NoService,
  [switch]$SkipBackup
)

. "$PSScriptRoot\lib.ps1"

$paths = Get-AppPaths $Root
$release = $null
$previous = $null
$switched = $false
$healthUrl = "http://127.0.0.1:$Port/"

# Build chạy ở mức ưu tiên thấp để các dự án khác trên cùng máy vẫn phản hồi mượt.
(Get-Process -Id $PID).PriorityClass = 'BelowNormal'

try {
  Write-Step 'Kiểm tra môi trường'
  $SourceDir = (Resolve-Path -LiteralPath $SourceDir).Path
  if (-not (Test-Path -LiteralPath (Join-Path $SourceDir 'package.json'))) { throw "Không thấy package.json trong $SourceDir" }
  if (-not (Test-Path -LiteralPath $paths.Env)) { throw "Thiếu $($paths.Env). Chạy setup-server.ps1 trước." }
  Use-ProjectRuntime $Root   # ưu tiên Node.js riêng của ENOVA (<Root>\runtime\node)
  Assert-NodeVersion
  $config = Read-DotEnv $paths.Env
  foreach ($key in 'DATABASE_URI', 'PAYLOAD_SECRET', 'SITE_URL') {
    if (-not $config[$key]) { throw "Thiếu $key trong $($paths.Env)" }
  }
  foreach ($dir in $paths.Releases, $paths.Media, $paths.Cache, $paths.Backups, $paths.Logs) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }

  $previous = Get-CurrentRelease $Root
  if ($previous -and -not (Test-Path -LiteralPath $previous)) { $previous = $null }

  if (-not $Label -and (Get-Command git -ErrorAction SilentlyContinue) -and (Test-Path -LiteralPath (Join-Path $SourceDir '.git'))) {
    $Label = [string](& git -C $SourceDir describe --tags --always)
  }
  $name = Get-Date -Format 'yyyyMMdd-HHmmss'
  if ($Label) { $name += '-' + ($Label.Trim() -replace '[^A-Za-z0-9._-]', '') }
  $release = Join-Path $paths.Releases $name

  Write-Step "Chép mã nguồn vào $release"
  # Số liệu thật (.env, giá nhập) không lấy từ mã nguồn mà từ thư mục shared trên máy chủ.
  # Thư mục cần loại được ghi bằng đường dẫn đầy đủ để chỉ loại ở gốc: tên "media" cũng là một module trong src/modules.
  $rootExcludes = '.git', '.github', '.next', 'tests', 'docs', 'media' | ForEach-Object { Join-Path $SourceDir $_ }
  Copy-Tree $SourceDir $release -ExcludeDirs (@('node_modules') + $rootExcludes) `
    -ExcludeFiles @('.env', '.env.*', '*.log', '*.tsbuildinfo', 'calculator.defaults.json')

  # Chốt chặn: thư mục src phải được chép đủ, tránh build ra bản thiếu tệp.
  $sourceCount = @(Get-ChildItem -LiteralPath (Join-Path $SourceDir 'src') -Recurse -File).Count
  $releaseCount = @(Get-ChildItem -LiteralPath (Join-Path $release 'src') -Recurse -File).Count
  if ($sourceCount -ne $releaseCount) { throw "Chép thiếu tệp trong src: nguồn $sourceCount, bản phát hành $releaseCount" }

  Write-Step 'Cài thư viện và build (vài phút)'
  $savedNodeEnv = $env:NODE_ENV
  Remove-Item Env:\NODE_ENV -ErrorAction SilentlyContinue   # NODE_ENV=production sẽ làm npm ci bỏ qua công cụ build
  Push-Location $release
  try {
    Invoke-Native npm.cmd @('ci', '--no-audit', '--no-fund')
    Invoke-Native npm.cmd @('run', 'build')
    Invoke-Native npm.cmd @('prune', '--omit=dev', '--no-audit', '--no-fund')
  } finally {
    Pop-Location
    if ($null -ne $savedNodeEnv) { $env:NODE_ENV = $savedNodeEnv }
  }

  # Cache ảnh đã tối ưu dùng chung giữa các bản phát hành để khách không phải chờ tạo lại sau mỗi lần cập nhật.
  $cache = Join-Path $release '.next\cache'
  if (Test-Path -LiteralPath $cache) { Remove-Item -LiteralPath $cache -Recurse -Force }
  New-Item -ItemType Junction -Path $cache -Target $paths.Cache | Out-Null

  Copy-Item -LiteralPath $paths.Env -Destination (Join-Path $release '.env')
  $sharedCalc = Join-Path $paths.Shared 'calculator.defaults.json'
  if (Test-Path -LiteralPath $sharedCalc) { Copy-Item -LiteralPath $sharedCalc -Destination (Join-Path $release 'config\calculator.defaults.json') }
  else { Write-Warn 'Không có shared\calculator.defaults.json: công cụ ước tính dùng số liệu giả của tệp mẫu cho tới khi nhập giá thật tại /admin/bang-gia.' }

  if ($SkipBackup) { Write-Warn 'Bỏ qua sao lưu cơ sở dữ liệu theo yêu cầu.' }
  elseif ($previous) {
    Write-Step 'Sao lưu cơ sở dữ liệu'
    $dump = Invoke-DbBackup $Root
    if ($dump) { Write-Host "Đã lưu $dump" }
  }

  Write-Step 'Chuyển sang bản mới'
  Stop-App $Root $ServiceName ([bool]$NoService)
  Set-CurrentRelease $Root $release
  $switched = $true
  Start-App $Root $ServiceName ([bool]$NoService) $Port

  Write-Step "Chờ ứng dụng sẵn sàng (tối đa $HealthTimeoutSec giây)"
  if (-not (Wait-Healthy $healthUrl $HealthTimeoutSec)) { throw "Ứng dụng không trả về 200 tại $healthUrl" }

  Write-Step 'Dọn các bản phát hành cũ'
  $keep = @($release, $previous) | Where-Object { $_ }
  Get-ChildItem -LiteralPath $paths.Releases -Directory | Sort-Object Name -Descending | Select-Object -Skip $KeepReleases |
    Where-Object { $keep -notcontains $_.FullName } | ForEach-Object { Remove-Release $_.FullName }

  Write-Host "`nHoàn tất: $name đang chạy." -ForegroundColor Green
  $global:LASTEXITCODE = 0
  exit 0
} catch {
  Write-Host "`nTRIỂN KHAI THẤT BẠI: $($_.Exception.Message)" -ForegroundColor Red
  Show-LogTail $Root
  if ($switched -and $previous) {
    Write-Step "Quay lại bản trước ($(Split-Path $previous -Leaf))"
    try {
      Stop-App $Root $ServiceName ([bool]$NoService)
      Set-CurrentRelease $Root $previous
      Start-App $Root $ServiceName ([bool]$NoService) $Port
      if (Wait-Healthy $healthUrl $HealthTimeoutSec) {
        Write-Host 'Đã quay lại bản trước, website hoạt động bình thường.' -ForegroundColor Yellow
        Remove-Release $release   # bản lỗi không được giữ lại để lệnh rollback sau này không chọn nhầm
      }
      else { Write-Host 'Bản trước cũng không phản hồi, cần kiểm tra thủ công.' -ForegroundColor Red }
    } catch { Write-Host "Không quay lại được: $($_.Exception.Message)" -ForegroundColor Red }
    Write-Warn 'Nếu bản mới đã chạy migration, cơ sở dữ liệu đã đổi. Cần khôi phục từ shared\backups nếu bản cũ lỗi (xem docs).'
  } elseif ($release -and -not $switched -and (Test-Path -LiteralPath $release)) {
    Remove-Release $release   # bản dở dang, website cũ không bị ảnh hưởng
  }
  $global:LASTEXITCODE = 1
  exit 1
}
