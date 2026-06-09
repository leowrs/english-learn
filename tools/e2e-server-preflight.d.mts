export interface E2eServerProbeResult {
  readonly url: string;
  readonly reachable: boolean;
  readonly status: number | null;
  readonly body: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly portOccupied?: boolean;
  readonly connectionFailure?: boolean;
  readonly error?: unknown;
}

export type E2eServerClassification =
  | { readonly ok: true; readonly reason: 'no-server' | 'matching-app' }
  | { readonly ok: false; readonly reason: 'foreign-server' | 'occupied-port'; readonly message: string };

export function classifyE2eServer(probe: E2eServerProbeResult): E2eServerClassification;
export function probeE2eServer(url?: string): Promise<E2eServerProbeResult>;
export function runE2eServerPreflight(url?: string): Promise<void>;
export function isCliEntrypoint(importMetaUrl: string, argvPath?: string): boolean;
