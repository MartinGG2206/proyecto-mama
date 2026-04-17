import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="page-card">
      <div class="page-header">
        <div>
          <p class="eyebrow">Reportes</p>
          <h2>Indicadores comerciales y operativos</h2>
        </div>
      </div>

      <div class="grid-2">
        <article class="page-card">
          <h3>KPIs</h3>
          <p>Ventas acumuladas: <strong>{{ dashboard()?.totalSales ?? 0 }}</strong></p>
          <p>Alertas activas: <strong>{{ dashboard()?.activeAlerts ?? 0 }}</strong></p>
          <p>Seguimientos abiertos: <strong>{{ dashboard()?.openFollowUps ?? 0 }}</strong></p>
        </article>

        <article class="page-card">
          <h3>Top productos</h3>
          <div *ngFor="let product of sales()?.topProducts">
            <strong>{{ product.productName || product.productId }}</strong>
            <p class="muted">Cantidad {{ product.quantity }} | Total {{ product.totalPrice }}</p>
          </div>
        </article>
      </div>
    </section>
  `,
})
export class ReportsPageComponent {
  private readonly api = inject(AdminApiService);
  readonly dashboard = signal<any | null>(null);
  readonly sales = signal<any | null>(null);

  constructor() {
    forkJoin([this.api.dashboard(), this.api.salesReport()]).subscribe(([dashboard, sales]) => {
      this.dashboard.set(dashboard);
      this.sales.set(sales);
    });
  }
}
