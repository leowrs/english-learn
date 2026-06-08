import { describe, it, expect } from 'vitest';
import type { SkillDimension, SkillProfile, SkillState } from '../../../src/types/game';
import {
  calculateSkillXpGain,
  calculateSkillLevelUp,
  getOverallSkillLevel,
  getWeakestSkill,
  getStrongestSkill,
  meetsSkillRequirements,
} from '../../../src/systems/progression/skillSystem';

/** Helper to create a uniform skill profile where all dimensions share the same state. */
function makeUniformProfile(state: SkillState): SkillProfile {
  return {
    hearing: state,
    reading: state,
    grammar: state,
    lexicon: state,
    expression: state,
    synthesis: state,
  };
}

/** Helper to create a profile with one dimension overridden. */
function makeProfileWith(
  base: SkillState,
  overrides: Partial<Record<SkillDimension, SkillState>>,
): SkillProfile {
  return {
    ...makeUniformProfile(base),
    ...overrides,
  };
}

describe('skillSystem', () => {
  describe('calculateSkillXpGain', () => {
    it('returns 5 * difficulty for correct answers', () => {
      expect(calculateSkillXpGain('hearing', true, 1)).toBe(5);
      expect(calculateSkillXpGain('reading', true, 3)).toBe(15);
      expect(calculateSkillXpGain('grammar', true, 5)).toBe(25);
    });

    it('returns 1 * difficulty for wrong answers', () => {
      expect(calculateSkillXpGain('lexicon', false, 1)).toBe(1);
      expect(calculateSkillXpGain('expression', false, 3)).toBe(3);
      expect(calculateSkillXpGain('synthesis', false, 5)).toBe(5);
    });

    it('returns 0 for difficulty 0', () => {
      expect(calculateSkillXpGain('hearing', true, 0)).toBe(0);
      expect(calculateSkillXpGain('hearing', false, 0)).toBe(0);
    });

    it('normalizes malformed difficulty before calculating XP', () => {
      expect(calculateSkillXpGain('hearing', true, Number.NaN)).toBe(5);
      expect(calculateSkillXpGain('reading', false, Number.POSITIVE_INFINITY)).toBe(1);
      expect(calculateSkillXpGain('grammar', true, -3)).toBe(5);
      expect(calculateSkillXpGain('lexicon', true, 2.8)).toBe(10);
    });
  });

  describe('calculateSkillLevelUp', () => {
    it('returns null when xp is below maxXp', () => {
      const state: SkillState = { level: 1, xp: 50, maxXp: 100 };
      expect(calculateSkillLevelUp(state)).toBeNull();
    });

    it('levels up when xp equals maxXp', () => {
      const state: SkillState = { level: 1, xp: 100, maxXp: 100 };
      const result = calculateSkillLevelUp(state);
      expect(result).toEqual({
        level: 2,
        xp: 0,
        maxXp: 200,
      });
    });

    it('levels up and carries over excess xp', () => {
      const state: SkillState = { level: 1, xp: 130, maxXp: 100 };
      const result = calculateSkillLevelUp(state);
      expect(result).toEqual({
        level: 2,
        xp: 30,
        maxXp: 200,
      });
    });

    it('sets new maxXp to 100 * newLevel', () => {
      const state: SkillState = { level: 3, xp: 300, maxXp: 300 };
      const result = calculateSkillLevelUp(state);
      expect(result).not.toBeNull();
      expect(result!.level).toBe(4);
      expect(result!.maxXp).toBe(400);
    });

    it('returns null when xp is 0', () => {
      const state: SkillState = { level: 1, xp: 0, maxXp: 100 };
      expect(calculateSkillLevelUp(state)).toBeNull();
    });

    it('normalizes malformed skill state boundaries before leveling up', () => {
      expect(calculateSkillLevelUp({ level: Number.NaN, xp: 100, maxXp: 100 })).toEqual({
        level: 2,
        xp: 0,
        maxXp: 200,
      });
      expect(calculateSkillLevelUp({ level: 2.8, xp: 300, maxXp: 300 })).toEqual({
        level: 3,
        xp: 0,
        maxXp: 300,
      });
      expect(calculateSkillLevelUp({ level: -4, xp: Number.POSITIVE_INFINITY, maxXp: 100 })).toEqual({
        level: 2,
        xp: 0,
        maxXp: 200,
      });
      expect(calculateSkillLevelUp({ level: 2, xp: 100, maxXp: Number.NaN })).toBeNull();
    });
  });

  describe('getOverallSkillLevel', () => {
    it('returns the average of all dimension levels', () => {
      const profile = makeUniformProfile({ level: 3, xp: 0, maxXp: 300 });
      expect(getOverallSkillLevel(profile)).toBe(3);
    });

    it('calculates average with mixed levels', () => {
      const profile = makeProfileWith(
        { level: 2, xp: 0, maxXp: 200 },
        {
          hearing: { level: 4, xp: 0, maxXp: 400 },
          grammar: { level: 6, xp: 0, maxXp: 600 },
        },
      );
      // (4 + 2 + 6 + 2 + 2 + 2) / 6 = 18 / 6 = 3
      expect(getOverallSkillLevel(profile)).toBe(3);
    });

    it('returns fractional averages', () => {
      const profile = makeProfileWith(
        { level: 1, xp: 0, maxXp: 100 },
        { hearing: { level: 2, xp: 0, maxXp: 200 } },
      );
      // (2 + 1 + 1 + 1 + 1 + 1) / 6 = 7 / 6
      expect(getOverallSkillLevel(profile)).toBeCloseTo(7 / 6);
    });
  });

  describe('getWeakestSkill', () => {
    it('returns the dimension with the lowest level', () => {
      const profile = makeProfileWith(
        { level: 5, xp: 0, maxXp: 500 },
        { grammar: { level: 1, xp: 0, maxXp: 100 } },
      );
      expect(getWeakestSkill(profile)).toBe('grammar');
    });

    it('returns the first dimension on ties (canonical order)', () => {
      const profile = makeUniformProfile({ level: 3, xp: 0, maxXp: 300 });
      // All tied at level 3, first in canonical order is 'hearing'
      expect(getWeakestSkill(profile)).toBe('hearing');
    });

    it('handles single weak dimension', () => {
      const profile = makeProfileWith(
        { level: 10, xp: 0, maxXp: 1000 },
        { synthesis: { level: 2, xp: 0, maxXp: 200 } },
      );
      expect(getWeakestSkill(profile)).toBe('synthesis');
    });
  });

  describe('getStrongestSkill', () => {
    it('returns the dimension with the highest level', () => {
      const profile = makeProfileWith(
        { level: 1, xp: 0, maxXp: 100 },
        { expression: { level: 8, xp: 0, maxXp: 800 } },
      );
      expect(getStrongestSkill(profile)).toBe('expression');
    });

    it('returns the first dimension on ties (canonical order)', () => {
      const profile = makeUniformProfile({ level: 5, xp: 0, maxXp: 500 });
      expect(getStrongestSkill(profile)).toBe('hearing');
    });

    it('handles single strong dimension', () => {
      const profile = makeProfileWith(
        { level: 2, xp: 0, maxXp: 200 },
        { lexicon: { level: 15, xp: 0, maxXp: 1500 } },
      );
      expect(getStrongestSkill(profile)).toBe('lexicon');
    });
  });

  describe('meetsSkillRequirements', () => {
    it('returns true when all requirements are met', () => {
      const profile = makeUniformProfile({ level: 5, xp: 0, maxXp: 500 });
      expect(
        meetsSkillRequirements(profile, { hearing: 3, reading: 5 }),
      ).toBe(true);
    });

    it('returns false when any requirement is not met', () => {
      const profile = makeUniformProfile({ level: 3, xp: 0, maxXp: 300 });
      expect(
        meetsSkillRequirements(profile, { hearing: 3, grammar: 5 }),
      ).toBe(false);
    });

    it('returns true for empty requirements', () => {
      const profile = makeUniformProfile({ level: 1, xp: 0, maxXp: 100 });
      expect(meetsSkillRequirements(profile, {})).toBe(true);
    });

    it('returns true when levels exactly match requirements', () => {
      const profile = makeProfileWith(
        { level: 1, xp: 0, maxXp: 100 },
        { hearing: { level: 3, xp: 0, maxXp: 300 } },
      );
      expect(meetsSkillRequirements(profile, { hearing: 3 })).toBe(true);
    });

    it('checks all six dimensions', () => {
      const profile = makeProfileWith(
        { level: 5, xp: 0, maxXp: 500 },
        { synthesis: { level: 2, xp: 0, maxXp: 200 } },
      );
      expect(
        meetsSkillRequirements(profile, {
          hearing: 5,
          reading: 5,
          grammar: 5,
          lexicon: 5,
          expression: 5,
          synthesis: 3,
        }),
      ).toBe(false);
    });
  });
});
