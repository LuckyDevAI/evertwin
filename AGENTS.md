# Project architecture rules

- Keep experimental third-party AI model checks in isolated authenticated edge functions so production AI behavior cannot change accidentally.
- Notification badges use an account-scoped IndexedDB event ledger shared with messaging workers; count delivered events, not active tasks, and mark a function read when opened to avoid misleading counts.
- Desktop badges cross a narrow validated Electron preload IPC bridge; keep renderer isolation and sandbox enabled.
- Native app icon badges are managed by OneSignal push payloads, not undocumented WebToNative bridge methods.
- Route iOS biometric actions through a type-filtered native callback adapter and serialize secret writes; unrelated SDK events otherwise consume pending callbacks.
- Workout age uses a string editing draft and an account preference for complete valid values; this prevents per-keystroke clamping and cross-account local-cache leakage.
- Keep brand lettering in the shared GoldBrandTitle with live translated text and container-based fitting so the same design stays readable across pages and languages.
- Read the native saved session through a type-filtered hook on WTN native callbacks (getAppData only) and try backups newest-first; the SDK otherwise drops pending callbacks and stale refresh tokens can revoke the session.
- Restore the durable session single-flight and ignore null INITIAL_SESSION on startup pages; parallel setSession calls replay the same refresh token and the server revokes the session.
- Reuse AuthForm for both the landing page and /login with presentation-only variants; shared handlers preserve native sign-in, platform filtering and session recovery.
- Keep Telfy in a globally mounted account-scoped runtime with authenticated server transitions and an idempotent call ledger; tab navigation must not interrupt calls or snoozes.
- Store Telfy wall-clock schedules with IANA timezones and deduplicate by local calendar date; skip nonexistent DST times and deliver repeated-hour occurrences only once.
- Protect Telfy scheduled dispatch with a server-only database token and target OneSignal external account IDs; never put private credentials or spoken reminder text in push payloads.
- When Telfy owns reminders, suppress the older automatic reminder speech and push path so messages are spoken only after answering.
- Keep critical startup visibility styles in the HTML head and a valid local splash asset; deferred styles must never expose raw SEO fallback content.
- Prepare Telfy prealerts and calls ahead of time in an account-scoped push queue with provider scheduling and stable idempotency keys; invalidate and cancel queued messages on lifecycle or schedule changes so reduced polling does not shift event times.
- Test Telfy lifecycle transitions by executing the applied migration SQL in isolated PGlite fixtures; this covers repeated due snoozes and timeout states without waiting for real schedules or mutating account data.
