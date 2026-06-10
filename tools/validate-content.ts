/**
 * Content validation CLI tool.
 * Validates all JSON content files against Zod schemas and checks cross-references.
 *
 * Usage: npm run validate
 */

import { readFileSync, readdirSync, existsSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { isCliEntrypoint } from './cli-entrypoint.mjs';

export { isCliEntrypoint } from './cli-entrypoint.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const contentDir = resolve(__dirname, '../content');
const publicDir = resolve(__dirname, '../public');

export interface ValidationError {
  readonly file: string;
  readonly message: string;
}

export interface ContentValidationResult {
  readonly exitCode: 0 | 1;
  readonly errors: readonly ValidationError[];
  readonly warnings: readonly string[];
}

interface ContentValidationOptions {
  readonly log?: (message: string) => void;
}

interface ValidationContext {
  readonly errors: ValidationError[];
  readonly warnings: string[];
  readonly log: (message: string) => void;
}

function addError(context: ValidationContext, file: string, message: string): void {
  context.errors.push({ file, message });
}

function readJson(context: ValidationContext, filePath: string): unknown {
  try {
    const raw = readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    addError(context, filePath, `Failed to parse JSON: ${message}`);
    return null;
  }
}

function resolvePublicAssetPath(assetPath: string): string {
  return resolve(
    publicDir,
    assetPath
      .replace(/^\.\//, '')
      .replace(/^\/+/, ''),
  );
}

// --- Schemas (inline for CLI independence) ---

const vocabularyEntrySchema = z.object({
  id: z.string().min(1),
  word: z.string().min(1),
  phonetic: z.string(),
  partOfSpeech: z.string(),
  definitionEn: z.string().optional(),
  definitionZh: z.string().min(1),
  examples: z.array(z.string()),
  collocations: z.array(z.string()).optional(),
  difficulty: z.number().int().min(1).max(5),
  tags: z.array(z.string()),
  source: z.string().optional(),
  sourceUrl: z.string().optional(),
  chapterIds: z.array(z.string()).optional(),
});

const grammarQuestionSchema = z.object({
  id: z.string().min(1),
  category: z.string(),
  stem: z.string().min(1),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationEn: z.string(),
  explanationZh: z.string(),
  difficulty: z.number().int().min(1).max(5),
  relatedRule: z.string(),
  source: z.string().optional(),
  tags: z.array(z.string()),
});

const readingPassageSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  content: z.string().min(1),
  difficulty: z.number().int().min(1).max(5),
  genre: z.string(),
  wordCount: z.number().int().min(1),
  source: z.string().optional(),
  sourceUrl: z.string().optional(),
});

const readingQuestionSchema = z.object({
  id: z.string().min(1),
  passageId: z.string().min(1),
  stem: z.string().min(1),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationEn: z.string(),
  explanationZh: z.string(),
  questionType: z.string(),
});

const dialogueNodeSchema = z.object({
  id: z.string().min(1),
  characterId: z.string().optional(),
  text: z.string().min(1),
  expression: z.string().optional(),
  background: z.string().optional(),
  nextNodeId: z.string().nullable().optional(),
  choices: z.array(z.object({
    text: z.string().min(1),
    nextNodeId: z.string().min(1),
    requiredSkill: z.string().optional(),
    requiredLevel: z.number().optional(),
    isHidden: z.boolean().optional(),
  })).optional(),
  triggerChallenge: z.object({
    type: z.string(),
    challengeId: z.string().optional(),
    difficulty: z.number().int().min(1).max(5).optional(),
  }).optional(),
  skillGate: z.object({
    skill: z.string(),
    minLevel: z.number(),
    failNodeId: z.string(),
  }).optional(),
});

const chapterSchema = z.object({
  id: z.string().min(1),
  number: z.number().int().min(1),
  title: z.string().min(1),
  titleZh: z.string().min(1),
  requiredSkills: z.record(z.string(), z.number()).default({}),
  characters: z.array(z.string()),
  nodes: z.array(dialogueNodeSchema),
});

const characterSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  nameZh: z.string().min(1),
  role: z.string(),
  description: z.string(),
  portraits: z.record(z.string(), z.string()),
});

const clozeBlankSchema = z.object({
  index: z.number().int().min(0),
  answer: z.string().min(1),
  distractors: z.array(z.string()).length(3),
});

const clozeQuestionSchema = z.object({
  id: z.string().min(1),
  sentence: z.string().min(10),
  blanks: z.array(clozeBlankSchema).min(1),
  explanation: z.string().min(5),
  difficulty: z.number().int().min(1).max(5),
  tags: z.array(z.string()).default([]),
});

const writingPromptSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['rewrite', 'compose']),
  prompt: z.string().min(10),
  referenceAnswer: z.string().min(5),
  keywords: z.array(z.string()).min(1),
  hints: z.array(z.string()).default([]),
  difficulty: z.number().int().min(1).max(5),
  tags: z.array(z.string()).default([]),
});

