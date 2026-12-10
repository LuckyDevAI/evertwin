- speak-reminder: reserve Google TTS characters atomically per account (24h) and globally (monthly) before synthesis via reserve_tts_usage; over quota or on error return a system-speech fallback signal, never another paid provider.
- Fish Audio cloned voice for Telfy is an admin-only trial (owner's voice), quota-reserved as provider 'fish'; on failure return system fallback, never another paid provider.

- Telfy uses five rings, one automatic ten-minute retry and an idempotent final callback push; keep frontend and SQL expiry aligned, preserve original event metadata and allow explicit manual snoozes. Callback metadata updates must not invalidate their own queued notification.
