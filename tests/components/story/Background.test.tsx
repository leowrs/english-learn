import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('framer-motion', async () => {
  const React = await import('react');

  return {
    AnimatePresence: ({ children }: { readonly children: unknown }) => <>{children}</>,
    motion: {
      div: React.forwardRef<HTMLDivElement, Record<string, unknown>>((props, ref) => (
        <div ref={ref} {...props} />
      )),
      img: React.forwardRef<HTMLImageElement, Record<string, unknown>>((props, ref) => (
        <img ref={ref} {...props} />
      )),
    },
  };
});

vi.mock('../../../src/assets/backgrounds', () => ({
  getBackgroundAssetUrl: (key: string) => (
    key === 'library' || key === 'forbidden-archive'
      ? `/art/backgrounds/${key}.png`
      : undefined
  ),
  getBackgroundComponent: (key: string) => (
    ['library', 'forbidden-archive'].includes(key)
      ? () => <div data-testid="registry-background">registry background</div>
      : undefined
  ),
}));

import { Background } from '../../../src/components/story/Background';

describe('Background', () => {
  it('renders generated background art when an asset mapping exists', () => {
    render(<Background imageUrl="library" />);

    const image = screen.getByTestId('story-background-image');
    expect(image).toHaveAttribute('src', '/art/backgrounds/library.png');
  });

  it('falls back to the registered background when generated art fails to load', () => {
    render(<Background imageUrl="library" />);

    fireEvent.error(screen.getByTestId('story-background-image'));

    expect(screen.getByTestId('registry-background')).toBeInTheDocument();
  });

  it('falls back for late-story generated backgrounds when generated art fails to load', () => {
    render(<Background imageUrl="forbidden-archive" />);

    fireEvent.error(screen.getByTestId('story-background-image'));

    expect(screen.getByTestId('registry-background')).toBeInTheDocument();
  });

  it('renders a resolved raw image URL when no registry entry exists', () => {
    render(<Background imageUrl="./art/backgrounds/custom-scene.png" />);

    expect(screen.getByTestId('story-background-image')).toHaveAttribute(
      'src',
      '/art/backgrounds/custom-scene.png',
    );
  });
});
