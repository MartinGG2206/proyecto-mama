import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminApiService } from '../../core/data.service';

type PackagingMap = Record<number, any[]>;

@Component({
  selector: 'app-order-form-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card order-form-shell">
      <div class="page-header">
        <div>
          <p class="eyebrow">Pedidos</p>
          <h2>{{ isEdit() ? 'Editar pedido' : 'Crear pedido manual' }}</h2>
          <p class="muted">
            {{ isEdit() ? 'Ajusta cliente, entrega, notas e items del pedido.' : 'Captura el cliente, la entrega y los items desde el panel admin.' }}
          </p>
        </div>
        <a routerLink="/orders">Volver</a>
      </div>

      <p class="error" *ngIf="error()">{{ error() }}</p>

      <form class="order-layout" [formGroup]="form" (ngSubmit)="save()">
        <section class="order-main">
          <article class="page-card section-card">
            <div class="section-head">
              <div>
                <p class="eyebrow">Cliente</p>
                <h3>Seleccion o captura</h3>
              </div>
            </div>

            <div class="mode-toggle">
              <button
                type="button"
                [class.active]="customerMode() === 'existing'"
                (click)="setCustomerMode('existing')"
              >
                Cliente existente
              </button>
              <button
                type="button"
                [class.active]="customerMode() === 'manual'"
                (click)="setCustomerMode('manual')"
              >
                Cliente nuevo o rapido
              </button>
            </div>

            <div class="form-grid" *ngIf="customerMode() === 'existing'; else manualCustomerTpl">
              <label class="full-span">
                <span>Cliente</span>
                <select formControlName="customerId">
                  <option value="">Selecciona un cliente</option>
                  <option *ngFor="let customer of customers()" [value]="customer.id">
                    {{ customer.firstName }} {{ customer.lastName }} | {{ customer.whatsapp || 'Sin WhatsApp' }}
                  </option>
                </select>
              </label>
              <p class="muted full-span" *ngIf="!customers().length">
                No hay clientes creados. Puedes usar la opcion manual.
              </p>
            </div>

            <ng-template #manualCustomerTpl>
              <div class="form-grid">
                <label>
                  <span>Nombre</span>
                  <input formControlName="customerFirstName" placeholder="Nombre" />
                </label>
                <label>
                  <span>Apellido</span>
                  <input formControlName="customerLastName" placeholder="Apellido" />
                </label>
                <label>
                  <span>WhatsApp</span>
                  <input formControlName="customerWhatsapp" placeholder="+57 300..." />
                </label>
                <p class="muted full-span" style="margin: 0;">
                  Este cliente no se guarda apenas llenas este bloque. Se crea en la base de datos cuando guardas el pedido completo.
                </p>
              </div>
            </ng-template>
          </article>

          <article class="page-card section-card">
            <div class="section-head">
              <div>
                <p class="eyebrow">Items</p>
                <h3>Productos del pedido</h3>
              </div>
              <button class="secondary-btn" type="button" (click)="addItem()">
                Agregar item
              </button>
            </div>

            <div class="items-list" formArrayName="items">
              <div
                class="item-row"
                *ngFor="let item of items.controls; let i = index"
                [formGroupName]="i"
              >
                <div class="item-grid">
                  <label>
                    <span>Producto</span>
                    <select formControlName="productId" (change)="onProductChange(i)">
                      <option value="">Selecciona producto</option>
                      <option *ngFor="let product of products()" [value]="product.id">
                        {{ product.name }}
                      </option>
                    </select>
                  </label>

                  <label>
                    <span>Empaque</span>
                    <select formControlName="packagingId">
                      <option value="">Selecciona empaque</option>
                      <option
                        *ngFor="let packaging of packagingOptions()[i] || []"
                        [value]="packaging.id"
                      >
                        {{ packaging.name }} | {{ packaging.price }}
                      </option>
                    </select>
                  </label>

                  <label>
                    <span>Cantidad</span>
                    <input formControlName="quantity" type="number" min="1" />
                    <p class="field-help">Numero de empaques o presentaciones de este item. Aqui no van gramos ni stock.</p>
                  </label>

                  <label>
                    <span>Subtotal</span>
                    <input [value]="itemSubtotal(i) | number: '1.0-0'" readonly />
                  </label>

                  <label class="full-span">
                    <span>Notas del item</span>
                    <input formControlName="notes" placeholder="Observaciones internas u operativas" />
                  </label>
                </div>

                <div class="item-actions">
                  <button
                    class="secondary-btn"
                    type="button"
                    (click)="removeItem(i)"
                    [disabled]="items.length === 1"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            </div>
          </article>

          <article class="page-card section-card">
            <div class="section-head">
              <div>
                <p class="eyebrow">Entrega</p>
                <h3>Programacion y direccion</h3>
              </div>
            </div>

            <div class="form-grid">
              <label>
                <span>Fecha y hora solicitada</span>
                <input formControlName="requestedDeliveryAt" type="datetime-local" />
              </label>
              <label>
                <span>Franja</span>
                <input formControlName="deliverySlot" placeholder="Ej. 8am - 11am" />
              </label>
              <label>
                <span>Nombre de entrega</span>
                <input formControlName="deliveryName" placeholder="Quien recibe" />
              </label>
              <label>
                <span>Telefono de entrega</span>
                <input formControlName="deliveryPhone" placeholder="+57 300..." />
              </label>
              <label class="full-span">
                <span>Direccion</span>
                <input formControlName="deliveryLine1" placeholder="Calle, carrera, numero" />
              </label>
              <label>
                <span>Complemento</span>
                <input formControlName="deliveryLine2" placeholder="Apto, oficina, torre" />
              </label>
              <label>
                <span>Barrio</span>
                <input formControlName="deliveryNeighborhood" placeholder="Barrio o zona" />
              </label>
              <label>
                <span>Ciudad</span>
                <input formControlName="deliveryCity" placeholder="Ciudad" />
              </label>
              <label>
                <span>Departamento</span>
                <input formControlName="deliveryState" placeholder="Departamento" />
              </label>
              <label class="full-span">
                <span>Referencias</span>
                <textarea formControlName="deliveryReferences" placeholder="Indicaciones para la entrega"></textarea>
              </label>
            </div>
          </article>

          <article class="page-card section-card">
            <div class="section-head">
              <div>
                <p class="eyebrow">Contexto</p>
                <h3>Origen y notas</h3>
              </div>
            </div>

            <div class="form-grid">
              <label>
                <span>Origen</span>
                <select formControlName="origin">
                  <option value="">Sin especificar</option>
                  <option value="MANUAL">Manual</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="PRESENTIAL">Presencial</option>
                  <option value="REFERRED">Referido</option>
                  <option value="OTHER">Otro</option>
                </select>
              </label>
              <label>
                <span>Referencia</span>
                <input formControlName="sourceReference" placeholder="Campana, vendedor, chat" />
              </label>
              <p class="muted full-span" style="margin: 0;">
                Toda esta seccion es opcional. Si la dejas vacia, el pedido igual se puede crear.
              </p>
              <label class="full-span">
                <span>Notas del pedido</span>
                <textarea formControlName="notes" placeholder="Notas visibles del pedido"></textarea>
              </label>
              <label class="full-span">
                <span>Notas internas</span>
                <textarea formControlName="internalNotes" placeholder="Notas solo para operacion"></textarea>
              </label>
            </div>
          </article>
        </section>

        <aside class="order-side">
          <article class="page-card summary-card">
            <p class="eyebrow">Resumen</p>
            <h3>{{ summaryTitle() }}</h3>
            <p class="muted">
              {{ items.length }} item(s) listos para confirmar desde admin.
            </p>

            <div class="summary-line">
              <span>Total estimado</span>
              <strong>{{ total() | number: '1.0-0' }}</strong>
            </div>

            <div class="summary-line">
              <span>Origen</span>
              <strong>{{ form.value.origin || 'MANUAL' }}</strong>
            </div>

            <div class="summary-line">
              <span>Captura</span>
              <strong>ASSISTED_BY_ADMIN</strong>
            </div>

            <button class="primary-btn" type="submit" [disabled]="loading() || !products().length">
              {{ loading() ? (isEdit() ? 'Guardando...' : 'Creando...') : (isEdit() ? 'Guardar cambios' : 'Crear pedido') }}
            </button>

            <p class="muted" *ngIf="!products().length">
              Necesitas al menos un producto con empaque activo para crear pedidos.
            </p>
          </article>
        </aside>
      </form>
    </section>
  `,
  styles: [
    `
      .order-form-shell {
        display: grid;
        gap: 18px;
      }

      .order-layout {
        display: grid;
        grid-template-columns: minmax(0, 1.65fr) minmax(320px, 0.75fr);
        gap: 18px;
        align-items: start;
      }

      .order-main {
        display: grid;
        gap: 18px;
      }

      .order-side {
        position: sticky;
        top: 20px;
      }

      .section-card {
        padding: 20px;
      }

      .section-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 16px;
      }

      .mode-toggle {
        display: inline-grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        padding: 6px;
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.65);
        border: 1px solid var(--admin-border);
        margin-bottom: 16px;
      }

      .mode-toggle button {
        min-height: 42px;
        border: 0;
        border-radius: 14px;
        background: transparent;
        color: var(--admin-muted);
        font-weight: 800;
        cursor: pointer;
      }

      .mode-toggle button.active {
        background: linear-gradient(135deg, var(--admin-primary), var(--admin-primary-2));
        color: #fffdf7;
      }

      .form-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }

      .form-grid label,
      .item-grid label {
        display: grid;
        gap: 8px;
      }

      .form-grid span,
      .item-grid span {
        font-size: 0.8rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.07em;
        color: var(--admin-muted);
      }

      .field-help {
        margin: 0;
        font-size: 0.88rem;
        color: var(--admin-muted);
        text-transform: none;
        letter-spacing: normal;
        font-weight: 500;
      }

      .full-span {
        grid-column: 1 / -1;
      }

      .items-list {
        display: grid;
        gap: 14px;
      }

      .item-row {
        display: grid;
        gap: 12px;
        padding: 16px;
        border: 1px solid var(--admin-border);
        border-radius: 22px;
        background: rgba(255, 255, 255, 0.5);
      }

      .item-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
      }

      .item-actions {
        display: flex;
        justify-content: flex-end;
      }

      .summary-card {
        display: grid;
        gap: 16px;
      }

      .summary-line {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid #e5ece3;
      }

      @media (max-width: 1180px) {
        .order-layout {
          grid-template-columns: 1fr;
        }

        .order-side {
          position: static;
        }
      }

      @media (max-width: 860px) {
        .item-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 720px) {
        .form-grid,
        .item-grid,
        .mode-toggle {
          grid-template-columns: 1fr;
        }

        .section-head {
          align-items: start;
          flex-direction: column;
        }
      }
    `,
  ],
})
export class OrderFormPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly customers = signal<any[]>([]);
  readonly products = signal<any[]>([]);
  readonly packagingOptions = signal<PackagingMap>({});
  readonly loading = signal(false);
  readonly error = signal('');
  readonly customerMode = signal<'existing' | 'manual'>('existing');
  readonly isEdit = signal(false);

  readonly form = this.fb.group({
    customerId: [''],
    customerFirstName: [''],
    customerLastName: [''],
    customerWhatsapp: [''],
    requestedDeliveryAt: [''],
    deliverySlot: [''],
    deliveryName: [''],
    deliveryPhone: [''],
    deliveryLine1: [''],
    deliveryLine2: [''],
    deliveryNeighborhood: [''],
    deliveryCity: [''],
    deliveryState: [''],
    deliveryReferences: [''],
    origin: [''],
    sourceReference: [''],
    notes: [''],
    internalNotes: [''],
    items: this.fb.array([this.createItemGroup()]),
  });

  readonly total = computed(() =>
    this.items.controls.reduce((sum, _, index) => sum + this.itemSubtotal(index), 0),
  );

  constructor() {
    this.applyCustomerValidators();

    forkJoin([this.api.customers(), this.api.products()]).subscribe({
      next: ([customers, products]) => {
        this.customers.set(customers.data);
        this.products.set(products.data);
        if (!customers.data.length) {
          this.customerMode.set('manual');
          this.applyCustomerValidators();
        }

        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
          this.isEdit.set(true);
          this.loadOrder(id);
        }
      },
      error: () => this.error.set('No fue posible cargar clientes y productos'),
    });
  }

  get items() {
    return this.form.get('items') as FormArray;
  }

  summaryTitle() {
    if (this.customerMode() === 'existing') {
      const customer = this.customers().find(
        (item) => item.id === this.form.value.customerId,
      );
      return customer
        ? `${customer.firstName} ${customer.lastName ?? ''}`.trim()
        : 'Pedido manual';
    }

    return (
      `${this.form.value.customerFirstName ?? ''} ${this.form.value.customerLastName ?? ''}`.trim() ||
      'Pedido manual'
    );
  }

  createItemGroup() {
    return this.fb.group({
      productId: ['', Validators.required],
      packagingId: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      notes: [''],
    });
  }

  setCustomerMode(mode: 'existing' | 'manual') {
    this.customerMode.set(mode);
    this.applyCustomerValidators();
    if (mode === 'existing') {
      this.form.patchValue({
        customerFirstName: '',
        customerLastName: '',
        customerWhatsapp: '',
      });
    } else {
      this.form.patchValue({ customerId: '' });
    }
  }

  addItem() {
    this.items.push(this.createItemGroup());
  }

  removeItem(index: number) {
    if (this.items.length === 1) {
      return;
    }

    this.items.removeAt(index);
    const nextOptions: PackagingMap = {};
    this.items.controls.forEach((_, currentIndex) => {
      nextOptions[currentIndex] = this.packagingOptions()[currentIndex] ?? [];
    });
    this.packagingOptions.set(nextOptions);
  }

  onProductChange(index: number) {
    const group = this.items.at(index);
    const productId = group.get('productId')?.value;
    group.patchValue({ packagingId: '' });

    if (!productId) {
      this.setPackagingOptions(index, []);
      return;
    }

    this.api.packagingByProduct(productId).subscribe({
      next: (packaging) => {
        this.setPackagingOptions(index, packaging);
        const defaultPackaging = packaging.find((item) => item.isDefault) ?? packaging[0];
        if (defaultPackaging) {
          group.patchValue({ packagingId: defaultPackaging.id });
        }
      },
      error: () => {
        this.setPackagingOptions(index, []);
        this.error.set('No fue posible cargar los empaques del producto');
      },
    });
  }

  itemSubtotal(index: number) {
    const group = this.items.at(index);
    const quantity = Number(group.get('quantity')?.value ?? 0);
    const packagingId = group.get('packagingId')?.value;
    const packaging = (this.packagingOptions()[index] ?? []).find(
      (item) => item.id === packagingId,
    );

    return quantity * Number(packaging?.price ?? 0);
  }

  save() {
    this.applyCustomerValidators();
    if (this.form.invalid || !this.items.length) {
      this.form.markAllAsTouched();
      this.items.controls.forEach((control) => control.markAllAsTouched());
      return;
    }

    const payload = this.buildPayload();
    this.loading.set(true);
    this.error.set('');

    const id = this.route.snapshot.paramMap.get('id');
    const request = id ? this.api.updateOrder(id, payload) : this.api.createOrder(payload);
    request.subscribe({
      next: (order) => {
        this.loading.set(false);
        this.router.navigate(['/orders', order.id]);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(error?.error?.message ?? 'No fue posible crear el pedido');
      },
    });
  }

  private buildPayload() {
    const raw = this.form.getRawValue();
    const payload: Record<string, unknown> = {
      origin: raw.origin || undefined,
      requestedDeliveryAt: raw.requestedDeliveryAt || undefined,
      deliverySlot: raw.deliverySlot || undefined,
      deliveryName: raw.deliveryName || undefined,
      deliveryPhone: raw.deliveryPhone || undefined,
      deliveryLine1: raw.deliveryLine1 || undefined,
      deliveryLine2: raw.deliveryLine2 || undefined,
      deliveryNeighborhood: raw.deliveryNeighborhood || undefined,
      deliveryCity: raw.deliveryCity || undefined,
      deliveryState: raw.deliveryState || undefined,
      deliveryReferences: raw.deliveryReferences || undefined,
      sourceReference: raw.sourceReference || undefined,
      notes: raw.notes || undefined,
      internalNotes: raw.internalNotes || undefined,
      items: raw.items.map((item: any) => ({
        productId: item.productId,
        packagingId: item.packagingId,
        quantity: Number(item.quantity),
        notes: item.notes || undefined,
      })),
    };

    if (this.customerMode() === 'existing') {
      payload['customerId'] = raw.customerId || undefined;
    } else {
      payload['customerFirstName'] = raw.customerFirstName || undefined;
      payload['customerLastName'] = raw.customerLastName || undefined;
      payload['customerWhatsapp'] = raw.customerWhatsapp || undefined;
    }

    return payload;
  }

  private setPackagingOptions(index: number, packaging: any[]) {
    this.packagingOptions.set({
      ...this.packagingOptions(),
      [index]: packaging,
    });
  }

  private loadOrder(id: string) {
    this.api.order(id).subscribe({
      next: async (order: any) => {
        this.items.clear();
        this.packagingOptions.set({});

        this.setCustomerMode('existing');
        this.form.patchValue({
          customerId: order.customerId,
          requestedDeliveryAt: this.toDateTimeLocal(order.requestedDeliveryAt),
          deliverySlot: order.deliverySlot ?? '',
          deliveryName: order.deliveryName ?? '',
          deliveryPhone: order.deliveryPhone ?? '',
          deliveryLine1: order.deliveryLine1 ?? '',
          deliveryLine2: order.deliveryLine2 ?? '',
          deliveryNeighborhood: order.deliveryNeighborhood ?? '',
          deliveryCity: order.deliveryCity ?? '',
          deliveryState: order.deliveryState ?? '',
          deliveryReferences: order.deliveryReferences ?? '',
          origin: order.origin ?? 'MANUAL',
          sourceReference: order.sourceReference ?? '',
          notes: order.notes ?? '',
          internalNotes: order.internalNotes ?? '',
        });

        for (const item of order.items ?? []) {
          const group = this.createItemGroup();
          group.patchValue({
            productId: item.productId,
            packagingId: item.packagingId,
            quantity: item.quantity,
            notes: item.notes ?? '',
          });
          this.items.push(group);
        }

        if (!this.items.length) {
          this.items.push(this.createItemGroup());
        }

        await Promise.all(
          this.items.controls.map(async (group, index) => {
            const productId = group.get('productId')?.value;
            if (!productId) {
              return;
            }

            const packaging = await new Promise<any[]>((resolve) => {
              this.api.packagingByProduct(productId).subscribe({
                next: (response) => resolve(response),
                error: () => resolve([]),
              });
            });

            this.setPackagingOptions(index, packaging);
            const packagingId = group.get('packagingId')?.value;
            if (!packaging.some((item) => item.id === packagingId)) {
              const defaultPackaging = packaging.find((item) => item.isDefault) ?? packaging[0];
              if (defaultPackaging) {
                group.patchValue({ packagingId: defaultPackaging.id });
              }
            }
          }),
        );
      },
      error: () => this.error.set('No fue posible cargar el pedido'),
    });
  }

  private toDateTimeLocal(value?: string | null) {
    if (!value) {
      return '';
    }

    const date = new Date(value);
    const offset = date.getTimezoneOffset();
    const adjusted = new Date(date.getTime() - offset * 60000);
    return adjusted.toISOString().slice(0, 16);
  }

  private applyCustomerValidators() {
    const customerIdControl = this.form.get('customerId');
    const firstNameControl = this.form.get('customerFirstName');
    const whatsappControl = this.form.get('customerWhatsapp');

    customerIdControl?.clearValidators();
    firstNameControl?.clearValidators();
    whatsappControl?.clearValidators();

    if (this.customerMode() === 'existing') {
      customerIdControl?.setValidators([Validators.required]);
    } else {
      firstNameControl?.setValidators([Validators.required]);
      whatsappControl?.setValidators([Validators.required]);
    }

    customerIdControl?.updateValueAndValidity({ emitEvent: false });
    firstNameControl?.updateValueAndValidity({ emitEvent: false });
    whatsappControl?.updateValueAndValidity({ emitEvent: false });
  }
}