// --- Validation functions ---

function validateVocabulary(context: ValidationContext): void {
  const vocabDir = join(contentDir, 'vocabulary');
  if (!existsSync(vocabDir)) {
    context.warnings.push('vocabulary/ directory not found');
    return;
  }

  const files = readdirSync(vocabDir).filter((f) => f.endsWith('.json') && f !== 'schema.json');
  const allIds = new Set<string>();

  for (const file of files) {
    const filePath = join(vocabDir, file);
    const data = readJson(context, filePath);
    if (!data) continue;

    const items = (data as { words?: unknown[] }).words ?? (Array.isArray(data) ? data : []);
    if (!Array.isArray(items)) {
      addError(context, filePath, 'Expected array of vocabulary entries or { words: [...] }');
      continue;
    }

    for (let i = 0; i < items.length; i++) {
      const result = vocabularyEntrySchema.safeParse(items[i]);
      if (!result.success) {
        addError(context, filePath, `Entry ${i}: ${result.error.issues.map((e) => e.message).join(', ')}`);
      } else {
        if (allIds.has(result.data.id)) {
          addError(context, filePath, `Duplicate vocabulary ID: ${result.data.id}`);
        }
        allIds.add(result.data.id);
      }
    }
  }

  context.log(`  Vocabulary: ${allIds.size} entries validated across ${files.length} files`);
}

function validateGrammar(context: ValidationContext): void {
  const grammarDir = join(contentDir, 'grammar');
  if (!existsSync(grammarDir)) {
    context.warnings.push('grammar/ directory not found');
    return;
  }

  const files = readdirSync(grammarDir).filter((f) => f.endsWith('.json') && f !== 'schema.json');
  const allIds = new Set<string>();

  for (const file of files) {
    const filePath = join(grammarDir, file);
    const data = readJson(context, filePath);
    if (!data) continue;

    const items = (data as { questions?: unknown[] }).questions ?? (Array.isArray(data) ? data : []);
    if (!Array.isArray(items)) {
      addError(context, filePath, 'Expected array of grammar questions');
      continue;
    }

    for (let i = 0; i < items.length; i++) {
      const result = grammarQuestionSchema.safeParse(items[i]);
      if (!result.success) {
        addError(context, filePath, `Question ${i}: ${result.error.issues.map((e) => e.message).join(', ')}`);
      } else {
        if (allIds.has(result.data.id)) addError(context, filePath, `Duplicate grammar ID: ${result.data.id}`);
        allIds.add(result.data.id);
      }
    }
  }

  context.log(`  Grammar: ${allIds.size} questions validated across ${files.length} files`);
}

function validateReading(context: ValidationContext): string[] {
  const passageIds: string[] = [];
  const readingDir = join(contentDir, 'reading');

  // Validate all passage files
  const passageFiles = readdirSync(readingDir).filter((f) => f.startsWith('passages') && f.endsWith('.json'));
  for (const file of passageFiles) {
    const filePath = join(readingDir, file);
    const data = readJson(context, filePath);
    if (data) {
      const items = (data as { passages?: unknown[] }).passages ?? (Array.isArray(data) ? data : []);
      if (Array.isArray(items)) {
        for (let i = 0; i < items.length; i++) {
          const result = readingPassageSchema.safeParse(items[i]);
          if (!result.success) {
            addError(context, filePath, `Passage ${i}: ${result.error.issues.map((e) => e.message).join(', ')}`);
          } else {
            passageIds.push(result.data.id);
          }
        }
      }
    }
  }

  // Validate all question files
  const questionFiles = readdirSync(readingDir).filter((f) => f.startsWith('questions') && f.endsWith('.json'));
  for (const qFile of questionFiles) {
    const questionsPath = join(readingDir, qFile);
    const data = readJson(context, questionsPath);
    if (data) {
      const items = (data as { questions?: unknown[] }).questions ?? (Array.isArray(data) ? data : []);
      if (Array.isArray(items)) {
        for (let i = 0; i < items.length; i++) {
          const result = readingQuestionSchema.safeParse(items[i]);
          if (!result.success) {
            addError(context, questionsPath, `Question ${i}: ${result.error.issues.map((e) => e.message).join(', ')}`);
          } else if (!passageIds.includes(result.data.passageId)) {
            addError(context, questionsPath, `Question ${i}: references unknown passageId "${result.data.passageId}"`);
          }
        }
      }
    }
  }

  context.log(`  Reading: ${passageIds.length} passages validated`);
  return passageIds;
}

