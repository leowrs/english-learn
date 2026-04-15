import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../../src/data/database';
import { getUser, updateUser } from '../../../src/data/repositories/userRepo';

describe('userRepo', () => {
  beforeEach(async () => {
    await initDatabase();
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('getUser', () => {
    it('should return the default user when called without arguments', () => {
      const user = getUser();
      expect(user).not.toBeNull();
      expect(user!.id).toBe('default_user');
      expect(user!.name).toBe('Scholar');
      expect(user!.level).toBe(1);
      expect(user!.xp).toBe(0);
      expect(user!.totalXp).toBe(0);
      expect(user!.streakDays).toBe(0);
      expect(user!.lastLoginDate).toBeNull();
      expect(user!.createdAt).toBeDefined();
    });

    it('should return the default user when called with explicit id', () => {
      const user = getUser('default_user');
      expect(user).not.toBeNull();
      expect(user!.id).toBe('default_user');
    });

    it('should return null for a non-existent user', () => {
      const user = getUser('non_existent');
      expect(user).toBeNull();
    });
  });

  describe('updateUser', () => {
    it('should update the user name', () => {
      const updated = updateUser('default_user', { name: 'Hero' });
      expect(updated.name).toBe('Hero');
      expect(updated.id).toBe('default_user');
    });

    it('should update multiple fields at once', () => {
      const updated = updateUser('default_user', {
        name: 'Champion',
        level: 5,
        xp: 100,
        totalXp: 500,
        streakDays: 7,
        lastLoginDate: '2024-01-15',
      });
      expect(updated.name).toBe('Champion');
      expect(updated.level).toBe(5);
      expect(updated.xp).toBe(100);
      expect(updated.totalXp).toBe(500);
      expect(updated.streakDays).toBe(7);
      expect(updated.lastLoginDate).toBe('2024-01-15');
    });

    it('should preserve unchanged fields', () => {
      const updated = updateUser('default_user', { level: 10 });
      expect(updated.level).toBe(10);
      expect(updated.name).toBe('Scholar');
      expect(updated.xp).toBe(0);
    });

    it('should return existing user when updates object is empty', () => {
      const user = updateUser('default_user', {});
      expect(user.id).toBe('default_user');
      expect(user.name).toBe('Scholar');
    });

    it('should throw for a non-existent user', () => {
      expect(() => updateUser('ghost', { name: 'Nobody' })).toThrow(
        'User not found: ghost'
      );
    });

    it('should throw for a non-existent user with empty updates', () => {
      expect(() => updateUser('ghost', {})).toThrow('User not found: ghost');
    });

    it('should return a new object on each call (immutability)', () => {
      const first = updateUser('default_user', { level: 2 });
      const second = updateUser('default_user', { level: 3 });
      expect(first.level).toBe(2);
      expect(second.level).toBe(3);
      expect(first).not.toBe(second);
    });

    it('should set lastLoginDate to null explicitly', () => {
      updateUser('default_user', { lastLoginDate: '2024-01-01' });
      const updated = updateUser('default_user', { lastLoginDate: null });
      expect(updated.lastLoginDate).toBeNull();
    });
  });
});
