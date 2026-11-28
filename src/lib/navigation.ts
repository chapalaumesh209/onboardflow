// Accept only local application destinations and the OAuth consent page.
export function safeNextPath(next: string | null, base: string) {
  try {
    const destination = new URL(next || "/app", base);
    if (
      destination.origin === new URL(base).origin &&
      (destination.pathname === "/app" ||
        destination.pathname.startsWith("/app/") ||
        destination.pathname === "/connect")
    )
      return destination.pathname + destination.search + destination.hash;
  } catch {}
  return "/app";
}
