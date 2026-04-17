import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { StoreApiService } from '../../core/store-api.service';

@Component({
  selector: 'app-account-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="surface" *ngIf="profile() as data">
      <h1>Mi cuenta</h1>
      <p>Nombre: <strong>{{ data.firstName }} {{ data.lastName }}</strong></p>
      <p>WhatsApp: <strong>{{ data.whatsapp || 'Lo completa Anita si hace falta' }}</strong></p>
      <p class="muted">Si falta algun dato operativo, Anita puede completarlo desde el panel administrativo.</p>
    </section>
  `,
})
export class AccountPageComponent {
  private readonly api = inject(StoreApiService);
  readonly profile = signal<any | null>(null);

  constructor() {
    this.api.me().subscribe((response) => this.profile.set(response));
  }
}
