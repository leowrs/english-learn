/**
 * FlashCard component tests.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { FlashCard } from '../../../src/components/common/FlashCard';
import { SFX_KEYS } from '../../../src/systems/audio/audioKeys';

const { mockPlaySfx, mockSpeak, mockIsSupported } = vi.hoisted(() => ({
  mockPlaySfx: vi.fn(),
  mockSpeak: vi.fn(),
  mockIsSupported: vi.fn(),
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
  },
}));

vi.mock('../../../src/systems/audio/speechService', () => ({
  speak: mockSpeak,
  isSupported: mockIsSupported,
}));

vi.mock('../../../src/systems/audio/audioManager', () => ({
  playSfx: mockPlaySfx,
}));

describe('FlashCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsSupported.mockReturnValue(true);
    mockSpeak.mockResolvedValue(undefined);
  });

  it('renders the front and reveals details after flip', () => {
    render(
      <FlashCard
        front="important"
        back="重要的"
        phonetic="/ɪmˈpɔːrtənt/"
        partOfSpeech="adj."
        examples={['It is an important decision.', 'This is an important lesson.']}
        onRate={() => {}}
      />,
    );

    expect(screen.getByText('important')).toBeInTheDocument();
    expect(screen.queryByText('/ɪmˈpɔːrtənt/')).toBeNull();
    expect(screen.queryByText('重要的')).toBeNull();
    expect(screen.getByText('Tap to reveal')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /important/i }));

    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.CARD_REVEAL);
    expect(screen.getByText('/ɪmˈpɔːrtənt/')).toBeInTheDocument();
    expect(screen.getByText('重要的')).toBeInTheDocument();
    expect(screen.getByText('adj.')).toBeInTheDocument();
    expect(screen.getByText('It is an important decision.')).toBeInTheDocument();
    expect(screen.getByText('This is an important lesson.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Again' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hard' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Good' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Easy' })).toBeInTheDocument();
  });

  it('pronounces the front word without flipping the card', async () => {
    let resolveSpeak: (() => void) | undefined;
    mockSpeak.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveSpeak = resolve;
        }),
    );

    render(
      <FlashCard
        front="important"
        back="重要的"
        onRate={() => {}}
      />,
    );

    const pronounceButton = screen.getByLabelText('Pronounce word');
    fireEvent.click(pronounceButton);

    expect(mockSpeak).toHaveBeenCalledWith('important', 'en-US', 0.9);
    expect(screen.getByText('Tap to reveal')).toBeInTheDocument();
    expect(pronounceButton).toHaveTextContent('🔊');

    resolveSpeak?.();

    await waitFor(() => {
      expect(pronounceButton).toHaveTextContent('🔈');
    });
  });

  it('recovers when speech synthesis fails', async () => {
    mockSpeak.mockRejectedValueOnce(new Error('speech failed'));

    render(
      <FlashCard
        front="important"
        back="重要的"
        onRate={() => {}}
      />,
    );

    const pronounceButton = screen.getByLabelText('Pronounce word');
    fireEvent.click(pronounceButton);

    expect(mockSpeak).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(pronounceButton).toHaveTextContent('🔈');
    });
  });

  it('calls onRate when a rating button is clicked', () => {
    const onRate = vi.fn();

    render(
      <FlashCard
        front="important"
        back="重要的"
        onRate={onRate}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /important/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));

    expect(onRate).toHaveBeenCalledWith(3);
  });

  it('ignores repeated rating clicks for the same card', () => {
    const onRate = vi.fn();

    render(<FlashCard front="important" back="重要的" onRate={onRate} />);

    fireEvent.click(screen.getByRole('button', { name: /important/i }));
    const goodButton = screen.getByRole('button', { name: 'Good' });
    fireEvent.click(goodButton);
    fireEvent.click(goodButton);

    expect(onRate).toHaveBeenCalledTimes(1);
    expect(goodButton).toBeDisabled();
  });
});
