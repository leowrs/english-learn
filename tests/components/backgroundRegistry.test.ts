import { describe, it, expect } from 'vitest';
import {
  backgroundAssetKeys,
  getBackgroundAssetUrl,
  getBackgroundComponent,
  backgroundKeys,
} from '../../src/assets/backgrounds';

describe('Background Registry', () => {
  it('returns a component for known keys', () => {
    expect(backgroundKeys.length).toBeGreaterThan(0);

    for (const key of backgroundKeys) {
      const component = getBackgroundComponent(key);
      expect(component).toBeDefined();
      expect(typeof component).toBe('function');
    }
  });

  it('returns undefined for unknown keys', () => {
    const result = getBackgroundComponent('nonexistent-place');
    expect(result).toBeUndefined();
  });

  it('includes expected scene keys', () => {
    expect(backgroundKeys).toContain('gate-entrance');
    expect(backgroundKeys).toContain('courtyard');
    expect(backgroundKeys).toContain('academy-hall');
    expect(backgroundKeys).toContain('study-hall');
    expect(backgroundKeys).toContain('dormitory');
    expect(backgroundKeys).toContain('forbidden-archive');
    expect(backgroundKeys).toContain('subjunctive-gate');
    expect(backgroundKeys).toContain('final-word-chamber');
  });

  it('returns different components for different keys', () => {
    const gate = getBackgroundComponent('gate-entrance');
    const court = getBackgroundComponent('courtyard');
    expect(gate).not.toBe(court);
  });

  it('returns generated asset URLs for supported story backgrounds', () => {
    for (const key of backgroundKeys) {
      expect(getBackgroundAssetUrl(key)).toContain(`art/backgrounds/${key}.png`);
    }

    expect(getBackgroundAssetUrl('unknown-place')).toBeUndefined();
  });

  it('includes late-story generated background keys', () => {
    expect(backgroundAssetKeys).toContain('forbidden-archive');
    expect(backgroundAssetKeys).toContain('subjunctive-gate');
    expect(backgroundAssetKeys).toContain('final-word-chamber');
    expect(getBackgroundAssetUrl('forbidden-archive')).toContain(
      'art/backgrounds/forbidden-archive.png',
    );
  });
});
