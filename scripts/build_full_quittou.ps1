$ErrorActionPreference = "Stop"

Write-Host "=== 1. Limpando e recriando plataforma Android com Capacitor 7 ==="
if (Test-Path '.\android') {
    Remove-Item -Path '.\android' -Recurse -Force
}

npx vite build
npx cap add android

Write-Host "=== 2. Configurando local.properties e gradle.properties ==="
Set-Content -Path '.\android\local.properties' -Value 'sdk.dir=C:\\Users\\rober\\AppData\\Local\\Android\\Sdk'

$gradleProps = @'
# Project-wide Gradle settings.
org.gradle.jvmargs=-Xmx2048m
org.gradle.java.home=C:/Program Files/Microsoft/jdk-17.0.21.102-hotspot
android.useAndroidX=true
'@
Set-Content -Path '.\android\gradle.properties' -Value $gradleProps

Write-Host "=== 3. Inserindo Deep Link OAuth no AndroidManifest.xml ==="
$manifestPath = '.\android\app\src\main\AndroidManifest.xml'
$manifestContent = Get-Content $manifestPath -Raw

$deepLinkFilter = @'
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="com.quittou.app" android:host="auth" android:pathPrefix="/callback" />
                <data android:scheme="com.quittou.app" />
            </intent-filter>
'@

$targetTag = '</activity>'
$manifestContent = $manifestContent.Replace($targetTag, "$deepLinkFilter`n        $targetTag")
Set-Content -Path $manifestPath -Value $manifestContent -Encoding utf8

Write-Host "=== 4. Gerando ícones oficiais do Quittou ==="
& powershell -ExecutionPolicy Bypass -File '.\scripts\generate_icons.ps1'

Write-Host "=== 5. Sincronizando com Capacitor ==="
npx cap sync android

Write-Host "=== 6. Compilando APK via Gradle assembleDebug ==="
Push-Location '.\android'
try {
    .\gradlew.bat --stop
    .\gradlew.bat assembleDebug
} finally {
    Pop-Location
}

Write-Host "=== 7. Copiando e Validando APK ==="
$apkOrigin = '.\android\app\build\outputs\apk\debug\app-debug.apk'
$apkDest = '.\Quittou-debug.apk'
Copy-Item -Path $apkOrigin -Destination $apkDest -Force

& powershell -ExecutionPolicy Bypass -File '.\scripts\validate_apk.ps1'

Write-Host "=== Processo concluído com sucesso! ==="
