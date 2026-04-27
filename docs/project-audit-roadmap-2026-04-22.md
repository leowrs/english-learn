# english_learn 项目审计与下一步路线图

更新日期：2026-04-25

说明：本文件作为当前项目规划清单。每完成一项，直接把对应复选框改为 `[x]`。

## 今日结论

- 当前主流程健康度较高：`npm run check:all` 通过，包含 `typecheck + vitest + validate + playwright`。
- Web 构建和桌面打包链可用：`npm run electron:verify` 通过，安装包、便携版和 `win-unpacked` 产物均已生成。
- 本轮游戏系统缺口已补齐：daily quest 会从学习动作推进并一次性发奖；玩家等级统一走共享 XP 曲线；Stats 已纳入 listening；章节完成会捕获目标词到 SRS 并展示 recap；已完成章节可进入轻量 replay/listen mode。
- 故事模式已不再只有“资源存在就显示、资源坏了就炸”的脆弱路径。
  - 角色立绘现在按“表达式图 -> 默认图 -> SVG 立绘 -> 占位符”顺序回退。
  - 背景图在生成 PNG 失效时会自动回退到注册的 SVG 背景，而不是直接留下空白场景。
- 故事内容回退链已真正接通：`useStoryContent` 在 `characters.json` 或全部章节文件失效时，会带着错误提示回退到内置角色和首章内容，而不是把故事模式直接降成空数据。
- 故事美术资源进入了自动校验范围：`tools/validate-content.ts` 现在会检查角色立绘引用文件是否真实存在；缺失背景 PNG 会给出显式 warning。
- E2E 启动链已做稳定化：Playwright 改为 `127.0.0.1 + --strictPort + 60s timeout`，避免本机负载波动时偶发卡死在 webServer 等待阶段。
- 新增任务闭环、XP 曲线、章节词汇映射、章节 recap 和 replay/listen 测试后，当前自动化规模来到 78 个 Vitest 文件 / 911 个测试，Playwright 31 个场景。
- 主入口包体仍保持在安全线以下：最新 build 主入口 JS chunk 为 `209.04 kB`。
- 竞品调研已记录到 `docs/competitive-language-learning-games-2026-04-24.md`，story-to-SRS 已从 challenge capture 扩展到章节完成捕获；下一轮产品优先级建议继续推进 adaptive story-language reveal 和 replay 跟读/自评增强。

## 本次核验结果

- `npm run check:all`
  - 78 个 Vitest 文件，911 个测试通过。
  - 内容校验通过：vocabulary 4000 / grammar 200 / reading 20 / cloze 120 / writing 60 / listening 80。
  - 31 个 Playwright E2E 通过。
- `npm run electron:verify`
  - 通过。
  - `electron:build` 与 `electron:smoke` 均通过。
  - 安装包、便携版和 `win-unpacked` 已在 `release/` 下重新生成。
- `npm run build`
  - 通过。
  - 主入口 JS chunk 为 `209.04 kB`。
- `npm run test:coverage`
  - 78 个 Vitest 文件，911 个测试通过。
  - 当前 coverage summary：Statements 67.13% / Branches 53.42% / Functions 70.31% / Lines 67.25%。

## 已确认问题

### P0

- [x] 发布链元数据写入不稳定
  - 已修复：关闭 `electron-builder` 内置 `signAndEditExecutable`，改为在 `afterPack` 阶段用本地 `rcedit` 直接写入主 `exe` 的版本信息和图标。
  - 复验：`npm run electron:verify` 全程无 `Fatal error`，且主 `exe` 的 `FileDescription` / `ProductName` / `FileVersion` 等元数据可被系统读取。
  - 关注文件：`electron-builder.yml`、`tools/after-pack-win-metadata.mjs`

- [x] 覆盖率入口失效
  - 已修复：执行 `npm ci` 后，`@vitest/coverage-v8` 已正确安装，`npm run test:coverage` 可直接运行。
  - 决策：覆盖率暂不并入 `check:all`，保留为独立质量命令，避免把常规本地 gate 再拉长一轮。
  - 关注文件：`package.json`、`package-lock.json`、`vite.config.ts`

### P1

