import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../../environments/environment';

const IONIC_PATHS = new Set([
  '/dashboard',
  '/accounts',
  '/categories',
  '/transactions',
  '/saldos-financeiros',
  '/migracoes',
  '/migracoes/financeiro',
]);

export const ionicScopeGuard: CanActivateFn = (_route, state) => {
  if (!environment.ionicApp) {
    return true;
  }

  const path = state.url.split('?')[0];
  if (IONIC_PATHS.has(path)) {
    return true;
  }

  return inject(Router).createUrlTree(['/dashboard']);
};
