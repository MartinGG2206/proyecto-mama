import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { currency } from '@anita-platform/shared-utils';
import { StoreApiService } from '../../core/store-api.service';

@Component({
  selector: 'app-catalog-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="stack">
      <article class="hero" style="min-height: 280px;">
        <div class="hero-copy">
          <span class="pill">Catalogo</span>
          <h1>Elige rapido. Compra limpio.</h1>
          <p>Waffles, pandequesos y nuevas salidas en una vitrina mas visual.</p>
        </div>
        <div class="hero-visual">
          <article class="hero-product-card">
            <p class="price-tag">{{ products().length }}</p>
            <p class="muted">referencias visibles</p>
            <a class="dark-btn" routerLink="/cart">Ir al carrito</a>
          </article>
        </div>
      </article>

      <form class="catalog-toolbar" [formGroup]="form" (ngSubmit)="applySearch()">
        <input formControlName="search" placeholder="Busca por nombre o SKU" />
        <button class="dark-btn" type="submit">Buscar</button>
      </form>

      <section class="catalog-grid" *ngIf="products().length > 0; else emptyState">
        <article class="catalog-card" *ngFor="let product of products()">
          <a [routerLink]="['/products', product.id]" style="display: grid; gap: 14px; text-decoration: none;">
            <div class="product-image">
              <img *ngIf="product.imageUrl; else fallbackImage" [src]="imageUrl(product.imageUrl)" [alt]="product.name" />
              <ng-template #fallbackImage>
                <div class="product-fallback">{{ fallbackTitle(product.name) }}</div>
              </ng-template>
            </div>
            <div style="display: grid; gap: 8px;">
              <span class="pill">{{ product.category?.name || 'Producto' }}</span>
              <h3 style="margin: 0;">{{ product.name }}</h3>
              <p class="muted">{{ product.shortDescription || 'Listo para ordenar.' }}</p>
            </div>
            <div class="section-title">
              <span class="price-tag">{{ productPrice(product) }}</span>
              <span class="primary-btn">Ver</span>
            </div>
          </a>
        </article>
      </section>

      <ng-template #emptyState>
        <section class="minimal-card">
          <h2>No hay productos publicados</h2>
          <p class="muted">Vuelve pronto o crea tu cuenta para quedar listo cuando se active el catalogo.</p>
          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            <a class="primary-btn" routerLink="/register">Crear cuenta</a>
            <a class="outline-btn" routerLink="/help">Contactar</a>
          </div>
        </section>
      </ng-template>
    </section>
  `,
})
export class CatalogPageComponent {
  private readonly api = inject(StoreApiService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly products = signal<any[]>([]);
  readonly form = this.fb.group({ search: [''] });

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const search = params.get('search') ?? '';
      this.form.patchValue({ search }, { emitEvent: false });
      this.load(search);
    });
  }

  applySearch() {
    const search = (this.form.value.search ?? '').trim();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: search ? { search } : {},
      queryParamsHandling: '',
    });
  }

  load(search = '') {
    this.api.catalog(search).subscribe((response) => this.products.set(response.data));
  }

  productPrice(product: any) {
    const rawValue = product?.price ?? product?.packagingOptions?.[0]?.price;
    return rawValue === null || rawValue === undefined ? 'Sin precio' : currency(Number(rawValue));
  }

  fallbackTitle(value: string) {
    return value.split(' ').slice(0, 2).join('\n');
  }

  imageUrl(value?: string | null) {
    return this.api.resolveAssetUrl(value);
  }
}
