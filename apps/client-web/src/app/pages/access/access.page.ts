import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CustomerAuthService } from '../../core/customer-auth.service';

@Component({
  selector: 'app-access-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="stack" style="max-width: 520px; margin: 36px auto;">
      <article class="minimal-card">
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          <a [class.dark-btn]="mode() === 'login'" [class.outline-btn]="mode() !== 'login'" routerLink="/login">Ingresar</a>
          <a [class.dark-btn]="mode() === 'register'" [class.outline-btn]="mode() !== 'register'" routerLink="/register">Crear cuenta</a>
        </div>
        <h1 style="font-size: clamp(2.4rem, 7vw, 4rem); line-height: 0.92;">
          {{ mode() === 'register' ? 'Crea tu cuenta' : 'Ingresa' }}
        </h1>
        <form class="field-grid" [formGroup]="form" (ngSubmit)="submit()">
          <input formControlName="whatsapp" placeholder="WhatsApp o telefono" />
          <p class="muted" *ngIf="form.controls.whatsapp.touched && form.controls.whatsapp.hasError('required')">
            Escribe el numero de WhatsApp para continuar.
          </p>
          <input *ngIf="mode() === 'register'" formControlName="firstName" placeholder="Nombre" />
          <input *ngIf="mode() === 'register'" formControlName="lastName" placeholder="Apellido" />
          <button class="dark-btn" [disabled]="loading()" type="submit">
            {{ loading() ? 'Procesando' : (mode() === 'register' ? 'Crear cuenta' : 'Iniciar sesion') }}
          </button>
          <p class="muted" *ngIf="error()">{{ error() }}</p>
        </form>
      </article>
    </section>
  `,
})
export class AccessPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(CustomerAuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly mode = signal<'login' | 'register'>('login');
  readonly form = this.fb.group({
    whatsapp: ['', [Validators.required]],
    firstName: [''],
    lastName: [''],
  });

  constructor() {
    this.route.data
      .pipe(takeUntilDestroyed())
      .subscribe((data) => {
        const routeMode = data['mode'];
        this.mode.set(routeMode === 'register' ? 'register' : 'login');
        this.error.set('');
      });
  }

  submit() {
    if (this.loading()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.form.controls.whatsapp.hasError('required')) {
        this.error.set('Ingresa tu WhatsApp para continuar');
        return;
      }

      this.error.set('Revisa los datos del formulario');
      return;
    }

    const value = this.form.getRawValue();
    if (this.mode() === 'register' && !value.whatsapp?.trim()) {
      this.error.set('El WhatsApp es obligatorio para crear la cuenta');
      return;
    }

    const whatsapp = value.whatsapp?.trim() ?? '';
    const firstName = value.firstName?.trim() ?? undefined;
    const lastName = value.lastName?.trim() ?? undefined;

    this.loading.set(true);
    this.error.set('');

    const request =
      this.mode() === 'register'
        ? this.auth.register({
            whatsapp,
            firstName,
            lastName,
          })
        : this.auth.login({
            whatsapp,
          });

    request.subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigateByUrl(this.mode() === 'register' ? '/account' : '/catalog');
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'No fue posible continuar');
      },
    });
  }
}
