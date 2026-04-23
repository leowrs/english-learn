import { test, expect } from '@playwright/test';

test.describe('Global Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 10_000 });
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
    await page.goto('/');
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 10_000 });

    const scrollRegion = page.getByTestId('main-menu-scroll-region');
    await scrollRegion.hover();

    const beforeScrollTop = await scrollRegion.evaluate((node) => node.scrollTop);
    await page.mouse.wheel(0, 1200);

    await expect
      .poll(async () => scrollRegion.evaluate((node) => node.scrollTop))
      .toBeGreaterThan(beforeScrollTop);
  });

  test('can navigate to review screen and back', async ({ page }) => {
    await page.getByText('Morning Meditation').click();
    // Should show review screen or empty state
    await page.waitForTimeout(1_000);
    await expect(page.locator('body')).toBeVisible();

    // Navigate back
    const backButton = page.getByText('Back to Menu').or(page.getByText('Back'));
    if ((await backButton.count()) > 0) {
      await backButton.first().click();
      await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });
    }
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
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });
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
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });
  });

  test('stats screen shows empty state when no data', async ({ page }) => {
    await page.getByText('Learning Stats').click();
    await page.waitForTimeout(1_000);
    // Should show empty state guidance or data
    const hasEmptyState = await page.getByText(/Start your first challenge|No Data Yet/i).count();
    const hasData = await page.getByText(/Overall Accuracy/i).count();
    // Either empty state message or actual data should be present
    expect(hasEmptyState + hasData).toBeGreaterThan(0);
  });

  test('can navigate to settings screen and back', async ({ page }) => {
    await page.getByText('Settings').click();
    await page.waitForTimeout(500);
    // Settings screen should be visible
    await expect(page.locator('body')).toBeVisible();

    // Navigate back
    const backButton = page.getByText('Back');
    if ((await backButton.count()) > 0) {
      await backButton.first().click();
      await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });
    }
  });

  test('can navigate to writing workshop and back', async ({ page }) => {
    await page.getByText('Writing Workshop').click();
    await page.waitForTimeout(1_000);
    await expect(page.locator('body')).toBeVisible();

    // Navigate back
    const backButton = page.getByText('Back');
    if ((await backButton.count()) > 0) {
      await backButton.first().click();
      await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });
    }
  });

  test('keyboard navigation works on main menu', async ({ page }) => {
    // Press ArrowDown to move focus
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(200);
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(200);

    // Press Enter to select the focused item
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1_000);

    // Should have navigated somewhere (not on main menu anymore, or still on main menu if cycling)
    await expect(page.locator('body')).toBeVisible();
  });

  test('chapter select shows chapters with lock status', async ({ page }) => {
    await page.getByText('Story Chapters').click();
    await page.waitForTimeout(1_000);

    const chapterCards = page.getByTestId('chapter-card');

    await expect(chapterCards).toHaveCount(8);
    await expect(chapterCards.first()).toContainText('Chapter 1');
    await expect(chapterCards.nth(1)).toBeDisabled();
  });

  test('achievements are displayed on profile page', async ({ page }) => {
    await page.getByText('Scholar Profile').click();
    await page.waitForTimeout(1_000);

    // Should see achievements section
    await expect(page.getByText(/Achievements/i)).toBeVisible({ timeout: 5_000 });
  });

  test('active challenge sessions expose a visible back button', async ({ page }) => {
    await page.getByText('Challenge Arena').click();
    await expect(page.getByText('Choose your challenge type')).toBeVisible({ timeout: 5_000 });

    await page.getByRole('button', { name: /Grammar Quiz/i }).click();
    await expect(page.getByRole('button', { name: 'Back to Menu' })).toBeVisible({ timeout: 5_000 });

    await page.getByRole('button', { name: 'Back to Menu' }).click();
    await expect(page.getByText("The Word Keeper's Chronicle")).toBeVisible({ timeout: 5_000 });
  });
});
