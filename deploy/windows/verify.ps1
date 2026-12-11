<#
.SYNOPSIS
  Kiểm tra nhanh tình trạng máy chủ sau khi cài đặt hoặc triển khai. Thoát với mã 1 nếu có mục lỗi.

.EXAMPLE
  .\verify.ps1
  .\verify.ps1 -NoService      # khi chạy thử trên máy phát triển
#>
[CmdletBinding()]
param([string]$Root = 'C:\enova', [string]$ServiceName = 'enova-web', [int]$Port = 3000, [switch]$NoService)

. "$PSScriptRoot\lib.ps1"
$paths = Get-AppPaths $Root
$failed = 0

function Show-Check([string]$Name, [bool]$Ok, [string]$Detail = '', [bool]$WarnOnly = $false) {
  $mark = if ($Ok) { 'OK ' } elseif ($WarnOnly) { 'LƯU Ý' } else { 'LỖI' }
  $color = if ($Ok) { 'Green' } elseif ($WarnOnly) { 'Yellow' } else { 'Red' }
  Write-Host ("[{0}] {1}{2}" -f $mark, $Name, $(if ($Detail) { " - $Detail" } else { '' })) -ForegroundColor $color
  if (-not $Ok -and -not $WarnOnly) { $script:failed++ }
}

$current = Get-CurrentRelease $Root
Show-Check 'Có bản phát hành đang chạy' ([bool]$current) $(if ($current) { Split-Path $current -Leaf } else { 'chưa triển khai lần nào' })

if (-not $NoService) {
  foreach ($name in $ServiceName, 'enova-postgres', 'enova-caddy') {
    $service = Get-Service -Name $name -ErrorAction SilentlyContinue
    if ($service -or $name -eq $ServiceName) { Show-Check "Dịch vụ $name" ($service -and $service.Status -eq 'Running') $(if ($service) { "$($service.Status)" } else { 'chưa cài' }) ($name -ne $ServiceName) }
  }
}

foreach ($path in '/', '/admin/login') {
  try { $status = (Invoke-WebRequest -Uri "http://127.0.0.1:$Port$path" -UseBasicParsing -TimeoutSec 30).StatusCode } catch { $status = 'không phản hồi' }
  Show-Check "Ứng dụng trả lời $path" ($status -eq 200) "$status"
}

$config = if (Test-Path -LiteralPath $paths.Env) { Read-DotEnv $paths.Env } else { @{} }
foreach ($key in 'DATABASE_URI', 'PAYLOAD_SECRET', 'SITE_URL', 'ADMIN_EMAIL') { Show-Check "Có $key trong .env" ([bool]$config[$key]) }
if ($config.SITE_URL -match '^https://') {
  try { $status = (Invoke-WebRequest -Uri $config.SITE_URL -UseBasicParsing -TimeoutSec 30).StatusCode } catch { $status = $_.Exception.Message }
  Show-Check "Địa chỉ công khai $($config.SITE_URL)" ($status -eq 200) "$status" $true
}

Show-Check 'Có pg_dump để sao lưu' ([bool](Find-PgTool 'pg_dump' $Root)) '' $true
$latest = Get-ChildItem -LiteralPath $paths.Backups -Filter 'enova-*.dump' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
Show-Check 'Bản sao lưu gần nhất dưới 36 giờ' ($latest -and $latest.LastWriteTime -gt (Get-Date).AddHours(-36)) $(if ($latest) { $latest.Name } else { 'chưa có' }) $true
$drive = Get-PSDrive -Name ($Root.Substring(0, 1)) -ErrorAction SilentlyContinue
if ($drive) { Show-Check 'Ổ đĩa còn trên 5 GB' (($drive.Free / 1GB) -gt 5) ("{0:N1} GB" -f ($drive.Free / 1GB)) $true }

if ($failed) { Write-Host "`n$failed mục lỗi." -ForegroundColor Red; $global:LASTEXITCODE = 1; exit 1 }
Write-Host "`nTất cả đạt." -ForegroundColor Green
$global:LASTEXITCODE = 0
exit 0
