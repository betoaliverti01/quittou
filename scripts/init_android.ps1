if (Test-Path '.\android') {
    Remove-Item -Path '.\android' -Recurse -Force
}
npx vite build
npx cap add android

Set-Content -Path '.\android\local.properties' -Value 'sdk.dir=C:\\Users\\rober\\AppData\\Local\\Android\\Sdk'

$gradleProps = @'
# Project-wide Gradle settings.
org.gradle.jvmargs=-Xmx2048m
org.gradle.java.home=C:/Program Files/Android/Android Studio/jbr
android.useAndroidX=true
'@
Set-Content -Path '.\android\gradle.properties' -Value $gradleProps

Write-Host "Android project initialized successfully for com.quittou.app"
