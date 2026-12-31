import { expect, type Page } from '@playwright/test';

export const ui = (page: Page) => ({
  prompt: page.getByRole('textbox', { name: 'Describe a diagram' }),
  send: page.getByRole('button', { name: 'Send prompt' }),
  stop: page.getByRole('button', { name: 'Stop generating' }),
  newChat: page.getByRole('button', { name: 'New Diagram' }),
  sidebarToggle: page.getByRole('button', { name: 'Toggle sidebar' }),
  download: page.locator('.download-menu summary'),
  diagram: page.locator('.diagram-svg > svg'),
  conversation: page.getByRole('region', { name: 'Conversation' }),
});

export async function openApp(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'What would you like to diagram?' })).toBeVisible();
}

export const VALID_CODE = 'flowchart LR\n  a[Mocked Reply] --> b[Done]\n';
