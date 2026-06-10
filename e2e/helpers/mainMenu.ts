import { expect, type Page } from '@playwright/test';

export async function expectMainMenu(page: Page): Promise<void> {
  await expect(page.getByRole('button', { name: /Story Chapters/i })).toBeVisible({
    timeout: 10_000,
  });
  await expect(page.getByRole('button', { name: /Morning Meditation/i })).toBeVisible();
}

export async function gotoMainMenu(page: Page): Promise<void> {
  await page.goto('/');
  await expectMainMenu(page);
}