- [x] 内容加载对缺文件/抓取失败的报错过于宽松
  - 已修复：`useContent` 各 loader 和 `useStoryContent` 现在都会把 fetch / parse / validation 失败记录到文件级 `validationErrors`，并生成可见的汇总错误。
  - 复验：已补 `useVocabulary`、`useStoryContent` 和 missing listening 文件测试，缺失文件会明确暴露文件名。
  - 关注文件：`src/hooks/useContent.ts`

- [x] Zustand 持久化仓库缺少版本和迁移策略
  - 已修复：`playerStore`、`storyStore`、`settingsStore`、`questStore`、`achievementStore`、`srsStore` 已统一接入 versioned storage、`version` / `migrate` 和归一化 merge。
  - 复验：新增 `tests/stores/persistMigration.test.ts`，验证无版号旧存档会被迁移并回写 `version: 1`。
  - 关注文件：`src/stores/*.ts`、`src/stores/persistUtils.ts`、`tests/stores/persistMigration.test.ts`

- [x] 故事模式只有隐式续玩，没有显式存档/读档入口，且分支状态恢复不完整
  - 已修复：`StoryScreen` 新增 `Save & Exit`；`ChapterSelectScreen` 在存在活动进度时显示 `Continue Story`；`storyStore` 现在同步完整 `StoryState`，包含 `visitedNodes` 和 `choicesMade`。
  - 复验：新增 `tests/App.storyNavigation.test.tsx` 与 `e2e/story-playthrough.spec.ts` 场景，覆盖 Save & Exit、Continue Story 和分支状态恢复。
  - 关注文件：`src/screens/StoryScreen.tsx`、`src/screens/ChapterSelectScreen.tsx`、`src/stores/storyStore.ts`、`tests/App.storyNavigation.test.tsx`、`e2e/story-playthrough.spec.ts`

- [x] 故事模式无法进入设置且返回后会丢失当前流程
  - 已修复：`App.tsx` 现在为设置页维护返回目标；从 story 打开设置后，返回会恢复到 story，而不是跳回主菜单。
  - 复验：新增 `tests/App.storyNavigation.test.tsx` 和 Playwright 场景，覆盖 story -> settings -> story。
  - 关注文件：`src/App.tsx`、`src/screens/StoryScreen.tsx`、`tests/App.storyNavigation.test.tsx`、`e2e/story-playthrough.spec.ts`

- [x] 打包态与内容加载的关键回归覆盖曾不完整
  - 已修复：补上 `ListeningQuiz` 同 id 刷新测试、`speechService` `voiceschanged` 分支测试、`useContent` 的 missing listening 文件测试，并把 Windows `desktop-smoke` job 接入 CI 执行 `npm run electron:verify`。
  - 复验：本地 `npm run check:all` 与 `npm run electron:verify` 通过；CI 配置现已包含桌面 smoke 验证。
  - 关注文件：`tests/components/mini-games/listening/ListeningQuiz.test.tsx`、`tests/systems/audio/speechService.test.ts`、`tests/hooks/useContent.test.tsx`、`.github/workflows/ci.yml`

- [x] 故事视觉资源接入缺少运行时回退
  - 已修复：`CharacterDisplay` 现在支持“表达式 PNG -> 默认 PNG -> SVG -> 占位符”回退；`Background` 在生成 PNG 失效时会自动退回注册背景。
  - 复验：新增 `tests/components/story/CharacterDisplay.test.tsx` 与 `tests/components/story/Background.test.tsx`，覆盖图像失效后的降级路径。
  - 关注文件：`src/components/story/CharacterDisplay.tsx`、`src/components/story/Background.tsx`

- [x] 故事内置 fallback 内容此前没有接入实际 loader
  - 已修复：`useStoryContent` 现在在角色文件缺失时回退到内置角色，在所有章节都失效时回退到内置首章，并保留错误摘要。
  - 复验：新增 `tests/hooks/useContent.test.tsx` 用例，覆盖 missing `story/characters.json` 和全部章节缺失时的回退。
  - 关注文件：`src/hooks/useContent.ts`、`src/data/fallbackContent.ts`