function validateStory(context: ValidationContext): void {
  const charactersPath = join(contentDir, 'story', 'characters.json');
  const characterIds = new Set<string>();
  const storyBackgroundKeys = new Set<string>();

  if (existsSync(charactersPath)) {
    const data = readJson(context, charactersPath);
    if (data) {
      const chars = (data as { characters?: unknown[] }).characters ?? [];
      if (Array.isArray(chars)) {
        for (let i = 0; i < chars.length; i++) {
          const result = characterSchema.safeParse(chars[i]);
          if (!result.success) {
            addError(context, charactersPath, `Character ${i}: ${result.error.issues.map((e) => e.message).join(', ')}`);
          } else {
            characterIds.add(result.data.id);

            for (const [expression, assetPath] of Object.entries(result.data.portraits)) {
              if (assetPath.length === 0) {
                continue;
              }

              if (
                /^(?:[a-z]+:)?\/\//i.test(assetPath)
                || assetPath.startsWith('data:')
                || assetPath.startsWith('blob:')
              ) {
                continue;
              }

              if (!existsSync(resolvePublicAssetPath(assetPath))) {
                addError(
                  context,
                  charactersPath,
                  `Character "${result.data.id}" portrait "${expression}" references missing asset "${assetPath}"`,
                );
              }
            }
          }
        }
      }
    }
  }

  // Validate chapters
  const storyDir = join(contentDir, 'story');
  const chapterFiles = readdirSync(storyDir).filter((f) => f.startsWith('chapter-') && f.endsWith('.json'));

  for (const file of chapterFiles) {
    const filePath = join(storyDir, file);
    const data = readJson(context, filePath);
    if (!data) continue;

    const chapters = (data as { chapters?: unknown[] }).chapters ?? [data];
    if (!Array.isArray(chapters)) continue;

    for (const chapter of chapters) {
      const result = chapterSchema.safeParse(chapter);
      if (!result.success) {
        addError(context, filePath, `Chapter: ${result.error.issues.map((e) => e.message).join(', ')}`);
        continue;
      }

      const ch = result.data;
      const nodeIds = new Set(ch.nodes.map((n) => n.id));

      // Check character references
      for (const charId of ch.characters) {
        if (!characterIds.has(charId)) {
          addError(context, filePath, `Chapter "${ch.id}" references unknown character "${charId}"`);
        }
      }

      // Check node cross-references
      for (const node of ch.nodes) {
        if (node.background) {
          storyBackgroundKeys.add(node.background);
        }

        // Check characterId
        if (node.characterId && !characterIds.has(node.characterId)) {
          addError(context, filePath, `Node "${node.id}": references unknown character "${node.characterId}"`);
        }

        // Check nextNodeId
        if (node.nextNodeId && !nodeIds.has(node.nextNodeId)) {
          addError(context, filePath, `Node "${node.id}": nextNodeId "${node.nextNodeId}" is unreachable`);
        }

        // Check choices
        if (node.choices) {
          for (const choice of node.choices) {
            if (!nodeIds.has(choice.nextNodeId)) {
              addError(context, filePath, `Node "${node.id}" choice -> "${choice.nextNodeId}" is unreachable`);
            }
          }
        }

        // Check skillGate failNodeId
        if (node.skillGate && !nodeIds.has(node.skillGate.failNodeId)) {
          addError(context, filePath, `Node "${node.id}" skillGate failNodeId "${node.skillGate.failNodeId}" unreachable`);
        }
      }

      context.log(`  Story "${ch.id}": ${ch.nodes.length} nodes, ${ch.characters.length} characters`);
    }
  }

  for (const backgroundKey of storyBackgroundKeys) {
    const backgroundAssetPath = join(publicDir, 'art', 'backgrounds', `${backgroundKey}.png`);
    if (!existsSync(backgroundAssetPath)) {
      context.warnings.push(`Story background "${backgroundKey}" has no generated PNG asset at public/art/backgrounds/${backgroundKey}.png`);
    }
  }

  context.log(`  Characters: ${characterIds.size} total`);
}

function validateCloze(context: ValidationContext): void {
  const clozeDir = join(contentDir, 'cloze');
  if (!existsSync(clozeDir)) {
    context.warnings.push('cloze/ directory not found');
    return;
  }

  const files = readdirSync(clozeDir).filter((f) => f.endsWith('.json') && f !== 'schema.json');
  const allIds = new Set<string>();

  for (const file of files) {
    const filePath = join(clozeDir, file);
    const data = readJson(context, filePath);
    if (!data) continue;

    const items = (data as { questions?: unknown[] }).questions ?? (Array.isArray(data) ? data : []);
    if (!Array.isArray(items)) {
      addError(context, filePath, 'Expected array of cloze questions or { questions: [...] }');
      continue;
    }

    for (let i = 0; i < items.length; i++) {
      const result = clozeQuestionSchema.safeParse(items[i]);
      if (!result.success) {
        addError(context, filePath, `Entry ${i}: ${result.error.issues.map((e) => e.message).join(', ')}`);
      } else {
        if (allIds.has(result.data.id)) {
          addError(context, filePath, `Duplicate cloze ID: ${result.data.id}`);
        }
        allIds.add(result.data.id);

        // Check that sentence contains {{blank}}
        if (!result.data.sentence.includes('{{blank}}')) {
          addError(context, filePath, `Cloze "${result.data.id}": sentence missing {{blank}} marker`);
        }
      }
    }
  }

  context.log(`  Cloze: ${allIds.size} questions validated across ${files.length} files`);
}

