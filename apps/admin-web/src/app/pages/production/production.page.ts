import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-production-page',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  template: `
    <section class="page-card">
      <div class="page-header">
        <div>
          <p class="eyebrow">Produccion</p>
          <h2>Ingredientes, lotes y stock</h2>
        </div>
      </div>

      <p class="error" *ngIf="error()">{{ error() }}</p>

      <div class="grid-2" style="margin-bottom: 18px;">
        <article class="page-card">
          <h3>Nuevo ingrediente</h3>
          <form class="form-grid" [formGroup]="ingredientForm" (ngSubmit)="saveIngredient()">
            <input formControlName="name" placeholder="Nombre" />
            <input formControlName="slug" placeholder="Slug" />
            <input formControlName="sku" placeholder="SKU" />
            <select formControlName="unit">
              <option value="G">g</option>
              <option value="ML">ml</option>
            </select>
            <select formControlName="supplierId">
              <option value="">Proveedor principal</option>
              <option *ngFor="let supplier of suppliers()" [value]="supplier.id">{{ supplier.name }}</option>
            </select>
            <textarea formControlName="description" placeholder="Descripcion del ingrediente"></textarea>
            <button class="primary-btn" type="submit">Crear ingrediente</button>
          </form>
        </article>

        <article class="page-card">
          <h3>Inventario base de ingredientes</h3>
          <div *ngFor="let ingredient of ingredientStockSummary()" style="padding: 12px 0; border-bottom: 1px solid #edf0ec;">
            <strong>{{ ingredient.name }}</strong>
            <p class="muted">
              Disponible {{ ingredient.totalAvailable | number:'1.0-2' }} {{ ingredient.unit === 'ML' ? 'ml' : 'g' }}
            </p>
          </div>
        </article>
      </div>

      <div class="grid-2" style="margin-bottom: 18px;">
        <article class="page-card">
          <h3>Registrar lote de ingrediente</h3>
          <form class="form-grid" [formGroup]="ingredientLotForm" (ngSubmit)="saveIngredientLot()">
            <select formControlName="ingredientId">
              <option value="">Ingrediente</option>
              <option *ngFor="let ingredient of ingredients()" [value]="ingredient.id">{{ ingredient.name }}</option>
            </select>
            <select formControlName="supplierId">
              <option value="">Proveedor</option>
              <option *ngFor="let supplier of suppliers()" [value]="supplier.id">{{ supplier.name }}</option>
            </select>
            <input formControlName="receivedAt" type="date" />
            <input formControlName="expiresAt" type="date" />
            <label class="field-stack">
              <span class="field-label">Cantidad recibida</span>
              <input formControlName="receivedQuantity" type="number" step="0.01" placeholder="Cantidad recibida" />
              <p class="field-help">Cantidad total que llego en este lote, en {{ ingredientLotUnitLabel() }}. Aqui no va dinero ni stock de producto final.</p>
            </label>
            <label class="field-stack">
              <span class="field-label">Cantidad disponible</span>
              <input formControlName="availableQuantity" type="number" step="0.01" placeholder="Cantidad disponible" />
              <p class="field-help">Cantidad de ese mismo lote que sigue usable hoy, en {{ ingredientLotUnitLabel() }}.</p>
            </label>
            <label class="field-stack">
              <span class="field-label">Costo unitario</span>
              <input formControlName="unitCost" type="number" step="0.01" placeholder="Costo unitario" />
              <p class="field-help">Costo por cada {{ ingredientLotUnitLabel() }} del ingrediente. Ejemplo: costo por gramo o por ml.</p>
            </label>
            <label class="field-stack">
              <span class="field-label">Costo total</span>
              <input formControlName="totalCost" type="number" step="0.01" placeholder="Costo total" />
              <p class="field-help">Valor pagado por todo el lote completo del ingrediente.</p>
            </label>
            <textarea formControlName="notes" placeholder="Notas del lote"></textarea>
            <button class="primary-btn" type="submit">Crear lote de ingrediente</button>
          </form>
        </article>

        <article class="page-card">
          <h3>Ultimos lotes de ingredientes</h3>
          <table *ngIf="ingredientLots().length">
            <thead><tr><th>Codigo</th><th>Ingrediente</th><th>Disponible</th><th>Vence</th></tr></thead>
            <tbody>
              <tr *ngFor="let lot of ingredientLots()">
                <td>{{ lot.code }}</td>
                <td>{{ lot.ingredient?.name }}</td>
                <td>{{ lot.availableQuantity }}</td>
                <td>{{ lot.expiresAt ? (lot.expiresAt | date:'mediumDate') : 'Sin fecha' }}</td>
              </tr>
            </tbody>
          </table>
        </article>
      </div>

      <div class="grid-2" style="margin-bottom: 18px;">
        <article class="page-card">
          <h3>Registrar lote de producto</h3>
          <form class="form-grid" [formGroup]="form" (ngSubmit)="save()">
            <select formControlName="productId">
              <option value="">Producto</option>
              <option *ngFor="let product of products()" [value]="product.id">{{ product.name }}</option>
            </select>
            <input formControlName="producedAt" type="date" />
            <input formControlName="expiresAt" type="date" />
            <label class="field-stack">
              <span class="field-label">Unidades planeadas</span>
              <input formControlName="plannedUnits" type="number" placeholder="Unidades planeadas" />
              <p class="field-help">Cuantas unidades esperabas producir en este lote antes de fabricarlo.</p>
            </label>
            <label class="field-stack">
              <span class="field-label">Unidades producidas</span>
              <input formControlName="producedUnits" type="number" placeholder="Unidades producidas" />
              <p class="field-help">Cuantas unidades salieron realmente del proceso.</p>
            </label>
            <label class="field-stack">
              <span class="field-label">Unidades disponibles</span>
              <input formControlName="availableUnits" type="number" placeholder="Unidades disponibles" />
              <p class="field-help">Cuantas unidades de este lote siguen libres para vender o asignar pedidos.</p>
            </label>
            <label class="field-stack">
              <span class="field-label">Costo unitario</span>
              <input formControlName="unitCost" type="number" step="0.01" placeholder="Costo unitario" />
              <p class="field-help">Costo estimado por cada unidad terminada del producto.</p>
            </label>
            <label class="field-stack">
              <span class="field-label">Costo total</span>
              <input formControlName="totalCost" type="number" step="0.01" placeholder="Costo total" />
              <p class="field-help">Costo total acumulado del lote completo de producto terminado.</p>
            </label>
            <textarea formControlName="notes" placeholder="Notas del lote"></textarea>
            <button class="primary-btn" type="submit">Crear lote</button>
          </form>
        </article>

        <article class="page-card">
          <h3>Stock agregado de productos</h3>
          <div *ngFor="let stock of stockSummary()" style="padding: 12px 0; border-bottom: 1px solid #edf0ec;">
            <strong>{{ stock.productName }}</strong>
            <p class="muted">Disponible {{ stock.totalAvailable }} | Reservado {{ stock.totalReserved }}</p>
          </div>
        </article>
      </div>

      <div class="grid-2">
        <article class="page-card">
          <h3>Lotes de producto</h3>
          <table *ngIf="lots().length">
            <thead><tr><th>Codigo</th><th>Producto</th><th>Disponible</th><th>Vence</th><th></th></tr></thead>
            <tbody>
              <tr *ngFor="let lot of lots()">
                <td>{{ lot.code }}</td>
                <td>{{ lot.product?.name }}</td>
                <td>{{ lot.availableUnits }}</td>
                <td>{{ lot.expiresAt | date:'mediumDate' }}</td>
                <td><a [routerLink]="['/production', lot.id]">Ver</a></td>
              </tr>
            </tbody>
          </table>
        </article>

        <article class="page-card">
          <h3>Sugerencias de produccion</h3>
          <div *ngFor="let suggestion of suggestions()" style="padding: 12px 0; border-bottom: 1px solid #edf0ec;">
            <strong>{{ suggestion.productName }}</strong>
            <p class="muted">Stock {{ suggestion.currentStock }} | Comprometido {{ suggestion.committedOrders }}</p>
            <span class="status">Sugerido {{ suggestion.suggestedProduction }}</span>
          </div>
        </article>
      </div>
    </section>
  `,
  styles: [
    `
      .field-stack {
        display: grid;
        gap: 8px;
      }

      .field-label {
        font-size: 0.78rem;
        font-weight: 800;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--admin-muted);
      }

      .field-help {
        margin: 0;
        font-size: 0.88rem;
        color: var(--admin-muted);
      }
    `,
  ],
})
export class ProductionPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);

  readonly lots = signal<any[]>([]);
  readonly stockSummary = signal<any[]>([]);
  readonly products = signal<any[]>([]);
  readonly suppliers = signal<any[]>([]);
  readonly suggestions = signal<any[]>([]);
  readonly ingredients = signal<any[]>([]);
  readonly ingredientLots = signal<any[]>([]);
  readonly ingredientStockSummary = signal<any[]>([]);
  readonly error = signal('');

  readonly form = this.fb.group({
    productId: ['', Validators.required],
    producedAt: [new Date().toISOString().slice(0, 10), Validators.required],
    expiresAt: ['', Validators.required],
    plannedUnits: [0, Validators.required],
    producedUnits: [0, Validators.required],
    availableUnits: [0, Validators.required],
    unitCost: [0],
    totalCost: [0],
    notes: [''],
  });

  readonly ingredientForm = this.fb.group({
    name: ['', Validators.required],
    slug: ['', Validators.required],
    sku: ['', Validators.required],
    unit: ['G', Validators.required],
    supplierId: [''],
    description: [''],
  });

  readonly ingredientLotForm = this.fb.group({
    ingredientId: ['', Validators.required],
    supplierId: [''],
    receivedAt: [new Date().toISOString().slice(0, 10), Validators.required],
    expiresAt: [''],
    receivedQuantity: [0, Validators.required],
    availableQuantity: [0, Validators.required],
    unitCost: [0],
    totalCost: [0],
    notes: [''],
  });

  constructor() {
    this.load();
  }

  load() {
    forkJoin([
      this.api.lots(),
      this.api.stockSummary(),
      this.api.products(),
      this.api.suppliers(),
      this.api.productionSuggestions(),
      this.api.ingredients(),
      this.api.ingredientLots(),
      this.api.ingredientStockSummary(),
    ]).subscribe({
      next: ([lots, stock, products, suppliers, suggestions, ingredients, ingredientLots, ingredientStock]) => {
        this.lots.set(lots.data);
        this.stockSummary.set(stock);
        this.products.set(products.data);
        this.suppliers.set(suppliers.data);
        this.suggestions.set(suggestions);
        this.ingredients.set(ingredients.data);
        this.ingredientLots.set(ingredientLots.data);
        this.ingredientStockSummary.set(ingredientStock);
        this.error.set('');
      },
      error: (error) => {
        this.error.set(error?.error?.message || 'No fue posible cargar produccion');
      },
    });
  }

  ingredientLotUnitLabel() {
    const ingredientId = this.ingredientLotForm.get('ingredientId')?.value;
    const ingredient = this.ingredients().find((item) => item.id === ingredientId);
    return ingredient?.unit === 'ML' ? 'ml' : 'g';
  }

  saveIngredient() {
    if (this.ingredientForm.invalid) {
      return;
    }

    this.api.createIngredient(this.ingredientForm.getRawValue()).subscribe({
      next: () => {
        this.ingredientForm.reset({
          name: '',
          slug: '',
          sku: '',
          unit: 'G',
          supplierId: '',
          description: '',
        });
        this.load();
      },
      error: (error) => {
        this.error.set(error?.error?.message || 'No fue posible crear el ingrediente');
      },
    });
  }

  saveIngredientLot() {
    if (this.ingredientLotForm.invalid) {
      return;
    }

    const value = this.ingredientLotForm.getRawValue();
    this.api.createIngredientLot({
      ...value,
      receivedAt: `${value.receivedAt}T00:00:00.000Z`,
      expiresAt: value.expiresAt ? `${value.expiresAt}T00:00:00.000Z` : undefined,
      receivedQuantity: Number(value.receivedQuantity),
      availableQuantity: Number(value.availableQuantity),
      unitCost: Number(value.unitCost ?? 0),
      totalCost: Number(value.totalCost ?? 0),
    }).subscribe({
      next: () => {
        this.ingredientLotForm.patchValue({
          ingredientId: '',
          supplierId: '',
          receivedAt: new Date().toISOString().slice(0, 10),
          expiresAt: '',
          receivedQuantity: 0,
          availableQuantity: 0,
          unitCost: 0,
          totalCost: 0,
          notes: '',
        });
        this.load();
      },
      error: (error) => {
        this.error.set(error?.error?.message || 'No fue posible crear el lote de ingrediente');
      },
    });
  }

  save() {
    if (this.form.invalid) {
      return;
    }

    const value = this.form.getRawValue();
    this.api.createLot({
      ...value,
      producedAt: `${value.producedAt}T00:00:00.000Z`,
      expiresAt: `${value.expiresAt}T00:00:00.000Z`,
      plannedUnits: Number(value.plannedUnits),
      producedUnits: Number(value.producedUnits),
      availableUnits: Number(value.availableUnits),
      unitCost: Number(value.unitCost ?? 0),
      totalCost: Number(value.totalCost ?? 0),
    }).subscribe({
      next: () => {
        this.form.patchValue({
          productId: '',
          producedAt: new Date().toISOString().slice(0, 10),
          expiresAt: '',
          plannedUnits: 0,
          producedUnits: 0,
          availableUnits: 0,
          unitCost: 0,
          totalCost: 0,
          notes: '',
        });
        this.load();
      },
      error: (error) => {
        this.error.set(error?.error?.message || 'No fue posible crear el lote');
      },
    });
  }
}
