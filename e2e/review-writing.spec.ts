import { expect, test, type Page } from '@playwright/test';

async function goToMainMenu(page: Page) {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: /The Word Keeper's Chronicle/i }),
  ).toBeVisible({ timeout: 10_000 });
}

test.describe('Review and Writing', () => {
  test('shows review empty state and returns to the menu with Escape', async ({ page }) => {
    await page.route('**/content/vocabulary/*.json', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '[]',
      });
    });

    await goToMainMenu(page);
    await page.getByRole('button', { name: /Morning Meditation/i }).click();

    await expect(page.getByRole('heading', { name: /Morning Meditation/i })).toBeVisible();
    await expect(page.getByText(/All caught up!/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Back to Menu/i })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: /The Word Keeper's Chronicle/i })).toBeVisible();
  });

  test('updates the Morning Meditation due count immediately after a review answer', async ({ page }) => {
    await goToMainMenu(page);
    await expect(page.getByText('All caught up!')).toBeVisible();

    await page.getByRole('button', { name: /Morning Meditation/i }).click();

    await expect(page.getByText(/Tap to reveal/i)).toBeVisible({ timeout: 10_000 });
    await page.getByText(/Tap to reveal/i).click();
    await page.getByRole('button', { name: /Good/i }).click();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: /The Word Keeper's Chronicle/i })).toBeVisible();
    await expect(page.getByText('19 cards due')).toBeVisible();
  });

  test('loads a writing prompt, submits with Ctrl+Enter, and returns with Escape', async ({ page }) => {
    await goToMainMenu(page);
    await page.getByRole('button', { name: /Writing Workshop/i }).click();

    await expect(page.getByText(/Writing Workshop/i)).toBeVisible();

    const answerInput = page.getByPlaceholder('Type your answer here...');
    await expect(answerInput).toBeVisible();
    await answerInput.fill('The academy is bright and full of learning.');
    await answerInput.press('Control+Enter');

    await expect(page.getByText(/Score:/i)).toBeVisible({ timeout: 5_000 });
    await expect(page.getByText(/Your Answer:/i)).toBeVisible();
    await expect(page.getByText(/Reference Answer:/i)).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: /The Word Keeper's Chronicle/i })).toBeVisible();
  });
});
