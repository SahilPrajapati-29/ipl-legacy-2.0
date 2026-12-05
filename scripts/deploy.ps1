# Windows convenience wrapper; no execution-policy changes or automatic billing.
param([ValidateSet('check','preview-import','preview','configure','import','verify','dry-run','deploy','secret')][string]$Action='check')
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try {
  & node scripts/deploy.mjs $Action
  if ($LASTEXITCODE -ne 0) { throw "Deployment step failed ($LASTEXITCODE)" }
} finally { Pop-Location }
