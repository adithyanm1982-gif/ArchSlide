import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import JSZip from 'jszip';
import { openApp, ui, VALID_CODE } from './helpers';

test('welcome examples send a single prompt and keep Mermaid code collapsed', async ({ page }) => {
  const bodies: Record<string, unknown>[] = [];
  await page.route('**/api/generate', async (route) => {
    bodies.push(route.request().postDataJSON() as Record<string, unknown>);
    await route.fulfill({ json: { code: VALID_CODE } });
  });
  await openApp(page);

  await expect(page.getByRole('button', { name: 'Draw a horizontal RAG pipeline with PDF loader, chunker, vector DB, and LLM' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Diagram type' })).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Slide Title' })).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: /Demo mode/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Present' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Export PPTX' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Draw a horizontal RAG pipeline with PDF loader, chunker, vector DB, and LLM' }).click();
  await expect.poll(() => bodies.length).toBe(1);
  await expect(ui(page).diagram).toBeVisible();
  expect(bodies[0]).toEqual({
    prompt: 'Draw a horizontal RAG pipeline with PDF loader, chunker, vector DB, and LLM',
  });

  const codeDetails = page.locator('details.code-disclosure').first();
  await expect(codeDetails).not.toHaveAttribute('open', '');
  await codeDetails.locator('summary').click();
  await expect(page.getByRole('textbox', { name: 'Mermaid code' })).toHaveValue(VALID_CODE);

  await page.getByRole('button', { name: 'Regenerate' }).click();
  await expect.poll(() => bodies.length).toBe(2);
  expect(bodies[1]).toEqual(bodies[0]);
});

test('chat history persists and supports new, rename, switch, and delete', async ({ page }) => {
  await page.route('**/api/generate', (route) => route.fulfill({ json: { code: VALID_CODE } }));
  await openApp(page);
  await ui(page).newChat.click();
  await ui(page).prompt.fill('Draw a deployment overview');
  await ui(page).send.click();
  await expect(ui(page).diagram).toBeVisible();
  await page.waitForFunction(() => {
    const saved = localStorage.getItem('archslide:chats:v2');
    return !!saved && JSON.parse(saved).chats[0]?.messages.length === 2;
  });

  await ui(page).newChat.click();
  await expect(page.getByRole('heading', { name: 'What would you like to diagram?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Draw a deployment overview', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Draw a deployment overview', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Rename Draw a deployment overview' }).click();
  const rename = page.getByRole('textbox', { name: 'Rename conversation' });
  await rename.fill('Production architecture');
  await rename.press('Enter');
  await expect(page.getByRole('button', { name: 'Production architecture', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Production architecture', exact: true }).click();
  await expect(ui(page).diagram).toBeVisible();
  await page.getByRole('button', { name: 'Delete Production architecture' }).click();
  await expect(page.getByRole('button', { name: 'Production architecture', exact: true })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Conversations' })
    .getByRole('button', { name: 'New Diagram', exact: true })).toBeVisible();
});

test('reference image can be previewed, removed, and sent with the prompt', async ({ page }) => {
  const body: { prompt?: string; referenceImage?: { name: string; mimeType: string; dataBase64: string } }[] = [];
  await page.route('**/api/generate', async (route) => {
    body.push(route.request().postDataJSON());
    await route.fulfill({ json: { code: VALID_CODE } });
  });
  await openApp(page);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Jx8AAAAASUVORK5CYII=', 'base64');
  await page.locator('input[type="file"]').setInputFiles({ name: 'reference.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('img', { name: 'Attached reference' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove attached image' }).click();
  await expect(page.getByRole('button', { name: 'Attach reference image' })).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({ name: 'reference.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('img', { name: 'Attached reference' })).toBeVisible();
  await ui(page).prompt.fill('Draw this image as a simple system diagram');
  await ui(page).send.click();
  await expect.poll(() => body.length).toBe(1);
  expect(body[0]).toEqual({
    prompt: 'Draw this image as a simple system diagram',
    referenceImage: { name: 'reference.png', mimeType: 'image/png', dataBase64: png.toString('base64') },
  });
  await expect(page.getByRole('img', { name: 'Attached: reference.png' })).toBeVisible();
});

test('stop cancels a delayed generation without a fake response', async ({ page }) => {
  let markStarted!: () => void;
  const started = new Promise<void>((resolve) => { markStarted = resolve; });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/api/generate', async (route) => {
    markStarted();
    await gate;
    await route.fulfill({ json: { code: VALID_CODE } }).catch(() => undefined);
  });
  await openApp(page);
  await ui(page).prompt.fill('Draw a delayed system diagram');
  await ui(page).send.click();
  await started;
  await expect(ui(page).stop).toBeVisible();
  await ui(page).stop.click();
  await expect(page.getByText('Generation stopped. Send the prompt again whenever you’re ready.')).toBeVisible();
  release();
});

test('download menu exports SVG and PNG, and mobile canvas has no horizontal overflow', async ({ page }) => {
  await page.route('**/api/generate', (route) => route.fulfill({ json: { code: VALID_CODE } }));
  await openApp(page);
  await ui(page).prompt.fill('Draw a tiny flow');
  await ui(page).send.click();
  await expect(ui(page).diagram).toBeVisible();

  await ui(page).download.click();
  let pending = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'SVG · vector' }).click();
  let download = await pending;
  const svg = (await readFile(await download.path())).toString('utf8');
  expect(svg).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/);
  expect(svg).toContain('viewBox="0 0 1280 720"');
  expect(svg).not.toContain('<foreignObject');

  await ui(page).download.click();
  pending = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'PNG · 2× crisp' }).click();
  download = await pending;
  const png = await readFile(await download.path());
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([2560, 1440]);

  await ui(page).download.click();
  pending = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'JPEG · high quality' }).click();
  download = await pending;
  const jpeg = await readFile(await download.path());
  expect(jpeg.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));

  await ui(page).download.click();
  pending = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'WebP · 2× crisp' }).click();
  download = await pending;
  const webp = await readFile(await download.path());
  expect(webp.subarray(0, 4).toString()).toBe('RIFF');
  expect(webp.subarray(8, 12).toString()).toBe('WEBP');

  await ui(page).download.click();
  pending = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'ZIP · all formats + code' }).click();
  download = await pending;
  const zip = await JSZip.loadAsync(await readFile(await download.path()));
  expect(Object.keys(zip.files).sort()).toEqual([
    'diagram.jpg', 'diagram.mmd', 'diagram.png', 'diagram.svg', 'diagram.webp',
  ]);
  expect(await zip.file('diagram.mmd')?.async('string')).toBe(VALID_CODE);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.getByRole('button', { name: 'Close sidebar' }).click({ position: { x: 350, y: 400 } });
  await ui(page).sidebarToggle.click();
  await expect(page.getByRole('complementary', { name: 'Chat history' })).toBeVisible();
  await expect.poll(async () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
