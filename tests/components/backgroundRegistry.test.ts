import { describe, it, expect } from 'vitest';
import {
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
  });

  it('returns different components for different keys', () => {
    const gate = getBackgroundComponent('gate-entrance');
    const court = getBackgroundComponent('courtyard');
    expect(gate).not.toBe(court);
  });

  it('returns generated asset URLs for supported story backgrounds', () => {
    const gateAssetUrl = getBackgroundAssetUrl('gate-entrance');

    expect(gateAssetUrl).toContain('art/backgrounds/gate-entrance.png');
    expect(getBackgroundAssetUrl('unknown-place')).toBeUndefined();
  });
});
