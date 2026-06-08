import audioAssetMetadata from './audioAssetMetadata.json';
import type { BgmKey, SfxKey } from './audioKeys';

export type AudioAssetSource = 'gemini-web-lyria' | 'local-procedural-generator';
export type ProgrammaticBgmTrack = 'main-menu' | 'story' | 'challenge' | 'review';

export interface CanonicalBgmAudioAsset {
  readonly key: BgmKey;
  readonly id: string;
  readonly title: string;
  readonly file: string;
  readonly prompt: string;
  readonly source: AudioAssetSource;
  readonly programmaticTrack: ProgrammaticBgmTrack;
}

export interface CanonicalSfxAudioAsset {
  readonly key: SfxKey;
  readonly id: string;
  readonly file: string;
  readonly prompt: string;
  readonly source: AudioAssetSource;
  readonly programmaticFallback: boolean;
}

export interface PublicAudioManifest {
  readonly source: string;
  readonly note: string;
  readonly bgm: readonly {
    readonly id: string;
    readonly title: string;
    readonly file: string;
    readonly prompt: string;
    readonly source: AudioAssetSource;
  }[];
  readonly sfx: readonly {
    readonly id: string;
    readonly file: string;
    readonly prompt: string;
    readonly source: AudioAssetSource;
  }[];
}

const AUDIO_PUBLIC_ROOT = './assets/audio/';
const canonicalBgmAudioAssets = audioAssetMetadata.bgm as readonly CanonicalBgmAudioAsset[];
const canonicalSfxAudioAssets = audioAssetMetadata.sfx as readonly CanonicalSfxAudioAsset[];

function toRuntimeSource(file: string): string {
  return `${AUDIO_PUBLIC_ROOT}${file.replace(/^\.\//, '')}`;
}

export function getCanonicalBgmAudioAssets(): readonly CanonicalBgmAudioAsset[] {
  return canonicalBgmAudioAssets;
}

export function getCanonicalSfxAudioAssets(): readonly CanonicalSfxAudioAsset[] {
  return canonicalSfxAudioAssets;
}

export function getBgmAudioSources(key: BgmKey): readonly string[] {
  const asset = canonicalBgmAudioAssets.find((entry) => entry.key === key);
  return asset ? [toRuntimeSource(asset.file)] : [];
}

export function getSfxAudioSources(key: SfxKey): readonly string[] {
  const asset = canonicalSfxAudioAssets.find((entry) => entry.key === key);
  return asset ? [toRuntimeSource(asset.file)] : [];
}

export function getProgrammaticBgmTrack(key: BgmKey): ProgrammaticBgmTrack | null {
  return canonicalBgmAudioAssets.find((entry) => entry.key === key)?.programmaticTrack ?? null;
}

export function getProgrammaticSfxFallbackKeys(): readonly SfxKey[] {
  return canonicalSfxAudioAssets
    .filter((entry) => entry.programmaticFallback)
    .map((entry) => entry.key);
}

export function buildPublicAudioManifest(
  options: { readonly includeBgm?: boolean } = {},
): PublicAudioManifest {
  const includeBgm = options.includeBgm ?? false;

  return {
    source: audioAssetMetadata.source,
    note: audioAssetMetadata.note,
    bgm: canonicalBgmAudioAssets.map(({ id, title, file, prompt, source }) => ({
      id,
      title,
      file,
      prompt,
      source: includeBgm ? 'local-procedural-generator' : source,
    })),
    sfx: canonicalSfxAudioAssets.map(({ id, file, prompt, source }) => ({
      id,
      file,
      prompt,
      source,
    })),
  };
}
