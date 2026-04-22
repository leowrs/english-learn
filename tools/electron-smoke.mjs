import { _electron as electron } from 'playwright';
import electronPath from 'electron';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const appPath = path.join(repoRoot, 'release', 'win-unpacked', 'resources', 'app.asar');
const contentRoot = path.join(repoRoot, 'release', 'win-unpacked', 'resources', 'content');

if (!existsSync(appPath)) {
  throw new Error(`Packaged app bundle not found: ${appPath}. Run npm run electron:build first.`);
}

if (!existsSync(contentRoot)) {
  throw new Error(`Packaged content directory not found: ${contentRoot}. Run npm run electron:build first.`);
}

function assertContentCounts(text) {
  const match = text.match(/(\d+)\s+grammar,\s+(\d+)\s+reading,\s+(\d+)\s+vocab,\s+(\d+)\s+cloze,\s+(\d+)\s+listening/i);
  if (!match) {
    throw new Error(`Could not find content counts on the main menu.\n${text}`);
  }

  const counts = match.slice(1).map((value) => Number(value));
  if (counts.some((count) => count <= 0)) {
    throw new Error(`Expected packaged content counts to be non-zero, received: ${counts.join(', ')}`);
  }
}

const electronApp = await electron.launch({
  executablePath: electronPath,
  args: [appPath],
  env: {
    ...process.env,
    WKC_FORCE_PACKAGED: '1',
    WKC_CONTENT_ROOT: contentRoot,
  },
});

try {
  const window = await electronApp.firstWindow();
  await window.waitForLoadState('networkidle');
  await window.getByText('Story Chapters').waitFor({ timeout: 15000 });

  const menuText = await window.locator('body').innerText();
  assertContentCounts(menuText);

  await window.getByRole('button', { name: /Story Chapters/i }).click();
  await window.getByRole('heading', { name: 'Story Chapters' }).waitFor({ timeout: 10000 });
  await window.getByTestId('chapter-card').first().waitFor({ timeout: 10000 });
  await window.getByRole('button', { name: /Back to Menu/i }).click();
  await window.getByRole('button', { name: /Challenge Arena/i }).click();
  await window.getByText('Grammar Quiz').waitFor({ timeout: 10000 });

  console.log('Packaged Electron smoke test passed.');
} finally {
  await electronApp.close();
}
