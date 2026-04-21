import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const distElectronDir = path.join(repoRoot, 'dist-electron');

function copyJsArtifactToCjs(baseName) {
  const sourcePath = path.join(distElectronDir, `${baseName}.js`);
  const targetPath = path.join(distElectronDir, `${baseName}.cjs`);

  if (!existsSync(sourcePath)) {
    throw new Error(`Electron build artifact not found: ${sourcePath}`);
  }

  const source = readFileSync(sourcePath, 'utf-8').replace(
    new RegExp(`${baseName}\\.js\\.map`, 'g'),
    `${baseName}.cjs.map`,
  );
  writeFileSync(targetPath, source);

  const sourceMapPath = path.join(distElectronDir, `${baseName}.js.map`);
  const targetMapPath = path.join(distElectronDir, `${baseName}.cjs.map`);
  if (existsSync(sourceMapPath)) {
    copyFileSync(sourceMapPath, targetMapPath);
  }
}

copyJsArtifactToCjs('main');
copyJsArtifactToCjs('preload');
