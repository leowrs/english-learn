/**
 * Tests for speechService — unit tests for the speech synthesis wrapper.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isSupported, speak, getVoices } from '../../../src/systems/audio/speechService';

describe('speechService', () => {
  describe('isSupported', () => {
    it('returns true when speechSynthesis exists', () => {
      // jsdom has window but no speechSynthesis by default
      Object.defineProperty(window, 'speechSynthesis', {
        value: {
          getVoices: () => [],
          speak: vi.fn(),
          cancel: vi.fn(),
          addEventListener: vi.fn(),
        },
        writable: true,
        configurable: true,
      });
      expect(isSupported()).toBe(true);
    });

    it('returns false when speechSynthesis is missing', () => {
      const descriptor = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
      // Remove the property entirely
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (window as any).speechSynthesis;
      expect(isSupported()).toBe(false);
      // Restore
      if (descriptor) {
        Object.defineProperty(window, 'speechSynthesis', descriptor);
      }
    });
  });

  describe('getVoices', () => {
    beforeEach(() => {
      Object.defineProperty(window, 'speechSynthesis', {
        value: {
          getVoices: () => [
            { lang: 'en-US', name: 'English' },
            { lang: 'zh-CN', name: 'Chinese' },
            { lang: 'en-GB', name: 'British' },
          ],
          speak: vi.fn(),
          cancel: vi.fn(),
          addEventListener: vi.fn(),
        },
        writable: true,
        configurable: true,
      });
    });

    it('returns all voices when no lang filter', () => {
      expect(getVoices()).toHaveLength(3);
    });

    it('filters voices by language prefix', () => {
      const enVoices = getVoices('en');
      expect(enVoices).toHaveLength(2);
    });

    it('returns empty array for unmatched language', () => {
      expect(getVoices('fr')).toHaveLength(0);
    });
  });

  describe('speak', () => {
    it('resolves immediately when speechSynthesis is unavailable', async () => {
      Object.defineProperty(window, 'speechSynthesis', {
        value: undefined,
        writable: true,
        configurable: true,
      });
      await expect(speak('test')).resolves.toBeUndefined();
    });
  });
});
