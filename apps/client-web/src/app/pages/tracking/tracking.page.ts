import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { StoreApiService } from '../../core/store-api.service';

@Component({
  selector: 'app-tracking-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="stack" *ngIf="order() as data">
      <article class="surface">
        <h1>Seguimiento de pedido</h1>
        <p class="pill">{{ data.status }}</p>
        <p>Número: <strong>{{ data.number }}</strong></p>
        <p>Entrega: {{ data.deliveryLine1 }}, {{ data.deliveryCity }}</p>
      </article>

      <article class="surface">
        <h2>Historial</h2>
        <div *ngFor="let item of data.statusHistory">
          <strong>{{ item.status }}</strong>
          <p class="muted">{{ item.createdAt | date:'medium' }}</p>
        </div>
      </article>
    </section>
  `,
})
export class TrackingPageComponent {
  private readonly api = inject(StoreApiService);
  private readonly route = inject(ActivatedRoute);
  readonly order = signal<any | null>(null);

  constructor() {
    this.api
      .trackOrder(this.route.snapshot.paramMap.get('id') ?? '')
      .subscribe((response) => this.order.set(response));
  }
}
