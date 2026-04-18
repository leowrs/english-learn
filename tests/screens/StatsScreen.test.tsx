/**
 * Tests for StatsScreen rendering.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatsScreen } from '@/screens/StatsScreen';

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
});
