import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { CustomerAuthService } from '../../core/customer-auth.service';
import { StoreApiService } from '../../core/store-api.service';

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="stack">
      <article class="surface">
        <span class="pill">Checkout</span>
        <h1 style="margin: 12px 0 8px;">Finaliza tu pedido</h1>
        <p class="muted">Completa lo esencial y continuamos contigo desde la operacion.</p>
      </article>

      <form class="surface field-grid" [formGroup]="form" (ngSubmit)="submit()">
        <ng-container *ngIf="!auth.isAuthenticated()">
          <input formControlName="customerFirstName" placeholder="Nombre" />
          <input formControlName="customerLastName" placeholder="Apellido" />
          <input formControlName="customerWhatsapp" placeholder="WhatsApp" />
        </ng-container>
        <select formControlName="deliveryAddressId">
          <option value="">Confirmar direccion despues</option>
          <option *ngFor="let address of addresses()" [value]="address.id">{{ address.label }} - {{ address.line1 }}</option>
        </select>
        <input formControlName="deliveryName" placeholder="Nombre de quien recibe" />
        <input formControlName="deliveryPhone" placeholder="Telefono de contacto" />
        <input formControlName="deliveryLine1" placeholder="Direccion de entrega" />
        <input formControlName="deliveryNeighborhood" placeholder="Barrio" />
        <input formControlName="deliveryCity" placeholder="Ciudad" />
        <input formControlName="deliveryState" placeholder="Departamento o estado" />
        <input formControlName="requestedDeliveryAt" type="datetime-local" />
        <input formControlName="deliverySlot" placeholder="Franja deseada" />
        <textarea formControlName="deliveryReferences" placeholder="Referencias de entrega"></textarea>
        <textarea formControlName="notes" placeholder="Notas del pedido"></textarea>
        <button class="primary-btn" [disabled]="!cart.items().length || loading()" type="submit">
          {{ loading() ? 'Enviando...' : 'Confirmar pedido' }}
        </button>
        <p class="muted" *ngIf="error()">{{ error() }}</p>
      </form>

      <article class="surface">
        <div class="section-title">
          <h2>Resumen</h2>
          <strong>{{ cart.total() }}</strong>
        </div>
        <div *ngFor="let item of cart.items()" style="padding: 12px 0; border-bottom: 1px solid #efe5d7;">
          <strong>{{ item.name }}</strong>
          <p class="muted" style="margin: 6px 0 0;">{{ item.packagingName }} x {{ item.quantity }}</p>
        </div>
      </article>
    </section>
  `,
})
export class CheckoutPageComponent {
  private readonly api = inject(StoreApiService);
  readonly cart = inject(CartService);
  readonly auth = inject(CustomerAuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  readonly loading = signal(false);
  readonly addresses = signal<any[]>([]);
  readonly error = signal('');
  readonly form = this.fb.group({
    customerFirstName: [''],
    customerLastName: [''],
    customerWhatsapp: [''],
    deliveryAddressId: [''],
    deliveryName: [''],
    deliveryPhone: [''],
    deliveryLine1: [''],
    deliveryNeighborhood: [''],
    deliveryCity: [''],
    deliveryState: [''],
    requestedDeliveryAt: [''],
    deliverySlot: [''],
    deliveryReferences: [''],
    notes: [''],
  });

  constructor() {
    const customerId = this.auth.customerId();
    if (customerId) {
      this.api.addresses(customerId).subscribe((response: any) => this.addresses.set(response));
    }
  }

  submit() {
    if (!this.cart.items().length) {
      return;
    }

    const value = this.form.getRawValue();
    if (!this.auth.isAuthenticated()) {
      if (!value.customerFirstName?.trim() || !value.customerWhatsapp?.trim()) {
        this.error.set('Nombre y WhatsApp son obligatorios para continuar');
        return;
      }
    }

    if (
      !value.deliveryAddressId &&
      (!value.deliveryLine1?.trim() || !value.deliveryCity?.trim())
    ) {
      this.error.set(
        'Debes indicar una direccion manual o seleccionar una direccion guardada',
      );
      return;
    }

    this.error.set('');
    this.loading.set(true);
    const request = this.auth.isAuthenticated()
      ? this.api.createOrder({
          ...value,
          items: this.cart.items().map((item) => ({
            productId: item.productId,
            packagingId: item.packagingId,
            quantity: item.quantity,
          })),
        })
      : this.api.createGuestOrder({
          ...value,
          items: this.cart.items().map((item) => ({
            productId: item.productId,
            packagingId: item.packagingId,
            quantity: item.quantity,
          })),
        });
    request.subscribe({
      next: (order: any) => {
        this.loading.set(false);
        this.cart.clear();
        this.router.navigateByUrl(`/tracking/${order.id}`);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(
          error?.error?.message ?? 'No fue posible crear el pedido',
        );
      },
    });
  }
}
