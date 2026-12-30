import { test, expect } from '@playwright/test';

test.describe('CivicPulse End-to-End Journeys (A–D)', () => {
  const uniqueEmail = `citizen.${Date.now()}@example.com`;
  const reportTitle = `E2E Water Main Leak ${Date.now()}`;

  test('Journeys A, B, C, D: Citizen report -> Admin assign -> Staff complete -> Admin verify', async ({
    page,
  }) => {
    // JOURNEY A: Citizen registers & submits report
    await page.goto('/register');
    await page.fill('#name', 'E2E Citizen');
    await page.fill('#email', uniqueEmail);
    await page.fill('#password', 'CivicPulse123!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/citizen/);

    await page.click('text=Report New Issue');
    await expect(page).toHaveURL(/\/citizen\/report/);

    await page.fill('#title', reportTitle);
    await page.fill(
      '#description',
      'Burst water pipe flooding the sidewalk and creating a dangerous hazard.'
    );
    await page.fill('#address', '999 Civic Center Plaza');
    await page.click('button:has-text("Analyze")');
    await expect(page.locator('text=AI Suggestion')).toBeVisible();

    await page.click('button:has-text("Submit Infrastructure Report")');
    await expect(page).toHaveURL(/\/reports\//);
    await expect(page.locator(`h1:has-text("${reportTitle}")`)).toBeVisible();

    // Sign out
    await page.click('button:has-text("Sign out")');
    await expect(page).toHaveURL(/\/login/);

    // JOURNEY B: Admin logs in & assigns staff
    await page.click('button:has-text("Admin")');
    await expect(page).toHaveURL(/\/admin/);
    const row = page.locator('tr', { hasText: reportTitle });
    await expect(row).toBeVisible();
    await row.locator('button:has-text("Manage")').click();

    // Assign Marcus Chen (first staff option) & set ASSIGNED
    const staffSelect = page.locator('form select').first();
    const marcusOption = await staffSelect.locator('option', { hasText: 'Marcus Chen' }).getAttribute('value');
    await staffSelect.selectOption(marcusOption!);
    await page.locator('form select').nth(1).selectOption('ASSIGNED');
    await page.click('button:has-text("Save Changes")');
    await expect(row.locator('text=ASSIGNED')).toBeVisible();

    await page.click('button:has-text("Sign out")');
    await expect(page).toHaveURL(/\/login/);

    // JOURNEY C: Staff logs in & submits completion
    await page.click('button:has-text("Staff")');
    await expect(page).toHaveURL(/\/staff/);
    const taskBtn = page.locator('button', { hasText: reportTitle });
    await expect(taskBtn).toBeVisible();
    await taskBtn.click();

    await page.selectOption('#task-status', 'COMPLETED_PENDING_VERIFICATION');
    await page.fill('#task-notes', 'Replaced damaged valve and tested pressure.');
    await page.click('button:has-text("Save Field Update")');
    await expect(page.locator('text=Task updated successfully')).toBeVisible();

    await page.click('button:has-text("Sign out")');
    await expect(page).toHaveURL(/\/login/);

    // JOURNEY D: Admin verifies completion & resolves incident
    await page.click('button:has-text("Admin")');
    await expect(page).toHaveURL(/\/admin/);
    const verifyRow = page.locator('tr', { hasText: reportTitle });
    await verifyRow.locator('button:has-text("Manage")').click();
    await page.locator('form select').nth(1).selectOption('RESOLVED');
    await page.fill('textarea', 'Verified completion notes and closed ticket.');
    await page.click('button:has-text("Save Changes")');
    await expect(verifyRow.locator('text=RESOLVED')).toBeVisible();
  });
});
