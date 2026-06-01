<#
.SYNOPSIS
  Smoke tests for Auction Platform (Windows)
.DESCRIPTION
  Tests backend health endpoints and frontend availability.
  Requires backend running on localhost:4000.
#>

$ErrorActionPreference = 'Continue'
$base = if ($env:API_BASE_URL) { $env:API_BASE_URL } else { 'http://localhost:4000/v1' }
$passed = 0
$failed = 0

function Check([string]$label, [string]$url, [int]$expected = 200) {
  try {
    $res = Invoke-WebRequest -Uri $url -TimeoutSec 5 -UseBasicParsing
    if ($res.StatusCode -eq $expected) {
      Write-Host "  [PASS] $label" -ForegroundColor Green
      $script:passed++
    } else {
      Write-Host "  [FAIL] $label — expected $expected got $($res.StatusCode)" -ForegroundColor Red
      $script:failed++
    }
  } catch {
    Write-Host "  [FAIL] $label — $($_.Exception.Message)" -ForegroundColor Red
    $script:failed++
  }
}

Write-Host "`n=== Auction Platform Smoke Tests ===" -ForegroundColor Cyan
Write-Host "API Base: $base`n" -ForegroundColor Gray

Write-Host "Backend Health:" -ForegroundColor Yellow
Check "GET /v1/health" "$base/health"
Check "GET /v1/health/db" "$base/health/db"
Check "GET /v1/health/ready" "$base/health/ready"

Write-Host "`nPublic API:" -ForegroundColor Yellow
Check "GET /v1/properties" "$base/properties"
Check "GET /v1/auctions" "$base/auctions"

Write-Host "`n=== Results: $passed passed, $failed failed ===" -ForegroundColor Cyan
if ($failed -gt 0) { exit 1 }
