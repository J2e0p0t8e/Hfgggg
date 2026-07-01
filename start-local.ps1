$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
    $_.IPAddress -notmatch "^127\." -and $_.IPAddress -notmatch "^169\."
} | Select-Object -First 1).IPAddress

Write-Host ""
Write-Host "=== MaTrust - Demarrage local ===" -ForegroundColor Cyan
Write-Host "  Backend   : http://localhost:3000"
Write-Host "  Telephone : http://${ip}:3000"
Write-Host ""

$envContent = Get-Content ".env" -Raw
$envContent = $envContent -replace "EXPO_PUBLIC_API_URL=http://[^\r\n]*", "EXPO_PUBLIC_API_URL=http://${ip}:3000"
Set-Content ".env" $envContent -NoNewline
Write-Host "  .env mis a jour -> EXPO_PUBLIC_API_URL=http://${ip}:3000" -ForegroundColor Green
Write-Host ""

$backendDir = Join-Path $PWD "server"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendDir'; npm run dev:local"

Write-Host "  Backend demarre dans une nouvelle fenetre..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

Write-Host "  Lancement Expo..." -ForegroundColor Cyan
npx expo start