- [x] Playwright webServer 启动链对本机波动过于敏感
  - 已修复：统一使用 `127.0.0.1`、`--strictPort` 和 `60_000ms` timeout，减少 dev server 偶发等待超时。
  - 复验：本轮重新执行 `npm run e2e` 与 `npm run check:all` 均通过。
  - 关注文件：`playwright.config.ts`

### P2

- [x] 故事模式曾缺少多槽位管理和存档预览
  - 已修复：`storyStore` 新增 3 个手动存档槽；`StoryScreen` 可手动写入 slot；`ChapterSelectScreen` 现可展示章节、节点、时间戳预览并支持读档/删档。
  - 复验：新增 `storyStore`、`StoryScreen`、`App.storyNavigation` 单测以及 Playwright 手动存档读档场景。
  - 关注文件：`src/stores/storyStore.ts`、`src/screens/StoryScreen.tsx`、`src/screens/ChapterSelectScreen.tsx`

- [x] 首屏包体曾偏大，顶层仍是全量同步加载
  - 已修复：`App.tsx` 改为 screen 级 `lazy + Suspense` 懒加载拆包。
  - 复验：`npm run build` 的主入口 JS chunk 已从 `619.57 kB` 降到 `209.96 kB`。
  - 关注文件：`src/App.tsx`

- [x] 顶层路由装配复杂度曾持续堆积
  - 已修复：`App.tsx` 已把 screen 装配从全量同步依赖改为按需加载边界，主入口职责明显收缩；后续进一步组件化 `StoryScreen` / `ChallengeScreen` 已降级为优化项而非当前缺陷。
  - 关注文件：`src/App.tsx`、`src/screens/StoryScreen.tsx`、`src/screens/ChallengeScreen.tsx`

- [x] 项目文档与真实状态已经漂移
  - 已修复：`CLAUDE.md` 已同步为当前实测测试数量、故事视觉回退行为和桌面验证链状态。
  - 关注文件：`CLAUDE.md`

- [x] 故事美术资源引用此前不在自动校验范围内
  - 已修复：内容校验脚本现在会验证 `characters.json` 中的本地立绘路径；背景 PNG 缺失也会在校验阶段给出显式 warning。
  - 复验：`npm run validate` 通过，故事美术引用已随内容校验链执行。
  - 关注文件：`tools/validate-content.ts`

- [x] 后半段故事场景仍复用通用背景，沉浸感不足
  - 已修复：章节 3、6、8 现在使用 `forbidden-archive`、`subjunctive-gate`、`final-word-chamber` 等生成背景，角色表情映射也扩展到更多 PNG 立绘。
  - 复验：`tests/content/storyAssets.test.ts` 覆盖所有剧情背景和渲染表情的真实文件存在性。
  - 关注文件：`content/story/chapter-03.json`、`content/story/chapter-06.json`、`content/story/chapter-08.json`、`content/story/characters.json`、`src/assets/backgrounds/index.ts`

- [x] 生成美术资源缺少尺寸预算守卫
  - 已修复：`tests/content/storyAssets.test.ts` 新增每张背景、每张立绘、`public/art` 总量预算和 PNG chunk/CRC 结构校验，避免后续美术扩张或损坏图片拖垮桌面包体。
  - 复验：focused `npx vitest run tests/content/storyAssets.test.ts --reporter=verbose` 通过。
  - 关注文件：`tests/content/storyAssets.test.ts`

- [x] 剧情里出现过的词汇没有进入 SRS 复习闭环
  - 已修复：`StoryScreen` 在 inline vocabulary challenge 启动时，会将本次实际展示的词汇通过 `srsStore.captureVocabulary()` 加入 SRS，并保留章节、challenge、来源标签和例句上下文。
  - 已扩展：`content/vocabulary` 现在包含按故事文本匹配生成的 `chapterIds`；章节完成时会捕获映射词汇进入 SRS，并在返回菜单前显示 target-word recap。
  - 复验：新增 `cardSeeder`、`srsStore`、`StoryScreen` focused 测试、`storyToSrsReview` 集成测试和 `chapterVocabularyMapping` 内容测试，覆盖显式词条建卡、按 `vocabularyId` 去重、来源上下文持久化、剧情 challenge 入口、章节完成捕获以及 ReviewScreen 可立即复习。
  - 关注文件：`content/vocabulary/*.json`、`src/systems/srs/cardSeeder.ts`、`src/stores/srsStore.ts`、`src/screens/StoryScreen.tsx`

