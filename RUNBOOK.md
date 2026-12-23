# Vaigai — Operations & Troubleshooting Runbook

Quick reference for triaging, verifying, and safely rolling back Vaigai (`frontend/`, `backend/`, `n8n`, and invoice engine).

## 1. Pre-Flight Checks
- Confirm runtime versions and lockfiles (`package-lock.json`, Python deps) before installing.
- Verify `.env` / secrets exist without logging raw keys.
- Check recent commits (`git log -n 5 --oneline`) for the last known-good state.

## 2. Common Failure Modes & Fixes
| Symptom | Likely Cause | Triage & Fix |
| :--- | :--- | :--- |
| Build / lint failure | Cache mismatch, TS/ESLint error, missing env | Clear cache, run lint/typecheck separately, fix root cause. |
| 3D / hero media missing | Asset path mismatch or GPU/WebGL fallback missing | Verify `assets/` paths, compress textures, keep static fallback. |
| Auth / admin 401/403 | Cookie domain, token expiry, or env mismatch | Check network logs, verify server secrets, test in incognito. |
| n8n / WhatsApp webhook stuck | Bad signature, URL mismatch, or timeout | Inspect execution logs, replay payload, enforce idempotency. |
| GST invoice mismatch | Float rounding or slab logic | Compute in paise/cents or helper; add unit tests. |

## 3. Rollback & Incident Log
- Revert the offending commit or redeploy the last verified tag instead of hot-patching blind.
- Record: **Timestamp, Impact, Root Cause, Fix, Prevention**.
