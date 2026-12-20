import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const apiBase = environment.apiUrl.trim().replace(/\/+$/, '');
  const isBackendApi = req.url.startsWith(apiBase);
  const isAcbrRoute = req.url.includes('/acbr/');

  let request = req;
  if (isBackendApi && !isAcbrRoute && !req.headers.has('Authorization')) {
    const token = localStorage.getItem('authToken');
    if (token && token !== 'undefined' && token !== 'null') {
      request = req.clone({
        setHeaders: { Authorization: `Bearer ${token}` },
      });
    }
  }

  return next(request).pipe(
    catchError((error) => {
      if (isBackendApi && !isAcbrRoute && error.status === 401) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        if (!router.url.startsWith('/login')) {
          router.navigate(['/login']);
        }
      }
      return throwError(() => error);
    })
  );
};
