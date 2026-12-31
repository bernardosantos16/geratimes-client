import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TreasuryStore } from '@core/services/treasury.store';

@Component({
  selector: 'app-treasury-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: 'treasury-dashboard.component.html',
  styleUrls: ['treasury-dashboard.component.scss'],
})
export class TreasuryDashboardComponent {
  protected readonly store = inject(TreasuryStore);

  formatCurrency(cents: number): string {
    return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  formatMonth(ym: string): string {
    const [y, m] = ym.split('-');
    const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    return `${months[parseInt(m) - 1]} ${y}`;
  }

  get paidCount(): number {
    return this.store.memberPaymentStatus().filter((s) => s.status === 'paid').length;
  }

  get totalActiveMembers(): number {
    return this.store.memberPaymentStatus().filter((s) => s.status !== 'inactive').length;
  }

  get paidPercent(): number {
    const total = this.totalActiveMembers;
    return total === 0 ? 0 : Math.round((this.paidCount / total) * 100);
  }

  get maxCategoryAmount(): number {
    const breakdown = this.store.categoryBreakdown();
    return breakdown.reduce((m, c) => Math.max(m, c.total), 0);
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = {
      paid: 'Pago', late: 'Atraso', open: 'Aberto', future: 'Futuro', inactive: 'Inativo',
    };
    return labels[status] ?? status;
  }
}