## 下一阶段需求列表

- [x] 需求 1：发布链必须“无隐藏失败”完成
  - 验收：`npm run electron:verify` 全程无 `Fatal error`，安装包和便携版均可打开，文件图标和版本信息正确。

- [x] 需求 2：覆盖率命令在全新环境中可直接运行
  - 验收：`npm run test:coverage` 成功生成文本和 HTML 报告，不需要手工补装依赖。

- [x] 需求 3：任何内容包缺失都必须显式报错到文件级
  - 验收：删掉任一内容文件时，界面或日志能明确指出缺失文件名，而不是静默降级为空数据。

- [x] 需求 4：持久化状态具备可演进能力
  - 验收：所有 persisted store 都有 `version` 和 `migrate`，并有旧数据迁移测试。

- [x] 需求 5：打包态关键路径进入自动化守护
  - 验收：CI 或独立发布验证流程包含 `electron:smoke`，并覆盖 story/vocabulary loader 与 listening 边界行为。

- [x] 需求 6：主包体降到警戒线以下
  - 验收：主 JS chunk 低于 500 kB，或已有明确拆包策略并验证加载正常。

- [x] 需求 7：开发文档和真实状态保持同步
  - 验收：`CLAUDE.md`、命令说明、测试数量、构建说明与实测一致。

- [x] 需求 8：故事模式支持显式 Save & Exit / Continue Story
  - 验收：玩家可在故事中主动保存并退出，再从章节页继续当前章节，而不是只能依赖隐式续玩。

- [x] 需求 9：故事续玩必须恢复完整分支状态
  - 验收：恢复时不仅回到 `currentNodeId`，也要恢复 `visitedNodes` 和 `choicesMade`，避免选项分支丢失。

- [x] 需求 10：故事内可以进入设置并返回原剧情
  - 验收：story -> settings -> back 后仍处于当前剧情节点，不跳回主菜单。

- [x] 需求 11：故事模式支持多存档槽和存档预览
  - 验收：至少支持多个手动存档位，并在读档时显示章节、节点摘要和时间戳。

- [x] 需求 12：故事视觉资源必须可容错降级
  - 验收：表达式图损坏时会自动回退到默认图，再回退到 SVG 或占位符；背景 PNG 损坏时不会留下空白场景。

- [x] 需求 13：故事内容缺失时仍需保留最小可玩回退
  - 验收：`story/characters.json` 或全部章节文件失效时，故事模式仍能载入内置角色与首章，同时保留错误摘要。

- [x] 需求 14：故事美术资源引用要进入自动校验
  - 验收：立绘文件缺失会让 `npm run validate` 失败，背景 PNG 缺失会在校验输出中给出显式提示。

- [x] 需求 15：本机 E2E 启动链不能依赖脆弱默认值
  - 验收：Playwright 使用固定 host / strict port / 更宽容 timeout，在本机负载波动下仍能稳定起服。

- [x] 需求 16：故事后半段关键场景需要专属视觉资源
  - 验收：章节 3、6、8 不再只复用 library/garden 通用场景；相关背景 key 均能解析到生成 PNG。

- [x] 需求 17：生成美术资源必须有包体预算守卫
  - 验收：自动测试限制单张背景、单张立绘和 `public/art` 总体大小，超预算时在 Vitest 阶段失败。

- [x] 需求 18：竞品调研必须沉淀为下一轮产品优先级
  - 验收：调研文档记录可复用模式、来源和本仓库下一步候选增量。

- [x] 需求 19：剧情词汇必须能进入 SRS 复习闭环
  - 验收：玩家在剧情 vocabulary challenge 中实际遇到的词会被加入 SRS，按 `vocabularyId` 去重，并在持久化卡片中保留故事来源上下文。

- [x] 需求 20：日常任务必须由真实学习动作推进
  - 验收：grammar / vocabulary / cloze / reading / review / story 等学习行为会推进对应 daily quest，并且任务 XP 只发放一次。

