import {
  Component, inject, signal, output, ChangeDetectionStrategy, input, OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TreasuryStore } from '@core/services/treasury.store';
import { TreasuryEntry, EntryType } from '@core/models/treasury.models';

type RepeatMode = 'once' | 'installments' | 'recurrent';

@Component({
  selector: 'app-entry-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: 'entry-form-modal.component.html',
  styleUrls: ['entry-form-modal.component.scss'],
})
export class EntryFormModalComponent implements OnInit {
  protected readonly store = inject(TreasuryStore);

  readonly entryToEdit = input<TreasuryEntry | null>(null);
  readonly closed = output<void>();
  readonly saved = output<void>();

  type = signal<EntryType>('in');
  categoryId = signal('');
  amountStr = signal('');
  description = signal('');
  date = signal(new Date().toISOString().slice(0, 10));
  repeatMode = signal<RepeatMode>('once');
  installmentCount = signal(2);

  ngOnInit(): void {
    const e = this.entryToEdit();
    if (e) {
      this.type.set(e.type);
      this.categoryId.set(e.categoryId);
      this.amountStr.set((e.amount / 100).toFixed(2).replace('.', ','));
      this.description.set(e.description);
      this.date.set(e.date);
    } else {
      const month = this.store.currentMonth();
      this.date.set(`${month}-01`);
      const cats = this.store.data().categories.filter((c) => c.type === 'in');
      if (cats.length) this.categoryId.set(cats[0].id);
    }
  }

  get filteredCategories() {
    return this.store.data().categories.filter((c) => c.type === this.type());
  }

  setType(t: EntryType): void {
    this.type.set(t);
    const cats = this.filteredCategories;
    if (cats.length) this.categoryId.set(cats[0].id);
    else this.categoryId.set('');
  }

  parseAmount(): number {
    const raw = this.amountStr().replace(/\./g, '').replace(',', '.');
    return Math.round(parseFloat(raw || '0') * 100);
  }

  submit(): void {
    const amount = this.parseAmount();
    if (!amount || !this.categoryId() || !this.description().trim()) return;

    const base = {
      type: this.type(),
      categoryId: this.categoryId(),
      amount,
      description: this.description().trim(),
      date: this.date(),
    };

    const editing = this.entryToEdit();
    if (editing) {
      this.store.editEntry(editing.id, base);
    } else if (this.repeatMode() === 'installments') {
      this.store.addInstallments(base, this.installmentCount());
    } else {
      this.store.addEntry(base);
    }

    this.saved.emit();
    this.closed.emit();
  }

  close(): void {
    this.closed.emit();
  }
}
