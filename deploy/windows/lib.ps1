# Hàm dùng chung cho các script triển khai trên Windows Server (Windows PowerShell 5.1 trở lên).
# Không chạy trực tiếp: các script khác nạp bằng ". $PSScriptRoot\lib.ps1".

$ErrorActionPreference = 'Stop'

# Node.js/PostgreSQL riêng, tải tệp, cổng mạng, tạo cơ sở dữ liệu.
. "$PSScriptRoot\runtime.ps1"

function Write-Step([string]$Message) { Write-Host "==> $Message" -ForegroundColor Cyan }
function Write-Warn([string]$Message) { Write-Host "CẢNH BÁO: $Message" -ForegroundColor Yellow }

# Chạy chương trình bên ngoài và dừng ngay nếu mã thoát khác 0.
function Invoke-Native {
  param([Parameter(Mandatory)][string]$File, [string[]]$Arguments = @())
  & $File @Arguments
  if ($LASTEXITCODE -ne 0) { throw "Lệnh thất bại (mã $LASTEXITCODE): $File $($Arguments -join ' ')" }
}

# robocopy trả mã 0-7 khi thành công (1 = đã chép tệp mới), từ 8 trở lên là lỗi.
function Copy-Tree([string]$From, [string]$To, [string[]]$ExcludeDirs = @(), [string[]]$ExcludeFiles = @()) {
  $arguments = @($From, $To, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP')
  if ($ExcludeDirs) { $arguments += '/XD'; $arguments += $ExcludeDirs }
  if ($ExcludeFiles) { $arguments += '/XF'; $arguments += $ExcludeFiles }
  & robocopy.exe @arguments | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "robocopy thất bại (mã $LASTEXITCODE) khi chép $From" }
  $global:LASTEXITCODE = 0
}

function Get-AppPaths([string]$Root) {
  @{
    Releases = Join-Path $Root 'releases'
    Current  = Join-Path $Root 'current'
    Shared   = Join-Path $Root 'shared'
    Media    = Join-Path $Root 'shared\media'
    Cache    = Join-Path $Root 'shared\next-cache'
    Backups  = Join-Path $Root 'shared\backups'
    Env      = Join-Path $Root 'shared\.env'
    Pid      = Join-Path $Root 'shared\app.pid'
    Logs     = Join-Path $Root 'logs'
  }
}

# Đọc tệp .env dạng KEY=VALUE (bỏ dòng trống, dòng chú thích và dấu nháy bao ngoài).
function Read-DotEnv([string]$Path) {
  $values = @{}
  foreach ($line in Get-Content -LiteralPath $Path -Encoding UTF8) {
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
      $value = $Matches[2]
      if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
        $value = $value.Substring(1, $value.Length - 2)
      }
      $values[$Matches[1]] = $value
    }
  }
  $values
}

# --- Bản phát hành (thư mục releases\<tên>, "current" là liên kết tới bản đang chạy) ---

function Get-CurrentRelease([string]$Root) {
  $link = (Get-AppPaths $Root).Current
  if (-not (Test-Path -LiteralPath $link)) { return $null }
  $target = (Get-Item -LiteralPath $link).Target
  if ($target -is [array]) { $target = $target[0] }
  $target
}

# Xóa một bản phát hành. Gỡ liên kết cache trước, vì Remove-Item của PowerShell 5.1 có thể đi theo liên kết
# và xóa luôn nội dung thư mục dùng chung.
function Remove-Release([string]$ReleaseDir) {
  $cache = Join-Path $ReleaseDir '.next\cache'
  if (Test-Path -LiteralPath $cache) {
    if ((Get-Item -LiteralPath $cache).LinkType) { [System.IO.Directory]::Delete($cache, $false) }
  }
  Remove-Item -LiteralPath $ReleaseDir -Recurse -Force
}

# Chỉ gọi khi ứng dụng đã dừng. Xóa liên kết cũ không đụng tới thư mục đích.
function Set-CurrentRelease([string]$Root, [string]$ReleaseDir) {
  $link = (Get-AppPaths $Root).Current
  if (Test-Path -LiteralPath $link) { [System.IO.Directory]::Delete($link, $false) }
  New-Item -ItemType Junction -Path $link -Target $ReleaseDir | Out-Null
}

# --- Chạy / dừng ứng dụng: dịch vụ Windows, hoặc tiến trình thường khi dùng -NoService (máy phát triển) ---

function Stop-App([string]$Root, [string]$ServiceName, [bool]$NoService) {
  if (-not $NoService) {
    $service = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
    if (-not $service) { throw "Chưa có dịch vụ '$ServiceName'. Chạy setup-server.ps1 trước, hoặc dùng -NoService để chạy thử." }
    if ($service.Status -ne 'Stopped') { Stop-Service -Name $ServiceName -Force; $service.WaitForStatus('Stopped', [TimeSpan]::FromSeconds(60)) }
    return
  }
  $pidFile = (Get-AppPaths $Root).Pid
  if (Test-Path -LiteralPath $pidFile) {
    $appPid = [int](Get-Content -LiteralPath $pidFile)
    if (Get-Process -Id $appPid -ErrorAction SilentlyContinue) { & taskkill.exe /PID $appPid /T /F | Out-Null }
    Remove-Item -LiteralPath $pidFile -Force
  }
}

