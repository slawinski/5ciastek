export function unfinishedFeaturesEnabled() {
  return process.env.ENABLE_UNFINISHED_FEATURES === 'true';
}

const editorialCollections = new Set(['users', 'ingredients', 'recipes', 'publications', 'recipe-procedures', 'baking-profiles']);
const supportingApiPaths = new Set(['payload-preferences', 'payload-locked-documents', 'production-record-groups', 'production-record-events']);
const exactPaths = new Set([
  '/', '/hydration', '/login', '/recipes', '/api/access',
  '/favicon.svg', '/robots.txt', '/manifest.json', '/logo192.png', '/logo512.png',
  '/tanstack-circle-logo.png', '/tanstack-word-logo-white.svg',
]);

export function isEditorialCollection(slug: string) {
  return editorialCollections.has(slug);
}

export function isFocusedReleasePath(pathname: string) {
  const path = pathname.replace(/\/$/, '') || '/';
  if (exactPaths.has(path)) return true;

  const [, root, section, collection] = path.split('/');
  if (root === '_next' || root === 'production-records') return true;
  if (root === 'admin') return section !== 'collections' || isEditorialCollection(collection);
  return root === 'api' && (isEditorialCollection(section) || supportingApiPaths.has(section));
}
