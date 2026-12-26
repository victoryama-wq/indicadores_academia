import { currentSelection } from './institutional/cycle-revision';
import { inject, InjectionToken } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const SESSION_SCOPE = new InjectionToken<string>('Ámbito de la sesión al abrir la página');

// A filter or detail can reuse an already downloaded cut. Check the session before reusing it.
export const checkPrivateScope: CanActivateFn = async (_route, state) => {
  const scope = inject(SESSION_SCOPE, { optional: true });
  const router = inject(Router);
  if (!scope || !router.navigated) return true;
  const navigation = router.currentNavigation()?.id;
  const target = new URL(state.url, location.origin);
  if (target.origin !== location.origin) return false;
  try {
    const response = await fetch('/api/perfil', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (response.ok && (await response.json()).scope === scope && (await currentSelection(target)))
      return true;
  } catch {
    /* A full navigation asks the gateway for the requested URL again. */
  }
  if (navigation === router.currentNavigation()?.id) location.replace(target.href);
  return false;
};
