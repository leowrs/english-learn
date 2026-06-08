/**
 * MainMenuScreen screen-level tests.
 */

import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MainMenuScreen } from '../../src/screens/MainMenuScreen';
import { mainMenuChibiCompanions, mainMenuHeroAsset } from '../../src/screens/mainMenuAssets';
import { SFX_KEYS } from '../../src/systems/audio/audioKeys';
import type { DailyQuest } from '../../src/types/game';
import { resolveAssetUrl } from '../../src/utils/resolveAssetUrl';

const { mockPlaySfx } = vi.hoisted(() => ({
  mockPlaySfx: vi.fn(),
}));

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, ...rest } = props;
      return <div {...rest}>{children}</div>;
    },
    button: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, ...rest } = props;
      return <button {...rest}>{children}</button>;
    },
    h1: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, ...rest } = props;
      return <h1 {...rest}>{children}</h1>;
    },
    p: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, ...rest } = props;
      return <p {...rest}>{children}</p>;
    },
  },
}));

vi.mock('../../src/systems/audio/audioManager', () => ({
  playSfx: mockPlaySfx,
}));

const quests: readonly DailyQuest[] = [
  {
    id: 'quest-1',
    type: 'review',
    description: 'Review 5 cards',
    target: 5,
    progress: 2,
    completed: false,
    xpReward: 10,
  },
  {
    id: 'quest-2',
    type: 'vocabulary',
    description: 'Learn 10 words',
    target: 10,
    progress: 10,
    completed: true,
    xpReward: 20,
  },
];

function renderMenu(overrides: Partial<Parameters<typeof MainMenuScreen>[0]> = {}) {
  const onNavigate = vi.fn();

  const renderResult = render(
    <MainMenuScreen
      onNavigate={onNavigate}
      streakDays={5}
      dailyQuests={quests}
      dueToday={4}
      isLoading={false}
      grammarCount={2}
      readingCount={3}
      vocabularyCount={4}
      clozeCount={5}
      writingCount={1}
      listeningCount={6}
      chapterCount={3}
      {...overrides}
    />,
  );

  return { ...renderResult, onNavigate };
}

describe('MainMenuScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the main title and subtitle', () => {
    renderMenu();

    expect(screen.getByText("The Word Keeper's Chronicle")).toBeInTheDocument();
    expect(screen.getByText('Academy of Linguistic Arts')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Academy main view' })).toHaveAttribute(
      'src',
      resolveAssetUrl(mainMenuHeroAsset.src),
    );
  });

  it('renders chibi companion artwork for the academy cast', () => {
    renderMenu();

    expect(screen.getByLabelText('Academy companions')).toBeInTheDocument();
    for (const companion of mainMenuChibiCompanions) {
      expect(screen.getByRole('img', { name: `${companion.name} chibi companion` })).toHaveAttribute(
        'src',
        resolveAssetUrl(companion.src),
      );
    }
  });

  it('shows the streak banner for an active streak', () => {
    renderMenu({ streakDays: 1 });

    expect(screen.getByText('1 Day Streak')).toBeInTheDocument();
    expect(screen.getByText('Keep it up! Check in daily to maintain your streak.')).toBeInTheDocument();
  });

  it('shows the milestone message at seven days', () => {
    renderMenu({ streakDays: 7 });

    expect(screen.getByText(/7\s*Days?\s*Streak/i)).toBeInTheDocument();
    expect(screen.getByText('7-day streak! Incredible dedication!')).toBeInTheDocument();
  });

  it('hides the streak banner when the streak is zero', () => {
    renderMenu({ streakDays: 0, dailyQuests: [] });

    expect(screen.queryByText(/streak/i)).toBeNull();
  });

  it('renders the story chapter copy for a single chapter', () => {
    renderMenu({ chapterCount: 1 });

    expect(screen.getByText('1 chapter available')).toBeInTheDocument();
  });

  it('renders the story chapter copy for multiple chapters', () => {
    renderMenu({ chapterCount: 4 });

    expect(screen.getByText('4 chapters available')).toBeInTheDocument();
  });

  it('shows the review queue count when cards are due', () => {
    renderMenu({ dueToday: 9 });

    expect(screen.getByText('9 cards due')).toBeInTheDocument();
  });

  it('shows the caught-up copy when nothing is due', () => {
    renderMenu({ dueToday: 0 });

    expect(screen.getByText('All caught up!')).toBeInTheDocument();
  });

  it('shows loading copy for the challenge arena when content is loading', () => {
    renderMenu({ isLoading: true });

    expect(screen.getByText('Loading content...')).toBeInTheDocument();
  });

  it('shows challenge counts when content is ready', () => {
    renderMenu({ isLoading: false, grammarCount: 8, readingCount: 7, vocabularyCount: 6, clozeCount: 5, listeningCount: 4 });

    expect(screen.getByText('8 grammar, 7 reading, 6 vocab, 5 cloze, 4 listening')).toBeInTheDocument();
  });

  it('shows the writing workshop availability copy when exercises exist', () => {
    renderMenu({ writingCount: 3 });

    expect(screen.getByText('3 exercises available')).toBeInTheDocument();
  });

  it('shows the coming-soon copy when no writing prompts exist', () => {
    renderMenu({ writingCount: 0 });

    expect(screen.getByText('Coming soon')).toBeInTheDocument();
  });

  it('renders the daily quest panel when quests are available', () => {
    renderMenu();

    expect(screen.getByText('Daily Quests')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.getByText('Review 5 cards')).toBeInTheDocument();
    expect(screen.getByText('Learn 10 words')).toBeInTheDocument();
  });

  it('hides the daily quest panel when the quest list is empty', () => {
    renderMenu({ dailyQuests: [] });

    expect(screen.queryByText('Daily Quests')).toBeNull();
  });

  it('uses a bounded internal scroll container for long menus', () => {
    const { container } = renderMenu();

    expect(container.firstChild).toHaveClass('overflow-y-auto');
    expect(container.firstChild).toHaveClass('min-h-0');
  });

  it.each([
    ['Story Chapters', 'chapter-select'],
    ['Morning Meditation', 'review'],
    ['Challenge Arena', 'challenge'],
    ['Writing Workshop', 'writing'],
    ['Scholar Profile', 'profile'],
    ['Learning Stats', 'stats'],
    ['Settings', 'settings'],
  ])('navigates to %s on click', (label, screenName) => {
    const { onNavigate } = renderMenu();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(label, 'i') }));

    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.BUTTON_CLICK);
    expect(onNavigate).toHaveBeenCalledWith(screenName);
  });

  it('navigates to the first menu item after ArrowDown and Enter', () => {
    const { onNavigate } = renderMenu();

    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'Enter' });

    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.BUTTON_CLICK);
    expect(onNavigate).toHaveBeenCalledWith('chapter-select');
  });

  it('wraps to the last menu item on ArrowUp from the initial state', () => {
    const { onNavigate } = renderMenu();

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'Enter' });

    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.BUTTON_CLICK);
    expect(onNavigate).toHaveBeenCalledWith('settings');
  });
});
