import { SESSION_SCOPE } from './app/core/private-navigation';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

import { ENABLED_CYCLES } from './app/core/institutional/cycle-catalog';
import { PRIVATE_PROFILE } from './app/core/models';
declare const ACADEMIA_VISTA_COORDINACION: boolean;

async function start() {
  if (
    location.origin === 'http://127.0.0.1:4380' &&
    location.pathname.replace(/\/$/, '') === '/reportes/moodle'
  ) {
    const { PilotShell, MoodlePilot } = await import('./app/features/reports/moodle/pilot');
    const { provideRouter } = await import('@angular/router');
    return bootstrapApplication(PilotShell, {
      providers: [
        provideRouter([
          { path: 'reportes/moodle', title: 'Lectura Moodle · Academia', component: MoodlePilot },
          { path: '**', redirectTo: 'reportes/moodle' },
        ]),
      ],
    });
  }
  if (typeof ACADEMIA_VISTA_COORDINACION !== 'undefined' && ACADEMIA_VISTA_COORDINACION) {
    const response = await fetch('/api/perfil', { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!response.ok) {
      location.replace('/ingreso.html?continuar=' + encodeURIComponent(location.pathname + location.search));
      return;
    }
    const { role, cycles, scope } = await response.json();
    return bootstrapApplication(App, { providers: [...appConfig.providers, {provide:ENABLED_CYCLES,useValue:cycles}, {provide:SESSION_SCOPE,useValue:scope}, { provide: PRIVATE_PROFILE, useValue: role }] });
  }
  return bootstrapApplication(App, appConfig);
}

start().catch((err) => console.error(err));
