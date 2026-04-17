import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RoleCode } from '@anita-platform/shared-types';
import { AuthService } from './auth.service';

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const allowed = (route.data?.['roles'] as RoleCode[] | undefined) ?? [];

  if (!allowed.length || (auth.role() && allowed.includes(auth.role()!))) {
    return true;
  }

  return router.createUrlTree(['/']);
};
