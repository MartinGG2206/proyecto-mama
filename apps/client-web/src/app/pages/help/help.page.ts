import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { buildWhatsAppLink } from '@anita-platform/shared-utils';
import { StoreApiService } from '../../core/store-api.service';

@Component({
  selector: 'app-help-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="surface">
      <h1>Ayuda por WhatsApp</h1>
      <p class="muted">Si prefieres cerrar tu pedido por chat, Anita registra y confirma todo desde el panel administrativo.</p>
      <a class="primary-btn" *ngIf="whatsAppLink()" [href]="whatsAppLink()" target="_blank" rel="noreferrer">Abrir WhatsApp</a>
    </section>
  `,
})
export class HelpPageComponent {
  private readonly api = inject(StoreApiService);
  readonly whatsAppLink = signal('');

  constructor() {
    this.api.configuration().subscribe((config: any) => {
      this.whatsAppLink.set(buildWhatsAppLink(config.businessWhatsapp, 'Hola, quiero ayuda con mi pedido'));
    });
  }
}
