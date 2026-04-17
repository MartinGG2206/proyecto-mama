import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CartService } from '../core/cart.service';
import { CustomerAuthService } from '../core/customer-auth.service';

@Component({
  selector: 'app-store-shell',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="store-shell">
      <header class="store-header">
        <div class="top-strip">
          <a routerLink="/" class="brand-lockup">
            <span class="brand-mark">A</span>
            <div>
              <strong>Anita Frozen</strong>
              <small>Waffles y pandequesos</small>
            </div>
          </a>

          <form class="search-shell" (ngSubmit)="submitSearch()">
            <input [(ngModel)]="searchTerm" name="search" type="search" placeholder="Busca un producto" />
            <button type="submit" class="dark-btn">Buscar</button>
          </form>

          <div class="actions">
            <a routerLink="/cart" class="dark-btn">Carrito {{ cart.count() }}</a>
            <ng-container *ngIf="!auth.isAuthenticated(); else authenticatedActions">
              <a routerLink="/login" class="outline-btn">Ingresar</a>
              <a routerLink="/register" class="primary-btn">Cuenta</a>
            </ng-container>
            <ng-template #authenticatedActions>
              <a routerLink="/orders" class="outline-btn">Pedidos</a>
              <button type="button" class="outline-btn" (click)="auth.logout()">Salir</button>
            </ng-template>
          </div>
        </div>

        <nav class="nav-strip">
          <a routerLink="/catalog" routerLinkActive="active">Tienda</a>
          <a routerLink="/catalog" [queryParams]="{ search: 'waffles' }" routerLinkActive="active">Waffles</a>
          <a routerLink="/catalog" [queryParams]="{ search: 'pandequesos' }" routerLinkActive="active">Pandequesos</a>
          <a routerLink="/help" routerLinkActive="active">Ayuda</a>
          <a *ngIf="auth.isAuthenticated()" routerLink="/addresses" routerLinkActive="active">Direcciones</a>
        </nav>
      </header>

      <main><router-outlet /></main>
    </div>
  `,
  styles: [
    `
      .store-shell { min-height: 100vh; background: var(--store-bg); color: var(--store-text); }
      .store-header { position: sticky; top: 0; z-index: 20; display: grid; gap: 12px; padding: 14px 18px 16px; background: rgba(255, 211, 40, 0.96); box-shadow: 0 14px 30px rgba(17, 17, 17, 0.08); }
      .top-strip { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 18px; align-items: center; }
      .brand-lockup { display: inline-grid; grid-template-columns: 56px auto; gap: 12px; align-items: center; text-decoration: none; min-width: 0; }
      .brand-mark { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 999px; background: #fffef7; font-size: 1.6rem; font-weight: 900; color: var(--store-primary); box-shadow: 0 10px 24px rgba(17, 17, 17, 0.08); }
      .brand-lockup strong { display: block; font-size: 1.2rem; letter-spacing: -0.04em; }
      .brand-lockup small { display: block; color: rgba(17, 17, 17, 0.72); }
      .search-shell { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: center; }
      .search-shell input { width: 100%; min-height: 54px; border: 0; border-radius: 16px; padding: 0 18px; background: rgba(255, 255, 255, 0.96); box-shadow: inset 0 0 0 1px rgba(17, 17, 17, 0.08); }
      .actions { display: flex; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
      .nav-strip { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
      .nav-strip a { padding: 13px 18px; border-radius: 16px; text-decoration: none; background: rgba(255, 255, 255, 0.38); border: 1px solid rgba(17, 17, 17, 0.06); font-weight: 800; }
      .nav-strip a.active { background: #fffef9; }
      main { padding: 26px 18px 54px; max-width: 1220px; margin: 0 auto; }
      @media (max-width: 980px) {
        .top-strip { grid-template-columns: 1fr; }
        .actions { justify-content: flex-start; }
      }
    `,
  ],
})
export class StoreShellComponent {
  private readonly router = inject(Router);

  readonly cart = inject(CartService);
  readonly auth = inject(CustomerAuthService);
  searchTerm = '';

  submitSearch() {
    const value = this.searchTerm.trim();
    this.router.navigate(['/catalog'], { queryParams: value ? { search: value } : {} });
  }
}
