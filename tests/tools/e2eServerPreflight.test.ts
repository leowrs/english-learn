import net from 'node:net';
import { describe, expect, it } from 'vitest';
import {
  classifyE2eServer,
  isCliEntrypoint,
  probeE2eServer,
  type E2eServerProbeResult,
} from '../../tools/e2e-server-preflight.mjs';

function probe(overrides: Partial<E2eServerProbeResult>): E2eServerProbeResult {
  return {
    reachable: false,
    status: null,
    body: '',
    headers: {},
    url: 'http://127.0.0.1:5173/',
    portOccupied: false,
    ...overrides,
  };
}

describe('e2e server preflight', () => {
  it('allows Playwright to start a dev server when no server is reachable', () => {
    expect(classifyE2eServer(probe({ reachable: false }))).toEqual({
      ok: true,
      reason: 'no-server',
    });
  });

  it('allows reusing an existing server that serves this app', () => {
    expect(classifyE2eServer(probe({
      reachable: true,
      status: 200,
      body: '<div id="root"></div><script type="module" src="/src/main.tsx"></script>',
      headers: { server: 'Vite' },
    }))).toEqual({
      ok: true,
      reason: 'matching-app',
    });
  });

  it('rejects a reachable server that is not this app', () => {
    const result = classifyE2eServer(probe({
      reachable: true,
      status: 200,
      body: '<title>Different project</title><div id="app"></div>',
      headers: { server: 'Vite' },
    }));

    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('Expected preflight to reject a foreign server');
    }
    expect(result.reason).toBe('foreign-server');
    expect(result.message).toContain('127.0.0.1:5173');
  });

  it('rejects an occupied port that is not serving HTTP before Playwright starts Vite', () => {
    const result = classifyE2eServer(probe({
      reachable: false,
      portOccupied: true,
      connectionFailure: true,
    }));

    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('Expected preflight to reject an occupied non-HTTP port');
    }
    expect(result.reason).toBe('occupied-port');
    expect(result.message).toContain('port 5173');
  });

  it('reports the actual probed URL when rejecting an occupied port', () => {
    const result = classifyE2eServer(probe({
      reachable: false,
      url: 'http://127.0.0.1:61234/',
      portOccupied: true,
      connectionFailure: true,
    }));

    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('Expected preflight to reject an occupied non-HTTP port');
    }
    expect(result.reason).toBe('occupied-port');
    expect(result.message).toContain('port 61234');
    expect(result.message).not.toContain('5173');
  });

  it('rejects a slow HTTP response timeout when the strict Vite port is occupied', () => {
    const result = classifyE2eServer(probe({
      reachable: false,
      portOccupied: true,
      connectionFailure: false,
    }));

    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('Expected preflight to reject any occupied strict port');
    }
    expect(result.reason).toBe('occupied-port');
  });

  it('marks a TCP-only occupied port as not HTTP-reachable but occupied', async () => {
    const server = net.createServer((socket) => {
      socket.destroy();
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Expected TCP test server to have an address');
    }

    try {
      const result = await probeE2eServer(`http://127.0.0.1:${address.port}/`);

      expect(result.reachable).toBe(false);
      expect(result.portOccupied).toBe(true);
      expect(result.connectionFailure).toBe(true);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      });
    }
  });

  it('marks a stalled HTTP server as not reachable but occupied', async () => {
    const sockets = new Set<net.Socket>();
    const server = net.createServer((socket) => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Expected stalled test server to have an address');
    }

    try {
      const result = await probeE2eServer(`http://127.0.0.1:${address.port}/`);
      const classification = classifyE2eServer(result);

      expect(result.reachable).toBe(false);
      expect(result.portOccupied).toBe(true);
      expect(result.connectionFailure).toBe(false);
      expect(classification.ok).toBe(false);
      if (!classification.ok) {
        expect(classification.reason).toBe('occupied-port');
      }
    } finally {
      for (const socket of sockets) {
        socket.destroy();
      }
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      });
    }
  }, 10_000);

  it('recognizes the CLI entrypoint on Windows paths', () => {
    expect(isCliEntrypoint(
      'file:///E:/project/english_learn/tools/e2e-server-preflight.mjs',
      'E:\\project\\english_learn\\tools\\e2e-server-preflight.mjs',
    )).toBe(true);
  });
});
