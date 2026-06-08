/**
 * Normalize asset URLs so content packs can use relative public paths
 * while runtime code stays stable across dev, web build, and Electron.
 */

const ABSOLUTE_URL_PATTERN = /^(?:[a-z]+:)?\/\//i;
const PUBLIC_ASSET_ROOTS = ['art/', 'assets/'] as const;

export function resolveAssetUrl(assetPath: string): string {
  if (assetPath.length === 0) {
    return '';
  }

  if (
    ABSOLUTE_URL_PATTERN.test(assetPath)
    || assetPath.startsWith('data:')
    || assetPath.startsWith('blob:')
  ) {
    return assetPath;
  }

  const baseUrl = import.meta.env.BASE_URL;

  if (assetPath.startsWith('./')) {
    return `${baseUrl}${assetPath.slice(2)}`;
  }

  if (assetPath.startsWith('/')) {
    return `${baseUrl}${assetPath.replace(/^\/+/, '')}`;
  }

  if (PUBLIC_ASSET_ROOTS.some((root) => assetPath.startsWith(root))) {
    return `${baseUrl}${assetPath}`;
  }

  return assetPath;
}
