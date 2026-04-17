import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { currency } from '@anita-platform/shared-utils';
import { CartService } from '../../core/cart.service';
import { StoreApiService } from '../../core/store-api.service';

@Component({
  selector: 'app-product-detail-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="stack" *ngIf="product() as data">
      <a routerLink="/catalog" class="outline-btn" style="width: fit-content;">Volver</a>

      <section class="detail-layout">
        <article class="detail-gallery">
          <img *ngIf="data.imageUrl; else detailFallback" [src]="imageUrl(data.imageUrl)" [alt]="data.name" />
          <ng-template #detailFallback>
            <div class="detail-placeholder">{{ fallbackTitle(data.name) }}</div>
          </ng-template>
        </article>

        <article class="surface" style="display: grid; gap: 18px; align-content: start;">
          <span class="pill">{{ data.category?.name || 'Producto' }}</span>
          <h1 style="margin: 0; font-size: clamp(2.1rem, 5vw, 3.2rem); line-height: 0.94;">{{ data.name }}</h1>
          <p class="muted">{{ data.longDescription || data.shortDescription || 'Listo para tu mesa.' }}</p>
          <div class="section-title">
            <p class="price-tag">{{ headlinePrice(data) }}</p>
            <a routerLink="/cart" class="outline-btn">Carrito</a>
          </div>
          <div class="packaging-grid">
            <article class="packaging-card" *ngFor="let packaging of data.packagingOptions">
              <div class="section-title">
                <div>
                  <strong>{{ packaging.name }}</strong>
                  <p class="muted" style="margin: 6px 0 0;">{{ packaging.description || 'Presentacion lista para compra.' }}</p>
                </div>
                <strong>{{ currencyLabel(packaging.price) }}</strong>
              </div>
              <button class="primary-btn" type="button" (click)="addToCart(data, packaging)">Agregar</button>
            </article>
          </div>
        </article>
      </section>
    </section>
  `,
})
export class ProductDetailPageComponent {
  private readonly api = inject(StoreApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly cart = inject(CartService);

  readonly product = signal<any | null>(null);

  constructor() {
    this.api.product(this.route.snapshot.paramMap.get('id') ?? '').subscribe((response) => this.product.set(response));
  }

  addToCart(product: any, packaging: any) {
    this.cart.add({
      productId: product.id,
      packagingId: packaging.id,
      name: product.name,
      packagingName: packaging.name,
      quantity: 1,
      price: Number(packaging.price),
    });
  }

  headlinePrice(product: any) {
    const rawValue = product?.price ?? product?.packagingOptions?.[0]?.price;
    return rawValue === null || rawValue === undefined ? 'Sin precio' : currency(Number(rawValue));
  }

  currencyLabel(value: string | number) {
    return currency(Number(value));
  }

  fallbackTitle(value: string) {
    return value.split(' ').slice(0, 2).join('\n');
  }

  imageUrl(value?: string | null) {
    return this.api.resolveAssetUrl(value);
  }
}
