# Security Model — Overclocked To-Do

Overclocked To-Do is a **local-first browser application with no backend**. There is no server to breach; the sensitive assets are the user's task data in `localStorage` and any optional AI provider API key.

## Assets & Threat Model

| Asset | Storage | Attacker / Threat |
|---|---|---|
| Task list & collections | `localStorage` (`oc.tasks.v2`, `oc.collections.v1`) | Malicious imported JSON, XSS on the same origin, cross-tab overwrite |
| AI provider API key | `sessionStorage` (default) or `localStorage` (`oc_todo_ai_settings_v2`) | Malicious script on origin, casual inspection of local storage, error log leakage |
| AI extraction responses | Ephemeral memory → task state | Prompt injection inside `<untrusted_user_input>`, oversized or malformed JSON, HTML tags |
| ASCII gallery settings & imports | `localStorage` (`oc.ascii.v1`) and IndexedDB (`oc-ascii-gallery`) | Oversized/hostile media files, storage quota abuse |

## Current Mitigations

- **Content Security Policy (CSP):** `default-src 'self'`, `script-src` locked to `'self'` plus the SHA-256 hash of the pre-paint theme script (no `'unsafe-inline'` in production), `connect-src` restricted to `'self'` and official AI endpoints (`generativelanguage.googleapis.com`, `api.openai.com`, `api.anthropic.com`), `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
- **Host HTTP Headers (`public/_headers`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **Prompt Injection & Output Bounds:** Raw brain-dump text is capped at 4,000 chars, stripped of control/bidi characters, wrapped in `<untrusted_user_input>`, parsed via strict provider schemas (`responseSchema` / `json_schema` / forced tool call), capped at 50 items, and sanitized (`<tag>` stripped on AI output; React escapes all rendered text).
- **Backup Validation:** `parseBackup` caps imports at 5,000 items and normalizes every record into fresh objects via `normalizeTodo`.
- **Key Handling:** Gemini keys are sent via `x-goog-api-key` header (never query params); `maskSensitiveInfo` redacts active keys, `AIza...`, `sk-proj-`, `sk-svcacct-`, `sk-ant-api03-`, generic `sk-...`, and `Bearer` tokens from warnings/logs; `sessionStorage` is the default tier; `obfuscate` uses UTF-8 `TextEncoder` + XOR + base64 and fails closed.
- **ASCII Imports:** GIF/video/image/text files are decoded locally in the browser into bounded ASCII
  frames (≤ 80×40 cells, ≤ 90 frames); nothing is uploaded. Imported frames are inert text rendered
  into a canvas, not HTML.

## Accepted Residual Risk

- **Client-side storage is not encrypted:** Anyone with access to the browser profile or any script executing on the same origin (XSS) can read `localStorage` / `sessionStorage`. Choosing "Device" storage is an explicit convenience trade-off and is labeled as such in Settings.
- **Direct browser calls:** Provider requests travel directly from the user's browser to the selected AI vendor under that vendor's privacy terms.
