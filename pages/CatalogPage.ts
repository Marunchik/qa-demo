import { Locator, Page } from '@playwright/test';

export class CatalogPage {
  readonly page: Page;
  readonly filtersPanel: Locator;
  readonly searchInput: Locator;
  readonly searchSubmit: Locator;
  readonly searchReset: Locator;
  readonly searchCaption: Locator;
  readonly noResultsMessage: Locator;
  readonly sortSelect: Locator;
  readonly ecoFriendlyCheckbox: Locator;
  readonly productCards: Locator;
  readonly productNames: Locator;
  readonly productPrices: Locator;
  readonly co2RatingBadges: Locator;
  readonly minPriceSlider: Locator;
  readonly maxPriceSlider: Locator;

  constructor(page: Page) {
    this.page = page;
    this.filtersPanel = page.locator('div[data-test="filters"]');
    this.searchInput = page.getByTestId('search-query');
    this.searchSubmit = page.getByTestId('search-submit');
    this.searchReset = page.getByTestId('search-reset');
    this.searchCaption = page.getByTestId('search-caption');
    this.noResultsMessage = page.getByTestId('no-results');
    this.sortSelect = page.getByTestId('sort');
    this.ecoFriendlyCheckbox = page.getByTestId('eco-friendly-filter');
    this.productCards = page.locator('a[data-test^="product-"]');
    this.productNames = page.getByTestId('product-name');
    this.productPrices = page.getByTestId('product-price');
    this.co2RatingBadges = page.getByTestId('co2-rating-badge');
    this.minPriceSlider = page.getByRole('slider').nth(0);
    this.maxPriceSlider = page.getByRole('slider').nth(1);
  }

  async open(): Promise<void> {
    await this.page.goto('/');
  }

  async search(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.searchSubmit.click();
  }

  async selectSortByLabel(label: string): Promise<void> {
    await Promise.all([
      this.page.waitForResponse((res) => res.url().includes('/products') && res.status() === 200),
      this.sortSelect.selectOption({ label }),
    ]);
  }

  async toggleEcoFriendlyFilter(): Promise<void> {
    await Promise.all([
      this.page.waitForResponse((res) => res.url().includes('/products') && res.status() === 200),
      this.ecoFriendlyCheckbox.check(),
    ]);
  }

  async setSliderThumb(thumb: Locator, targetValue: number): Promise<void> {
    await thumb.focus();
    const current = Number(await thumb.getAttribute('aria-valuenow'));
    const steps = targetValue - current;
    const key = steps > 0 ? 'ArrowRight' : 'ArrowLeft';
    for (let i = 0; i < Math.abs(steps); i++) {
      await this.page.keyboard.press(key);
    }
  }

  async setPriceRange(min: number, max: number): Promise<void> {
    await this.setSliderThumb(this.minPriceSlider, min);
    await this.setSliderThumb(this.maxPriceSlider, max);
  }

  async openProduct(name: string): Promise<void> {
    await this.productCards.filter({ hasText: name }).first().click();
  }

  async getDisplayedPrices(): Promise<number[]> {
    const texts = await this.productPrices.allInnerTexts();
    return texts.map((text) => Number(text.replace(/[^0-9.]/g, '')));
  }
}
