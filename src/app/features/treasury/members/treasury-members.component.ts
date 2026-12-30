import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TreasuryStore } from '@core/services/treasury.store';
import { TreasuryMember } from '@core/models/treasury.models';
import { MemberFormModalComponent } from './member-form-modal/member-form-modal.component';

const MONTH_SHORT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

@Component({
  selector: 'app-treasury-members',
  standalone: true,
  imports: [CommonModule, MemberFormModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: 'treasury-members.component.html',
  styleUrls: ['treasury-members.component.scss'],
})
export class TreasuryMembersComponent {
  protected readonly store = inject(TreasuryStore);

  readonly showModal = signal(false);
  readonly editingMember = signal<TreasuryMember | null>(null);
  readonly searchQuery = signal('');
  readonly filterClassId = signal<string>('all');

  readonly filteredMembers = computed(() => {
    const q = this.searchQuery().toLowerCase();
    const cls = this.filterClassId();
    return this.store.data().members.filter((m) => {
      const matchName = m.name.toLowerCase().includes(q);
      const matchClass = cls === 'all' || m.classId === cls;
      return matchName && matchClass;
    });
  });

  openNew(): void {
    this.editingMember.set(null);
    this.showModal.set(true);
  }

  openEdit(member: TreasuryMember): void {
    this.editingMember.set(member);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editingMember.set(null);
  }

  deleteMember(member: TreasuryMember): void {
    if (confirm(`Excluir mensalista "${member.name}"?`)) {
      this.store.deleteMember(member.id);
    }
  }

  getClassName(classId: string): string {
    return this.store.data().classes.find((c) => c.id === classId)?.name ?? '—';
  }

  getMemberFee(member: TreasuryMember): number {
    if (member.customFee !== undefined) return member.customFee;
    return this.store.data().classes.find((c) => c.id === member.classId)?.fee ?? 0;
  }

  formatCurrency(cents: number): string {
    return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  /** Returns 12 months (YYYY-MM) for the current year */
  getYearMonths(): string[] {
    const year = this.store.currentMonth().slice(0, 4);
    return Array.from({ length: 12 }, (_, i) =>
      `${year}-${String(i + 1).padStart(2, '0')}`
    );
  }

  monthLabel(ym: string): string {
    return MONTH_SHORT[parseInt(ym.slice(5)) - 1];
  }

  getPaymentStatus(memberId: string, month: string): 'paid' | 'late' | 'open' | 'future' | 'inactive' {
    const member = this.store.data().members.find((m) => m.id === memberId);
    if (!member) return 'inactive';

    const isActive = member.entryMonth <= month && (!member.exitMonth || member.exitMonth >= month);
    if (!isActive) return 'inactive';

    const paid = this.store.data().payments.some((p) => p.memberId === memberId && p.month === month);
    if (paid) return 'paid';

    const today = new Date();
    const dueDay = this.store.data().settings.dueDay;
    const dueDate = new Date(`${month}-${String(dueDay).padStart(2, '0')}`);
    return today > dueDate ? 'late' : 'open';
  }

  togglePayment(memberId: string, month: string): void {
    const status = this.getPaymentStatus(memberId, month);
    if (status === 'inactive') return;
    if (status === 'paid') {
      this.store.undoPayment(memberId, month);
    } else {
      this.store.recordPayment(memberId, month);
    }
  }
}
