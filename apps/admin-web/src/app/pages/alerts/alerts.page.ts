import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-alerts-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="page-card">
      <div class="page-header">
        <div>
          <p class="eyebrow">Alertas</p>
          <h2>Riesgos y pendientes</h2>
        </div>
      </div>

      <div *ngFor="let alert of alerts()" class="page-card" style="margin-bottom: 12px;">
        <div class="page-header" style="margin-bottom: 6px;">
          <div>
            <h3>{{ alert.title }}</h3>
            <p class="muted">{{ alert.description }}</p>
          </div>
          <div style="display: flex; gap: 10px; align-items: center;">
            <span class="status">{{ alert.severity }}</span>
            <button *ngIf="!alert.isResolved" class="primary-btn" type="button" (click)="resolve(alert.id)">Resolver</button>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class AlertsPageComponent {
  private readonly api = inject(AdminApiService);
  readonly alerts = signal<any[]>([]);

  constructor() {
    this.load();
  }

  load() {
    this.api.alerts().subscribe((response) => this.alerts.set(response.data));
  }

  resolve(id: string) {
    this.api.resolveAlert(id).subscribe(() => this.load());
  }
}
