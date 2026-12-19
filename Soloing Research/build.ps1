# Build script for Major Blues Tension & Resolution Atlas (Phase 2 — 8 Artists / 80 Moments / 6 Mutually Exclusive Lenses)
# Compiles Soloing Research/src/* into a single 100% offline self-contained HTML file.
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$srcDir = Join-Path $root 'src'
$outFile = Join-Path $root 'major-blues-tension-atlas.html'

function Read-Utf8([string]$path) {
    if (-not (Test-Path $path)) {
        throw "Missing required source file: $path"
    }
    return [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
}

function Sanitize-InlineJs([string]$js) {
    return $js.Replace('</script>', '<\/script>').Replace('</SCRIPT>', '<\/SCRIPT>')
}

$template    = Read-Utf8 (Join-Path $srcDir 'template.html')
$css         = Read-Utf8 (Join-Path $srcDir 'styles.css')
$dataTBone   = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'data-tbone.js'))
$dataBB      = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'data-bb.js'))
$dataFreddie = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'data-freddie.js'))
$dataAlbert  = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'data-albert.js'))
$dataClapton = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'data-clapton.js'))
$dataJH      = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'data-hendrix.js'))
$dataJP      = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'data-page.js'))
$dataSRV     = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'data-srv.js'))
$dataMeta    = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'data-meta.js'))
$engine      = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'theory-audio.js'))
$app         = Sanitize-InlineJs (Read-Utf8 (Join-Path $srcDir 'app.js'))

$combinedJs = @(
    $dataTBone,
    $dataBB,
    $dataFreddie,
    $dataAlbert,
    $dataClapton,
    $dataJH,
    $dataJP,
    $dataSRV,
    $dataMeta,
    $engine,
    $app
) -join "`n`n"

$html = $template.Replace('/*__INLINE_CSS__*/', $css).Replace('/*__INLINE_JS__*/', $combinedJs)

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($outFile, $html, $utf8NoBom)

$kb = [Math]::Round((Get-Item $outFile).Length / 1024, 1)
Write-Host "Built $outFile ($kb KB)"
