import { expect, test } from '@playwright/test';

test('two participants share a board: private cards, publish, vote, group, export', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  await a.goto('/');
  await a.getByRole('button', { name: 'Create a new board' }).click();
  await expect(a).toHaveURL(/\/[A-Za-z0-9_-]{21}$/);
  const url = a.url();

  // Name the column, rename ourselves.
  await a.getByText("Click here to change this column's name").click();
  await a.getByPlaceholder('Column name').fill('Went well');
  await a.keyboard.press('Enter');
  // Our assigned name is the first toolbar item and can be changed right there.
  await expect(a.locator('.toolbar > :first-child')).toHaveClass(/my-name/);
  await a.locator('.toolbar .my-name').click();
  await a.getByLabel('Your name').fill('Trainer Tom');
  await a.keyboard.press('Enter');
  await expect(a.locator('.toolbar .my-name')).toContainText('Trainer Tom');
  await a.getByRole('button', { name: /Participants/ }).click();
  await expect(a.locator('.people')).toContainText('Trainer Tom (you)');

  // The theme switch cycles auto -> light -> dark and is remembered.
  await a.getByRole('button', { name: /Colour theme: auto/ }).click();
  await expect(a.locator('html')).toHaveAttribute('data-theme', 'light');
  await a.getByRole('button', { name: /Colour theme: light/ }).click();
  await expect(a.locator('html')).toHaveAttribute('data-theme', 'dark');
  await a.reload();
  await expect(a.locator('html')).toHaveAttribute('data-theme', 'dark');
  await a.getByRole('button', { name: /Colour theme: dark/ }).click();
  await expect(a.locator('html')).not.toHaveAttribute('data-theme', /./);

  // Second participant joins via the link, no login, and gets a funky name.
  const b = await (await browser.newContext()).newPage();
  await b.goto(url);
  await b.getByRole('button', { name: /Participants/ }).click();
  await expect(b.locator('.people li')).toHaveCount(2);
  await expect(b.locator('.people')).toContainText(/\(you\)/);

  // A writes a private card: B must not see it until it is published.
  const input = a.getByPlaceholder(/Type here/);
  await input.fill('Pairing works :rocket:');
  await input.press('Enter');
  await expect(a.locator('.private .card:not(.new)')).toContainText('Pairing works 🚀');
  await expect(b.locator('.public')).toContainText('No cards yet.');
  await a.getByRole('button', { name: 'Publish all' }).click();
  await expect(b.locator('.public .card')).toContainText('Pairing works 🚀');

  // B adds a second card, publishes it, and both vote.
  const binput = b.getByPlaceholder(/Type here/);
  await binput.fill('Good coffee');
  await binput.press('Enter');
  await b.getByRole('button', { name: 'Publish all' }).click();
  await expect(a.locator('.public .card')).toHaveCount(2);
  const first = b.locator('.public .card', { hasText: 'Pairing' });
  await first.hover();
  await first.getByTitle('Vote').click();
  await first.getByTitle('Vote').click();
  await expect(a.locator('.public .card', { hasText: 'Pairing' }).locator('.score')).toHaveText('+2');

  // Drag B's card onto A's card to group them.
  await b.locator('.public .card', { hasText: 'Good coffee' }).dragTo(b.locator('.public .card', { hasText: 'Pairing' }), { targetPosition: { x: 70, y: 90 } });
  await expect(a.locator('.public .card.group')).toHaveCount(1);
  await expect(a.locator('.public > .card')).toHaveCount(1);

  // Export.
  await a.getByRole('button', { name: /Export/ }).click();
  await expect(a.locator('.export-preview pre')).toContainText('## Went well');
  await expect(a.locator('.export-preview pre')).toContainText('Trainer Tom: Pairing works 🚀 (+2)');
  await a.getByLabel('Confluence Server').check();
  await expect(a.locator('.export-preview pre')).toContainText('||Went well||');
});

test('timer and lock', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create a new board' }).click();
  await page.getByTitle(/Click to change/).click();
  await page.locator('.time-input').fill('0:02');
  await page.keyboard.press('Enter');
  await expect(page.getByTitle(/Click to change/)).toHaveText('0:02');
  await page.getByTitle('Start').click();
  await expect(page.getByTitle(/Click to change/)).toHaveText('0:00', { timeout: 5000 });
  await page.getByRole('button', { name: /Options/ }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: /Lock board/ }).click();
  await expect(page.locator('.badge')).toContainText('Locked');
  await expect(page.getByPlaceholder(/Type here/)).toHaveCount(0);
});
