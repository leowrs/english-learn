import { describe, expect, it } from 'vitest';
import { resolveAssetUrl } from '../../src/utils/resolveAssetUrl';

describe('resolveAssetUrl', () => {
  it('keeps empty asset paths empty', () => {
    expect(resolveAssetUrl('')).toBe('');
  });

  it('keeps already resolved URL schemes unchanged', () => {
    expect(resolveAssetUrl('https://example.com/art/library.png')).toBe('https://example.com/art/library.png');
    expect(resolveAssetUrl('//cdn.example.com/art/library.png')).toBe('//cdn.example.com/art/library.png');
    expect(resolveAssetUrl('data:image/png;base64,abc123')).toBe('data:image/png;base64,abc123');
    expect(resolveAssetUrl('blob:https://example.com/image-id')).toBe('blob:https://example.com/image-id');
  });

  it('resolves dot-relative public paths against the app base URL', () => {
    expect(resolveAssetUrl('./art/backgrounds/library.png')).toBe('/art/backgrounds/library.png');
  });

  it('resolves root-relative public paths against the app base URL', () => {
    expect(resolveAssetUrl('/art/backgrounds/library.png')).toBe('/art/backgrounds/library.png');
  });

  it('resolves bare public asset paths against the app base URL', () => {
    expect(resolveAssetUrl('art/backgrounds/library.png')).toBe('/art/backgrounds/library.png');
    expect(resolveAssetUrl('assets/audio/bgm/main-menu.mp3')).toBe('/assets/audio/bgm/main-menu.mp3');
  });
});
