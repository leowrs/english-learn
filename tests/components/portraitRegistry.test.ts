import { describe, it, expect } from 'vitest';
import {
  getPortraitComponent,
  portraitCharacterIds,
} from '../../src/assets/portraits';

describe('Portrait Registry', () => {
  it('returns a portrait entry for known character IDs', () => {
    expect(portraitCharacterIds.length).toBeGreaterThan(0);

    for (const key of portraitCharacterIds) {
      const entry = getPortraitComponent(key);
      expect(entry).toBeDefined();
      expect(typeof entry!.component).toBe('function');
      expect(Array.isArray(entry!.expressions)).toBe(true);
      expect(entry!.expressions.length).toBeGreaterThan(0);
    }
  });

  it('returns undefined for unknown character IDs', () => {
    const result = getPortraitComponent('unknown-character');
    expect(result).toBeUndefined();
  });

  it('includes expected character IDs', () => {
    expect(portraitCharacterIds).toContain('shenhe');
    expect(portraitCharacterIds).toContain('luyan');
    expect(portraitCharacterIds).toContain('suwan');
    expect(portraitCharacterIds).toContain('jibai');
    expect(portraitCharacterIds).toContain('peizheng');
  });

  it('all portraits have a default expression', () => {
    for (const key of portraitCharacterIds) {
      const entry = getPortraitComponent(key);
      expect(entry!.expressions).toContain('default');
    }
  });

  it('returns different components for different characters', () => {
    const shenhe = getPortraitComponent('shenhe');
    const luyan = getPortraitComponent('luyan');
    expect(shenhe!.component).not.toBe(luyan!.component);
  });
});
