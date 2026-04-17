import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { CustomerAuthService } from './customer-auth.service';

export const customerAuthGuard: CanActivateFn = () => {
  const auth = inject(CustomerAuthService);
  const router = inject(Router);

  return auth.verifySession().pipe(
    map((isValid) => (isValid ? true : router.createUrlTree(['/login']))),
  );
};
