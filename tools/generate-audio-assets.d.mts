export type AudioAssetGeneratorMetadata = {
  readonly source: string;
  readonly note: string;
  readonly bgm: readonly {
    readonly id: string;
    readonly title: string;
    readonly file: string;
    readonly prompt: string;
    readonly source: string;
  }[];
  readonly sfx: readonly {
    readonly id: string;
    readonly file: string;
    readonly prompt: string;
    readonly source: string;
  }[];
};

export type AudioAssetGeneratorManifest = {
  readonly source: string;
  readonly note: string;
  readonly bgm: readonly {
    readonly id: string;
    readonly title: string;
    readonly file: string;
    readonly prompt: string;
    readonly source: string;
  }[];
  readonly sfx: readonly {
    readonly id: string;
    readonly file: string;
    readonly prompt: string;
    readonly source: string;
  }[];
};

export function buildAudioAssetManifest(
  metadata: AudioAssetGeneratorMetadata,
  options?: { readonly includeBgm?: boolean },
): AudioAssetGeneratorManifest;

export function writeAudioAssetManifest(
  audioRoot: string,
  metadata: AudioAssetGeneratorMetadata,
  options?: { readonly includeBgm?: boolean },
): void;

export function runAudioAssetGeneration(options?: {
  readonly includeBgm?: boolean;
  readonly audioRoot?: string;
  readonly bgmDir?: string;
  readonly sfxDir?: string;
  readonly metadataPath?: string;
  readonly log?: (message: string) => void;
}): void;

export function isCliEntrypoint(importMetaUrl: string, argvPath?: string): boolean;
