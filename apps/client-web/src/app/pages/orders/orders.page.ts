import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StoreApiService } from '../../core/store-api.service';

@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="stack">
      <article class="surface">
        <h1>Mis pedidos</h1>
        <p class="muted">Repite pedidos fácilmente o revisa el seguimiento del último despacho.</p>
      </article>

      <article class="surface" *ngFor="let order of orders()">
        <div style="display: flex; justify-content: space-between; gap: 12px;">
          <div>
            <strong>{{ order.number }}</strong>
            <p class="muted">{{ order.status }} | Total {{ order.total }}</p>
          </div>
          <span class="pill">{{ order.origin }}</span>
        </div>
        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <a [routerLink]="['/tracking', order.id]">Ver seguimiento</a>
          <button class="outline-btn" type="button" (click)="reorder(order.id)">Repetir pedido</button>
        </div>
      </article>
    </section>
  `,
})
export class OrdersPageComponent {
  private readonly api = inject(StoreApiService);
  readonly orders = signal<any[]>([]);

  constructor() {
    this.load();
  }

  load() {
    this.api.myOrders().subscribe((response) => this.orders.set(response));
  }

  reorder(id: string) {
    this.api.reorder(id).subscribe(() => this.load());
  }
}
