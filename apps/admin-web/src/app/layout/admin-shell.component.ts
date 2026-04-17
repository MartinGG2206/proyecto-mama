import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand-block">
          <p class="eyebrow inverse">Anita Platform</p>
          <h1>Control operativo</h1>
          <p class="muted-inverse">Clientes, pedidos, catalogo y produccion.</p>
        </div>

        <nav>
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Dashboard</a>
          <a routerLink="/customers" routerLinkActive="active">Clientes</a>
          <a routerLink="/orders" routerLinkActive="active">Pedidos</a>
          <a routerLink="/products" routerLinkActive="active">Productos</a>
          <a routerLink="/categories" routerLinkActive="active">Categorias</a>
          <a routerLink="/suppliers" routerLinkActive="active">Proveedores</a>
          <a routerLink="/production" routerLinkActive="active">Produccion</a>
          <a routerLink="/reports" routerLinkActive="active">Reportes</a>
          <a routerLink="/alerts" routerLinkActive="active">Alertas</a>
          <a routerLink="/settings" routerLinkActive="active">Configuracion</a>
        </nav>

        <button type="button" class="logout" (click)="auth.logout()">Cerrar sesion</button>
      </aside>

      <main class="content">
        <header class="topbar">
          <div class="topbar-card">
            <div>
              <p class="eyebrow">Sesion activa</p>
              <strong>{{ auth.role() ?? 'ADMIN' }}</strong>
            </div>
            <span class="status">Backoffice</span>
          </div>
        </header>

        <router-outlet />
      </main>
    </div>
  `,
  styles: [
    `
      .shell { display: grid; grid-template-columns: 300px 1fr; min-height: 100vh; background: var(--admin-bg); }
      .sidebar {
        padding: 28px 22px;
        background:
          radial-gradient(circle at top, rgba(212, 159, 79, 0.2), transparent 28%),
          linear-gradient(180deg, #15372d, #21483c 48%, #112c24);
        color: #f7f4eb;
        display: flex;
        flex-direction: column;
        gap: 22px;
        border-right: 1px solid rgba(255, 255, 255, 0.08);
      }
      .brand-block {
        padding: 18px;
        border-radius: 22px;
        background: rgba(255, 255, 255, 0.08);
        backdrop-filter: blur(12px);
      }
      .brand-block h1 { margin: 0; font-size: 2rem; line-height: 0.96; letter-spacing: -0.04em; }
      .inverse { color: rgba(255, 255, 255, 0.68); }
      .muted-inverse { margin: 10px 0 0; color: rgba(247, 244, 235, 0.78); line-height: 1.45; }
      nav { display: grid; gap: 8px; }
      nav a {
        color: inherit;
        text-decoration: none;
        padding: 13px 16px;
        border-radius: 16px;
        font-weight: 700;
        border: 1px solid transparent;
        transition: transform 0.18s ease, background 0.18s ease, border-color 0.18s ease;
      }
      nav a.active,
      nav a:hover {
        background: rgba(255, 255, 255, 0.12);
        border-color: rgba(255, 255, 255, 0.08);
        transform: translateX(2px);
      }
      .logout {
        margin-top: auto;
        min-height: 48px;
        border: 0;
        border-radius: 16px;
        padding: 12px 16px;
        background: linear-gradient(135deg, #d49f4f, #e9bc74);
        color: #1d291f;
        font-weight: 800;
        cursor: pointer;
      }
      .content { padding: 22px 28px 34px; }
      .topbar { display: flex; justify-content: flex-end; margin-bottom: 20px; }
      .topbar-card {
        display: flex;
        align-items: center;
        gap: 18px;
        background: rgba(255, 255, 255, 0.9);
        padding: 14px 18px;
        border-radius: 20px;
        box-shadow: 0 18px 40px rgba(17, 31, 23, 0.08);
      }
      @media (max-width: 960px) {
        .shell { grid-template-columns: 1fr; }
        .sidebar { position: sticky; top: 0; z-index: 10; }
      }
    `,
  ],
})
export class AdminShellComponent {
  readonly auth = inject(AuthService);
}
