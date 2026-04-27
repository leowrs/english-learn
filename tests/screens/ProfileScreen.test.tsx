import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProfileScreen } from '../../src/screens/ProfileScreen';
import { usePlayerStore } from '../../src/stores/playerStore';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, variants, ...rest } = props;
      return <div {...rest}>{children}</div>;
    },
    section: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, variants, ...rest } = props;
      return <section {...rest}>{children}</section>;
    },
    button: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, variants, ...rest } = props;
      return <button {...rest}>{children}</button>;
    },
  },
}));

vi.mock('../../src/components/ui/SkillRadar', () => ({
  SkillRadar: () => <div>skill-radar</div>,
}));

vi.mock('../../src/stores/achievementStore', () => ({
  useAchievementStore: (selector?: (state: { readonly unlockedIds: readonly string[] }) => unknown) => {
    const state = { unlockedIds: [] as readonly string[] };
    return selector ? selector(state) : state;
  },
}));

const initialPlayerState = usePlayerStore.getState();

beforeEach(() => {
  localStorage.clear();
  usePlayerStore.setState({
    profile: initialPlayerState.profile,
    skills: initialPlayerState.skills,
    rank: initialPlayerState.rank,
    recentPerformance: [],
    learningHistory: [],
  });
});

describe('ProfileScreen', () => {
  it('renders XP progress from the shared progressive level curve', () => {
    usePlayerStore.setState({
      profile: {
        ...initialPlayerState.profile,
        level: 3,
        xp: 10,
        totalXp: 1510,
      },
      rank: 'scholar',
    });

    render(<ProfileScreen />);

    expect(screen.getByText('Level 3')).toBeInTheDocument();
    expect(screen.getByText('10 / 1500')).toBeInTheDocument();
  });
});
