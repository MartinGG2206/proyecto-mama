import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="page-card">
      <div class="page-header">
        <div>
          <p class="eyebrow">Configuracion</p>
          <h2>Parametros del negocio</h2>
        </div>
      </div>

      <form class="form-grid" [formGroup]="form" (ngSubmit)="save()">
        <input formControlName="businessName" placeholder="Nombre del negocio" />
        <input formControlName="businessWhatsapp" placeholder="WhatsApp" />
        <input formControlName="businessEmail" placeholder="Email" />
        <input formControlName="businessAddress" placeholder="Direccion" />

        <label class="field-stack">
          <span class="field-label">Capacidad diaria</span>
          <input formControlName="deliveryCapacityPerDay" type="number" min="0" placeholder="Capacidad diaria" />
          <p class="field-help">Cantidad maxima de pedidos o entregas que el negocio puede atender en un dia.</p>
        </label>

        <label class="field-stack">
          <span class="field-label">Lead time (horas)</span>
          <input formControlName="defaultLeadTimeHours" type="number" min="0" placeholder="Lead time (horas)" />
          <p class="field-help">Horas minimas de anticipacion para programar una entrega o una produccion.</p>
        </label>

        <label class="field-stack">
          <span class="field-label">Umbral de stock bajo</span>
          <input formControlName="lowStockThreshold" type="number" min="0" placeholder="Umbral stock" />
          <p class="field-help">Cantidad minima de unidades para disparar alerta de stock bajo.</p>
        </label>

        <label class="field-stack">
          <span class="field-label">Dias alerta vencimiento</span>
          <input formControlName="lotExpiryAlertDays" type="number" min="0" placeholder="Dias alerta vencimiento" />
          <p class="field-help">Cuantos dias antes del vencimiento quieres empezar a recibir alertas sobre un lote.</p>
        </label>

        <button class="primary-btn" type="submit">Guardar configuracion</button>
      </form>
    </section>
  `,
  styles: [
    `
      .field-stack {
        display: grid;
        gap: 8px;
      }

      .field-label {
        font-size: 0.78rem;
        font-weight: 800;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--admin-muted);
      }

      .field-help {
        margin: 0;
        font-size: 0.88rem;
        color: var(--admin-muted);
      }
    `,
  ],
})
export class SettingsPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  readonly form = this.fb.group({
    businessName: [''],
    businessWhatsapp: [''],
    businessEmail: [''],
    businessAddress: [''],
    deliveryCapacityPerDay: [50],
    defaultLeadTimeHours: [24],
    lowStockThreshold: [10],
    lotExpiryAlertDays: [7],
  });

  constructor() {
    this.api.configuration().subscribe((response: any) => this.form.patchValue(response));
  }

  save() {
    this.api.updateConfiguration(this.form.getRawValue()).subscribe();
  }
}
