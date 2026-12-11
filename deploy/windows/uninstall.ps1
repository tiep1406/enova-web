<#
.SYNOPSIS
  Gỡ ENOVA khỏi máy chủ. Chỉ đụng tới những gì install.bat đã tạo.

.DESCRIPTION
  Mặc định: dừng và gỡ dịch vụ enova-*, quy tắc tường lửa "ENOVA*", tác vụ sao lưu. GIỮ NGUYÊN thư mục dữ liệu
  (cơ sở dữ liệu, ảnh, bản sao lưu) để cài lại được.
  Thêm -RemoveData để xóa luôn thư mục cài đặt (không thể khôi phục).
#>
[CmdletBinding()]
param(
  [string]$Root = 'C:\enova',
  [switch]$RemoveData,
  [switch]$Yes,
  [switch]$NoService
)

. "$PSScriptRoot\lib.ps1"

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $NoService -and -not $isAdmin) {
  Write-Host 'Cần quyền Administrator, đang xin quyền...'
  $relaunch = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"")
  foreach ($key in $PSBoundParameters.Keys) {
    $value = $PSBoundParameters[$key]
    if ($value -is [switch]) { if ($value) { $relaunch += "-$key" } } else { $relaunch += "-$key"; $relaunch += "`"$value`"" }
  }
  Start-Process -FilePath 'powershell.exe' -ArgumentList $relaunch -Verb RunAs -Wait
  exit 0
}

try {
  $paths = Get-AppPaths $Root
  Write-Host "`nSẽ gỡ: dịch vụ enova-web / enova-postgres / enova-caddy, quy tắc tường lửa ENOVA, tác vụ 'ENOVA backup'."
  if ($RemoveData) { Write-Host "SẼ XÓA LUÔN thư mục $Root (cơ sở dữ liệu, ảnh, sao lưu). Không khôi phục được." -ForegroundColor Red }
  else { Write-Host "Thư mục $Root (dữ liệu) được giữ lại." }
  if (-not $Yes) {
    $answer = Read-Host $(if ($RemoveData) { "Gõ XOA để xác nhận" } else { 'Tiếp tục? [y/N]' })
    if (($RemoveData -and $answer -ne 'XOA') -or (-not $RemoveData -and $answer -notmatch '^[yY]')) { Write-Host 'Đã hủy.'; exit 0 }
  }

  if (-not $NoService) {
    foreach ($name in 'enova-web', 'enova-caddy', 'enova-postgres') {   # web trước để không còn ai dùng cơ sở dữ liệu
      $service = Get-Service -Name $name -ErrorAction SilentlyContinue
      if (-not $service) { continue }
      Write-Step "Gỡ dịch vụ $name"
      if ($service.Status -ne 'Stopped') { Stop-Service -Name $name -Force; $service.WaitForStatus('Stopped', [TimeSpan]::FromSeconds(90)) }
      $exe = Join-Path $Root "services\$name.exe"
      if (Test-Path -LiteralPath $exe) { Invoke-Native $exe @('uninstall') } else { Invoke-Native sc.exe @('delete', $name) }
    }
    Get-NetFirewallRule -DisplayName 'ENOVA*' -ErrorAction SilentlyContinue | Remove-NetFirewallRule
    Unregister-ScheduledTask -TaskName 'ENOVA backup' -Confirm:$false -ErrorAction SilentlyContinue
  } else {
    Stop-App $Root 'enova-web' $true
    if (Test-Path -LiteralPath (Join-Path $Root 'pgdata\postmaster.pid')) { Stop-LocalPostgres $Root }
  }

  if ($RemoveData -and (Test-Path -LiteralPath $Root)) {
    Write-Step "Xóa $Root"
    # Gỡ các liên kết thư mục trước để không xóa lan sang thư mục khác.
    if (Test-Path -LiteralPath $paths.Releases) { Get-ChildItem -LiteralPath $paths.Releases -Directory | ForEach-Object { Remove-Release $_.FullName } }
    if (Test-Path -LiteralPath $paths.Current) { [System.IO.Directory]::Delete($paths.Current, $false) }
    Remove-Item -LiteralPath $Root -Recurse -Force
  }
  Write-Host "`nĐã gỡ xong." -ForegroundColor Green
  exit 0
} catch {
  Write-Host "`nGỠ THẤT BẠI: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
} finally {
  if (-not $Yes) { Read-Host "`nNhấn Enter để đóng cửa sổ" | Out-Null }
}
