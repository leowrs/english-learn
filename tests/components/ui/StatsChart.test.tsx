/**
 * Tests for StatsChart UI components.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BarChart, AccuracyBar, ActivityCalendar } from '../../../src/components/ui/StatsChart';

describe('BarChart', () => {
  it('renders SVG with correct number of bars', () => {
    const data = [
      { label: 'Mon', value: 5 },
      { label: 'Tue', value: 3 },
      { label: 'Wed', value: 8 },
    ];
    const { container } = render(<BarChart data={data} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    // Each bar has a rect + text (label) + text (value) if value > 0
    const rects = container.querySelectorAll('rect');
    expect(rects.length).toBe(3);
  });

  it('renders empty chart with no data', () => {
    const { container } = render(<BarChart data={[]} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    const rects = container.querySelectorAll('rect');
    expect(rects.length).toBe(0);
  });

  it('respects custom dimensions', () => {
    const data = [{ label: 'A', value: 10 }];
    const { container } = render(<BarChart data={data} width={500} height={300} />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('width')).toBe('500');
    expect(svg?.getAttribute('height')).toBe('300');
  });
});

describe('AccuracyBar', () => {
  it('renders label and percentage', () => {
    render(<AccuracyBar label="Grammar" accuracy={0.85} total={20} />);
    expect(screen.getByText('Grammar')).toBeTruthy();
    expect(screen.getByText('85%')).toBeTruthy();
    expect(screen.getByText('(20)')).toBeTruthy();
  });

  it('renders 0% for zero accuracy', () => {
    render(<AccuracyBar label="Cloze" accuracy={0} total={5} />);
    expect(screen.getByText('0%')).toBeTruthy();
  });

  it('renders 100% for full accuracy', () => {
    render(<AccuracyBar label="Reading" accuracy={1} total={10} />);
    expect(screen.getByText('100%')).toBeTruthy();
  });
});

describe('ActivityCalendar', () => {
  it('renders SVG heatmap', () => {
    const activityMap = new Map<string, number>();
    activityMap.set('2026-04-15', 5);
    activityMap.set('2026-04-16', 3);
    const { container } = render(<ActivityCalendar activityMap={activityMap} weeks={4} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    const rects = container.querySelectorAll('rect');
    // Should have cells for ~28 days
    expect(rects.length).toBeGreaterThan(20);
  });

  it('renders empty calendar with no data', () => {
    const activityMap = new Map<string, number>();
    const { container } = render(<ActivityCalendar activityMap={activityMap} weeks={2} />);
    const rects = container.querySelectorAll('rect');
    expect(rects.length).toBeGreaterThan(10);
  });
});
