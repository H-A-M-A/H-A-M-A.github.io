/**
 * Slugify a project title for content filenames / routes.
 * Drops a trailing brand suffix like "| Taksu Boards".
 */
export function slugifyProjectTitle (title: string): string {
  const withoutBrand = title.replace(/\s*\|\s*Taksu Boards\s*$/i, '')
  return withoutBrand
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
