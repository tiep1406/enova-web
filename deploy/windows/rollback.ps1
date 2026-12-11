<#
.SYNOPSIS
  Quay lại bản phát hành trước (hoặc bản chỉ định) mà không build lại.

.DESCRIPTION
  Chỉ đổi mã nguồn đang chạy. Cơ sở dữ liệu giữ nguyên: nếu bản mới đã chạy migration làm đổi cấu trúc dữ liệu,
  cần khôi phục thêm từ shared\backups (xem docs/DEPLOYMENT-WINDOWS.md).

.EXAMPLE
  .\rollback.ps1                      # về bản ngay trước bản đang chạy
  .\rollback.ps1 -To 20261201-093000-v1.0.0
#>
[CmdletBinding()]
param(
  [string]$Root = 'C:\enova',
  [string]$ServiceName = 'enova-web',
  [int]$Port = 3000,
  [string]$To = '',
  [int]$HealthTimeoutSec = 120,
  [switch]$NoService
)

. "$PSScriptRoot\lib.ps1"

try {
  $paths = Get-AppPaths $Root
  $current = Get-CurrentRelease $Root
  $currentName = if ($current) { Split-Path $current -Leaf } else { '' }
  $releases = @(Get-ChildItem -LiteralPath $paths.Releases -Directory | Sort-Object Name -Descending)

  if ($To) { $target = $releases | Where-Object { $_.Name -eq $To } | Select-Object -First 1 }
  else { $target = $releases | Where-Object { $_.Name -lt $currentName } | Select-Object -First 1 }
  if (-not $target) {
    Write-Host 'Các bản hiện có:'; $releases | ForEach-Object { Write-Host "  $($_.Name)" }
    throw 'Không có bản phát hành nào phù hợp để quay lại.'
  }

  Write-Step "Quay lại $($target.Name) (đang chạy: $currentName)"
  Stop-App $Root $ServiceName ([bool]$NoService)
  Set-CurrentRelease $Root $target.FullName
  Start-App $Root $ServiceName ([bool]$NoService) $Port
  if (-not (Wait-Healthy "http://127.0.0.1:$Port/" $HealthTimeoutSec)) { throw 'Ứng dụng không phản hồi sau khi quay lại.' }
  Write-Host "`nĐã quay lại $($target.Name)." -ForegroundColor Green
  $global:LASTEXITCODE = 0
  exit 0
} catch {
  Write-Host "`nTHẤT BẠI: $($_.Exception.Message)" -ForegroundColor Red
  Show-LogTail $Root
  $global:LASTEXITCODE = 1
  exit 1
}
