import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, map, of, tap } from 'rxjs';
import { RoleCode } from '@anita-platform/shared-types';
import { AdminApiService } from './data.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly api = inject(AdminApiService);

  private readonly tokenState = signal<string | null>(localStorage.getItem('admin_access_token'));
  private readonly roleState = signal<RoleCode | null>((localStorage.getItem('admin_role') as RoleCode | null) ?? null);
  private readonly userIdState = signal<string | null>(localStorage.getItem('admin_user_id'));
  private readonly sessionValidatedState = signal(false);

  readonly token = this.tokenState.asReadonly();
  readonly role = this.roleState.asReadonly();
  readonly userId = this.userIdState.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.tokenState()));

  login(email: string, password: string) {
    return this.api.login(email, password).pipe(
      tap((response) => {
        this.tokenState.set(response.accessToken);
        this.roleState.set(response.role);
        this.userIdState.set(response.userId);
        this.sessionValidatedState.set(true);
        localStorage.setItem('admin_access_token', response.accessToken);
        localStorage.setItem('admin_role', response.role);
        localStorage.setItem('admin_user_id', response.userId);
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

  private clearSession(redirectToLogin = false) {
    this.tokenState.set(null);
    this.roleState.set(null);
    this.userIdState.set(null);
    this.sessionValidatedState.set(false);
    localStorage.removeItem('admin_access_token');
    localStorage.removeItem('admin_role');
    localStorage.removeItem('admin_user_id');
    if (redirectToLogin) {
      this.router.navigateByUrl('/login');
    }
  }
}
