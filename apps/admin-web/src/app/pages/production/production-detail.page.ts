import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-production-detail-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page-card" *ngIf="lot() as data">
      <div class="page-header">
        <div>
          <p class="eyebrow">Lote</p>
          <h2>{{ data.code }}</h2>
        </div>
        <a routerLink="/production">Volver</a>
      </div>

      <div class="grid-3">
        <article class="page-card"><p class="muted">Producto</p><strong>{{ data.product?.name }}</strong></article>
        <article class="page-card"><p class="muted">Disponible</p><strong>{{ data.availableUnits }}</strong></article>
        <article class="page-card"><p class="muted">Costo total</p><strong>{{ data.totalCost }}</strong></article>
      </div>

      <div class="grid-2" style="margin-top: 18px;">
        <article class="page-card">
          <h3>Asignaciones</h3>
          <div *ngFor="let allocation of data.allocations">
            <strong>{{ allocation.order?.number }}</strong>
            <p class="muted">Cantidad: {{ allocation.quantity }}</p>
          </div>
        </article>
        <article class="page-card">
          <h3>Merma y consumo</h3>
          <p>Consumos registrados: {{ data.consumptions.length }}</p>
          <p>Mermas registradas: {{ data.wastes.length }}</p>
        </article>
      </div>

      <article class="page-card" style="margin-top: 18px;">
        <h3>Ingredientes consumidos</h3>
        <div *ngFor="let consumption of data.ingredientConsumptions" style="padding: 12px 0; border-bottom: 1px solid #edf0ec;">
          <strong>{{ consumption.ingredient?.name }}</strong>
          <p class="muted">
            Cantidad: {{ consumption.quantity }} {{ consumption.ingredient?.unit === 'ML' ? 'ml' : 'g' }}
          </p>
          <p class="muted">Lote de ingrediente: {{ consumption.lot?.code }}</p>
        </div>
      </article>
    </section>
  `,
})
export class ProductionDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);
  readonly lot = signal<any | null>(null);

  constructor() {
    this.api.lot(this.route.snapshot.paramMap.get('id') ?? '').subscribe((response) => this.lot.set(response));
  }
}
