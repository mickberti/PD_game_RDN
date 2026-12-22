param(
    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string] $ReleaseNotes
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$apkPath = Join-Path $repoRoot 'android/app/build/outputs/apk/debug/app-debug.apk'
$firebaseAppId = '1:594225946642:android:a30df96d850ef7293138cb'

if ([string]::IsNullOrWhiteSpace($ReleaseNotes)) {
    throw 'Le note di rilascio devono descrivere le modifiche principali.'
}
foreach ($command in @('node', 'ionic.cmd', 'npx.cmd', 'firebase.cmd')) {
    if (-not (Get-Command $command -ErrorAction SilentlyContinue)) {
        throw "CLI mancante: $command. Installarla prima di avviare il flusso."
    }
}

function Invoke-ReleaseStep {
    param([string] $Name, [scriptblock] $Action)
    Write-Host "==> $Name"
    & $Action
    if ($LASTEXITCODE -ne 0) {
        throw "$Name non riuscito (exit code $LASTEXITCODE). Distribuzione interrotta."
    }
}

Push-Location $repoRoot
try {
    Invoke-ReleaseStep 'Sincronizzazione versione Angular' { node scripts/sync-app-version.mjs }
    Invoke-ReleaseStep 'Ionic build' { ionic.cmd build }
    Invoke-ReleaseStep 'Capacitor sync Android' { npx.cmd cap sync android }

    Push-Location (Join-Path $repoRoot 'android')
    try {
        Invoke-ReleaseStep 'Compilazione APK debug' { & .\gradlew.bat :app:assembleDebug --no-daemon --console=plain }
    }
    finally {
        Pop-Location
    }

    if (-not (Test-Path -LiteralPath $apkPath -PathType Leaf)) {
        throw "APK non trovato: $apkPath"
    }
    Write-Host "==> APK: $apkPath"
    Write-Host "==> SHA-256: $((Get-FileHash -LiteralPath $apkPath -Algorithm SHA256).Hash)"
    Invoke-ReleaseStep 'Distribuzione Firebase ai testers' {
        firebase.cmd appdistribution:distribute $apkPath --app $firebaseAppId --groups testers --release-notes $ReleaseNotes
    }
}
finally {
    Pop-Location
}
