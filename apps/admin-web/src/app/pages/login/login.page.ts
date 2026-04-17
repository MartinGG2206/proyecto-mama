import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="login-shell">
      <article class="panel">
        <p class="eyebrow">Anita Platform</p>
        <h1>Centro operativo</h1>
        <p class="muted">El backend administrativo sigue siendo la fuente de verdad operativa.</p>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <label>
            Email
            <input formControlName="email" type="email" placeholder="admin@anita.local" />
          </label>
          <label>
            Password
            <input formControlName="password" type="password" placeholder="Admin123*" />
          </label>

          <button class="primary-btn" [disabled]="loading() || form.invalid" type="submit">
            {{ loading() ? 'Ingresando...' : 'Ingresar' }}
          </button>
          <p class="error" *ngIf="error()">{{ error() }}</p>
        </form>
      </article>
    </section>
  `,
  styles: [
    `
      .login-shell { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
      .panel { width: min(460px, 100%); padding: 32px; border-radius: 28px; background: rgba(255,255,255,0.9); box-shadow: 0 24px 70px rgba(14,25,17,0.12); }
      .eyebrow { text-transform: uppercase; letter-spacing: 0.18em; font-size: 0.74rem; color: #4c6a58; }
      h1 { margin: 0 0 10px; }
      form { display: grid; gap: 14px; margin-top: 22px; }
      label { display: grid; gap: 8px; }
      input { border: 1px solid #d0d8cc; border-radius: 14px; padding: 12px 14px; }
      button { margin-top: 8px; padding: 13px 16px; border-radius: 14px; }
    `,
  ],
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.group({
    email: ['admin@anita.local', [Validators.required, Validators.email]],
    password: ['Admin123*', [Validators.required]],
  });

  submit() {
    if (this.form.invalid) {
      return;
    }

    this.loading.set(true);
    this.error.set('');
    const value = this.form.getRawValue();
    this.auth.login(value.email!, value.password!).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigateByUrl('/');
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(error?.error?.message ?? 'No fue posible iniciar sesión');
      },
    });
  }
}
