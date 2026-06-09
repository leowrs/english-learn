export function createPixelBuffer(size: number): Buffer;
export function createIcoBuffer(size: number): Buffer;
export function writeIcon(
  iconPath: string,
  options?: {
    readonly size?: number;
  },
): void;
export function runIconGeneration(options?: {
  readonly iconPath?: string;
  readonly size?: number;
  readonly log?: (message: string) => void;
}): void;
export function isCliEntrypoint(importMetaUrl: string, argvPath?: string): boolean;
