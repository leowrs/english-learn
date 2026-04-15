import { motion } from 'framer-motion';
import type { DailyQuest } from '../../types/game';

export interface DailyQuestListProps {
  readonly quests: readonly DailyQuest[];
  readonly onQuestClick?: (quest: DailyQuest) => void;
}

const TYPE_LABELS: Record<DailyQuest['type'], string> = {
  review: 'Review',
  grammar: 'Grammar',
  reading: 'Reading',
  vocabulary: 'Vocabulary',
  story: 'Story',
};

export function DailyQuestList({ quests, onQuestClick }: DailyQuestListProps) {
  const completedCount = quests.filter((q) => q.completed).length;

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-3">
        <h3
          className="text-sm font-semibold uppercase tracking-wider"
          style={{ color: 'var(--color-academy-muted)' }}
        >
          Daily Quests
        </h3>
        <span className="text-sm" style={{ color: 'var(--color-academy-primary)' }}>
          {completedCount}/{quests.length}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {quests.map((quest, index) => (
          <motion.div
            key={quest.id}
            className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer"
            style={{
              backgroundColor: quest.completed ? 'rgba(39,174,96,0.1)' : 'rgba(226,179,64,0.05)',
              border: quest.completed ? '1px solid rgba(39,174,96,0.3)' : '1px solid rgba(226,179,64,0.1)',
            }}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => onQuestClick?.(quest)}
            whileHover={{ scale: 1.01 }}
          >
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0"
              style={{
                backgroundColor: quest.completed ? '#27ae60' : 'rgba(226,179,64,0.2)',
                color: quest.completed ? '#fff' : 'var(--color-academy-muted)',
              }}
            >
              {quest.completed ? '\u2713' : ''}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-medium px-1.5 py-0.5 rounded"
                  style={{ backgroundColor: 'rgba(226,179,64,0.15)', color: 'var(--color-academy-primary)' }}
                >
                  {TYPE_LABELS[quest.type]}
                </span>
                <span
                  className="text-sm truncate"
                  style={{
                    color: quest.completed ? 'var(--color-academy-muted)' : 'var(--color-academy-text)',
                    textDecoration: quest.completed ? 'line-through' : 'none',
                  }}
                >
                  {quest.description}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(226,179,64,0.1)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${quest.target > 0 ? Math.min((quest.progress / quest.target) * 100, 100) : 0}%`,
                      backgroundColor: quest.completed ? '#27ae60' : '#e2b340',
                    }}
                  />
                </div>
                <span className="text-xs flex-shrink-0" style={{ color: 'var(--color-academy-muted)' }}>
                  {quest.progress}/{quest.target}
                </span>
              </div>
            </div>
            <span className="text-xs font-medium flex-shrink-0" style={{ color: 'var(--color-academy-primary)' }}>
              +{quest.xpReward} XP
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
