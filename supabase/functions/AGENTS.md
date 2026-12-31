- speak-reminder: Telfy and self-chat both use the ElevenLabs Flash v2.5 model (`eleven_flash_v2_5`, the deepest-sounding voice in Luca's blind listening test) with the latest ready/cloned voice of the authenticated account, behind the server-side reserve_tts_usage cap for the elevenlabs provider; over cap return the system fallback without calling the provider. Never use another account's clone or switch paid providers on failure; return system fallback. Existing usage logging remains active.
- Fish, Google TTS and Modal branches remain in standby for Telfy; their credentials, quotas and account samples are preserved for future explicit trials.
- Expose Modal aggregate counters only through the server-authorized admin_modal_usage RPC; use UTC calendar periods and never infer billing from character counts.

- Telfy uses ten rings over 30 seconds, one automatic ten-minute retry and an idempotent final callback push; keep frontend and SQL expiry aligned, preserve original event metadata and allow explicit manual snoozes. Snooze choices live in _shared/telfy-snooze.ts and are repeated in the SQL transition; hand snoozed calls to the push provider immediately, because the dispatcher pauses at night. Callback metadata updates must not invalidate their own queued notification.
- clone-voice feeds ElevenLabs, Modal and admin-only Fish Audio from the same samples; a cloud clone failure still marks samples ready so Modal keeps a reference.
- Paid AI functions gate on the shared server entitlement check (has_active_subscription, admins exempt) and return 402; client freeze screens alone are bypassable.
- Heir access in functions requires a claimed heir_user_id; claiming requires a used emailed heir code because auto-confirmed emails do not prove mailbox ownership.
- Outbound fetches to user-saved URLs use server-chosen host allowlists (calendar providers + CALENDAR_ALLOWED_HOSTS, LMSTUDIO_ALLOWED_HOSTS); blocklists alone allow arbitrary destinations.
- Public FAQ entries are admin-curated; user feedback never auto-publishes.

- Globe Alert checks are device-driven (60/10/3 min while open, on focus); no global cron job, since per-device checks scale without nightly timeouts. Any future scheduled caller must use managed cron authentication; user requests verify sessions, approximate saved coordinates, and generate calls only from server-fetched GDACS events with known local footprints.
- Keep Globe source severity and spatial rules shared with the UI; lease the six-minute feed cache and deduplicate calls per account/event/level so polling cannot repeat alerts.

- Supermemory uses only the authenticated user’s encrypted personal key and server-selected namespace. Scope pointers to the key connection, require explicit consent for note copies, use stable note IDs and hashes, and confirm remote deletion before removing pointers; disconnected legacy copies are never accessed through another key.
