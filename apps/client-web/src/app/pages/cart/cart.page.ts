import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';

@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="stack">
      <article class="surface">
        <div class="section-title">
          <div>
            <span class="pill">Carrito</span>
            <h1 style="margin: 10px 0 0;">Tu seleccion</h1>
          </div>
          <a class="outline-btn" routerLink="/catalog">Seguir comprando</a>
        </div>

        <div *ngIf="cart.items().length; else emptyCart" style="margin-top: 14px;">
          <div *ngFor="let item of cart.items()" style="display: grid; grid-template-columns: 1fr auto auto; gap: 12px; align-items: center; padding: 14px 0; border-bottom: 1px solid #efe5d7;">
            <div>
              <strong>{{ item.name }}</strong>
              <p class="muted" style="margin: 6px 0 0;">{{ item.packagingName }}</p>
            </div>
            <input type="number" min="1" [value]="item.quantity" (change)="update(item.packagingId, $any($event.target).value)" style="width: 72px;" />
            <button class="outline-btn" type="button" (click)="cart.remove(item.packagingId)">Quitar</button>
          </div>
          <p style="font-size: 1.2rem; margin: 18px 0;">Total: <strong>{{ cart.total() }}</strong></p>
          <a class="primary-btn" routerLink="/checkout">Continuar</a>
        </div>
      </article>
    </section>

    <ng-template #emptyCart>
      <article class="minimal-card">
        <h2>Tu carrito esta vacio</h2>
        <p class="muted">Todavia no agregaste productos.</p>
        <a class="primary-btn" routerLink="/catalog">Ir al catalogo</a>
      </article>
    </ng-template>
  `,
})
export class CartPageComponent {
  readonly cart = inject(CartService);

  update(packagingId: string, quantity: string) {
    this.cart.updateQuantity(packagingId, Number(quantity));
  }
}
