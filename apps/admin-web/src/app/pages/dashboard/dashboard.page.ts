import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="page-card">
      <div class="page-header">
        <div>
          <p class="eyebrow">Dashboard</p>
          <h2>Radar operativo</h2>
        </div>
      </div>

      <p class="error" *ngIf="error()">{{ error() }}</p>

      <div class="kpi-grid" *ngIf="dashboard() as data">
        <article class="page-card" *ngFor="let card of cards(data)">
          <p class="muted">{{ card.label }}</p>
          <strong style="font-size: 2rem;">{{ card.value }}</strong>
        </article>
      </div>

      <div class="grid-2" style="margin-top: 18px;">
        <article class="page-card">
          <h3>Resumen IA sugerido</h3>
          <div *ngIf="summary() as summaryData; else loadingTpl">
            <p>Pedidos pendientes: <strong>{{ summaryData.pendingOrders }}</strong></p>
            <p>Clientes por contactar: <strong>{{ summaryData.customersToContact }}</strong></p>
            <p>Stock crítico: <strong>{{ summaryData.criticalStockItems }}</strong></p>
            <p>Lotes lentos o cercanos a vencimiento: <strong>{{ summaryData.slowOrExpiringLots }}</strong></p>
          </div>
        </article>

        <article class="page-card">
          <h3>Sugerencias de producción</h3>
          <div *ngIf="suggestions().length; else loadingTpl">
            <div *ngFor="let item of suggestions()" style="padding: 10px 0; border-bottom: 1px solid #e5ece3;">
              <strong>{{ item.productName }}</strong>
              <p class="muted">Stock: {{ item.currentStock }} | Comprometido: {{ item.committedOrders }}</p>
              <span class="status">Sugerencia: {{ item.suggestedProduction }}</span>
            </div>
          </div>
        </article>
      </div>

      <ng-template #loadingTpl>
        <p class="muted">Cargando información...</p>
      </ng-template>
    </section>
  `,
})
export class DashboardPageComponent {
  private readonly api = inject(AdminApiService);
  readonly dashboard = signal<any | null>(null);
  readonly summary = signal<any | null>(null);
  readonly suggestions = signal<any[]>([]);
  readonly error = signal('');

  constructor() {
    forkJoin({
      dashboard: this.api.dashboard(),
      summary: this.api.dailySummary(),
      suggestions: this.api.productionSuggestions(),
    }).subscribe({
      next: ({ dashboard, summary, suggestions }) => {
        this.dashboard.set(dashboard);
        this.summary.set(summary);
        this.suggestions.set(suggestions.slice(0, 4));
      },
      error: () => this.error.set('No fue posible cargar el dashboard'),
    });
  }

  cards(data: any) {
    return [
      { label: 'Clientes', value: data.customers ?? 0 },
      { label: 'Pedidos', value: data.orders ?? 0 },
      { label: 'Pedidos pendientes', value: data.pendingOrders ?? 0 },
      { label: 'Productos activos', value: data.products ?? 0 },
      { label: 'Alertas activas', value: data.activeAlerts ?? 0 },
      { label: 'Seguimientos abiertos', value: data.openFollowUps ?? 0 },
    ];
  }
}
