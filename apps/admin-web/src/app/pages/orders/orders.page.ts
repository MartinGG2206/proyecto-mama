import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-card">
      <div class="page-header">
        <div>
          <p class="eyebrow">Pedidos</p>
          <h2>Pedidos capturados y trazables</h2>
        </div>
        <a class="primary-btn" routerLink="/orders/new">Crear pedido</a>
      </div>

      <form class="toolbar" [formGroup]="form" (ngSubmit)="load()">
        <input formControlName="search" placeholder="Buscar por número o cliente" />
        <button type="submit">Buscar</button>
      </form>

      <table *ngIf="orders().length">
        <thead>
          <tr>
            <th>Número</th>
            <th>Cliente</th>
            <th>Estado</th>
            <th>Total</th>
            <th>Origen</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let order of orders()">
            <td>{{ order.number }}</td>
            <td>{{ order.customer?.firstName }} {{ order.customer?.lastName }}</td>
            <td><span class="status">{{ orderStatusLabel(order.status) }}</span></td>
            <td>{{ order.total }}</td>
            <td>{{ orderOriginLabel(order.origin) }}</td>
            <td><a [routerLink]="['/orders', order.id]">Abrir</a></td>
          </tr>
        </tbody>
      </table>
    </section>
  `,
})
export class OrdersPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  readonly orders = signal<any[]>([]);
  readonly form = this.fb.group({ search: [''] });

  constructor() {
    this.load();
  }

  load() {
    this.api.orders(this.form.value.search ?? '').subscribe((response) => this.orders.set(response.data));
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
}
