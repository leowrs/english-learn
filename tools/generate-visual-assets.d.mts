export type VisualArtManifest = {
  readonly source: string;
  readonly note: string;
  readonly ui: readonly string[];
  readonly chibi: readonly string[];
  readonly portraits: readonly string[];
  readonly backgrounds: readonly string[];
  readonly storyPortraits: readonly string[];
};

export type VisualAssetPortraitVariants = Readonly<Record<string, readonly string[]>>;

export function getVisualAssetCharacterIds(): readonly string[];
export function getVisualAssetPortraitVariants(): VisualAssetPortraitVariants;
export function getStoryBackgroundAssetPaths(): readonly string[];
export function getStoryPortraitAssetPaths(): readonly string[];
export function buildVisualArtManifest(options: {
  readonly characterIds: readonly string[];
  readonly portraitVariants: VisualAssetPortraitVariants;
  readonly backgroundAssets?: readonly string[];
  readonly storyPortraitAssets?: readonly string[];
}): VisualArtManifest;
export function runVisualAssetGeneration(options?: {
  readonly artRoot?: string;
  readonly log?: (message: string) => void;
}): void;
export function isCliEntrypoint(importMetaUrl: string, argvPath?: string): boolean;
