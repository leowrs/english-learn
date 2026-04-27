/**
 * Tests for StatsScreen rendering.
 */

import { describe, it, expect } from 'vitest';
import { beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatsScreen } from '@/screens/StatsScreen';
import { usePlayerStore } from '@/stores/playerStore';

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

describe('StatsScreen', () => {
  it('renders the title', () => {
    render(<StatsScreen />);
    expect(screen.getByText('Learning Statistics')).toBeTruthy();
  });

  it('shows empty state when no history', () => {
    render(<StatsScreen />);
    expect(screen.getByText('No Data Yet')).toBeTruthy();
  });

  it('renders Back button when onBack is provided', () => {
    const onBack = () => {};
    render(<StatsScreen onBack={onBack} />);
    expect(screen.getByText('Back')).toBeTruthy();
  });

  it('renders summary cards', () => {
    render(<StatsScreen />);
    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('This Week')).toBeTruthy();
    expect(screen.getByText('Total')).toBeTruthy();
  });

  it('renders overall accuracy section', () => {
    render(<StatsScreen />);
    expect(screen.getByText('Overall Accuracy')).toBeTruthy();
  });

  it('includes listening records in accuracy by type', () => {
    usePlayerStore.setState({
      learningHistory: [
        {
          date: new Date().toISOString().split('T')[0]!,
          type: 'listening',
          correct: true,
          tags: ['daily'],
          difficulty: 2,
          score: 10,
        },
      ],
    });

    render(<StatsScreen />);

    expect(screen.getByText('Listening')).toBeTruthy();
    expect(screen.getByText('(1)')).toBeTruthy();
  });
});