- [x] 需求 21：玩家等级必须使用单一 XP 曲线
  - 验收：`playerStore`、旧存档迁移和 `ProfileScreen` 都使用 `xpCalculator` 的渐进等级曲线，不再混用固定 500 XP 档。

- [x] 需求 22：统计页必须覆盖 listening 学习记录
  - 验收：`StatsScreen` 的 accuracy by type 包含 listening，并有测试覆盖。

- [x] 需求 23：章节完成必须形成目标词复盘
  - 验收：每个故事章节至少映射 5 个目标词，章节完成时展示 recap，并将这些词带章节上下文捕获进 SRS。

- [x] 需求 24：已完成章节必须可复听
  - 验收：章节选择页对已完成章节显示 `Listen to Chapter` 入口，`ChapterReplayScreen` 可逐句调用 `speechService` 播放剧情文本。

## 执行计划

### 已完成

- [x] 完成一次仓库深度审计。
- [x] 复核当前工作树中新接入的故事视觉资源改动，并确认未提交改动的真实意图。
- [x] 跑通 `npm run check:all`、`npm run validate`、`npm run e2e` 和 `npm run electron:verify`，记录实际结果。
- [x] 将问题清单、需求列表和执行计划写入仓库文件。
- [x] 审计并修复故事模式存档/读档、分支恢复和故事内设置返回链路。
- [x] 为故事模式补齐单测、App 导航测试和 Playwright 回归场景。
- [x] 为故事模式加入 3 个手动存档槽、读档/删档和预览 UI。
- [x] 为 `ListeningQuiz` 同 id 刷新、`speechService` voiceschanged 和 missing listening 文件补自动化测试。
- [x] 将 Windows `desktop-smoke` job 接入 GitHub Actions。
- [x] 将 `App` 改为 screen 级懒加载拆包，并验证主入口 chunk 回到 500 kB 以下。
- [x] 为故事背景和立绘增加运行时回退，避免生成资源损坏时直接失效。
- [x] 把 `useStoryContent` 的内置 fallback 内容重新接回实际加载路径。
- [x] 把故事美术资源文件引用纳入 `npm run validate`。
- [x] 稳定化 Playwright webServer 启动配置，并修复章节页的脆弱 E2E 断言。
- [x] 完成语言学习游戏竞品调研，并写入 `docs/competitive-language-learning-games-2026-04-24.md`。
- [x] 接入后半段故事专属背景和更多角色表情 PNG 映射。
- [x] 为生成故事美术新增存在性、PNG chunk/CRC 结构校验、尺寸预算和章节关键节点背景锁定测试。
- [x] 接入剧情 vocabulary challenge 到 SRS 的显式捕获链路，并补 focused 回归测试。
- [x] 完成 `docs/game-system-gap-completion-plan-2026-04-25.md` 中的游戏系统缺口收口计划。
- [x] 将 daily quest 接入挑战、剧情和复习动作，并补任务发奖回归测试。
- [x] 统一玩家 XP / level 计算，修正旧存档迁移和 Profile 进度显示。
- [x] 将 listening 学习记录纳入 Stats accuracy by type。
- [x] 为故事章节生成词汇 `chapterIds` 映射，加入章节完成 recap 和 SRS 捕获。
- [x] 新增已完成章节的 ChapterReplayScreen 逐句复听入口。

### 下一轮建议顺序

1. 做 adaptive story-language reveal：根据 SRS 和挑战掌握度，在剧情中逐步显示更高密度的英文表达，并为未掌握内容保留点击释义。
2. 将 chapter replay/listen mode 增强为跟读/自评：记录播放次数、跟读自评分，并把复听行为纳入 learning history。
3. 将自动生成的 `chapterIds` 升级为人工 authored mapping，明确每章核心目标词和释义顺序。
4. 将手动存档槽增强为真正的档案管理页，补“重命名、覆盖确认、按章节筛选”。
5. 继续拆分 `StoryScreen` 的顶部控制、challenge overlay 和恢复逻辑，降低单文件心智负担。
6. 为桌面端补更细粒度 packaged-flow smoke，重点覆盖手动存档读档、设置持久化、章节 recap/replay 和生成美术资源的回退行为。
