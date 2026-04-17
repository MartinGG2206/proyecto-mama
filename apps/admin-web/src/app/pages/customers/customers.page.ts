import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-customers-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card customers-shell">
      <div class="page-header">
        <div>
          <p class="eyebrow">Clientes</p>
          <h2>Pantalla central de clientes</h2>
          <p class="muted">
            Busca, filtra y entra al detalle operativo sin mezclar la alta con
            la tabla principal.
          </p>
        </div>
        <button class="primary-btn" type="button" (click)="openCreateModal()">
          Crear cliente
        </button>
      </div>

      <form class="command-bar" [formGroup]="filtersForm" (ngSubmit)="load()">
        <label class="search-box">
          <span>Buscar</span>
          <input
            formControlName="search"
            placeholder="Nombre o WhatsApp"
          />
        </label>

        <label>
          <span>Estado</span>
          <select formControlName="segment">
            <option value="">Todos</option>
            <option value="NEW">Nuevo</option>
            <option value="ACTIVE">Activo</option>
            <option value="TO_CONTACT">Por contactar</option>
            <option value="AT_RISK">Riesgo</option>
            <option value="INACTIVE">Inactivo</option>
          </select>
        </label>

        <label>
          <span>Zona</span>
          <select formControlName="zone">
            <option value="">Todas</option>
            <option *ngFor="let zone of zones()" [value]="zone">
              {{ zone }}
            </option>
          </select>
        </label>

        <label>
          <span>Pedido</span>
          <select formControlName="orderState">
            <option value="">Todos</option>
            <option value="with-orders">Con pedidos</option>
            <option value="without-orders">Sin pedidos</option>
          </select>
        </label>

        <button type="submit">Aplicar</button>
      </form>

      <p class="error" *ngIf="error()">{{ error() }}</p>

      <div class="table-wrap" *ngIf="filteredCustomers().length; else emptyTpl">
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Telefono</th>
              <th>Zona</th>
              <th>Ult. pedido</th>
              <th>Dias s/compra</th>
              <th>Estado</th>
              <th>Pedidos</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let customer of filteredCustomers()">
              <td>
                <strong>{{ fullName(customer) }}</strong>
              </td>
              <td>{{ customer.whatsapp || 'Sin telefono' }}</td>
              <td>{{ zoneLabel(customer) }}</td>
              <td>{{ lastOrderLabel(customer) }}</td>
              <td>{{ daysWithoutPurchase(customer) }}</td>
              <td><span class="status">{{ segmentLabel(customer.segment) }}</span></td>
              <td>{{ customer._count?.orders ?? customer.totalOrders ?? 0 }}</td>
              <td>
                <a class="detail-link" [routerLink]="['/customers', customer.id]">
                  Ver detalle
                </a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <ng-template #emptyTpl>
        <article class="empty-state">
          <h3>Sin clientes para estos filtros</h3>
          <p class="muted">
            Ajusta la busqueda o crea un nuevo cliente desde el boton superior.
          </p>
          <p class="muted" style="margin-bottom: 0;">
            Si vienes desde Pedidos, recuerda que "Cliente nuevo o rapido" solo guarda el cliente cuando terminas de crear el pedido.
          </p>
        </article>
      </ng-template>
    </section>

    <div class="modal-backdrop" *ngIf="createModalOpen()" (click)="closeCreateModal()">
      <article class="modal-card" (click)="$event.stopPropagation()">
        <div class="page-header modal-header">
          <div>
            <p class="eyebrow">Nuevo cliente</p>
            <h3>Alta operativa</h3>
          </div>
          <button class="secondary-btn" type="button" (click)="closeCreateModal()">
            Cerrar
          </button>
        </div>

        <form class="modal-form" [formGroup]="createForm" (ngSubmit)="createCustomer()">
          <label>
            <span>Nombre</span>
            <input formControlName="firstName" placeholder="Nombre" />
          </label>
          <label>
            <span>Apellido</span>
            <input formControlName="lastName" placeholder="Apellido" />
          </label>
          <label class="full-span">
            <span>WhatsApp</span>
            <input formControlName="whatsapp" placeholder="+57 300..." />
          </label>
          <label class="full-span">
            <span>Notas</span>
            <textarea formControlName="notes" placeholder="Contexto comercial u operativo"></textarea>
          </label>
          <div class="modal-actions">
            <button class="secondary-btn" type="button" (click)="closeCreateModal()">
              Cancelar
            </button>
            <button class="primary-btn" type="submit" [disabled]="createLoading() || createForm.invalid">
              {{ createLoading() ? 'Creando...' : 'Guardar cliente' }}
            </button>
          </div>
        </form>
      </article>
    </div>
  `,
  styles: [
    `
      .customers-shell {
        display: grid;
        gap: 18px;
      }

      .command-bar {
        display: grid;
        grid-template-columns: minmax(280px, 2.3fr) repeat(3, minmax(160px, 1fr)) auto;
        gap: 12px;
        padding: 16px;
        border-radius: 24px;
        background: rgba(255, 255, 255, 0.56);
        border: 1px solid rgba(215, 224, 214, 0.9);
      }

      .command-bar label {
        display: grid;
        gap: 8px;
      }

      .command-bar span {
        font-size: 0.78rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--admin-muted);
      }

      .search-box {
        position: relative;
      }

      .table-wrap {
        overflow-x: auto;
      }

      .detail-link {
        font-weight: 700;
        text-underline-offset: 0.22em;
      }

      .empty-state {
        padding: 24px;
        border: 1px dashed var(--admin-border);
        border-radius: 24px;
        background: rgba(255, 255, 255, 0.4);
      }

      .modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(13, 24, 19, 0.34);
        display: grid;
        place-items: center;
        padding: 24px;
        z-index: 1000;
      }

      .modal-card {
        width: min(640px, 100%);
        padding: 24px;
        border-radius: 28px;
        background: #f8fbf7;
        box-shadow: 0 24px 60px rgba(20, 35, 27, 0.22);
        border: 1px solid rgba(255, 255, 255, 0.8);
      }

      .modal-header {
        margin-bottom: 18px;
      }

      .modal-form {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }

      .modal-form label {
        display: grid;
        gap: 8px;
      }

      .modal-form span {
        font-size: 0.83rem;
        font-weight: 700;
      }

      .full-span {
        grid-column: 1 / -1;
      }

      .modal-actions {
        grid-column: 1 / -1;
        display: flex;
        justify-content: flex-end;
        gap: 10px;
      }

      @media (max-width: 1080px) {
        .command-bar {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 720px) {
        .command-bar,
        .modal-form {
          grid-template-columns: 1fr;
        }

        .modal-actions {
          justify-content: stretch;
          flex-direction: column-reverse;
        }
      }
    `,
  ],
})
export class CustomersPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);

  readonly customers = signal<any[]>([]);
  readonly error = signal('');
  readonly createLoading = signal(false);
  readonly createModalOpen = signal(false);

  readonly filtersForm = this.fb.group({
    search: [''],
    segment: [''],
    zone: [''],
    orderState: [''],
  });

  readonly createForm = this.fb.group({
    firstName: ['', [Validators.required]],
    lastName: [''],
    whatsapp: ['', [Validators.required]],
    notes: [''],
  });

  readonly zones = computed(() => {
    const zoneSet = new Set<string>();
    for (const customer of this.customers()) {
      const zone = this.zoneLabel(customer);
      if (zone !== 'Sin zona') {
        zoneSet.add(zone);
      }
    }

    return Array.from(zoneSet).sort();
  });

  readonly filteredCustomers = computed(() => {
    const { segment, zone, orderState } = this.filtersForm.getRawValue();

    return this.customers().filter((customer) => {
      const matchesSegment = !segment || customer.segment === segment;
      const matchesZone = !zone || this.zoneLabel(customer) === zone;
      const orders = customer._count?.orders ?? customer.totalOrders ?? 0;
      const matchesOrderState =
        !orderState ||
        (orderState === 'with-orders' && orders > 0) ||
        (orderState === 'without-orders' && orders === 0);

      return matchesSegment && matchesZone && matchesOrderState;
    });
  });

  constructor() {
    this.load();
  }

  load() {
    this.api.customers(this.filtersForm.value.search ?? '').subscribe({
      next: (response) => {
        this.error.set('');
        this.customers.set(response.data);
      },
      error: () => this.error.set('No fue posible cargar clientes'),
    });
  }

  openCreateModal() {
    this.createModalOpen.set(true);
  }

  closeCreateModal() {
    this.createModalOpen.set(false);
  }

  createCustomer() {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    this.createLoading.set(true);
    this.error.set('');
    this.api.createCustomer(this.createForm.getRawValue()).subscribe({
      next: () => {
        this.createLoading.set(false);
        this.createModalOpen.set(false);
        this.createForm.reset({
          firstName: '',
          lastName: '',
          whatsapp: '',
          notes: '',
        });
        this.load();
      },
      error: (error) => {
        this.createLoading.set(false);
        this.error.set(
          error?.error?.message ?? 'No fue posible crear el cliente',
        );
      },
    });
  }

  fullName(customer: any) {
    return `${customer.firstName ?? ''} ${customer.lastName ?? ''}`.trim();
  }

  zoneLabel(customer: any) {
    const address = customer.addresses?.[0];
    if (!address) {
      return 'Sin zona';
    }

    return address.neighborhood || address.city || address.label || 'Sin zona';
  }

  lastOrderLabel(customer: any) {
    if (!customer.lastOrderAt) {
      return 'Sin pedidos';
    }

    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    }).format(new Date(customer.lastOrderAt));
  }

  daysWithoutPurchase(customer: any) {
    if (!customer.lastOrderAt) {
      return 'N/D';
    }

    const lastOrderAt = new Date(customer.lastOrderAt).getTime();
    const today = Date.now();
    return String(Math.max(0, Math.floor((today - lastOrderAt) / 86400000)));
  }

  segmentLabel(segment: string) {
    const labels: Record<string, string> = {
      NEW: 'Nuevo',
      ACTIVE: 'Activo',
      TO_CONTACT: 'Por contactar',
      AT_RISK: 'Riesgo',
      INACTIVE: 'Inactivo',
    };

    return labels[segment] ?? segment;
  }
}
