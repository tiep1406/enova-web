<#
.SYNOPSIS
  Sao lưu cơ sở dữ liệu và ảnh tải lên. Setup đăng ký chạy tự động mỗi đêm lúc 02:00.

.DESCRIPTION
  - Cơ sở dữ liệu: shared\backups\enova-<thời gian>.dump (giữ -Keep bản mới nhất).
  - Ảnh: chép thêm vào shared\backups\media (chỉ thêm, không xóa tệp đã sao lưu).
  Bản sao nằm cùng ổ đĩa với dữ liệu, nên hãy chép định kỳ sang ổ khác hoặc nơi lưu trữ ngoài máy chủ.
#>
[CmdletBinding()]
param([string]$Root = 'C:\enova', [int]$Keep = 14)

. "$PSScriptRoot\lib.ps1"

try {
  $paths = Get-AppPaths $Root
  Write-Step 'Sao lưu cơ sở dữ liệu'
  $dump = Invoke-DbBackup $Root $Keep
  if (-not $dump) { throw 'Không sao lưu được cơ sở dữ liệu.' }
  Write-Host "Đã lưu $dump ($([math]::Round((Get-Item -LiteralPath $dump).Length / 1MB, 1)) MB)"

  Write-Step 'Sao lưu ảnh tải lên'
  if (Test-Path -LiteralPath $paths.Media) { Copy-Tree $paths.Media (Join-Path $paths.Backups 'media') }
  $global:LASTEXITCODE = 0
  exit 0
} catch {
  Write-Host "SAO LƯU THẤT BẠI: $($_.Exception.Message)" -ForegroundColor Red
  $global:LASTEXITCODE = 1
  exit 1
}
