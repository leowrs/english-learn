export type AssetCheck = {
  readonly assetPath: string;
  readonly url: string;
};

export type AssetLoadResult = AssetCheck & {
  readonly ok: boolean;
  readonly status: number;
  readonly bytes: number;
  readonly error?: string;
};

export function assertContentCounts(text: string): void;
export function parseAssetManifest(text: string, assetPath: string): unknown;
export function buildAssetChecksFromManifests(options: {
  readonly audioManifest: unknown;
  readonly audioManifestUrl: string;
  readonly artManifest: unknown;
  readonly artManifestUrl: string;
}): AssetCheck[];
export function formatFailedAssetLoads(failed: readonly AssetLoadResult[]): string;
export function assertPackagedAssetsLoad(window: {
  evaluate<T>(callback: unknown, argument?: unknown): Promise<T>;
}): Promise<void>;
export function runElectronSmoke(options?: {
  readonly packagedAppPath?: string;
  readonly packagedContentRoot?: string;
  readonly log?: (message: string) => void;
}): Promise<void>;
export function isCliEntrypoint(importMetaUrl: string, argvPath?: string): boolean;
