import { Component, inject, signal, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TreasuryStore } from '@core/services/treasury.store';
import { TreasuryCategory, TreasuryClass, EntryType } from '@core/models/treasury.models';

@Component({
  selector: 'app-treasury-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: 'treasury-settings.component.html',
  styleUrls: ['treasury-settings.component.scss'],
})
export class TreasurySettingsComponent implements OnInit {
  protected readonly store = inject(TreasuryStore);

  openingBalanceStr = signal('');
  dueDay = signal(10);

  // Category form
  newCatName = signal('');
  newCatType = signal<EntryType>('in');

  // Class form
  newClassName = signal('');
  newClassFeeStr = signal('');

  ngOnInit(): void {
    const { openingBalance, dueDay } = this.store.data().settings;
    this.openingBalanceStr.set((openingBalance / 100).toFixed(2).replace('.', ','));
    this.dueDay.set(dueDay);
  }

  parseBalance(): number {
    const raw = this.openingBalanceStr().replace(/\./g, '').replace(',', '.');
    return Math.round(parseFloat(raw || '0') * 100);
  }

  saveSettings(): void {
    this.store.updateSettings({
      openingBalance: this.parseBalance(),
      dueDay: this.dueDay(),
    });
  }

  addCategory(): void {
    const name = this.newCatName().trim();
    if (!name) return;
    this.store.addCategory({ name, type: this.newCatType() });
    this.newCatName.set('');
  }

  deleteCategory(cat: TreasuryCategory): void {
    if (confirm(`Excluir categoria "${cat.name}"?`)) {
      this.store.deleteCategory(cat.id);
    }
  }

  parseClassFee(): number {
    const raw = this.newClassFeeStr().replace(/\./g, '').replace(',', '.');
    return Math.round(parseFloat(raw || '0') * 100);
  }

  addClass(): void {
    const name = this.newClassName().trim();
    const fee = this.parseClassFee();
    if (!name || !fee) return;
    this.store.addClass({ name, fee });
    this.newClassName.set('');
    this.newClassFeeStr.set('');
  }

  deleteClass(cls: TreasuryClass): void {
    if (confirm(`Excluir turma "${cls.name}"?`)) {
      this.store.deleteClass(cls.id);
    }
  }

  formatCurrency(cents: number): string {
    return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  exportBackup(): void {
    const json = this.store.exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `palombeta-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  importBackup(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = e.target?.result as string;
        this.store.importBackup(json);
        this.ngOnInit();
        alert('Backup importado com sucesso!');
      } catch {
        alert('Erro ao importar backup. Verifique o arquivo.');
      }
    };
    reader.readAsText(file);
  }
}
