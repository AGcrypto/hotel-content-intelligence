export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function uniqueSlug(base: string, suffix?: string): string {
  const slug = toSlug(base);
  if (!suffix) return slug;
  return `${slug}-${suffix}`.slice(0, 150);
}
