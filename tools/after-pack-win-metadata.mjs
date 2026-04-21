import { spawn } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { getRceditBundle } = require('app-builder-lib/out/toolsets/windows.js');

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

export default async function afterPack(context) {
  if (process.platform !== 'win32' || context.electronPlatformName !== 'win32') {
    return;
  }

  const packager = context.packager;
  const appInfo = packager.appInfo;
  const platformOptions = packager.platformSpecificBuildOptions;
  const executableName = `${appInfo.productFilename}.exe`;
  const executablePath = path.join(context.appOutDir, executableName);
  const internalName = path.basename(executableName, '.exe');
  const bundle = await getRceditBundle(packager.config.toolsets?.winCodeSign ?? null);
  const rceditPath = process.arch === 'ia32' ? bundle.x86 : bundle.x64;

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

  if (platformOptions.requestedExecutionLevel && platformOptions.requestedExecutionLevel !== 'asInvoker') {
    args.push('--set-requested-execution-level', platformOptions.requestedExecutionLevel);
  }

  if (appInfo.companyName) {
    args.push('--set-version-string', 'CompanyName', appInfo.companyName);
  }

  if (platformOptions.legalTrademarks) {
    args.push('--set-version-string', 'LegalTrademarks', platformOptions.legalTrademarks);
  }

  const iconPath = await packager.getIconPath();
  if (iconPath) {
    args.push('--set-icon', iconPath);
  }

  await runRcedit(rceditPath, args);
}
