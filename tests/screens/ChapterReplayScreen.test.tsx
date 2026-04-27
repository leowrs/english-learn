import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChapterReplayScreen } from '../../src/screens/ChapterReplayScreen';
import type { ChapterData } from '../../src/types/story';

const { mockSpeak } = vi.hoisted(() => ({
  mockSpeak: vi.fn(),
}));

vi.mock('../../src/systems/audio/speechService', () => ({
  speak: mockSpeak,
  isSupported: () => true,
}));

const chapter: ChapterData = {
  id: 'chapter-01',
  number: 1,
  title: 'The First Word',
  titleZh: '入学试炼',
  requiredSkills: {},
  characters: [],
  nodes: [
    { id: 'n1', text: 'The gate opens.' },
    { id: 'n2', text: 'A mentor waits.' },
  ],
};

describe('ChapterReplayScreen', () => {
  it('plays individual story lines with speech synthesis', () => {
    mockSpeak.mockResolvedValue(undefined);

    render(<ChapterReplayScreen chapter={chapter} onBack={vi.fn()} />);

    expect(screen.getByText('Chapter Replay')).toBeInTheDocument();
    expect(screen.getByText('The gate opens.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Play line 1' }));

    expect(mockSpeak).toHaveBeenCalledWith('The gate opens.', 'en-US', 0.9);
  });
});
