# Node.js và PostgreSQL chạy RIÊNG trong thư mục cài đặt (<Root>\runtime), không dùng và không thay đổi
# bản Node.js / PostgreSQL có sẵn trên máy, để không ảnh hưởng các dự án khác.
# Không chạy trực tiếp: nạp qua lib.ps1.

# Payload CMS 3.94 yêu cầu Node.js từ 24.22.3 (dòng 24).
$script:MinNodeVersion = [version]'24.22.3'

# Phiên bản ghim kèm mã băm: tệp tải về bị thay đổi thì dừng cài đặt.
$script:RuntimeDownloads = @{
  Node     = @{
    Url = 'https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip'
    Algorithm = 'SHA256'
    Hash = '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'
  }
  Postgres = @{
    Url = 'https://get.enterprisedb.com/postgresql/postgresql-17.12-1-windows-x64-binaries.zip'
    Algorithm = 'SHA256'
    Hash = 'a2cd8a774389347b70be7748ac4a37ef43cb6ee539c5fc3e85ae264b15e4a04c'
  }
}

function New-Secret([int]$Bytes = 24) {
  $buffer = New-Object byte[] $Bytes
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($buffer)
  ($buffer | ForEach-Object { $_.ToString('x2') }) -join ''
}

# Tải tệp và kiểm tra mã băm. Nếu tệp đã có trong thư mục đích và đúng mã băm thì dùng lại.
function Get-Verified([string]$Url, [string]$Destination, [string]$Algorithm, [string]$ExpectedHash) {
  if ((Test-Path -LiteralPath $Destination) -and ((Get-FileHash -LiteralPath $Destination -Algorithm $Algorithm).Hash -eq $ExpectedHash)) { return }
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $ProgressPreference = 'SilentlyContinue'   # thanh tiến trình của Invoke-WebRequest làm tải chậm đi nhiều lần
  Invoke-WebRequest -Uri $Url -OutFile $Destination -UseBasicParsing
  $actual = (Get-FileHash -LiteralPath $Destination -Algorithm $Algorithm).Hash
  if ($actual -ne $ExpectedHash) {
    Remove-Item -LiteralPath $Destination -Force
    throw "Mã băm $Algorithm của tệp tải về không khớp ($Url). Dừng lại để an toàn."
  }
}

# Giải nén .zip bằng tar.exe (có sẵn từ Windows Server 2019, nhanh hơn Expand-Archive nhiều lần).
function Expand-Zip([string]$Zip, [string]$Destination, [string[]]$Members = @()) {
  New-Item -ItemType Directory -Force -Path $Destination | Out-Null
  $tar = Get-Command tar.exe -ErrorAction SilentlyContinue
  if ($tar) { Invoke-Native $tar.Source (@('-xf', $Zip, '-C', $Destination) + $Members) }
  else { Expand-Archive -LiteralPath $Zip -DestinationPath $Destination -Force }
}

# --- Cổng mạng ---

function Test-PortFree([int]$Port) {
  $listeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
  -not ($listeners | Where-Object { $_.Port -eq $Port })
}

function Find-FreePort([int]$Start) {
  for ($port = $Start; $port -lt ($Start + 200); $port++) { if (Test-PortFree $port) { return $port } }
  throw "Không tìm được cổng trống trong khoảng $Start-$($Start + 199)."
}

# --- Node.js riêng ---

# Đưa Node.js riêng của dự án lên đầu PATH của riêng tiến trình PowerShell này (không đổi PATH của hệ thống).
function Use-ProjectRuntime([string]$Root) {
  $nodeDir = Join-Path $Root 'runtime\node'
  if (Test-Path -LiteralPath (Join-Path $nodeDir 'node.exe')) { $env:Path = "$nodeDir;$env:Path" }
}

function Get-NodeVersion {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { return $null }
  [version]((& node --version).TrimStart('v'))
}

function Assert-NodeVersion {
  $version = Get-NodeVersion
  if (-not $version) { throw 'Không tìm thấy Node.js. Chạy install.bat để cài bản Node.js riêng cho dự án.' }
  if ($version -lt $script:MinNodeVersion) { throw "Node.js $version quá cũ, cần từ $($script:MinNodeVersion) trở lên." }
}

