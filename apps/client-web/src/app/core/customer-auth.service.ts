import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, map, of, tap } from 'rxjs';
import { StoreApiService } from './store-api.service';

@Injectable({ providedIn: 'root' })
export class CustomerAuthService {
  private readonly router = inject(Router);
  private readonly api = inject(StoreApiService);

  private readonly tokenState = signal<string | null>(localStorage.getItem('client_access_token'));
  private readonly customerIdState = signal<string | null>(localStorage.getItem('client_customer_id'));
  private readonly sessionValidatedState = signal(false);

  readonly token = this.tokenState.asReadonly();
  readonly customerId = this.customerIdState.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.tokenState()));

  register(payload: {
    whatsapp: string;
    firstName?: string;
    lastName?: string;
  }) {
    return this.api.customerRegister(payload).pipe(
      tap((response) => {
        this.persistSession(response.accessToken, response.customerId);
      }),
    );
  }

  login(payload: { whatsapp: string }) {
    return this.api.customerLogin(payload).pipe(
      tap((response) => {
        this.persistSession(response.accessToken, response.customerId);
      }),
    );
  }

  verifySession() {
    if (!this.tokenState()) {
      return of(false);
    }

    if (this.sessionValidatedState()) {
      return of(true);
    }

    return this.api.me().pipe(
      map(() => {
        this.sessionValidatedState.set(true);
        return true;
      }),
      catchError(() => {
        this.clearSession();
        return of(false);
      }),
    );
  }

  handleUnauthorized() {
    this.clearSession(true);
  }

  logout() {
    this.clearSession(true);
  }

  private persistSession(accessToken: string, customerId: string) {
    this.tokenState.set(accessToken);
    this.customerIdState.set(customerId);
    this.sessionValidatedState.set(true);
    localStorage.setItem('client_access_token', accessToken);
    localStorage.setItem('client_customer_id', customerId);
  }

  private clearSession(redirectToHome = false) {
    this.tokenState.set(null);
    this.customerIdState.set(null);
    this.sessionValidatedState.set(false);
    localStorage.removeItem('client_access_token');
    localStorage.removeItem('client_customer_id');
    if (redirectToHome) {
      this.router.navigateByUrl('/');
    }
  }
}
