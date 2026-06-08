import { _electron as electron } from 'playwright';
import electronPath from 'electron';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isCliEntrypoint } from './cli-entrypoint.mjs';

export { isCliEntrypoint } from './cli-entrypoint.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const appPath = path.join(repoRoot, 'release', 'win-unpacked', 'resources', 'app.asar');
const contentRoot = path.join(repoRoot, 'release', 'win-unpacked', 'resources', 'content');

export function assertContentCounts(text) {
  const match = text.match(/(\d+)\s+grammar,\s+(\d+)\s+reading,\s+(\d+)\s+vocab,\s+(\d+)\s+cloze,\s+(\d+)\s+listening/i);
  if (!match) {
    throw new Error(`Could not find content counts on the main menu.\n${text}`);
  }

  const counts = match.slice(1).map((value) => Number(value));
  if (counts.some((count) => count <= 0)) {
    throw new Error(`Expected packaged content counts to be non-zero, received: ${counts.join(', ')}`);
  }
}

export function parseAssetManifest(text, assetPath) {
  try {
    return JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not parse packaged asset manifest ${assetPath}: ${message}`);
  }
}

function readArraySection(manifest, sectionName, manifestLabel) {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error(`Invalid packaged ${manifestLabel} manifest: expected an object`);
  }

  const section = manifest[sectionName];
  if (section === undefined) {
    throw new Error(`Invalid packaged ${manifestLabel} manifest: missing ${sectionName} section`);
  }

  if (!Array.isArray(section)) {
    throw new Error(`Invalid packaged ${manifestLabel} manifest section ${sectionName}: expected an array`);
  }

  return section;
}

function normalizeManifestPath(assetPath) {
  return assetPath.replace(/^\.\//, '');
}

function readAudioAssetEntries(manifest, sectionName) {
  return readArraySection(manifest, sectionName, 'audio').map((entry, index) => {
    if (!entry || typeof entry !== 'object' || typeof entry.file !== 'string') {
      throw new Error(`Invalid packaged audio manifest entry at ${sectionName}[${index}].file`);
    }

    return {
      assetPath: `./assets/audio/${normalizeManifestPath(entry.file)}`,
      relativeUrl: entry.file,
    };
  });
}

function readArtAssetEntries(manifest, sectionName) {
  return readArraySection(manifest, sectionName, 'art').map((assetPath, index) => {
    if (typeof assetPath !== 'string') {
      throw new Error(`Invalid packaged art manifest entry at ${sectionName}[${index}]`);
    }

    return {
      assetPath: `./art/${normalizeManifestPath(assetPath)}`,
      relativeUrl: assetPath,
    };
  });
}

export function buildAssetChecksFromManifests({
  audioManifest,
  audioManifestUrl,
  artManifest,
  artManifestUrl,
}) {
  return [
    ...readAudioAssetEntries(audioManifest, 'bgm').map((entry) => ({
      assetPath: entry.assetPath,
      url: new URL(entry.relativeUrl, audioManifestUrl).toString(),
    })),
    ...readAudioAssetEntries(audioManifest, 'sfx').map((entry) => ({
      assetPath: entry.assetPath,
      url: new URL(entry.relativeUrl, audioManifestUrl).toString(),
    })),
    ...readArtAssetEntries(artManifest, 'ui').map((entry) => ({
      assetPath: entry.assetPath,
      url: new URL(entry.relativeUrl, artManifestUrl).toString(),
    })),
    ...readArtAssetEntries(artManifest, 'chibi').map((entry) => ({
      assetPath: entry.assetPath,
      url: new URL(entry.relativeUrl, artManifestUrl).toString(),
    })),
    ...readArtAssetEntries(artManifest, 'portraits').map((entry) => ({
      assetPath: entry.assetPath,
      url: new URL(entry.relativeUrl, artManifestUrl).toString(),
    })),
    ...readArtAssetEntries(artManifest, 'backgrounds').map((entry) => ({
      assetPath: entry.assetPath,
      url: new URL(entry.relativeUrl, artManifestUrl).toString(),
    })),
    ...readArtAssetEntries(artManifest, 'storyPortraits').map((entry) => ({
      assetPath: entry.assetPath,
      url: new URL(entry.relativeUrl, artManifestUrl).toString(),
    })),
  ];
}

export function formatFailedAssetLoads(failed) {
  const details = failed
    .map((entry) => {
      const errorSuffix = entry.error ? ` error: ${entry.error}` : '';
      return `${entry.assetPath} (status ${entry.status}, ${entry.bytes} bytes) ${entry.url}${errorSuffix}`;
    })
    .join('\n');
  return `Packaged assets failed to load:\n${details}`;
}

export async function assertPackagedAssetsLoad(window) {
  const manifests = await window.evaluate(async () => {
    async function readManifest(assetPath) {
      const url = new URL(assetPath, document.baseURI).toString();
      try {
        const response = await fetch(url);
        const text = await response.text();
        return {
          text,
          url,
          response: {
            assetPath,
            url,
            ok: response.ok,
            status: response.status,
            bytes: text.length,
          },
        };
      } catch (error) {
        return {
          text: '',
          url,
          response: {
            assetPath,
            url,
            ok: false,
            status: 0,
            bytes: 0,
            error: error instanceof Error ? error.message : String(error),
          },
        };
      }
    }

    const audioManifest = await readManifest('./assets/audio/manifest.json');
    const artManifest = await readManifest('./art/manifest.json');
    return { audioManifest, artManifest };
  });

  const manifestResponses = [manifests.audioManifest.response, manifests.artManifest.response];
  const failedManifests = manifestResponses.filter((entry) => !entry.ok || entry.bytes === 0);
  if (failedManifests.length > 0) {
    throw new Error(formatFailedAssetLoads(failedManifests));
  }

  const checks = buildAssetChecksFromManifests({
    audioManifest: parseAssetManifest(
      manifests.audioManifest.text,
      manifests.audioManifest.response.assetPath,
    ),
    audioManifestUrl: manifests.audioManifest.url,
    artManifest: parseAssetManifest(manifests.artManifest.text, manifests.artManifest.response.assetPath),
    artManifestUrl: manifests.artManifest.url,
  });

  const result = await window.evaluate(async (checksToFetch) => {
    const responses = [];
    for (const { assetPath, url } of checksToFetch) {
      try {
        const response = await fetch(url);
        const buffer = await response.arrayBuffer();
        responses.push({
          assetPath,
          url,
          ok: response.ok,
          status: response.status,
          bytes: buffer.byteLength,
        });
      } catch (error) {
        responses.push({
          assetPath,
          url,
          ok: false,
          status: 0,
          bytes: 0,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    return responses;
  }, checks);

  const failed = result.filter((entry) => !entry.ok || entry.bytes === 0);
  if (failed.length > 0) {
    throw new Error(formatFailedAssetLoads(failed));
  }
}

export async function runElectronSmoke({
  packagedAppPath = appPath,
  packagedContentRoot = contentRoot,
  log = console.log,
} = {}) {
  if (!existsSync(packagedAppPath)) {
    throw new Error(`Packaged app bundle not found: ${packagedAppPath}. Run npm run electron:build first.`);
  }

  if (!existsSync(packagedContentRoot)) {
    throw new Error(`Packaged content directory not found: ${packagedContentRoot}. Run npm run electron:build first.`);
  }

  const electronApp = await electron.launch({
    executablePath: electronPath,
    args: [packagedAppPath],
    env: {
      ...process.env,
      WKC_FORCE_PACKAGED: '1',
      WKC_CONTENT_ROOT: packagedContentRoot,
    },
  });

  try {
    const window = await electronApp.firstWindow();
    await window.waitForLoadState('networkidle');
    await window.getByText('Story Chapters').waitFor({ timeout: 15000 });

    const menuText = await window.locator('body').innerText();
    assertContentCounts(menuText);
    await assertPackagedAssetsLoad(window);

    await window.getByRole('button', { name: /Story Chapters/i }).click();
    await window.getByRole('heading', { name: 'Story Chapters' }).waitFor({ timeout: 10000 });
    await window.getByTestId('chapter-card').first().waitFor({ timeout: 10000 });
    await window.getByRole('button', { name: /Back to Menu/i }).click();
    await window.getByRole('button', { name: /Challenge Arena/i }).click();
    await window.getByText('Grammar Quiz').waitFor({ timeout: 10000 });

    log('Packaged Electron smoke test passed.');
  } finally {
    await electronApp.close();
  }
}

if (isCliEntrypoint(import.meta.url, process.argv[1])) {
  runElectronSmoke().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
