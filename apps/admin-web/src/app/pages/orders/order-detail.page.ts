import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RoleCode } from '@anita-platform/shared-types';
import { AuthService } from '../../core/auth.service';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-order-detail-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card" *ngIf="order() as data">
      <div class="page-header">
        <div>
          <p class="eyebrow">Pedido</p>
          <h2>{{ data.number }}</h2>
        </div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          <a class="secondary-btn" routerLink="/orders">Volver</a>
          <a
            *ngIf="isAdmin()"
            class="primary-btn"
            [routerLink]="['/orders', data.id, 'edit']"
          >
            Editar pedido
          </a>
          <button
            *ngIf="isAdmin()"
            class="secondary-btn"
            type="button"
            (click)="removeOrder()"
          >
            Borrar pedido
          </button>
        </div>
      </div>

      <div class="grid-2">
        <article class="page-card">
          <h3>Resumen</h3>
          <p>Cliente: <strong>{{ data.customer?.firstName }} {{ data.customer?.lastName }}</strong></p>
          <p>Estado: <span class="status">{{ orderStatusLabel(data.status) }}</span></p>
          <p>Captura: {{ captureMethodLabel(data.captureMethod) }} | Origen: {{ orderOriginLabel(data.origin) }}</p>
          <p>Entrega: {{ data.deliveryLine1 }}, {{ data.deliveryCity }}</p>
        </article>

        <article class="page-card">
          <h3>Actualizar estado</h3>
          <form [formGroup]="form" (ngSubmit)="saveStatus()">
            <div class="form-grid">
              <select formControlName="status">
                <option *ngFor="let status of statuses" [value]="status">{{ orderStatusLabel(status) }}</option>
              </select>
              <input formControlName="notes" placeholder="Observacion de cambio" />
            </div>
            <button class="primary-btn" type="submit" style="margin-top: 12px;">Guardar</button>
          </form>
        </article>
      </div>

      <article class="page-card" style="margin-top: 18px;">
        <h3>Items</h3>
        <table>
          <thead><tr><th>Producto</th><th>Presentacion</th><th>Cantidad</th><th>Total</th></tr></thead>
          <tbody>
            <tr *ngFor="let item of data.items">
              <td>{{ item.product?.name }}</td>
              <td>{{ item.packaging?.name }}</td>
              <td>{{ item.quantity }}</td>
              <td>{{ item.totalPrice }}</td>
            </tr>
          </tbody>
        </table>
      </article>
    </section>
  `,
})
export class OrderDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  readonly order = signal<any | null>(null);
  readonly statuses = ['DRAFT', 'PENDING_CONFIRMATION', 'CONFIRMED', 'SCHEDULED', 'IN_PRODUCTION', 'READY_FOR_DISPATCH', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'];
  readonly form = this.fb.group({
    status: ['CONFIRMED'],
    notes: [''],
  });

  constructor() {
    this.load();
  }

  isAdmin() {
    return this.auth.role() === RoleCode.ADMIN;
  }

  load() {
    this.api.order(this.route.snapshot.paramMap.get('id') ?? '').subscribe((response: any) => {
      this.order.set(response);
      this.form.patchValue({ status: response.status });
    });
  }

  saveStatus() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.api.updateOrderStatus(id, this.form.value.status ?? 'CONFIRMED', this.form.value.notes ?? '').subscribe(() => this.load());
  }

  orderStatusLabel(status?: string | null) {
    const labels: Record<string, string> = {
      DRAFT: 'Borrador',
      PENDING_CONFIRMATION: 'Pendiente de confirmacion',
      CONFIRMED: 'Confirmado',
      SCHEDULED: 'Programado',
      IN_PRODUCTION: 'En produccion',
      READY_FOR_DISPATCH: 'Listo para despacho',
      IN_TRANSIT: 'En camino',
      DELIVERED: 'Entregado',
      CANCELLED: 'Cancelado',
    };

    return status ? labels[status] ?? status : 'Sin estado';
  }

  orderOriginLabel(origin?: string | null) {
    const labels: Record<string, string> = {
      WEBAPP: 'Web',
      WHATSAPP: 'WhatsApp',
      MANUAL: 'Manual',
      PRESENTIAL: 'Presencial',
      REFERRED: 'Referido',
      OTHER: 'Otro',
    };

    return origin ? labels[origin] ?? origin : 'Sin origen';
  }

  captureMethodLabel(captureMethod?: string | null) {
    const labels: Record<string, string> = {
      SELF_SERVICE: 'Autogestion',
      ASSISTED_BY_ADMIN: 'Asistido por admin',
      ASSISTED_BY_OPERATOR: 'Asistido por operador',
    };

    return captureMethod ? labels[captureMethod] ?? captureMethod : 'Sin captura';
  }

  removeOrder() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    if (!id || !window.confirm('Esto borrara el pedido. Deseas continuar?')) {
      return;
    }

    this.api.deleteOrder(id).subscribe(() => {
      window.location.assign('/orders');
    });
  }
}
