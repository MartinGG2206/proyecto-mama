import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RoleCode } from '@anita-platform/shared-types';
import { AuthService } from '../../core/auth.service';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-customer-detail-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card customer-shell" *ngIf="customer() as data">
      <div class="page-header">
        <div>
          <p class="eyebrow">Cliente</p>
          <h2>{{ data.firstName }} {{ data.lastName }}</h2>
        </div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          <a class="secondary-btn" routerLink="/customers">Volver</a>
          <button
            *ngIf="isAdmin()"
            class="secondary-btn"
            type="button"
            (click)="removeCustomer()"
          >
            Borrar cliente
          </button>
        </div>
      </div>

      <p class="error" *ngIf="error()">{{ error() }}</p>

      <div class="grid-2">
        <article class="page-card">
          <div class="page-header" style="margin-bottom: 14px;">
            <div>
              <h3>Editar cliente</h3>
            </div>
            <button class="primary-btn" type="button" (click)="save()">
              Guardar cambios
            </button>
          </div>

          <form class="form-grid" [formGroup]="form">
            <label>
              <span>Nombre</span>
              <input formControlName="firstName" placeholder="Nombre" />
            </label>
            <label>
              <span>Apellido</span>
              <input formControlName="lastName" placeholder="Apellido" />
            </label>
            <label>
              <span>Negocio</span>
              <input formControlName="businessName" placeholder="Nombre comercial" />
            </label>
            <label>
              <span>Segmento</span>
              <select formControlName="segment">
                <option *ngFor="let segment of segments" [value]="segment">{{ segment }}</option>
              </select>
            </label>
            <label>
              <span>WhatsApp</span>
              <input formControlName="whatsapp" placeholder="+57 300..." />
            </label>
            <label>
              <span>Telefono alterno</span>
              <input formControlName="alternatePhone" placeholder="+57 300..." />
            </label>
            <label class="full-span">
              <span>Email</span>
              <input formControlName="email" placeholder="correo@cliente.com" />
            </label>
            <label class="full-span">
              <span>Notas</span>
              <textarea formControlName="notes" placeholder="Contexto comercial u operativo"></textarea>
            </label>
          </form>
        </article>

        <article class="page-card">
          <h3>Direcciones</h3>
          <div *ngFor="let address of data.addresses" style="margin-bottom: 12px;">
            <strong>{{ address.label }}</strong>
            <p class="muted">{{ address.line1 }}, {{ address.city }}</p>
          </div>
          <p class="muted" *ngIf="!data.addresses?.length">Sin direcciones registradas.</p>
        </article>
      </div>

      <div class="grid-2" style="margin-top: 18px;">
        <article class="page-card">
          <h3>Pedidos recientes</h3>
          <div *ngFor="let order of data.orders" style="display: flex; gap: 10px; align-items: center; margin-bottom: 10px;">
            <a [routerLink]="['/orders', order.id]">{{ order.number }}</a>
            <span class="status">{{ order.status }}</span>
          </div>
          <p class="muted" *ngIf="!data.orders?.length">Sin pedidos registrados.</p>
        </article>

        <article class="page-card">
          <h3>Seguimiento comercial</h3>
          <div *ngFor="let task of data.followUpTasks" style="margin-bottom: 10px;">
            <strong>{{ task.title }}</strong>
            <p class="muted">{{ task.status }} | prioridad {{ task.priority }}</p>
          </div>
          <p class="muted" *ngIf="!data.followUpTasks?.length">Sin tareas abiertas.</p>
        </article>
      </div>
    </section>
  `,
  styles: [
    `
      .customer-shell {
        display: grid;
        gap: 18px;
      }

      .form-grid label {
        display: grid;
        gap: 8px;
      }

      .form-grid span {
        font-size: 0.78rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--admin-muted);
      }

      .full-span {
        grid-column: 1 / -1;
      }
    `,
  ],
})
export class CustomerDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly customer = signal<any | null>(null);
  readonly error = signal('');
  readonly segments = ['NEW', 'ACTIVE', 'TO_CONTACT', 'AT_RISK', 'INACTIVE'];

  readonly form = this.fb.group({
    firstName: ['', Validators.required],
    lastName: [''],
    businessName: [''],
    whatsapp: [''],
    alternatePhone: [''],
    email: [''],
    segment: ['NEW', Validators.required],
    notes: [''],
  });

  constructor() {
    this.load();
  }

  isAdmin() {
    return this.auth.role() === RoleCode.ADMIN;
  }

  load() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.api.customer(id).subscribe({
      next: (response: any) => {
        this.customer.set(response);
        this.form.patchValue({
          firstName: response.firstName ?? '',
          lastName: response.lastName ?? '',
          businessName: response.businessName ?? '',
          whatsapp: response.whatsapp ?? '',
          alternatePhone: response.alternatePhone ?? '',
          email: response.email ?? '',
          segment: response.segment ?? 'NEW',
          notes: response.notes ?? '',
        });
      },
      error: () => this.error.set('No fue posible cargar el cliente'),
    });
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.api.updateCustomer(id, this.form.getRawValue()).subscribe({
      next: () => {
        this.error.set('');
        this.load();
      },
      error: (error) => {
        this.error.set(error?.error?.message ?? 'No fue posible actualizar el cliente');
      },
    });
  }

  removeCustomer() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    if (!id || !window.confirm('Esto borrara el cliente. Deseas continuar?')) {
      return;
    }

    this.api.deleteCustomer(id).subscribe({
      next: () => this.router.navigateByUrl('/customers'),
      error: (error) => {
        this.error.set(error?.error?.message ?? 'No fue posible borrar el cliente');
      },
    });
  }
}
