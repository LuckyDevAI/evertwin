// Web Push endpoints must belong to a known browser push service.
const ALLOWED_PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^android\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*push\.apple\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
];

export function isAllowedPushEndpoint(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.port) return false;
    const host = u.hostname.toLowerCase();
    return ALLOWED_PUSH_HOSTS.some((re) => re.test(host));
  } catch {
    return false;
  }
}
