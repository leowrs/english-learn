# english_learn 项目审计与下一步路线图

更新日期：2026-04-22

说明：本文件作为当前项目规划清单。每完成一项，直接把对应复选框改为 `[x]`。

## 今日结论

- 当前主流程健康度较高：`npm run check:all` 通过，包含 `typecheck + vitest + validate + playwright`。
- Web 构建可用：`npm run build` 通过。
- 覆盖率命令已恢复：`npm ci` 后 `npm run test:coverage` 可直接运行并生成报告。
- Electron 打包链已稳定：`npm run electron:verify` 通过，安装包、便携版和 `win-unpacked` 产物都能生成，且不再出现内置 `rcedit` 的隐藏失败日志。
- 持久化迁移已补齐：6 个 persisted store 现已统一带 `version` / `migrate`，并通过旧 `localStorage` 存档升级测试。
- 当前剩余的高优先级问题主要集中在打包态自动化守护、细分边界回归测试和包体控制。

## 本次核验结果

- `npm run check:all`
  - 69 个 Vitest 文件，870 个测试通过。
  - 内容校验通过：vocabulary 4000 / grammar 200 / reading 20 / cloze 120 / writing 60 / listening 80。
  - 28 个 Playwright E2E 通过。
- `npm run build`
  - 通过。
  - 主 JS chunk 为 `617.45 kB`，已超过 Vite 默认 500 kB 警戒线。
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

- [ ] 打包态与内容加载的关键回归覆盖仍不完整
  - 证据：`tests/hooks/useContent.test.tsx` 的缺文件路径已扩到 `vocabulary` / `story`，但 `listening` 同 id 刷新、`speech voiceschanged` 分支仍未入自动化；CI 也未跑 `electron:smoke`。
  - 风险：最容易在内容扩容和桌面打包时回归的路径，没有进入常规自动化守护。
  - 关注文件：`tests/hooks/useContent.test.tsx`、`.github/workflows/ci.yml`、`tools/electron-smoke.mjs`

### P2

- [ ] 首屏包体偏大，顶层仍是全量同步加载
  - 证据：`npm run build` 的主 JS chunk 为 `617.45 kB`；`src/App.tsx` 直接静态导入全部 screen。
  - 风险：冷启动、桌面包加载和后续扩展空间都会继续恶化。
  - 关注文件：`src/App.tsx`、`vite.config.ts`

- [ ] 核心文件复杂度继续堆积
  - 证据：`src/screens/StoryScreen.tsx`、`src/App.tsx`、`src/screens/ChallengeScreen.tsx` 已明显超出当前仓库“文件聚焦、函数短小”的约束精神。
  - 风险：后续功能继续叠加时，回归成本和 review 成本都会上升。
  - 关注文件：`src/screens/StoryScreen.tsx`、`src/App.tsx`、`src/screens/ChallengeScreen.tsx`

- [x] 项目文档与真实状态已经漂移
  - 已修复：`CLAUDE.md` 已同步为当前实测测试数量，并移除“无应用图标”的过期描述。
  - 关注文件：`CLAUDE.md`

## 下一阶段需求列表

- [x] 需求 1：发布链必须“无隐藏失败”完成
  - 验收：`npm run electron:verify` 全程无 `Fatal error`，安装包和便携版均可打开，文件图标和版本信息正确。

- [x] 需求 2：覆盖率命令在全新环境中可直接运行
  - 验收：`npm run test:coverage` 成功生成文本和 HTML 报告，不需要手工补装依赖。

- [ ] 需求 3：任何内容包缺失都必须显式报错到文件级
  - 验收：删掉任一内容文件时，界面或日志能明确指出缺失文件名，而不是静默降级为空数据。

- [x] 需求 4：持久化状态具备可演进能力
  - 验收：所有 persisted store 都有 `version` 和 `migrate`，并有旧数据迁移测试。

- [ ] 需求 5：打包态关键路径进入自动化守护
  - 验收：CI 或独立发布验证流程包含 `electron:smoke`，并覆盖 story/vocabulary loader 与 listening 边界行为。

- [ ] 需求 6：主包体降到警戒线以下
  - 验收：主 JS chunk 低于 500 kB，或已有明确拆包策略并验证加载正常。

- [x] 需求 7：开发文档和真实状态保持同步
  - 验收：`CLAUDE.md`、命令说明、测试数量、构建说明与实测一致。

## 执行计划

### 已完成

- [x] 完成一次仓库深度审计。
- [x] 跑通 `npm run check:all` 并记录实际测试/内容规模。
- [x] 跑通 `npm run build` 并记录包体告警。
- [x] 跑通 `npm run electron:verify` 并确认安装包产物和 smoke 结果。
- [x] 将问题清单、需求列表和执行计划写入仓库文件。

### 第一阶段：先修 P0

- [x] 修复 `electron-builder` 的 `rcedit` 失败，确认 Windows 可执行文件资源写入稳定。
- [x] 修复 `npm run test:coverage`，并决定覆盖率继续作为独立质量命令保留在 `check:all` 之外。

### 第二阶段：补齐 P1 可靠性

- [x] 重构 `useContent` 的错误上报，让缺文件、解析失败、验证失败都保留文件级信息。
- [x] 为所有 persisted store 增加 `version` / `migrate`，并补迁移测试。
- [ ] 为 `useVocabulary`、`useStoryContent`、listening 同 id 刷新、speech voiceschanged 分支补测试。
- [ ] 把 `electron:smoke` 纳入自动化验证链。

### 第三阶段：控制技术债

- [ ] 为 `App` 和主要 screen 做按路由或按场景拆包。
- [ ] 拆分 `StoryScreen` / `ChallengeScreen` / `App` 的职责边界。
- [x] 同步 `CLAUDE.md` 与测试、构建、内容规模的真实数据。

## 建议的下一个执行顺序

1. 补 `listening` 同 id 刷新、`speech voiceschanged` 分支和更多内容加载边界测试。
2. 把 `electron:smoke` 纳入自动化验证链。
3. 为 `App` 和主要 screen 做按场景拆包，先把主 chunk 压回 500 kB 以下。
4. 再拆分 `StoryScreen` / `ChallengeScreen` / `App` 的职责边界。
