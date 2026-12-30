import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TreasuryStore } from '@core/services/treasury.store';

@Component({
  selector: 'app-treasury',
  standalone: true,
  imports: [RouterModule],
  providers: [TreasuryStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: 'treasury.component.html',
  styleUrls: ['treasury.component.scss'],
})
export class TreasuryComponent {
  readonly tabs = [
    { label: 'Painel', route: 'dashboard' },
    { label: 'Lançamentos', route: 'entries' },
    { label: 'Mensalistas', route: 'members' },
    { label: 'Ajustes', route: 'settings' },
  ];
}