function validateWriting(context: ValidationContext): void {
  const writingDir = join(contentDir, 'writing');
  if (!existsSync(writingDir)) {
    context.warnings.push('writing/ directory not found');
    return;
  }

  const files = readdirSync(writingDir).filter((f) => f.endsWith('.json') && f !== 'schema.json');
  const allIds = new Set<string>();

  for (const file of files) {
    const filePath = join(writingDir, file);
    const data = readJson(context, filePath);
    if (!data) continue;

    const items = (data as { prompts?: unknown[] }).prompts ?? (Array.isArray(data) ? data : []);
    if (!Array.isArray(items)) {
      addError(context, filePath, 'Expected array of writing prompts or { prompts: [...] }');
      continue;
    }

    for (let i = 0; i < items.length; i++) {
      const result = writingPromptSchema.safeParse(items[i]);
      if (!result.success) {
        addError(context, filePath, `Entry ${i}: ${result.error.issues.map((e) => e.message).join(', ')}`);
      } else {
        if (allIds.has(result.data.id)) {
          addError(context, filePath, `Duplicate writing ID: ${result.data.id}`);
        }
        allIds.add(result.data.id);
      }
    }
  }

  context.log(`  Writing: ${allIds.size} prompts validated across ${files.length} files`);
}

function validateListening(context: ValidationContext): void {
  const listeningDir = join(contentDir, 'listening');
  if (!existsSync(listeningDir)) {
    context.warnings.push('listening/ directory not found');
    return;
  }

  const listeningQuestionSchema = z.object({
    id: z.string().min(1),
    sentence: z.string().min(5),
    translation: z.string().min(2),
    distractors: z.array(z.string()).length(3),
    difficulty: z.number().int().min(1).max(5),
    tags: z.array(z.string()).default([]),
  });

  const files = readdirSync(listeningDir).filter((f) => f.endsWith('.json') && f !== 'schema.json');
  const allIds = new Set<string>();

  for (const file of files) {
    const filePath = join(listeningDir, file);
    const data = readJson(context, filePath);
    if (!data) continue;

    const items = (data as { questions?: unknown[] }).questions ?? (Array.isArray(data) ? data : []);
    if (!Array.isArray(items)) {
      addError(context, filePath, 'Expected array of listening questions or { questions: [...] }');
      continue;
    }

    for (let i = 0; i < items.length; i++) {
      const result = listeningQuestionSchema.safeParse(items[i]);
      if (!result.success) {
        addError(context, filePath, `Entry ${i}: ${result.error.issues.map((e) => e.message).join(', ')}`);
      } else {
        if (allIds.has(result.data.id)) {
          addError(context, filePath, `Duplicate listening ID: ${result.data.id}`);
        }
        allIds.add(result.data.id);
      }
    }
  }

  context.log(`  Listening: ${allIds.size} questions validated across ${files.length} files`);
}

// --- Main ---

export function runContentValidation(options: ContentValidationOptions = {}): ContentValidationResult {
  const context: ValidationContext = {
    errors: [],
    warnings: [],
    log: options.log ?? console.log,
  };

  context.log('\n=== Content Validation ===\n');

  validateVocabulary(context);
  validateGrammar(context);
  validateReading(context);
  validateStory(context);
  validateCloze(context);
  validateWriting(context);
  validateListening(context);

  context.log('\n=== Results ===\n');

  if (context.warnings.length > 0) {
    context.log(`Warnings (${context.warnings.length}):`);
    for (const w of context.warnings) {
      context.log(`  [WARN] ${w}`);
    }
    context.log('');
  }

  if (context.errors.length > 0) {
    context.log(`Errors (${context.errors.length}):`);
    for (const e of context.errors) {
      context.log(`  [ERROR] ${e.file}`);
      context.log(`          ${e.message}`);
    }
    context.log('');
    return { exitCode: 1, errors: [...context.errors], warnings: [...context.warnings] };
  }

  context.log('All content validated successfully!\n');
  return { exitCode: 0, errors: [], warnings: [...context.warnings] };
}

if (isCliEntrypoint(import.meta.url, process.argv[1] ?? undefined)) {
  const result = runContentValidation();
  process.exit(result.exitCode);
}
