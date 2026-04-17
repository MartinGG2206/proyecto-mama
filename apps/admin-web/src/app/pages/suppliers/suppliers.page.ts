import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApiService } from '../../core/data.service';

@Component({
  selector: 'app-suppliers-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="page-card">
      <div class="page-header">
        <div>
          <p class="eyebrow">Proveedores</p>
          <h2>Base de abastecimiento</h2>
        </div>
      </div>

      <div class="grid-2">
        <article class="page-card">
          <h3>Nuevo proveedor</h3>
          <form class="form-grid" [formGroup]="form" (ngSubmit)="save()">
            <label class="field-stack">
              <span class="field-label">Nombre comercial</span>
              <input formControlName="name" placeholder="Nombre comercial" />
            </label>
            <label class="field-stack">
              <span class="field-label">Telefono</span>
              <input formControlName="phone" placeholder="+57 300..." />
              <p class="field-help">Numero de contacto del proveedor para llamadas o seguimiento.</p>
            </label>
            <label class="field-stack">
              <span class="field-label">Nota interna</span>
              <textarea formControlName="notes" placeholder="Nota interna"></textarea>
            </label>
            <button class="primary-btn" type="submit">Crear proveedor</button>
          </form>
        </article>

        <article class="page-card">
          <h3>Base de abastecimiento</h3>
          <table *ngIf="suppliers().length">
            <thead><tr><th>Proveedor</th><th>Telefono</th><th>Nota</th><th>Ingredientes</th><th>Lotes de insumo</th></tr></thead>
            <tbody>
              <tr *ngFor="let supplier of suppliers()">
                <td>{{ supplier.name }}</td>
                <td>{{ supplier.phone || '-' }}</td>
                <td>{{ supplier.notes || '-' }}</td>
                <td>{{ supplier._count?.ingredients ?? 0 }}</td>
                <td>{{ supplier._count?.ingredientLots ?? 0 }}</td>
              </tr>
            </tbody>
          </table>
        </article>
      </div>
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
export class SuppliersPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  readonly suppliers = signal<any[]>([]);
  readonly form = this.fb.group({
    name: ['', Validators.required],
    phone: [''],
    notes: [''],
  });

  constructor() {
    this.load();
  }

  load() {
    this.api.suppliers().subscribe((response) => this.suppliers.set(response.data));
  }

  save() {
    if (this.form.invalid) {
      return;
    }
    this.api.createSupplier(this.form.getRawValue()).subscribe(() => {
      this.form.reset({ name: '', phone: '', notes: '' });
      this.load();
    });
  }
}
