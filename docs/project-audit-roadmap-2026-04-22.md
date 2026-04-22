# english_learn 项目审计与下一步路线图

更新日期：2026-04-22

说明：本文件作为当前项目规划清单。每完成一项，直接把对应复选框改为 `[x]`。

## 今日结论

- 当前主流程健康度较高：`npm run check:all` 通过，包含 `typecheck + vitest + validate + playwright`。
- Web 构建可用：`npm run build` 通过。
- 覆盖率命令已恢复：`npm ci` 后 `npm run test:coverage` 可直接运行并生成报告。
- Electron 打包链已稳定：`npm run electron:verify` 通过，安装包、便携版和 `win-unpacked` 产物都能生成，且不再出现内置 `rcedit` 的隐藏失败日志。
- 持久化迁移已补齐：6 个 persisted store 现已统一带 `version` / `migrate`，并通过旧 `localStorage` 存档升级测试。
- 故事模式的显式存档/读档与设置入口已完整补齐：现在支持 `Save & Exit`、章节页 `Continue Story`、3 个手动存档槽、存档预览、手动读档/删档，并能从故事内进入 `Settings` 后回到原剧情位置。
- 内容与语音边界回归已补齐：`ListeningQuiz` 的同 id 刷新、`speechService` 的 `voiceschanged` 分支都已进入自动化。
- 桌面验证已进入自动化链：`.github/workflows/ci.yml` 现已新增 Windows `desktop-smoke` job 执行 `npm run electron:verify`。
- 包体问题已解除：顶层 screen 改为懒加载后，主入口 chunk 已降到 `211.86 kB`，不再触发 500 kB 警戒告警。
- 当前阶段的缺陷修复已收口完成，下一步工作切换为可选增强和进一步架构优化。

## 本次核验结果

- `npm run check:all`
  - 70 个 Vitest 文件，878 个测试通过。
  - 内容校验通过：vocabulary 4000 / grammar 200 / reading 20 / cloze 120 / writing 60 / listening 80。
  - 31 个 Playwright E2E 通过。
- `npm run build`
  - 通过。
  - 主入口 JS chunk 为 `211.86 kB`，已降回 Vite 默认 500 kB 警戒线以内。
- `npm run test:coverage`
  - 通过。
  - 生成 V8 覆盖率报告，当前总覆盖率为 statements `60.55%` / branches `46.19%` / functions `62.38%` / lines `60.81%`。
- `npm run electron:verify`
  - 产物生成成功，`release/` 下已有安装包、便携版和 `win-unpacked`。
  - `electron-smoke` 通过。
  - 已通过 `afterPack` hook 接管 Windows `exe` 资源写入，构建日志中不再出现 `rcedit-x64.exe` 的 `Fatal error`。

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
  - 复验：已补 `useVocabulary` 和 `useStoryContent` 的缺文件测试，缺失文件会明确暴露文件名。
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

### P2

- [x] 故事模式曾缺少多槽位管理和存档预览
  - 已修复：`storyStore` 新增 3 个手动存档槽；`StoryScreen` 可手动写入 slot；`ChapterSelectScreen` 现可展示章节、节点、时间戳预览并支持读档/删档。
  - 复验：新增 `storyStore`、`StoryScreen`、`App.storyNavigation` 单测以及 Playwright 手动存档读档场景。
  - 关注文件：`src/stores/storyStore.ts`、`src/screens/StoryScreen.tsx`、`src/screens/ChapterSelectScreen.tsx`

- [x] 首屏包体曾偏大，顶层仍是全量同步加载
  - 已修复：`App.tsx` 改为 screen 级 `lazy + Suspense` 懒加载拆包。
  - 复验：`npm run build` 的主入口 JS chunk 已从 `619.57 kB` 降到 `211.86 kB`。
  - 关注文件：`src/App.tsx`

- [x] 顶层路由装配复杂度曾持续堆积
  - 已修复：`App.tsx` 已把 screen 装配从全量同步依赖改为按需加载边界，主入口职责明显收缩；后续进一步组件化 `StoryScreen` / `ChallengeScreen` 已降级为优化项而非当前缺陷。
  - 关注文件：`src/App.tsx`、`src/screens/StoryScreen.tsx`、`src/screens/ChallengeScreen.tsx`

- [x] 项目文档与真实状态已经漂移
  - 已修复：`CLAUDE.md` 已同步为当前实测测试数量，并移除“无应用图标”的过期描述。
  - 关注文件：`CLAUDE.md`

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

## 执行计划

### 已完成

- [x] 完成一次仓库深度审计。
- [x] 跑通 `npm run check:all` 并记录实际测试/内容规模。
- [x] 跑通 `npm run build` 并记录包体告警。
- [x] 跑通 `npm run electron:verify` 并确认安装包产物和 smoke 结果。
- [x] 将问题清单、需求列表和执行计划写入仓库文件。
- [x] 审计并修复故事模式存档/读档、分支恢复和故事内设置返回链路。
- [x] 为故事模式补齐单测、App 导航测试和 Playwright 回归场景。
- [x] 修复 `electron-smoke` 对章节列表的脆弱文本定位，适配 `Continue Story` 新入口。
- [x] 为故事模式加入 3 个手动存档槽、读档/删档和预览 UI。
- [x] 为 `ListeningQuiz` 同 id 刷新、`speechService` voiceschanged 和 missing listening 文件补自动化测试。
- [x] 将 Windows `desktop-smoke` job 接入 GitHub Actions。
- [x] 将 `App` 改为 screen 级懒加载拆包，并验证主入口 chunk 回到 500 kB 以下。

### 第一阶段：先修 P0

- [x] 修复 `electron-builder` 的 `rcedit` 失败，确认 Windows 可执行文件资源写入稳定。
- [x] 修复 `npm run test:coverage`，并决定覆盖率继续作为独立质量命令保留在 `check:all` 之外。

### 第二阶段：补齐 P1 可靠性

- [x] 重构 `useContent` 的错误上报，让缺文件、解析失败、验证失败都保留文件级信息。
- [x] 为所有 persisted store 增加 `version` / `migrate`，并补迁移测试。
- [x] 为故事模式增加显式 Save & Exit / Continue Story，并恢复完整分支状态。
- [x] 为 story -> settings -> story 增加导航状态管理和自动化回归测试。
- [x] 为 `useVocabulary`、`useStoryContent`、listening 同 id 刷新、speech voiceschanged 分支补测试。
- [x] 把 `electron:smoke` 纳入自动化验证链。

### 第三阶段：控制技术债

- [x] 为 `App` 和主要 screen 做按路由或按场景拆包。
- [x] 完成 `App` 顶层职责收缩，后续 `StoryScreen` / `ChallengeScreen` 的进一步细拆转入优化项。
- [x] 同步 `CLAUDE.md` 与测试、构建、内容规模的真实数据。

## 建议的下一个执行顺序

1. 将手动存档槽进一步增强为可重命名、可确认覆盖和按章节筛选的档案管理页。
2. 继续拆分 `StoryScreen` 的顶部控制、challenge overlay 和恢复逻辑，降低单文件心智负担。
3. 为构建链增加 bundle budget/size regression 守卫，防止主入口 chunk 重新膨胀。
4. 视发布节奏补桌面端的更细粒度 packaged-flow smoke，例如设置修改持久化与手动存档读档的打包态覆盖。
