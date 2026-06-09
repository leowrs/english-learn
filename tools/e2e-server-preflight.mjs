import net from 'node:net';
import { isCliEntrypoint } from './cli-entrypoint.mjs';

export { isCliEntrypoint } from './cli-entrypoint.mjs';

const DEFAULT_E2E_URL = 'http://127.0.0.1:5173/';
const APP_ENTRY_MARKERS = [
  '/src/main.tsx',
  'The Word Keeper',
  'word-keepers-chronicle',
];

export function classifyE2eServer(probe) {
  if (!probe.reachable) {
    if (probe.portOccupied) {
      const target = new URL(probe.url ?? DEFAULT_E2E_URL);
      return {
        ok: false,
        reason: 'occupied-port',
        message: [
          `Port ${target.port} is already in use, but ${target.href} did not return a reusable app response.`,
          'Playwright cannot start the Vite dev server with --strictPort while that process is running.',
          `Stop the process using port ${target.port}, then rerun the E2E command.`,
        ].join(' '),
      };
    }

    return { ok: true, reason: 'no-server' };
  }

  const body = probe.body.toLowerCase();
  const hasAppMarker = APP_ENTRY_MARKERS.some((marker) => body.includes(marker.toLowerCase()));

  if (probe.status === 200 && hasAppMarker) {
    return { ok: true, reason: 'matching-app' };
  }

  return {
    ok: false,
    reason: 'foreign-server',
    message: [
      `A server is already reachable at ${new URL(probe.url ?? DEFAULT_E2E_URL).host}, but it does not look like this app.`,
      'Playwright would reuse it and can fail with a blank page or Vite "Outdated Optimize Dep" errors.',
      `Stop the process using port ${new URL(probe.url ?? DEFAULT_E2E_URL).port}, or rerun with CI=1 to force Playwright to start its own server.`,
    ].join(' '),
  };
}

async function isTcpPortOccupied(url) {
  const { hostname, port, protocol } = new URL(url);
  if (protocol !== 'http:' && protocol !== 'https:') {
    return false;
  }

  const targetPort = Number(port || (protocol === 'https:' ? 443 : 80));
  return new Promise((resolve) => {
    const socket = net.connect({ host: hostname, port: targetPort });
    const finish = (occupied) => {
      socket.destroy();
      resolve(occupied);
    };

    socket.setTimeout(750);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

function isConnectionFailure(error) {
  const errorName = error && typeof error === 'object' && 'name' in error ? error.name : null;

  if (errorName === 'TimeoutError') {
    return false;
  }

  if (errorName === 'AbortError') {
    return false;
  }

  return true;
}

export async function probeE2eServer(url = DEFAULT_E2E_URL) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1_500) });
    return {
      url,
      reachable: true,
      status: response.status,
      body: await response.text(),
      headers: Object.fromEntries(response.headers.entries()),
      portOccupied: true,
      connectionFailure: false,
    };
  } catch (error) {
    return {
      url,
      reachable: false,
      status: null,
      body: '',
      headers: {},
      portOccupied: await isTcpPortOccupied(url),
      connectionFailure: isConnectionFailure(error),
      error,
    };
  }
}

export async function runE2eServerPreflight(url = DEFAULT_E2E_URL) {
  const result = classifyE2eServer(await probeE2eServer(url));

  if (!result.ok) {
    throw new Error(result.message);
  }

  if (result.reason === 'matching-app') {
    console.log(`E2E preflight: reusing matching app server at ${url}`);
  } else {
    console.log(`E2E preflight: no server at ${url}; Playwright will start one.`);
  }
}

if (isCliEntrypoint(import.meta.url, process.argv[1])) {
  runE2eServerPreflight(process.env.E2E_BASE_URL ?? DEFAULT_E2E_URL).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
