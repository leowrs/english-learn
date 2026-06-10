import { test, expect } from '@playwright/test';
import { expectMainMenu, gotoMainMenu } from './helpers/mainMenu';
import { expectChallengeSelect } from './helpers/challenge';

test.describe('Global Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await gotoMainMenu(page);
  });

  test('main menu shows all navigation entries', async ({ page }) => {
    await expect(page.getByText('Story Chapters')).toBeVisible();
    await expect(page.getByText('Morning Meditation')).toBeVisible();
    await expect(page.getByText('Challenge Arena')).toBeVisible();
    await expect(page.getByText('Writing Workshop')).toBeVisible();
    await expect(page.getByText('Scholar Profile')).toBeVisible();
    await expect(page.getByText('Learning Stats')).toBeVisible();
    await expect(page.getByText('Settings')).toBeVisible();
  });

  test('main menu supports mouse-wheel scrolling in a short viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 420 });
    await gotoMainMenu(page);

    const scrollRegion = page.getByTestId('main-menu-scroll-region');
    await scrollRegion.hover();

    const beforeScrollTop = await scrollRegion.evaluate((node) => node.scrollTop);
    await page.mouse.wheel(0, 1200);

    await expect
      .poll(async () => scrollRegion.evaluate((node) => node.scrollTop))
      .toBeGreaterThan(beforeScrollTop);
  });

  test('can navigate to review screen and back', async ({ page }) => {
    await page.getByRole('button', { name: /Morning Meditation/i }).click();
    await expect(page.getByRole('button', { name: /Back to Menu/i })).toBeVisible();
    await expect(page.getByText(/Tap to reveal|All caught up|Review Complete/i)).toBeVisible({ timeout: 5_000 });

    await page.getByRole('button', { name: /Back to Menu/i }).click();
    await expectMainMenu(page);
  });

  test('can navigate to profile screen', async ({ page }) => {
    await page.getByText('Scholar Profile').click();
    // Should see profile content
    await expect(page.getByText(/^Level \d+$/)).toBeVisible({ timeout: 5_000 });
    await expect(page.getByText('Skill Overview')).toBeVisible();
  });

  test('profile screen Escape returns to menu', async ({ page }) => {
    await page.getByText('Scholar Profile').click();
    await expect(page.getByText(/^Level \d+$/)).toBeVisible({ timeout: 5_000 });
    await page.keyboard.press('Escape');
    await expectMainMenu(page);
  });

  test('can navigate to stats screen', async ({ page }) => {
    await page.getByText('Learning Stats').click();
    // Should see stats screen
    await expect(page.getByText(/Learning Statistics/i)).toBeVisible({ timeout: 5_000 });
  });

  test('stats screen Escape returns to menu', async ({ page }) => {
    await page.getByText('Learning Stats').click();
    await expect(page.getByText(/Learning Statistics/i)).toBeVisible({ timeout: 5_000 });
    await page.keyboard.press('Escape');
    await expectMainMenu(page);
  });

  test('stats screen shows empty state when no data', async ({ page }) => {
    await page.getByRole('button', { name: /Learning Stats/i }).click();
    await expect(page.getByText(/Learning Statistics/i)).toBeVisible({ timeout: 5_000 });

    const hasEmptyState = await page.getByText(/Start your first challenge|No Data Yet/i).count();
    const hasData = await page.getByText(/Overall Accuracy/i).count();
    expect(hasEmptyState + hasData).toBeGreaterThan(0);
  });

  test('can navigate to settings screen and back', async ({ page }) => {
    await page.getByRole('button', { name: /Settings/i }).click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible({ timeout: 5_000 });

    await page.getByRole('button', { name: /Back to Menu/i }).click();
    await expectMainMenu(page);
  });

  test('can navigate to writing workshop and back', async ({ page }) => {
    await page.getByRole('button', { name: /Writing Workshop/i }).click();
    await expect(page.getByText('Writing Workshop')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByPlaceholder('Type your answer here...')).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await expectMainMenu(page);
  });

  test('keyboard navigation works on main menu', async ({ page }) => {
    const meditationButton = page.getByRole('button', { name: /Morning Meditation/i });

    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(meditationButton).toHaveCSS('outline-style', 'solid');

    await page.keyboard.press('Enter');

    await expect(page.getByRole('button', { name: /Back to Menu/i })).toBeVisible({ timeout: 5_000 });
    await expect(page.getByText(/Tap to reveal|All caught up|Review Complete/i)).toBeVisible();
  });

  test('chapter select shows chapters with lock status', async ({ page }) => {
    await page.getByRole('button', { name: /Story Chapters/i }).click();
    await expect(page.getByRole('heading', { name: 'Story Chapters' })).toBeVisible({ timeout: 5_000 });

    const chapterCards = page.getByTestId('chapter-card');

    await expect(chapterCards).toHaveCount(8);
    await expect(chapterCards.first()).toContainText('Chapter 1');
    await expect(chapterCards.nth(1)).toBeDisabled();
  });

  test('achievements are displayed on profile page', async ({ page }) => {
    await page.getByRole('button', { name: /Scholar Profile/i }).click();

    await expect(page.getByText(/Achievements/i)).toBeVisible({ timeout: 5_000 });
  });

  test('active challenge sessions expose a visible back button', async ({ page }) => {
    await page.getByRole('button', { name: /Challenge Arena/i }).click();
    await expectChallengeSelect(page);

    await page.getByRole('button', { name: /Grammar Quiz/i }).click();
    await expect(page.getByRole('button', { name: 'Back to Menu' })).toBeVisible({ timeout: 5_000 });

    await page.getByRole('button', { name: 'Back to Menu' }).click();
    await expectMainMenu(page);
  });
});
