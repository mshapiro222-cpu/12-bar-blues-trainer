# Builds the single self-contained 12BarBluesTrainer.html from modular source files.
$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Read-Utf8([string]$relPath) {
    $full = Join-Path $root $relPath
    if (-not (Test-Path $full)) {
        throw "Missing source file: $full"
    }
    return [System.IO.File]::ReadAllText($full, [System.Text.Encoding]::UTF8)
}

$template = Read-Utf8 "src\template.html"
$css = Read-Utf8 "styles.css"

$jsFiles = @(
    "js\theory.js",
    "js\licks.js",
    "js\audio.js",
    "js\fretboard.js",
    "js\app.js"
)

$jsParts = New-Object System.Collections.Generic.List[string]
foreach ($f in $jsFiles) {
    $code = Read-Utf8 $f
    $jsParts.Add("// ===== $f =====`n" + $code.TrimEnd())
}
$combinedJs = [string]::Join("`n`n", $jsParts)

# Guard against accidental closing tags inside inlined CSS/JS
$safeCss = $css -replace "(?i)</style", "<\/style"
$safeJs = $combinedJs -replace "(?i)</script", "<\/script"

if ($template.IndexOf("/*__INLINE_CSS__*/") -lt 0) {
    throw "Template is missing /*__INLINE_CSS__*/ placeholder."
}
if ($template.IndexOf("/*__INLINE_JS__*/") -lt 0) {
    throw "Template is missing /*__INLINE_JS__*/ placeholder."
}

# Use literal .Replace() so '$' in JS template strings is never treated as regex backreference
$output = $template.Replace("/*__INLINE_CSS__*/", $safeCss).Replace("/*__INLINE_JS__*/", $safeJs)

$outPath = Join-Path $root "12BarBluesTrainer.html"
[System.IO.File]::WriteAllText($outPath, $output, $utf8NoBom)

$kb = [Math]::Round((Get-Item $outPath).Length / 1024, 1)
Write-Host "Built standalone $outPath ($kb KB)"
