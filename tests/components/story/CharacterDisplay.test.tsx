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
    },
  };
});

vi.mock('../../../src/assets/portraits', () => ({
  getPortraitComponent: (characterId: string) => (
    characterId === 'shenhe'
      ? {
          component: ({ expression }: { readonly expression: string }) => (
            <div data-testid="registry-portrait">{expression}</div>
          ),
          expressions: ['default', 'serious'],
        }
      : undefined
  ),
}));

import { CharacterDisplay } from '../../../src/components/story/CharacterDisplay';

describe('CharacterDisplay', () => {
  const baseSlot = {
    characterId: 'shenhe',
    expression: 'serious',
    portraitUrl: '',
    defaultPortraitUrl: '',
    position: 'center' as const,
    isSpeaking: true,
  };

  it('prefers the exact generated portrait when one is available', () => {
    render(
      <CharacterDisplay
        characters={[
          {
            ...baseSlot,
            portraitUrl: './art/portraits/shenhe-serious.png',
          },
        ]}
      />,
    );

    expect(screen.getByAltText('shenhe')).toHaveAttribute(
      'src',
      '/art/portraits/shenhe-serious.png',
    );
  });

  it('falls back to the default generated portrait when the expression portrait fails', () => {
    render(
      <CharacterDisplay
        characters={[
          {
            ...baseSlot,
            portraitUrl: './art/portraits/shenhe-serious.png',
            defaultPortraitUrl: './art/portraits/shenhe-default.png',
          },
        ]}
      />,
    );

    const portrait = screen.getByAltText('shenhe');
    fireEvent.error(portrait);

    expect(screen.getByAltText('shenhe')).toHaveAttribute(
      'src',
      '/art/portraits/shenhe-default.png',
    );
  });

  it('falls back to the legacy portrait registry after image assets fail', () => {
    render(
      <CharacterDisplay
        characters={[
          {
            ...baseSlot,
            portraitUrl: './art/portraits/shenhe-serious.png',
            defaultPortraitUrl: './art/portraits/shenhe-default.png',
          },
        ]}
      />,
    );

    fireEvent.error(screen.getByAltText('shenhe'));
    fireEvent.error(screen.getByAltText('shenhe'));

    expect(screen.getByTestId('registry-portrait')).toHaveTextContent('serious');
  });
});
