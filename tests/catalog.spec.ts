import { expect, test } from '@playwright/test';
import { CatalogPage } from '../pages/CatalogPage';
import { ProductPage } from '../pages/ProductPage';

test.beforeEach(async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.open();
  await expect(catalog.productCards).toHaveCount(9);
});

test('TC-CAT-01 Search catalog with a valid matching keyword (pliers)', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.search('pliers');
  await expect(catalog.searchCaption).toHaveText('Searched for: pliers');
  await expect(catalog.productCards).toHaveCount(4);
  await expect(async () => {
    const names = (await catalog.productNames.allInnerTexts()).map((t) => t.trim());
    expect(names.sort()).toEqual([
      'Combination Pliers',
      'Long Nose Pliers',
      'Pliers',
      'Slip Joint Pliers',
    ]);
  }).toPass();
});

test('TC-CAT-02 Search catalog with a valid non-matching keyword (zzz-does-not-exist)', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.search('zzz-does-not-exist');
  await expect(catalog.productCards).toHaveCount(0);
  await expect(catalog.noResultsMessage).toHaveText('There are no products found.');
});

test('TC-CAT-03 Reject search query shorter than 3 characters (pl)', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.search('pl');
  await expect(catalog.searchCaption).toHaveCount(0);
  await expect(catalog.productCards).toHaveCount(9);
});

test('TC-CAT-05 Filter catalog by Price Range at lower boundary Min = 10, Max = 30', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.setPriceRange(10, 30);
  await expect(catalog.productCards.filter({ hasText: 'Slip Joint Pliers' })).toHaveCount(0);
  await expect(async () => {
    const prices = await catalog.getDisplayedPrices();
    expect(prices.length).toBeGreaterThan(0);
    for (const price of prices) {
      expect(price).toBeGreaterThanOrEqual(10);
      expect(price).toBeLessThanOrEqual(30);
    }
  }).toPass();
});

test('TC-CAT-08 Prevent setting Price Range minimum below 0 (invalid boundary Min = -1)', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.setSliderThumb(catalog.minPriceSlider, 0);
  await expect(catalog.minPriceSlider).toHaveAttribute('aria-valuenow', '0');
  await catalog.minPriceSlider.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(catalog.minPriceSlider).toHaveAttribute('aria-valuenow', '0');
});

test('TC-CAT-14 New in PR 4: Sort catalog by Price (Low - High)', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.selectSortByLabel('Price (Low - High)');
  await expect(catalog.productNames.first()).toHaveText('Washers');
  const prices = await catalog.getDisplayedPrices();
  expect(prices.length).toBe(9);
  for (let i = 0; i < prices.length - 1; i++) {
    const current = prices[i];
    const next = prices[i + 1];
    if (current !== undefined && next !== undefined) {
      expect(current).toBeLessThanOrEqual(next);
    }
  }
});

test('TC-CAT-15 New in PR 4: Product details page displays price and Related products', async ({ page }) => {
  const catalog = new CatalogPage(page);
  const product = new ProductPage(page);
  await catalog.openProduct('Combination Pliers');
  await expect(product.name).toHaveText('Combination Pliers');
  await expect(product.price).toHaveText('14.15');
  await expect(product.relatedHeading).toBeVisible();
  await expect(product.relatedProducts).toHaveCount(4);
});

test('TC-CAT-16 New in PR 4: Combined search, price range 10-30, and sort by price ascending', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.search('pliers');
  await expect(catalog.productCards).toHaveCount(4);
  await catalog.setPriceRange(10, 30);
  await expect(catalog.productCards).toHaveCount(3);
  await catalog.selectSortByLabel('Price (Low - High)');
  await expect(catalog.productNames.first()).toHaveText('Pliers');
  const prices = await catalog.getDisplayedPrices();
  expect(prices).toEqual([12.01, 14.15, 14.24]);
});

test('TC-CAT-17 New in PR 5: Sort catalog by Price (High - Low) and Name (A - Z)', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.selectSortByLabel('Price (High - Low)');
  await expect(async () => {
    const descPrices = await catalog.getDisplayedPrices();
    expect(descPrices.length).toBe(9);
    const firstDesc = descPrices[0];
    const lastDesc = descPrices[descPrices.length - 1];
    expect(firstDesc).toBeDefined();
    expect(lastDesc).toBeDefined();
    if (firstDesc !== undefined && lastDesc !== undefined) {
      expect(firstDesc).toBeGreaterThan(lastDesc);
    }
    for (let i = 0; i < descPrices.length - 1; i++) {
      const current = descPrices[i];
      const next = descPrices[i + 1];
      if (current !== undefined && next !== undefined) {
        expect(current).toBeGreaterThanOrEqual(next);
      }
    }
  }).toPass();

  await catalog.selectSortByLabel('Name (A - Z)');
  await expect(async () => {
    const names = (await catalog.productNames.allInnerTexts()).map((t) => t.trim().toLowerCase());
    expect(names.length).toBe(9);
    const firstName = names[0];
    const lastName = names[names.length - 1];
    if (firstName !== undefined && lastName !== undefined) {
      expect(firstName.localeCompare(lastName)).toBeLessThan(0);
    }
    for (let i = 0; i < names.length - 1; i++) {
      const current = names[i];
      const next = names[i + 1];
      if (current !== undefined && next !== undefined) {
        expect(current.localeCompare(next)).toBeLessThanOrEqual(0);
      }
    }
  }).toPass();
});

test('TC-CAT-18 New in PR 5: Product card image is visible and loaded for Slip Joint Pliers', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.search('pliers');
  const slipJointCard = catalog.productCards.filter({ hasText: 'Slip Joint Pliers' });
  await expect(slipJointCard).toHaveCount(1);
  const img = slipJointCard.locator('img.card-img-top');
  await expect(img).toBeVisible();
  const isLoaded = await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);
  expect(isLoaded).toBe(true);
});

test('TC-CAT-19 New in PR 5: Catalog sidebar displays correct Sort and Search labels without broken images', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await expect(catalog.filtersPanel.locator('h4.grid-title').first()).toHaveText('Sort');
  await expect(catalog.searchSubmit).toHaveText('Search');
  const allSidebarImagesLoaded = await catalog.filtersPanel
    .locator('img')
    .evaluateAll((imgs: HTMLImageElement[]) => imgs.every((img) => img.complete && img.naturalWidth > 0));
  expect(allSidebarImagesLoaded).toBe(true);
});

test('TC-CAT-21 New in PR 5: Eco-friendly filter displays only products with CO2 rating A or B', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await catalog.toggleEcoFriendlyFilter();
  await expect(async () => {
    const activeRatings = await catalog.co2RatingBadges.locator('.co2-letter.active').allInnerTexts();
    expect(activeRatings.length).toBeGreaterThan(0);
    for (const rating of activeRatings) {
      expect(['A', 'B']).toContain(rating.trim());
    }
  }).toPass();
});

test('TC-CAT-22 New in PR 5: Product card titles are left-aligned without text-end class', async ({ page }) => {
  const catalog = new CatalogPage(page);
  await expect(catalog.productCards.locator('[data-test="product-name"].text-end')).toHaveCount(0);
});
