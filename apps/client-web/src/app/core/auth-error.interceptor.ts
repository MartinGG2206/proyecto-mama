import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CustomerAuthService } from './customer-auth.service';

export const customerAuthErrorInterceptor: HttpInterceptorFn = (
  request,
  next,
) => {
  const auth = inject(CustomerAuthService);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (
        error.status === 401 &&
        !request.url.includes('/auth/customer/login') &&
        !request.url.includes('/auth/customer/register')
      ) {
        auth.handleUnauthorized();
      }

      return throwError(() => error);
    }),
  );
};
