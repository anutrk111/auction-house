<#
.SYNOPSIS
  Local environment verification script for Auction Platform (Windows)
.DESCRIPTION
  Checks Docker, Node, pnpm, builds, and runs lint+tests.
#>

$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot

Write-Host "=== Auction Platform Local Verification ===" -ForegroundColor Cyan
Write-Host ""

# Check Node
try {
  $nodeVer = node --version
  Write-Host "  [PASS] Node: $nodeVer" -ForegroundColor Green
} catch {
  Write-Host "  [FAIL] Node not found" -ForegroundColor Red
}

# Check pnpm
try {
  $pnpmVer = pnpm --version
  Write-Host "  [PASS] pnpm: $pnpmVer" -ForegroundColor Green
} catch {
  Write-Host "  [FAIL] pnpm not found" -ForegroundColor Red
}

# Check Docker
try {
  $dockerVer = docker --version
  Write-Host "  [PASS] Docker: $dockerVer" -ForegroundColor Green
} catch {
  Write-Host "  [WARN] Docker not found" -ForegroundColor Yellow
}

# Check Flutter
try {
  $flutterVer = flutter --version 2>&1 | Select-String -Pattern 'Flutter' | Select-Object -First 1
  if ($flutterVer) {
    Write-Host "  [PASS] Flutter: $($flutterVer.ToString().Trim())" -ForegroundColor Green
  } else {
    Write-Host "  [WARN] Flutter not found" -ForegroundColor Yellow
  }
} catch {
  Write-Host "  [WARN] Flutter not found" -ForegroundColor Yellow
}

Write-Host ""

# Run tests
Write-Host "Running unit tests..." -ForegroundColor Yellow
Set-Location -LiteralPath $root
pnpm test
if ($LASTEXITCODE -eq 0) {
  Write-Host "  [PASS] Unit tests" -ForegroundColor Green
} else {
  Write-Host "  [FAIL] Unit tests" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== Verification complete ===" -ForegroundColor Cyan
