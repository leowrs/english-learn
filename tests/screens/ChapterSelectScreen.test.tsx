import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChapterSelectScreen } from '../../src/screens/ChapterSelectScreen';
import type { ChapterData } from '../../src/types/story';
import type { SkillProfile } from '../../src/types/game';

vi.mock('framer-motion', () => ({
  motion: {
    h2: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, transition, whileHover, whileTap, ...rest } = props;
      return <h2 {...rest}>{children}</h2>;
    },
    p: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, transition, whileHover, whileTap, ...rest } = props;
      return <p {...rest}>{children}</p>;
    },
    button: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, transition, whileHover, whileTap, ...rest } = props;
      return <button {...rest}>{children}</button>;
    },
    div: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, transition, whileHover, whileTap, ...rest } = props;
      return <div {...rest}>{children}</div>;
    },
  },
}));

vi.mock('../../src/systems/audio/audioManager', () => ({
  playSfx: vi.fn(),
}));

const skills: SkillProfile = {
  hearing: { level: 1, xp: 0, maxXp: 100 },
  reading: { level: 1, xp: 0, maxXp: 100 },
  grammar: { level: 1, xp: 0, maxXp: 100 },
  lexicon: { level: 1, xp: 0, maxXp: 100 },
  expression: { level: 1, xp: 0, maxXp: 100 },
  synthesis: { level: 1, xp: 0, maxXp: 100 },
};

const chapter: ChapterData = {
  id: 'chapter-01',
  number: 1,
  title: 'The First Word',
  titleZh: '入学试炼',
  requiredSkills: {},
  characters: [],
  nodes: [{ id: 'n1', text: 'First line.' }],
};

describe('ChapterSelectScreen', () => {
  it('shows a listen entry for completed chapters', () => {
    const onReplayChapter = vi.fn();

    render(
      <ChapterSelectScreen
        chapters={[chapter]}
        completedChapters={['chapter-01']}
        skills={skills}
        onSelectChapter={vi.fn()}
        onReplayChapter={onReplayChapter}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Listen to Chapter 1' }));

    expect(onReplayChapter).toHaveBeenCalledWith(chapter);
  });
});
