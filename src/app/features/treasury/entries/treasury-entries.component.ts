import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TreasuryStore } from '@core/services/treasury.store';
import { TreasuryEntry, EntryType } from '@core/models/treasury.models';
import { EntryFormModalComponent } from './entry-form-modal/entry-form-modal.component';

@Component({
  selector: 'app-treasury-entries',
  standalone: true,
  imports: [CommonModule, EntryFormModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: 'treasury-entries.component.html',
  styleUrls: ['treasury-entries.component.scss'],
})
export class TreasuryEntriesComponent {
  protected readonly store = inject(TreasuryStore);

  readonly showModal = signal(false);
  readonly editingEntry = signal<TreasuryEntry | null>(null);
  readonly filterType = signal<EntryType | 'all'>('all');
  readonly filterCategoryId = signal<string>('all');

  readonly filteredEntries = computed(() => {
    const month = this.store.currentMonth();
    let entries = this.store.data().entries.filter((e) => e.date.startsWith(month));

    if (this.filterType() !== 'all') {
      entries = entries.filter((e) => e.type === this.filterType());
    }
    if (this.filterCategoryId() !== 'all') {
      entries = entries.filter((e) => e.categoryId === this.filterCategoryId());
    }

    return [...entries].reverse();
  });

  readonly totals = computed(() => {
    const entries = this.filteredEntries();
    const inflow = entries.filter((e) => e.type === 'in').reduce((s, e) => s + e.amount, 0);
    const outflow = entries.filter((e) => e.type === 'out').reduce((s, e) => s + e.amount, 0);
    return { inflow, outflow, balance: inflow - outflow };
  });

  openNew(): void {
    this.editingEntry.set(null);
    this.showModal.set(true);
  }

  openEdit(entry: TreasuryEntry): void {
    this.editingEntry.set(entry);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editingEntry.set(null);
  }

  deleteEntry(entry: TreasuryEntry): void {
    if (entry.installmentGroup) {
      if (confirm(`Excluir todas as parcelas (${entry.installmentTotal})?`)) {
        this.store.deleteInstallmentGroup(entry.installmentGroup);
      }
    } else {
      this.store.deleteEntry(entry.id);
    }
  }

  getCategoryName(categoryId: string): string {
    return this.store.data().categories.find((c) => c.id === categoryId)?.name ?? '—';
  }

  formatCurrency(cents: number): string {
    return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  formatMonth(ym: string): string {
    const [y, mo] = ym.split('-');
    const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    return `${months[parseInt(mo) - 1]} ${y}`;
  }
}
