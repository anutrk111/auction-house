#!/bin/bash
# Local environment verification for Auction Platform
set -e

echo "=== Auction Platform Local Verification ==="
echo ""

# Check Node
if command -v node &>/dev/null; then
  echo "  [PASS] Node: $(node --version)"
else
  echo "  [FAIL] Node not found"
fi

# Check pnpm
if command -v pnpm &>/dev/null; then
  echo "  [PASS] pnpm: $(pnpm --version)"
else
  echo "  [FAIL] pnpm not found"
fi

# Check Docker
if command -v docker &>/dev/null; then
  echo "  [PASS] Docker: $(docker --version)"
else
  echo "  [WARN] Docker not found"
fi

# Check Flutter
if command -v flutter &>/dev/null; then
  echo "  [PASS] Flutter: $(flutter --version 2>&1 | head -1)"
else
  echo "  [WARN] Flutter not found"
fi

echo ""

# Run tests
echo "Running unit tests..."
pnpm test
echo "  [PASS] Unit tests"

echo ""
echo "=== Verification complete ==="
