Add-Type -AssemblyName System.Drawing

$sourcePath = "C:\omniroute\Quittou\icone.png"
if (-not (Test-Path $sourcePath)) {
    Write-Error "Source icon not found: $sourcePath"
    exit 1
}

$srcImage = [System.Drawing.Image]::FromFile($sourcePath)
Write-Host "Source image size: $($srcImage.Width)x$($srcImage.Height)"

$targets = @(
    @{ Folder = "mipmap-mdpi"; LauncherSize = 48; ForegroundSize = 108 },
    @{ Folder = "mipmap-hdpi"; LauncherSize = 72; ForegroundSize = 162 },
    @{ Folder = "mipmap-xhdpi"; LauncherSize = 96; ForegroundSize = 216 },
    @{ Folder = "mipmap-xxhdpi"; LauncherSize = 144; ForegroundSize = 324 },
    @{ Folder = "mipmap-xxxhdpi"; LauncherSize = 192; ForegroundSize = 432 }
)

function Resize-Image($src, $targetPath, $width, $height) {
    $bmp = New-Object System.Drawing.Bitmap($width, $height)
    $graphics = [System.Drawing.Graphics]::FromImage($bmp)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $graphics.Clear([System.Drawing.Color]::Transparent)
    $graphics.DrawImage($src, 0, 0, $width, $height)
    $bmp.Save($targetPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose()
    $bmp.Dispose()
    Write-Host "Generated: $targetPath ($($width)x$($height))"
}

$resBase = "C:\omniroute\Quittou\android\app\src\main\res"

foreach ($t in $targets) {
    $folderPath = Join-Path $resBase $t.Folder
    if (-not (Test-Path $folderPath)) {
        New-Item -ItemType Directory -Path $folderPath -Force | Out-Null
    }
    
    $launcherPath = Join-Path $folderPath "ic_launcher.png"
    $roundPath = Join-Path $folderPath "ic_launcher_round.png"
    $foregroundPath = Join-Path $folderPath "ic_launcher_foreground.png"

    Resize-Image $srcImage $launcherPath $t.LauncherSize $t.LauncherSize
    Resize-Image $srcImage $roundPath $t.LauncherSize $t.LauncherSize
    Resize-Image $srcImage $foregroundPath $t.ForegroundSize $t.ForegroundSize
}

$splashTargets = @(
    @{ Folder = "drawable-land-mdpi"; W = 480; H = 320 },
    @{ Folder = "drawable-land-hdpi"; W = 800; H = 480 },
    @{ Folder = "drawable-land-xhdpi"; W = 1280; H = 720 },
    @{ Folder = "drawable-land-xxhdpi"; W = 1600; H = 960 },
    @{ Folder = "drawable-land-xxxhdpi"; W = 1920; H = 1280 },
    @{ Folder = "drawable-port-mdpi"; W = 320; H = 480 },
    @{ Folder = "drawable-port-hdpi"; W = 480; H = 800 },
    @{ Folder = "drawable-port-xhdpi"; W = 720; H = 1280 },
    @{ Folder = "drawable-port-xxhdpi"; W = 960; H = 1600 },
    @{ Folder = "drawable-port-xxxhdpi"; W = 1280; H = 1920 }
)

# Also generate a centered splash for drawables if needed
foreach ($st in $splashTargets) {
    $splashFolder = Join-Path $resBase $st.Folder
    if (Test-Path $splashFolder) {
        $splashPath = Join-Path $splashFolder "splash.png"
        # Create a splash canvas with transparent background and centered icon
        $splashBmp = New-Object System.Drawing.Bitmap($st.W, $st.H)
        $splashG = [System.Drawing.Graphics]::FromImage($splashBmp)
        $splashG.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $splashG.Clear([System.Drawing.Color]::FromArgb(255, 255, 255, 255))
        $iconDim = [Math]::Min($st.W, $st.H) / 3
        $iconX = ($st.W - $iconDim) / 2
        $iconY = ($st.H - $iconDim) / 2
        $splashG.DrawImage($srcImage, $iconX, $iconY, $iconDim, $iconDim)
        $splashBmp.Save($splashPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $splashG.Dispose()
        $splashBmp.Dispose()
        Write-Host "Generated splash: $splashPath"
    }
}

$srcImage.Dispose()
Write-Host "All icons and splash screens generated successfully!"
