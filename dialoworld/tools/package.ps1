# Temiz teslim ZIP'i üretir: _teslim\DialoWorld-v13.zip
# Pakete girmez: veritabanı (*.sqlite, *.db), .env, oturum, günlük, node_modules, geçici dosyalar.
$ErrorActionPreference = 'Stop'
$src = Split-Path -Parent $PSScriptRoot
$out = Join-Path (Split-Path -Parent $src) '_teslim'
New-Item -ItemType Directory -Force $out | Out-Null
$stage = Join-Path ([IO.Path]::GetTempPath()) ('dwpkg-' + [Guid]::NewGuid().ToString('N'))
$root = Join-Path $stage 'dialoworld'
New-Item -ItemType Directory -Force $root | Out-Null
$deny = '\.(sqlite|sqlite3|db|log|tmp|bak)$|(^|\\)\.env$|(^|\\)node_modules(\\|$)|(^|\\)sess_|(^|\\)dialoworld-data(\\|$)'
Get-ChildItem $src -Recurse -File -Force | Where-Object { $_.FullName.Substring($src.Length + 1) -notmatch $deny } | ForEach-Object {
    $rel = $_.FullName.Substring($src.Length + 1)
    $dest = Join-Path $root $rel
    New-Item -ItemType Directory -Force (Split-Path -Parent $dest) | Out-Null
    Copy-Item $_.FullName $dest
}
$zip = Join-Path $out 'DialoWorld-v13.zip'
if (Test-Path $zip) { Remove-Item $zip -Confirm:$false }
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
# Compress-Archive (PS 5.1) ters eğik çizgi yazar; macOS/Linux'ta bozuk açılmasın diye yollar '/' ile yazılır.
$archive = [IO.Compression.ZipFile]::Open($zip, 'Create')
try {
    Get-ChildItem $root -Recurse -File | ForEach-Object {
        $name = 'dialoworld/' + $_.FullName.Substring($root.Length + 1).Replace('\', '/')
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $name, 'Optimal')
    }
} finally { $archive.Dispose() }
$count = (Get-ChildItem $root -Recurse -File).Count
Remove-Item $stage -Recurse -Force -Confirm:$false
'{0} dosya · {1:N1} MB → {2}' -f $count, ((Get-Item $zip).Length / 1MB), $zip
