import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { currency } from '@anita-platform/shared-utils';
import { Observable, forkJoin, of } from 'rxjs';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-product-form-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card">
      <div class="page-header">
        <div>
          <p class="eyebrow">Producto</p>
          <h2>{{ isEdit() ? 'Editar producto' : 'Crear producto' }}</h2>
        </div>
        <a routerLink="/products">Volver</a>
      </div>

      <p class="error" *ngIf="saveError()">{{ saveError() }}</p>

      <form
        class="form-grid"
        [formGroup]="form"
        (ngSubmit)="save()"
        style="grid-template-columns: minmax(0, 1.3fr) minmax(320px, 0.7fr); align-items: start;"
      >
        <div style="display: grid; gap: 16px;">
          <input formControlName="name" placeholder="Nombre" (input)="onNameInput()" />

          <div style="display: grid; gap: 8px;">
            <input formControlName="slug" placeholder="Slug" (input)="slugEdited.set(true)" />
            <p class="muted" style="margin: 0;">Usa minusculas, guiones y sin espacios. Ejemplo: <strong>pandequesos-tradicionales</strong></p>
          </div>

          <div style="display: grid; gap: 8px;">
            <input formControlName="sku" placeholder="SKU" (input)="skuEdited.set(true)" />
            <p class="muted" style="margin: 0;">Codigo interno unico para buscar e inventariar. Ejemplo: <strong>PANDEQ-TRAD-001</strong></p>
          </div>

          <div class="grid-2">
            <label class="field-stack">
              <span class="field-label">Precio base</span>
              <input formControlName="price" type="number" min="0" step="0.01" placeholder="Precio" />
              <p class="field-help">Valor de venta de la presentacion base del producto. Ejemplo: 18500.</p>
            </label>
            <label class="field-stack">
              <span class="field-label">Stock total disponible</span>
              <input formControlName="stock" type="number" min="0" step="1" placeholder="Stock actual" />
              <p class="field-help">Cantidad total de unidades listas para vender. Si ya hay lotes creados, este numero no puede quedar por debajo de ese stock.</p>
            </label>
          </div>

          <select formControlName="categoryId">
            <option value="">Selecciona categoria</option>
            <option *ngFor="let category of categories()" [value]="category.id">{{ category.name }}</option>
          </select>

          <div class="page-card" style="padding: 16px;">
            <p class="eyebrow">Imagen</p>
            <input type="file" accept="image/*" (change)="onFileSelected($event)" />
            <p class="muted" style="margin: 8px 0 0;">Subimos el archivo al servidor y guardamos solo la ruta en la base.</p>
            <p class="muted" *ngIf="uploadingImage()">Subiendo imagen...</p>
            <p class="error" *ngIf="uploadError()">{{ uploadError() }}</p>
          </div>

          <textarea formControlName="description" placeholder="Descripcion"></textarea>

          <article class="page-card" style="padding: 18px; display: grid; gap: 14px;">
            <div class="page-header" style="margin: 0;">
              <div>
                <p class="eyebrow">Receta privada</p>
                <h3 style="margin: 0;">Ingredientes y rendimiento</h3>
              </div>
              <button class="secondary-btn" type="button" (click)="applyAnitaRecipe()">
                Cargar receta Anita
              </button>
            </div>

            <div class="grid-2">
              <label class="field-stack">
                <span class="field-label">Unidades por receta</span>
                <input formControlName="recipeYieldUnits" type="number" min="1" step="1" placeholder="Unidades por receta" />
                <p class="field-help">Cuantas unidades finales produce una receta completa. No es stock.</p>
              </label>
              <label class="field-stack">
                <span class="field-label">Peso por unidad (g)</span>
                <input formControlName="unitWeightGrams" type="number" min="0" step="0.01" placeholder="Peso por unidad (g)" />
                <p class="field-help">Peso aproximado en gramos de una sola unidad terminada.</p>
              </label>
            </div>

            <p class="muted" style="margin: 0;">
              Estos datos solo viven en admin. No se exponen en el catalogo publico.
            </p>

            <div formArrayName="recipeItems" style="display: grid; gap: 12px;">
              <div
                *ngFor="let recipeItem of recipeItems.controls; let i = index"
                [formGroupName]="i"
                class="page-card"
                style="padding: 14px; display: grid; gap: 12px;"
              >
                <div class="grid-2">
                  <select formControlName="ingredientId">
                    <option value="">Ingrediente</option>
                    <option *ngFor="let ingredient of ingredients()" [value]="ingredient.id">
                      {{ ingredient.name }}
                    </option>
                  </select>
                  <div style="display: grid; gap: 8px;">
                    <div style="display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: center;">
                      <input formControlName="quantity" type="number" min="0" step="0.01" placeholder="Cantidad" />
                      <span class="status">{{ ingredientUnitLabel(recipeItem.get('ingredientId')?.value) }}</span>
                    </div>
                    <p class="field-help">{{ ingredientQuantityHelpText(recipeItem.get('ingredientId')?.value) }}</p>
                  </div>
                </div>
                <div style="display: flex; justify-content: flex-end;">
                  <button class="secondary-btn" type="button" (click)="removeRecipeItem(i)">Quitar</button>
                </div>
              </div>
            </div>

            <div style="display: flex; justify-content: flex-start;">
              <button class="secondary-btn" type="button" (click)="addRecipeItem()">Agregar ingrediente</button>
            </div>
          </article>

          <article class="page-card" style="padding: 18px; display: grid; gap: 14px;">
            <div class="page-header" style="margin: 0;">
              <div>
                <p class="eyebrow">Empaques</p>
                <h3 style="margin: 0;">Presentaciones para pedidos</h3>
              </div>
              <button class="secondary-btn" type="button" (click)="addPackagingItem()">
                Agregar empaque
              </button>
            </div>

            <p class="muted" style="margin: 0;">
              La presentacion base se crea desde el campo <strong>Precio base</strong>. En esta seccion agregas otros empaques del mismo producto.
            </p>

            <div formArrayName="packagingItems" style="display: grid; gap: 12px;">
              <div
                *ngFor="let packagingItem of packagingItems.controls; let i = index"
                [formGroupName]="i"
                class="page-card"
                style="padding: 14px; display: grid; gap: 12px;"
              >
                <div class="grid-2">
                  <label class="field-stack">
                    <span class="field-label">Nombre del empaque</span>
                    <input formControlName="name" placeholder="Nombre del empaque" />
                    <p class="field-help">Nombre visible de esta presentacion en pedidos.</p>
                  </label>
                  <label class="field-stack">
                    <span class="field-label">SKU del empaque</span>
                    <input formControlName="sku" placeholder="SKU del empaque" />
                    <p class="field-help">Codigo unico para identificar esta presentacion.</p>
                  </label>
                </div>

                <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px;">
                  <label class="field-stack">
                    <span class="field-label">Precio del empaque</span>
                    <input formControlName="price" type="number" min="0" step="0.01" placeholder="Precio" />
                    <p class="field-help">Valor de venta de esta presentacion especifica.</p>
                  </label>
                  <label class="field-stack">
                    <span class="field-label">Unidades por empaque</span>
                    <input formControlName="unitsPerPack" type="number" min="0" step="1" placeholder="Unidades por empaque" />
                    <p class="field-help">Cuantas unidades del producto van dentro de este empaque.</p>
                  </label>
                  <label class="field-stack">
                    <span class="field-label">Peso aprox. del empaque (g)</span>
                    <input formControlName="weightGrams" type="number" min="0" step="0.01" placeholder="Peso aprox. (g)" />
                    <p class="field-help">Peso total aproximado del empaque completo, en gramos.</p>
                  </label>
                </div>

                <label class="field-stack">
                  <span class="field-label">Descripcion interna</span>
                  <input formControlName="description" placeholder="Descripcion interna del empaque" />
                </label>

                <div style="display: flex; justify-content: flex-end;">
                  <button class="secondary-btn" type="button" (click)="removePackagingItem(i)">Quitar</button>
                </div>
              </div>
            </div>

            <p class="muted" style="margin: 0;" *ngIf="!packagingItems.length">
              Todavia no has agregado empaques adicionales para este producto.
            </p>
          </article>

          <button class="primary-btn" [disabled]="uploadingImage()" type="submit">
            {{ isEdit() ? 'Actualizar' : 'Crear' }}
          </button>
        </div>

        <aside style="display: grid; gap: 14px;">
          <article class="page-card" style="padding: 18px;">
            <p class="eyebrow">Preview</p>
            <div style="overflow: hidden; border-radius: 24px; aspect-ratio: 1 / 1; background: linear-gradient(135deg, #f3d260, #f7f0d1 52%, #d7ecdf); display: grid; place-items: center;">
              <img *ngIf="resolvedImageUrl(); else previewFallback" [src]="resolvedImageUrl()" [alt]="form.value.name || 'Producto'" style="width: 100%; height: 100%; object-fit: cover;" />
              <ng-template #previewFallback>
                <div style="padding: 16px; text-align: center; font-size: 1.7rem; font-weight: 800; color: #214536;">
                  {{ previewTitle() }}
                </div>
              </ng-template>
            </div>
            <h3 style="margin-bottom: 8px;">{{ form.value.name || 'Nombre del producto' }}</h3>
            <p style="margin: 0 0 8px; font-size: 1.1rem; font-weight: 800; color: #214536;">{{ previewPrice() }}</p>
            <p class="muted" style="margin: 0 0 8px;">{{ form.value.description || 'La imagen principal aparecera en el cliente y el catalogo.' }}</p>
            <p class="muted" style="margin: 0;">Stock: {{ form.value.stock ?? 0 }} | Rendimiento: {{ form.value.recipeYieldUnits || '-' }} unidades</p>
          </article>
        </aside>
      </form>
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
export class ProductFormPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly categories = signal<any[]>([]);
  readonly ingredients = signal<any[]>([]);
  readonly isEdit = signal(false);
  readonly uploadingImage = signal(false);
  readonly uploadError = signal('');
  readonly saveError = signal('');
  readonly slugEdited = signal(false);
  readonly skuEdited = signal(false);
  readonly deletedPackagingIds = signal<string[]>([]);

  readonly form = this.fb.group({
    name: ['', Validators.required],
    slug: ['', Validators.required],
    sku: ['', Validators.required],
    price: [null as number | null, [Validators.min(0)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    categoryId: ['', Validators.required],
    imageUrl: [''],
    description: [''],
    recipeYieldUnits: [36, [Validators.min(1)]],
    unitWeightGrams: [44, [Validators.min(0)]],
    recipeItems: this.fb.array([]),
    packagingItems: this.fb.array([]),
  });

  constructor() {
    forkJoin([this.api.categories(), this.api.ingredients()]).subscribe(
      ([categories, ingredients]) => {
        this.categories.set(categories.data);
        this.ingredients.set(ingredients.data);

        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
          this.isEdit.set(true);
          this.api.product(id).subscribe((product: any) => {
            this.form.patchValue(product);
            this.replaceRecipeItems(product.recipeItems ?? []);
            this.replacePackagingItems(this.additionalPackagingOptions(product.packagingOptions ?? []));
            this.deletedPackagingIds.set([]);
            this.slugEdited.set(true);
            this.skuEdited.set(true);
          });
        }
      },
    );

    if (!this.recipeItems.length) {
      this.addRecipeItem();
    }
  }

  get recipeItems() {
    return this.form.get('recipeItems') as FormArray;
  }

  get packagingItems() {
    return this.form.get('packagingItems') as FormArray;
  }

  resolvedImageUrl() {
    return this.api.resolveAssetUrl(this.form.value.imageUrl);
  }

  previewTitle() {
    return (this.form.value.name || 'Tu producto').split(' ').slice(0, 2).join(' ');
  }

  previewPrice() {
    const value = this.form.value.price;
    return value === null || value === undefined ? 'Sin precio' : currency(Number(value));
  }

  onNameInput() {
    const name = this.form.value.name ?? '';
    if (!this.slugEdited()) {
      this.form.patchValue({ slug: this.slugify(name) }, { emitEvent: false });
    }

    if (!this.skuEdited()) {
      this.form.patchValue({ sku: this.skuFromName(name) }, { emitEvent: false });
    }
  }

  addRecipeItem(item?: { ingredientId?: string; quantity?: number }) {
    this.recipeItems.push(
      this.fb.group({
        ingredientId: [item?.ingredientId ?? '', Validators.required],
        quantity: [item?.quantity ?? null, [Validators.required, Validators.min(0.01)]],
      }),
    );
  }

  addPackagingItem(item?: {
    id?: string;
    name?: string;
    sku?: string;
    description?: string;
    price?: number | null;
    unitsPerPack?: number | null;
    weightGrams?: number | null;
  }) {
    this.packagingItems.push(
      this.fb.group({
        id: [item?.id ?? ''],
        name: [item?.name ?? '', Validators.required],
        sku: [item?.sku ?? '', Validators.required],
        description: [item?.description ?? ''],
        price: [item?.price ?? null, [Validators.required, Validators.min(0)]],
        unitsPerPack: [item?.unitsPerPack ?? null, [Validators.min(0)]],
        weightGrams: [item?.weightGrams ?? null, [Validators.min(0)]],
      }),
    );
  }

  removeRecipeItem(index: number) {
    this.recipeItems.removeAt(index);
    if (!this.recipeItems.length) {
      this.addRecipeItem();
    }
  }

  removePackagingItem(index: number) {
    const id = this.packagingItems.at(index).get('id')?.value;
    if (id) {
      this.deletedPackagingIds.set([...this.deletedPackagingIds(), id]);
    }
    this.packagingItems.removeAt(index);
  }

  ingredientUnitLabel(ingredientId?: string | null) {
    const ingredient = this.ingredients().find((item) => item.id === ingredientId);
    if (!ingredient) {
      return 'Unidad';
    }

    return ingredient.unit === 'ML' ? 'ml' : 'g';
  }

  ingredientQuantityHelpText(ingredientId?: string | null) {
    const unit = this.ingredientUnitLabel(ingredientId);
    if (unit === 'Unidad') {
      return 'Cantidad del ingrediente usada en una receta completa.';
    }

    return `Cantidad del ingrediente que consume una receta completa, expresada en ${unit}.`;
  }

  applyAnitaRecipe() {
    const findIngredient = (slug: string) =>
      this.ingredients().find((ingredient) => ingredient.slug === slug);

    const recipe = [
      { ingredient: findIngredient('almidon'), quantity: 487.5 },
      { ingredient: findIngredient('queso-costeno'), quantity: 375 },
      { ingredient: findIngredient('queso-campesino'), quantity: 375 },
      { ingredient: findIngredient('azucar'), quantity: 45 },
      { ingredient: findIngredient('margarita'), quantity: 150 },
      { ingredient: findIngredient('leche'), quantity: 150 },
    ];

    if (recipe.some((item) => !item.ingredient)) {
      this.saveError.set('Faltan ingredientes base de Anita en el inventario. Ejecuta el seed o crea los ingredientes primero.');
      return;
    }

    this.saveError.set('');
    this.form.patchValue({
      recipeYieldUnits: 36,
      unitWeightGrams: 44,
    });
    this.replaceRecipeItems(
      recipe.map((item) => ({
        ingredientId: item.ingredient!.id,
        quantity: item.quantity,
      })),
    );
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.uploadingImage.set(true);
    this.uploadError.set('');

    this.api.uploadProductImage(file).subscribe({
      next: (response) => {
        this.form.patchValue({ imageUrl: response.imageUrl });
        this.uploadingImage.set(false);
      },
      error: (error) => {
        this.uploadError.set(error?.error?.message || 'No fue posible subir la imagen');
        this.uploadingImage.set(false);
      },
    });
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.recipeItems.controls.forEach((control) => control.markAllAsTouched());
      this.packagingItems.controls.forEach((control) => control.markAllAsTouched());
      return;
    }

    this.saveError.set('');
    const id = this.route.snapshot.paramMap.get('id');
    const { packagingItems: _packagingItems, ...formValue } = this.form.getRawValue();
    const payload = {
      ...formValue,
      price:
        this.form.value.price === null || this.form.value.price === undefined
          ? undefined
          : Number(this.form.value.price),
      stock: Number(this.form.value.stock ?? 0),
      recipeYieldUnits: Number(this.form.value.recipeYieldUnits ?? 1),
      unitWeightGrams:
        this.form.value.unitWeightGrams === null ||
        this.form.value.unitWeightGrams === undefined
          ? undefined
          : Number(this.form.value.unitWeightGrams),
      recipeItems: this.recipeItems.controls
        .map((control) => control.getRawValue())
        .filter((item: any) => item.ingredientId),
    };
    const request = id
      ? this.api.updateProduct(id, payload)
      : this.api.createProduct(payload);
    request.subscribe({
      next: (product: any) => {
        this.syncPackaging(product.id).subscribe({
          next: () => this.router.navigateByUrl('/products'),
          error: (error: any) => {
            this.saveError.set(error?.error?.message || 'El producto se guardo, pero no fue posible sincronizar los empaques');
          },
        });
      },
      error: (error) => {
        this.saveError.set(error?.error?.message || 'No fue posible guardar el producto');
      },
    });
  }

  private replaceRecipeItems(items: Array<{ ingredientId?: string; quantity?: number }>) {
    this.recipeItems.clear();
    if (!items.length) {
      this.addRecipeItem();
      return;
    }

    items.forEach((item) => this.addRecipeItem(item));
  }

  private replacePackagingItems(
    items: Array<{
      id?: string;
      name?: string;
      sku?: string;
      description?: string;
      price?: number | null;
      unitsPerPack?: number | null;
      weightGrams?: number | null;
    }>,
  ) {
    this.packagingItems.clear();
    items.forEach((item) => this.addPackagingItem(item));
  }

  private additionalPackagingOptions(packagingOptions: any[]) {
    return packagingOptions
      .filter((item) => !item.isDefault)
      .map((item) => ({
        id: item.id,
        name: item.name,
        sku: item.sku,
        description: item.description ?? '',
        price: item.price === null || item.price === undefined ? null : Number(item.price),
        unitsPerPack:
          item.unitsPerPack === null || item.unitsPerPack === undefined
            ? null
            : Number(item.unitsPerPack),
        weightGrams:
          item.weightGrams === null || item.weightGrams === undefined
            ? null
            : Number(item.weightGrams),
      }));
  }

  private syncPackaging(productId: string): Observable<unknown> {
    const requests = [
      ...this.packagingItems.controls.map((control) => {
        const item = control.getRawValue();
        const payload = {
          name: item.name,
          sku: item.sku,
          description: item.description || undefined,
          price: Number(item.price ?? 0),
          unitsPerPack:
            item.unitsPerPack === null || item.unitsPerPack === undefined || item.unitsPerPack === ''
              ? undefined
              : Number(item.unitsPerPack),
          weightGrams:
            item.weightGrams === null || item.weightGrams === undefined || item.weightGrams === ''
              ? undefined
              : Number(item.weightGrams),
        };

        return item.id
          ? this.api.updatePackaging(item.id, payload)
          : this.api.createPackaging({
              productId,
              ...payload,
            });
      }),
      ...this.deletedPackagingIds().map((id) => this.api.deletePackaging(id)),
    ];

    if (!requests.length) {
      return of(null);
    }

    return forkJoin(requests);
  }

  private slugify(value: string) {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
  }

  private skuFromName(value: string) {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
  }
}
