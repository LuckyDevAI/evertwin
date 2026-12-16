- speak-reminder: reserve Google TTS characters atomically per account (24h) and globally (monthly) before synthesis via reserve_tts_usage; over quota or on error return a system-speech fallback signal, never another paid provider.
- Fish Audio cloned voice for Telfy is an admin-only trial (owner's voice), quota-reserved as provider 'fish'; on failure return system fallback, never another paid provider.
- Telfy Modal owner/admin trial is config-flagged off (cold starts too slow), so admins get Fish Audio; when re-enabled it runs before other providers, verifying the owner account server-side without granting admin rights; reserve characters once and require an account-owned reference through the authenticated openvoice connector. Split long text without loss and never switch paid providers on failure. Modal usage counts connector requests, not calls or billed GPU time.
- Expose Modal aggregate counters only through the server-authorized admin_modal_usage RPC; use UTC calendar periods and never infer billing from character counts.

- Telfy uses ten rings over 30 seconds, one automatic ten-minute retry and an idempotent final callback push; keep frontend and SQL expiry aligned, preserve original event metadata and allow explicit manual snoozes. Callback metadata updates must not invalidate their own queued notification.
- clone-voice feeds ElevenLabs, Modal and admin-only Fish Audio from the same samples; a cloud clone failure still marks samples ready so Modal keeps a reference.
- Paid AI functions gate on the shared server entitlement check (has_active_subscription, admins exempt) and return 402; client freeze screens alone are bypassable.
- Heir access in functions requires a claimed heir_user_id; claiming requires a used emailed heir code because auto-confirmed emails do not prove mailbox ownership.
- Outbound fetches to user-saved URLs use server-chosen host allowlists (calendar providers + CALENDAR_ALLOWED_HOSTS, LMSTUDIO_ALLOWED_HOSTS); blocklists alone allow arbitrary destinations.
- Public FAQ entries are admin-curated; user feedback never auto-publishes.

- Globe Alert checks are device-driven (60/10/3 min while open, on focus); no global cron job, since per-device checks scale without nightly timeouts. Any future scheduled caller must use managed cron authentication; user requests verify sessions, approximate saved coordinates, and generate calls only from server-fetched GDACS events with known local footprints.
- Keep Globe source severity and spatial rules shared with the UI; lease the six-minute feed cache and deduplicate calls per account/event/level so polling cannot repeat alerts.
