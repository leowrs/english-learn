export interface ElectronRuntimeApi {
  readonly platform: NodeJS.Platform;
  readonly isPackaged: boolean;
  resolveContentUrl: (relativePath: string) => string;
}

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

function getElectronRuntimeApi(): ElectronRuntimeApi | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }

  return window.electronAPI;
}

export function isPackagedDesktopApp(): boolean {
  return getElectronRuntimeApi()?.isPackaged === true;
}

export function resolveContentUrl(relativePath: string): string {
  const normalizedPath = normalizeRelativePath(relativePath);
  const electronApi = getElectronRuntimeApi();

  if (electronApi) {
    return electronApi.resolveContentUrl(normalizedPath);
  }

  return `./content/${normalizedPath}`;
}

declare global {
  interface Window {
    electronAPI?: ElectronRuntimeApi;
  }
}

export { normalizeRelativePath };
