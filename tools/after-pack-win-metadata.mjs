import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
export { isCliEntrypoint } from './cli-entrypoint.mjs';

const require = createRequire(import.meta.url);

function runRcedit(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit' });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`rcedit failed with exit code ${code ?? 'unknown'}`));
    });
  });
}

export function getRceditPathForArch(bundle, arch = process.arch) {
  return arch === 'ia32' ? bundle.x86 : bundle.x64;
}

export function buildWindowsMetadataRceditArgs({
  appOutDir,
  appInfo,
  iconPath = null,
  platformOptions = {},
}) {
  const normalizedPlatformOptions = platformOptions ?? {};
  const executableName = `${appInfo.productFilename}.exe`;
  const executablePath = path.join(appOutDir, executableName);
  const internalName = path.basename(executableName, '.exe');
  const args = [
    executablePath,
    '--set-version-string',
    'FileDescription',
    appInfo.productName,
    '--set-version-string',
    'ProductName',
    appInfo.productName,
    '--set-version-string',
    'LegalCopyright',
    appInfo.copyright,
    '--set-file-version',
    appInfo.shortVersion || appInfo.buildVersion,
    '--set-product-version',
    appInfo.shortVersionWindows || appInfo.getVersionInWeirdWindowsForm(),
    '--set-version-string',
    'InternalName',
    internalName,
    '--set-version-string',
    'OriginalFilename',
    '',
  ];

  if (
    normalizedPlatformOptions.requestedExecutionLevel &&
    normalizedPlatformOptions.requestedExecutionLevel !== 'asInvoker'
  ) {
    args.push('--set-requested-execution-level', normalizedPlatformOptions.requestedExecutionLevel);
  }

  if (appInfo.companyName) {
    args.push('--set-version-string', 'CompanyName', appInfo.companyName);
  }

  if (normalizedPlatformOptions.legalTrademarks) {
    args.push('--set-version-string', 'LegalTrademarks', normalizedPlatformOptions.legalTrademarks);
  }

  if (iconPath) {
    args.push('--set-icon', iconPath);
  }

  return args;
}

export function assertWindowsMetadataFilesExist({ executablePath, iconPath = null, rceditPath }) {
  if (!existsSync(executablePath)) {
    throw new Error(`Packaged Windows executable not found: ${executablePath}`);
  }

  if (!existsSync(rceditPath)) {
    throw new Error(`Bundled rcedit executable not found: ${rceditPath}`);
  }

  if (iconPath && !existsSync(iconPath)) {
    throw new Error(`Windows icon not found: ${iconPath}`);
  }
}

async function getRceditBundleForWinCodeSign(winCodeSign) {
  const { getRceditBundle } = require('app-builder-lib/out/toolsets/windows.js');
  return getRceditBundle(winCodeSign);
}

export default async function afterPack(context) {
  if (process.platform !== 'win32' || context.electronPlatformName !== 'win32') {
    return;
  }

  const packager = context.packager;
  const appInfo = packager.appInfo;
  const platformOptions = packager.platformSpecificBuildOptions;
  const bundle = await getRceditBundleForWinCodeSign(packager.config.toolsets?.winCodeSign ?? null);
  const rceditPath = getRceditPathForArch(bundle);

  const iconPath = await packager.getIconPath();
  const args = buildWindowsMetadataRceditArgs({
    appOutDir: context.appOutDir,
    appInfo,
    iconPath,
    platformOptions,
  });
  assertWindowsMetadataFilesExist({
    executablePath: args[0],
    iconPath,
    rceditPath,
  });

  await runRcedit(rceditPath, args);
}
