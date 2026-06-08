import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function isCliEntrypoint(importMetaUrl, argvPath) {
  if (!argvPath) {
    return false;
  }

  const modulePath = path.normalize(fileURLToPath(importMetaUrl));
  const invokedPath = path.normalize(path.resolve(argvPath));
  if (process.platform === 'win32') {
    return modulePath.toLowerCase() === invokedPath.toLowerCase();
  }

  return modulePath === invokedPath;
}
