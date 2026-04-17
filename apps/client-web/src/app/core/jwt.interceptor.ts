import { HttpInterceptorFn } from '@angular/common/http';

export const customerJwtInterceptor: HttpInterceptorFn = (request, next) => {
  const token = localStorage.getItem('client_access_token');
  if (!token) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    }),
  );
};