function Install-PortableNode([string]$Root, [string]$CacheDir) {
  $destination = Join-Path $Root 'runtime\node'
  $exe = Join-Path $destination 'node.exe'
  if (Test-Path -LiteralPath $exe) {
    $installed = [version]((& $exe --version).TrimStart('v'))
    if ($installed -ge $script:MinNodeVersion) { Write-Host "Node.js riêng đã có ($installed)."; return }
  }
  $download = $script:RuntimeDownloads.Node
  $zip = Join-Path $CacheDir (Split-Path $download.Url -Leaf)
  Write-Step 'Tải Node.js (bản riêng cho ENOVA, không đụng tới Node.js của máy)'
  Get-Verified $download.Url $zip $download.Algorithm $download.Hash
  $temp = Join-Path $Root 'runtime\_node-tmp'
  if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force }
  Expand-Zip $zip $temp
  if (Test-Path -LiteralPath $destination) { Remove-Item -LiteralPath $destination -Recurse -Force }
  Move-Item -LiteralPath (Get-ChildItem -LiteralPath $temp -Directory | Select-Object -First 1).FullName -Destination $destination
  Remove-Item -LiteralPath $temp -Recurse -Force
}

# --- Thư viện Visual C++ (PostgreSQL và thư viện xử lý ảnh cần) ---

function Test-VcRuntime {
  foreach ($dll in 'vcruntime140.dll', 'vcruntime140_1.dll', 'msvcp140.dll') {
    if (-not (Test-Path -LiteralPath (Join-Path $env:SystemRoot "System32\$dll"))) { return $false }
  }
  $true
}

# Cài bản phân phối lại của Microsoft nếu máy chưa có. Đây là thành phần dùng chung, không ảnh hưởng chương trình khác.
function Install-VcRuntime([string]$CacheDir) {
  if (Test-VcRuntime) { return }
  Write-Step 'Cài Microsoft Visual C++ Redistributable (máy chưa có)'
  $installer = Join-Path $CacheDir 'vc_redist.x64.exe'
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $ProgressPreference = 'SilentlyContinue'
  Invoke-WebRequest -Uri 'https://aka.ms/vs/17/release/vc_redist.x64.exe' -OutFile $installer -UseBasicParsing
  $signature = Get-AuthenticodeSignature -LiteralPath $installer
  if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'O=Microsoft Corporation') {
    Remove-Item -LiteralPath $installer -Force
    throw 'Chữ ký số của vc_redist.x64.exe không hợp lệ. Dừng lại để an toàn.'
  }
  $process = Start-Process -FilePath $installer -ArgumentList '/install', '/quiet', '/norestart' -Wait -PassThru
  if ($process.ExitCode -notin 0, 1638, 3010) { throw "Cài Visual C++ Redistributable thất bại (mã $($process.ExitCode))." }
}

# --- PostgreSQL riêng ---

function Install-PostgresBinaries([string]$Root, [string]$CacheDir) {
  $destination = Join-Path $Root 'runtime\pgsql'
  if (Test-Path -LiteralPath (Join-Path $destination 'bin\postgres.exe')) { Write-Host 'Công cụ PostgreSQL riêng đã có.'; return }
  $download = $script:RuntimeDownloads.Postgres
  $zip = Join-Path $CacheDir (Split-Path $download.Url -Leaf)
  Write-Step 'Tải PostgreSQL (bản riêng cho ENOVA, khoảng 300 MB, không đụng tới PostgreSQL của máy)'
  Get-Verified $download.Url $zip $download.Algorithm $download.Hash
  Write-Step 'Giải nén PostgreSQL'
  $temp = Join-Path $Root 'runtime\_pg-tmp'
  if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force }
  # Gói có thêm pgAdmin và tài liệu (hơn 1 GB), chỉ lấy phần cần chạy.
  Expand-Zip $zip $temp @('pgsql/bin', 'pgsql/lib', 'pgsql/share')
  if (Test-Path -LiteralPath $destination) { Remove-Item -LiteralPath $destination -Recurse -Force }
  Move-Item -LiteralPath (Join-Path $temp 'pgsql') -Destination $destination
  Remove-Item -LiteralPath $temp -Recurse -Force
}

