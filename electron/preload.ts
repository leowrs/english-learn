import { contextBridge } from 'electron';

const isPackaged = process.env.WKC_FORCE_PACKAGED === '1' || !process.defaultApp;

function normalizeRelativePath(relativePath: string): string {
  const segments = relativePath
    .replace(/\\/g, '/')
    .split('/')
    .filter((segment) => segment.length > 0 && segment !== '.');

  if (segments.length === 0 || segments.some(isUnsafePathSegment)) {
    throw new Error(`Invalid content path: ${relativePath}`);
  }

  return segments.join('/');
}

function isUnsafePathSegment(segment: string): boolean {
  let decodedSegment: string;
  try {
    decodedSegment = decodeURIComponent(segment);
  } catch {
    return true;
  }

  return (
    segment === '..'
    || decodedSegment === '.'
    || decodedSegment === '..'
    || /[\\/]/.test(decodedSegment)
  );
}

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isPackaged,
  resolveContentUrl: (relativePath: string) => {
    const normalizedPath = normalizeRelativePath(relativePath);
    if (!isPackaged) {
      return `./content/${normalizedPath}`;
    }

    const encodedPath = normalizedPath
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');

    return `content://${encodedPath}`;
  },
});
