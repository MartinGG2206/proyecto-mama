import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CustomerAuthService } from '../../core/customer-auth.service';
import { StoreApiService } from '../../core/store-api.service';

@Component({
  selector: 'app-addresses-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="stack">
      <article class="surface">
        <h1>Direcciones</h1>
        <p class="muted">Puedes dejar una dirección básica. Si falta algo, la operación la confirma.</p>
      </article>

      <article class="surface">
        <div *ngFor="let address of addresses()">
          <strong>{{ address.label }}</strong>
          <p class="muted">{{ address.line1 }}, {{ address.city }}</p>
        </div>
      </article>

      <form class="surface field-grid" [formGroup]="form" (ngSubmit)="save()">
        <input formControlName="label" placeholder="Casa, Oficina..." />
        <input formControlName="line1" placeholder="Dirección principal" />
        <input formControlName="city" placeholder="Ciudad" />
        <input formControlName="state" placeholder="Departamento" />
        <textarea formControlName="references" placeholder="Referencias"></textarea>
        <button class="primary-btn" type="submit">Guardar dirección</button>
      </form>
    </section>
  `,
})
export class AddressesPageComponent {
  private readonly api = inject(StoreApiService);
  private readonly auth = inject(CustomerAuthService);
  private readonly fb = inject(FormBuilder);
  readonly addresses = signal<any[]>([]);
  readonly form = this.fb.group({
    label: ['Casa', Validators.required],
    line1: ['', Validators.required],
    city: ['', Validators.required],
    state: [''],
    references: [''],
  });

  constructor() {
    this.load();
  }

  load() {
    const customerId = this.auth.customerId();
    if (!customerId) {
      return;
    }
    this.api.addresses(customerId).subscribe((response: any) => this.addresses.set(response));
  }

  save() {
    const customerId = this.auth.customerId();
    if (!customerId || this.form.invalid) {
      return;
    }
    this.api.createAddress({ customerId, ...this.form.getRawValue() }).subscribe(() => {
      this.form.reset({ label: 'Casa', line1: '', city: '', state: '', references: '' });
      this.load();
    });
  }
}