# Tạo thư mục dữ liệu riêng và cấu hình nhẹ: chỉ nghe trên 127.0.0.1, cổng riêng, ít bộ nhớ.
function Initialize-LocalPostgres([string]$Root, [int]$Port, [string]$AdminPassword) {
  $bin = Join-Path $Root 'runtime\pgsql\bin'
  $data = Join-Path $Root 'pgdata'
  if (Test-Path -LiteralPath (Join-Path $data 'PG_VERSION')) { Write-Host 'Cơ sở dữ liệu riêng đã được khởi tạo.'; return }
  Write-Step 'Khởi tạo cơ sở dữ liệu PostgreSQL riêng'
  $passwordFile = Join-Path $env:TEMP ('pgpw-' + [guid]::NewGuid().ToString('N'))
  [System.IO.File]::WriteAllText($passwordFile, $AdminPassword, [System.Text.Encoding]::ASCII)
  try {
    $common = @('-D', $data, '-U', 'enova_admin', "--pwfile=$passwordFile", '--auth=scram-sha-256', '-E', 'UTF8', '--locale=C')
    # Ưu tiên sắp xếp chữ tiếng Việt đúng thứ tự (ICU); không được thì dùng sắp xếp theo mã ký tự.
    & (Join-Path $bin 'initdb.exe') @common '--locale-provider=icu' '--icu-locale=vi-VN' | Out-Null
    if ($LASTEXITCODE -ne 0) {
      Write-Warn 'Không dùng được ICU, khởi tạo lại với sắp xếp theo mã ký tự.'
      if (Test-Path -LiteralPath $data) { Remove-Item -LiteralPath $data -Recurse -Force }
      & (Join-Path $bin 'initdb.exe') @common | Out-Null
      if ($LASTEXITCODE -ne 0) { throw "initdb thất bại (mã $LASTEXITCODE)." }
    }
  } finally { Remove-Item -LiteralPath $passwordFile -Force -ErrorAction SilentlyContinue }
  $settings = "`r`n# --- ENOVA ---`r`nport = $Port`r`nlisten_addresses = '127.0.0.1'`r`nmax_connections = 50`r`nshared_buffers = 128MB`r`nlogging_collector = off`r`n"
  [System.IO.File]::AppendAllText((Join-Path $data 'postgresql.conf'), $settings, (New-Object System.Text.UTF8Encoding($false)))
}

# Chạy/dừng tạm bằng pg_ctl (lúc cài đặt hoặc chế độ thử). Khi chạy thật, PostgreSQL là dịch vụ enova-postgres.
#
# Không dùng "Start-Process -Wait": nó chờ cả tiến trình con, mà PostgreSQL chạy mãi nên lệnh không bao giờ trả về.
function Invoke-PgCtl([string]$Root, [string[]]$Arguments) {
  $process = Start-Process -FilePath (Join-Path $Root 'runtime\pgsql\bin\pg_ctl.exe') -ArgumentList $Arguments -PassThru -WindowStyle Hidden
  $null = $process.Handle   # giữ tay cầm để đọc được mã thoát sau khi tiến trình kết thúc
  $process.WaitForExit()
  $process.ExitCode
}

function Start-LocalPostgres([string]$Root, [int]$Port) {
  $logs = Join-Path $Root 'logs'
  New-Item -ItemType Directory -Force -Path $logs | Out-Null
  $code = Invoke-PgCtl $Root @('start', '-D', (Join-Path $Root 'pgdata'), '-w', '-t', '90', '-l', (Join-Path $logs 'postgres-install.log'))
  if ($code -ne 0) { throw "Không khởi động được PostgreSQL riêng (xem $logs\postgres-install.log)." }
}

function Stop-LocalPostgres([string]$Root) {
  $code = Invoke-PgCtl $Root @('stop', '-D', (Join-Path $Root 'pgdata'), '-m', 'fast', '-w')
  if ($code -ne 0) { throw 'Không dừng được PostgreSQL riêng.' }
}

# Tạo tài khoản và cơ sở dữ liệu riêng cho ENOVA. Từ chối nếu tên đã tồn tại để không ghi đè dữ liệu của dự án khác.
function New-AppDatabase([string]$Psql, [string]$DbHost, [int]$Port, [string]$AdminUser, [string]$AdminPassword, [string]$Name, [string]$AppPassword) {
  if ($Name -notmatch '^[a-z_][a-z0-9_]{0,30}$') { throw "Tên cơ sở dữ liệu không hợp lệ: $Name (chỉ chữ thường, số, dấu gạch dưới)." }
  $env:PGPASSWORD = $AdminPassword
  try {
    $connection = @('-h', $DbHost, '-p', "$Port", '-U', $AdminUser, '-d', 'postgres', '-v', 'ON_ERROR_STOP=1')
    $taken = & $Psql @connection -tAc "SELECT 1 FROM pg_database WHERE datname = '$Name' UNION SELECT 1 FROM pg_roles WHERE rolname = '$Name'"
    if ($LASTEXITCODE -ne 0) { throw "Không kết nối được PostgreSQL tại ${DbHost}:$Port bằng tài khoản $AdminUser." }
    if ($taken) { throw "Máy chủ PostgreSQL đã có cơ sở dữ liệu hoặc tài khoản tên '$Name'. Chạy lại với -DbName <tên khác> để không đụng tới dữ liệu đó." }
    Invoke-Native $Psql ($connection + @('-c', "CREATE ROLE $Name LOGIN PASSWORD '$AppPassword'"))
    Invoke-Native $Psql ($connection + @('-c', "CREATE DATABASE $Name OWNER $Name TEMPLATE template0 ENCODING 'UTF8'"))
  } finally { Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue }
}
