import { Routes } from '@angular/router';

export const TREASURY_ROUTES: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./dashboard/treasury-dashboard.component').then((m) => m.TreasuryDashboardComponent),
    title: 'Caixa — Painel — Ferino',
  },
  {
    path: 'entries',
    loadComponent: () =>
      import('./entries/treasury-entries.component').then((m) => m.TreasuryEntriesComponent),
    title: 'Caixa — Lançamentos — Ferino',
  },
  {
    path: 'members',
    loadComponent: () =>
      import('./members/treasury-members.component').then((m) => m.TreasuryMembersComponent),
    title: 'Caixa — Mensalistas — Ferino',
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./settings/treasury-settings.component').then((m) => m.TreasurySettingsComponent),
    title: 'Caixa — Ajustes — Ferino',
  },
];
