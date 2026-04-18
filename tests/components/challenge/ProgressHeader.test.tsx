/**
 * ProgressHeader component tests.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProgressHeader } from '../../../src/components/challenge/ProgressHeader';

describe('ProgressHeader', () => {
  it('renders title', () => {
    render(<ProgressHeader title="Grammar Quiz" total={5} currentIndex={0} />);
    expect(screen.getByText('Grammar Quiz')).toBeTruthy();
  });

  it('renders counter with 1-based display', () => {
    render(<ProgressHeader title="Test" total={10} currentIndex={3} />);
    expect(screen.getByText('4/10')).toBeTruthy();
  });

  it('renders correct number of progress dots', () => {
    const { container } = render(
      <ProgressHeader title="Test" total={5} currentIndex={2} />,
    );
    const dots = container.querySelectorAll('.h-1.flex-1.rounded-full');
    expect(dots.length).toBe(5);
  });

  it('shows first index as 1/total', () => {
    render(<ProgressHeader title="Quiz" total={3} currentIndex={0} />);
    expect(screen.getByText('1/3')).toBeTruthy();
  });

  it('shows last index correctly', () => {
    render(<ProgressHeader title="Quiz" total={5} currentIndex={4} />);
    expect(screen.getByText('5/5')).toBeTruthy();
  });
});