function Start-App([string]$Root, [string]$ServiceName, [bool]$NoService, [int]$Port) {
  if (-not $NoService) { Start-Service -Name $ServiceName; return }
  $paths = Get-AppPaths $Root
  New-Item -ItemType Directory -Force -Path $paths.Logs | Out-Null
  $env:NODE_ENV = 'production'
  $env:NEXT_TELEMETRY_DISABLED = '1'
  $process = Start-Process -FilePath (Get-Command node).Source -WorkingDirectory $paths.Current -WindowStyle Hidden -PassThru `
    -ArgumentList @('node_modules\next\dist\bin\next', 'start', '-H', '127.0.0.1', '-p', "$Port") `
    -RedirectStandardOutput (Join-Path $paths.Logs 'web.out.log') -RedirectStandardError (Join-Path $paths.Logs 'web.err.log')
  Set-Content -LiteralPath $paths.Pid -Value $process.Id
}

# Chờ trang chủ trả về 200. Lần gọi đầu tiên sau khi khởi động còn chạy migration nên có thể mất vài chục giây.
function Wait-Healthy([string]$Url, [int]$TimeoutSec) {
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    try {
      $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 30
      if ($response.StatusCode -eq 200) { return $true }
    } catch { }
    Start-Sleep -Seconds 3
  }
  $false
}

function Show-LogTail([string]$Root) {
  $logs = (Get-AppPaths $Root).Logs
  foreach ($name in 'web.err.log', 'enova-web.err.log', 'enova-web.out.log') {
    $file = Join-Path $logs $name
    if ((Test-Path -LiteralPath $file) -and (Get-Item -LiteralPath $file).Length -gt 0) {
      Write-Host "--- $name (40 dòng cuối)" -ForegroundColor DarkGray
      Get-Content -LiteralPath $file -Tail 40
    }
  }
}

# --- PostgreSQL ---

function Get-PgConnection([string]$DatabaseUri) {
  $uri = [System.Uri]$DatabaseUri
  $parts = $uri.UserInfo.Split(':', 2)
  @{
    Host     = $uri.Host
    Port     = $(if ($uri.Port -gt 0) { $uri.Port } else { 5432 })
    User     = [System.Uri]::UnescapeDataString($parts[0])
    Password = $(if ($parts.Length -gt 1) { [System.Uri]::UnescapeDataString($parts[1]) } else { '' })
    Database = $uri.AbsolutePath.TrimStart('/')
  }
}

# Ưu tiên công cụ PostgreSQL riêng của ENOVA (<Root>\runtime\pgsql), sau đó mới tìm trên máy.
function Find-PgTool([string]$Name, [string]$Root = '') {
  if ($Root) {
    $own = Join-Path $Root "runtime\pgsql\bin\$Name.exe"
    if (Test-Path -LiteralPath $own) { return $own }
  }
  $command = Get-Command $Name -ErrorAction SilentlyContinue
  if ($command) { return $command.Source }
  $found = Get-ChildItem -Path "$env:ProgramFiles\PostgreSQL\*\bin\$Name.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
  if ($found) { $found.FullName } else { $null }
}

# Sao lưu cơ sở dữ liệu ra shared\backups và giữ $Keep bản mới nhất. Trả về đường dẫn tệp, hoặc $null nếu không sao lưu được.
function Invoke-DbBackup([string]$Root, [int]$Keep = 14) {
  $paths = Get-AppPaths $Root
  $pgDump = Find-PgTool 'pg_dump' $Root
  if (-not $pgDump) { Write-Warn 'Không tìm thấy pg_dump (công cụ đi kèm PostgreSQL), bỏ qua bước sao lưu.'; return $null }
  $connection = Get-PgConnection (Read-DotEnv $paths.Env).DATABASE_URI
  New-Item -ItemType Directory -Force -Path $paths.Backups | Out-Null
  $file = Join-Path $paths.Backups ("enova-{0:yyyyMMdd-HHmmss}.dump" -f (Get-Date))
  $env:PGPASSWORD = $connection.Password
  try {
    Invoke-Native $pgDump @('-Fc', '-h', $connection.Host, '-p', "$($connection.Port)", '-U', $connection.User, '-d', $connection.Database, '-f', $file)
  } finally { Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue }
  Get-ChildItem -LiteralPath $paths.Backups -Filter 'enova-*.dump' | Sort-Object LastWriteTime -Descending | Select-Object -Skip $Keep | Remove-Item -Force
  $file
}
