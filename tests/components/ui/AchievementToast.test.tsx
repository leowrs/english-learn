/**
 * AchievementToast component tests.
 */

import type { PropsWithChildren } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { AchievementToast } from '../../../src/components/ui/AchievementToast';
import { SFX_KEYS } from '../../../src/systems/audio/audioKeys';

const achievementStore = vi.hoisted(() => ({
  notificationQueue: [] as readonly {
    readonly id: string;
    readonly title: string;
    readonly description: string;
    readonly xpReward: number;
  }[],
  dismissNotification: vi.fn(),
}));

const mockPlaySfx = vi.hoisted(() => vi.fn());

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, ...rest } = props;
      return <div {...rest}>{children}</div>;
    },
  },
  AnimatePresence: ({ children }: PropsWithChildren) => <>{children}</>,
}));

vi.mock('../../../src/stores/achievementStore', () => ({
  useAchievementStore: (selector: (state: typeof achievementStore) => unknown) => selector(achievementStore),
}));

vi.mock('../../../src/systems/audio/audioManager', () => ({
  playSfx: mockPlaySfx,
}));

describe('AchievementToast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    achievementStore.notificationQueue = [];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stays hidden without queued achievement notifications', () => {
    render(<AchievementToast />);

    expect(screen.queryByText('Achievement Unlocked!')).toBeNull();
    expect(mockPlaySfx).not.toHaveBeenCalled();
  });

  it('plays unlock feedback and dismisses the current notification', () => {
    achievementStore.notificationQueue = [
      {
        id: 'ach-first-steps',
        title: 'First Steps',
        description: 'Complete your first learning action.',
        xpReward: 25,
      },
    ];

    render(<AchievementToast />);

    expect(screen.getByText('Achievement Unlocked!')).toBeInTheDocument();
    expect(screen.getByText('First Steps')).toBeInTheDocument();
    expect(screen.getByText('+25 XP')).toBeInTheDocument();
    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.ACHIEVEMENT_UNLOCK);

    act(() => {
      vi.advanceTimersByTime(4000);
    });

    expect(achievementStore.dismissNotification).toHaveBeenCalledTimes(1);
  });

  it('plays unlock feedback for each newly displayed notification', () => {
    const first = {
      id: 'ach-first',
      title: 'First Steps',
      description: 'Complete your first learning action.',
      xpReward: 25,
    };
    const second = {
      id: 'ach-second',
      title: 'Second Wind',
      description: 'Keep the learning streak alive.',
      xpReward: 40,
    };
    achievementStore.notificationQueue = [first];

    const { rerender } = render(<AchievementToast />);
    expect(mockPlaySfx).toHaveBeenCalledTimes(1);
    expect(mockPlaySfx).toHaveBeenLastCalledWith(SFX_KEYS.ACHIEVEMENT_UNLOCK);

    achievementStore.notificationQueue = [second];
    rerender(<AchievementToast />);

    expect(screen.getByText('Second Wind')).toBeInTheDocument();
    expect(mockPlaySfx).toHaveBeenCalledTimes(2);
    expect(mockPlaySfx).toHaveBeenLastCalledWith(SFX_KEYS.ACHIEVEMENT_UNLOCK);
  });

  it('dismisses immediately when clicked', () => {
    achievementStore.notificationQueue = [
      {
        id: 'ach-click',
        title: 'Quick Scholar',
        description: 'Dismiss the toast manually.',
        xpReward: 10,
      },
    ];

    render(<AchievementToast />);
    fireEvent.click(screen.getByRole('button'));

    expect(achievementStore.dismissNotification).toHaveBeenCalledTimes(1);
  });
});
