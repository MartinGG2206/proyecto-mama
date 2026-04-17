import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { currency } from '@anita-platform/shared-utils';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-products-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card">
      <div class="page-header">
        <div>
          <p class="eyebrow">Productos</p>
          <h2>Catalogo operativo</h2>
        </div>
        <a class="primary-btn" routerLink="/products/new">Nuevo producto</a>
      </div>

      <form class="toolbar" [formGroup]="form" (ngSubmit)="load()">
        <input formControlName="search" placeholder="Buscar por nombre o SKU" />
        <button type="submit">Buscar</button>
      </form>

      <table *ngIf="products().length">
        <thead><tr><th>Vista</th><th>Producto</th><th>SKU</th><th>Precio</th><th>Stock</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let product of products()">
            <td>
              <div style="width: 62px; height: 62px; border-radius: 16px; overflow: hidden; background: linear-gradient(135deg, #efe1b2, #d6f0df); display: grid; place-items: center; font-weight: 800; color: #214536;">
                <img *ngIf="product.imageUrl; else imageFallback" [src]="imageUrl(product.imageUrl)" [alt]="product.name" style="width: 100%; height: 100%; object-fit: cover;" />
                <ng-template #imageFallback>{{ initials(product.name) }}</ng-template>
              </div>
            </td>
            <td>{{ product.name }}</td>
            <td>{{ product.sku }}</td>
            <td>{{ formatPrice(product.price) }}</td>
            <td>{{ product.stockSummary?.availableUnits ?? 0 }}</td>
            <td><span class="status">{{ product.isActive ? 'Activo' : 'Inactivo' }}</span></td>
            <td><a [routerLink]="['/products', product.id]">Editar</a></td>
          </tr>
        </tbody>
      </table>
    </section>
  `,
})
export class ProductsPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);

  readonly products = signal<any[]>([]);
  readonly form = this.fb.group({ search: [''] });

  constructor() {
    this.load();
  }

  load() {
    this.api.products(this.form.value.search ?? '').subscribe((response) => this.products.set(response.data));
  }

  initials(value: string) {
    return value
      .split(' ')
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  imageUrl(value?: string | null) {
    return this.api.resolveAssetUrl(value);
  }

  formatPrice(value?: number | string | null) {
    return value === null || value === undefined || value === '' ? 'Sin precio' : currency(Number(value));
  }
}
