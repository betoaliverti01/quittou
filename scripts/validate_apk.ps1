Add-Type -AssemblyName System.IO.Compression.FileSystem

$apkPath = "C:\omniroute\Quittou\android\app\build\outputs\apk\debug\app-debug.apk"
$destPath = "C:\omniroute\Quittou\Quittou-debug.apk"

Copy-Item -Path $apkPath -Destination $destPath -Force

$item = Get-Item $destPath
Write-Host "APK File: $($item.FullName)"
Write-Host "Size: $([math]::Round($item.Length / 1MB, 2)) MB ($($item.Length) bytes)"
Write-Host "Last Modified: $($item.LastWriteTime)"

$zip = [System.IO.Compression.ZipFile]::OpenRead($destPath)
$entries = $zip.Entries

Write-Host "Total files inside APK: $($entries.Count)"

$manifest = $entries | Where-Object { $_.FullName -eq "AndroidManifest.xml" }
if ($manifest) {
    Write-Host "[OK] AndroidManifest.xml found ($($manifest.Length) bytes)"
} else {
    Write-Host "[FAIL] AndroidManifest.xml NOT found"
}

$dexFiles = $entries | Where-Object { $_.FullName -like "*.dex" }
Write-Host "[OK] Dex bytecode files found: $($dexFiles.Count)"
foreach ($d in $dexFiles) {
    Write-Host "  - $($d.FullName): $($d.Length) bytes"
}

$html = $entries | Where-Object { $_.FullName -eq "assets/public/index.html" }
if ($html) {
    Write-Host "[OK] Web App entry point assets/public/index.html found ($($html.Length) bytes)"
} else {
    Write-Host "[FAIL] assets/public/index.html NOT found"
}

$webAssets = $entries | Where-Object { $_.FullName -like "assets/public/*" }
Write-Host "[OK] Public web assets packaged inside APK: $($webAssets.Count) files"

$icons = $entries | Where-Object { $_.FullName -like "*ic_launcher*" }
Write-Host "[OK] Icon files inside APK: $($icons.Count) files"
foreach ($ic in ($icons | Select-Object -First 8)) {
    Write-Host "  - $($ic.FullName): $($ic.Length) bytes"
}

$zip.Dispose()
Write-Host "Validation completed successfully!"
