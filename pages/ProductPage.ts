import { type Locator, type Page } from '@playwright/test';

export class ProductPage {
  readonly name: Locator;
  readonly price: Locator;
  readonly relatedHeading: Locator;
  readonly relatedProducts: Locator;

  constructor(private readonly page: Page) {
    this.name = page.getByTestId('product-name');
    this.price = page.getByTestId('unit-price');
    this.relatedHeading = page.getByRole('heading', { name: 'Related products' });
    this.relatedProducts = page.locator('a.card');
  }
}
