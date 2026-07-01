# push-env-vercel.ps1
# Pousse toutes les variables de .env.vercel.tmp sur Vercel (production)
# Usage : depuis le dossier server/ -> .\push-env-vercel.ps1

$envFile = ".env.vercel.tmp"
$errors  = 0

if (-not (Test-Path $envFile)) {
    Write-Error "Fichier $envFile introuvable. Lance ce script depuis le dossier server/"
    exit 1
}

Write-Host ""
Write-Host "=== Push des variables vers Vercel (production) ===" -ForegroundColor Cyan
Write-Host ""

Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()

    # Ignorer lignes vides et commentaires
    if ($line -eq "" -or $line.StartsWith("#")) { return }

    # Ignorer le BOM UTF-8
    if ($line.StartsWith([char]65279)) {
        $line = $line.Substring(1).Trim()
    }

    # Extraire KEY=VALUE
    $idx = $line.IndexOf("=")
    if ($idx -lt 1) { return }

    $key   = $line.Substring(0, $idx).Trim()
    $value = $line.Substring($idx + 1).Trim()

    Write-Host "  -> $key" -NoNewline

    # Pipe la valeur pour eviter les problemes d'echappement shell
    $value | npx vercel env add $key production --yes 2>&1 | Out-Null

    if ($LASTEXITCODE -eq 0) {
        Write-Host "  OK" -ForegroundColor Green
    } else {
        # Variable existe deja -> supprimer puis recreer
        npx vercel env rm $key production --yes 2>&1 | Out-Null
        $value | npx vercel env add $key production --yes 2>&1 | Out-Null

        if ($LASTEXITCODE -eq 0) {
            Write-Host "  OK (mis a jour)" -ForegroundColor Yellow
        } else {
            Write-Host "  ERREUR" -ForegroundColor Red
            $errors++
        }
    }
}

Write-Host ""
if ($errors -eq 0) {
    Write-Host "=== Toutes les variables ont ete poussees avec succes ===" -ForegroundColor Green
    Write-Host ""
    Write-Host "Lance maintenant le redeploiement :" -ForegroundColor Cyan
    Write-Host "  npx vercel --prod" -ForegroundColor White
} else {
    Write-Host "=== $errors variable(s) ont echoue ===" -ForegroundColor Red
    Write-Host "Si tu n'es pas connecte : npx vercel login" -ForegroundColor Yellow
}
Write-Host ""
