import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../../src/data/database';
import {
  getSkill,
  getAllSkills,
  updateSkill,
} from '../../../src/data/repositories/skillRepo';

describe('skillRepo', () => {
  beforeEach(async () => {
    await initDatabase();
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('getSkill', () => {
    it('should return an existing default skill', () => {
      const skill = getSkill('hearing');
      expect(skill).not.toBeNull();
      expect(skill!.dimension).toBe('hearing');
      expect(skill!.level).toBe(1);
      expect(skill!.xp).toBe(0);
      expect(skill!.maxXp).toBe(100);
    });

    it('should return null for a non-existent skill', () => {
      expect(getSkill('nonexistent')).toBeNull();
    });

    it('should return each of the 6 default dimensions', () => {
      const dimensions = ['hearing', 'reading', 'grammar', 'lexicon', 'expression', 'synthesis'];
      for (const dim of dimensions) {
        const skill = getSkill(dim);
        expect(skill).not.toBeNull();
        expect(skill!.dimension).toBe(dim);
      }
    });
  });

  describe('getAllSkills', () => {
    it('should return all 6 default skills', () => {
      const skills = getAllSkills();
      expect(skills).toHaveLength(6);
    });

    it('should return skills sorted by dimension alphabetically', () => {
      const skills = getAllSkills();
      const dimensions = skills.map((s) => s.dimension);
      expect(dimensions).toEqual([
        'expression', 'grammar', 'hearing', 'lexicon', 'reading', 'synthesis',
      ]);
    });

    it('should return new objects (immutability)', () => {
      const first = getAllSkills();
      const second = getAllSkills();
      expect(first).not.toBe(second);
      expect(first[0]).not.toBe(second[0]);
    });
  });

  describe('updateSkill', () => {
    it('should update skill level', () => {
      updateSkill('hearing', { level: 3 });
      const skill = getSkill('hearing');
      expect(skill!.level).toBe(3);
    });

    it('should update skill xp', () => {
      updateSkill('grammar', { xp: 50 });
      const skill = getSkill('grammar');
      expect(skill!.xp).toBe(50);
    });

    it('should update multiple fields at once', () => {
      updateSkill('lexicon', { level: 5, xp: 75, maxXp: 200 });
      const skill = getSkill('lexicon');
      expect(skill!.level).toBe(5);
      expect(skill!.xp).toBe(75);
      expect(skill!.maxXp).toBe(200);
    });

    it('should preserve unchanged fields', () => {
      updateSkill('reading', { level: 2 });
      const skill = getSkill('reading');
      expect(skill!.level).toBe(2);
      expect(skill!.xp).toBe(0);
      expect(skill!.maxXp).toBe(100);
    });

    it('should throw for a non-existent skill', () => {
      expect(() => updateSkill('nonexistent', { level: 1 })).toThrow(
        'Skill not found: nonexistent'
      );
    });

    it('should not affect other skills', () => {
      updateSkill('hearing', { level: 10 });
      const grammar = getSkill('grammar');
      expect(grammar!.level).toBe(1);
    });
  });
});
