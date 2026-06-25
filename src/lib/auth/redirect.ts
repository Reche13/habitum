export function safeNextPath(value: string | null | undefined) {
  const fallback = "/today";
  if (!value) {
    return fallback;
  }

  if (!value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  return value;
}
