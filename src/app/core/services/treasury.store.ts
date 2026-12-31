import { Injectable, inject, signal, computed } from '@angular/core';
import {
  TreasuryData,
  TreasuryEntry,
  TreasuryMember,
  TreasuryPayment,
  TreasuryCategory,
  TreasuryClass,
  TreasuryRecurrence,
  TreasurySettings,
  EntryType,
} from '@core/models/treasury.models';
import { TreasuryRepository } from './treasury.repository';

function uuid(): string {
  return crypto.randomUUID();
}

function currentYearMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

@Injectable()
export class TreasuryStore {
  private readonly repo = inject(TreasuryRepository);

  readonly data = signal<TreasuryData>(this.repo.getData());
  readonly currentMonth = signal<string>(currentYearMonth());

  // ── Computed ──────────────────────────────────────────────────────────────

  readonly currentMonthEntries = computed(() => {
    const month = this.currentMonth();
    return this.data().entries.filter((e) => e.date.startsWith(month));
  });

  readonly monthSummary = computed(() => {
    const entries = this.currentMonthEntries();
    const inflow = entries.filter((e) => e.type === 'in').reduce((s, e) => s + e.amount, 0);
    const outflow = entries.filter((e) => e.type === 'out').reduce((s, e) => s + e.amount, 0);
    return { inflow, outflow, balance: inflow - outflow };
  });

  readonly runningBalance = computed(() => {
    const { entries, settings } = this.data();
    const month = this.currentMonth();
    const allBeforeOrInMonth = entries.filter((e) => e.date.slice(0, 7) <= month);
    const total = allBeforeOrInMonth.reduce(
      (sum, e) => sum + (e.type === 'in' ? e.amount : -e.amount),
      settings.openingBalance
    );
    return total;
  });

  readonly memberPaymentStatus = computed(() => {
    const { members, payments, classes, settings } = this.data();
    const month = this.currentMonth();
    return members.map((m) => {
      const cls = classes.find((c) => c.id === m.classId);
      const fee = m.customFee ?? cls?.fee ?? 0;
      const paid = payments.some((p) => p.memberId === m.id && p.month === month);
      const isActive = m.entryMonth <= month && (!m.exitMonth || m.exitMonth >= month);
      let status: 'paid' | 'late' | 'open' | 'future' | 'inactive';
      if (!isActive) {
        status = 'inactive';
      } else if (paid) {
        status = 'paid';
      } else {
        const today = new Date();
        const dueDate = new Date(`${month}-${String(settings.dueDay).padStart(2, '0')}`);
        status = today > dueDate ? 'late' : 'open';
      }
      return { member: m, fee, paid, status };
    });
  });

  readonly categoryBreakdown = computed(() => {
    const entries = this.currentMonthEntries();
    const categories = this.data().categories;
    const map = new Map<string, { name: string; type: EntryType; total: number }>();
    for (const e of entries) {
      const cat = categories.find((c) => c.id === e.categoryId);
      const name = cat?.name ?? 'Sem categoria';
      const type = cat?.type ?? e.type;
      const existing = map.get(e.categoryId) ?? { name, type, total: 0 };
      map.set(e.categoryId, { ...existing, total: existing.total + e.amount });
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  });

  // ── Persistence helper ────────────────────────────────────────────────────

  private save(updater: (d: TreasuryData) => TreasuryData): void {
    this.data.update((d) => {
      const next = updater(structuredClone(d));
      this.repo.saveData(next);
      return next;
    });
  }

  // ── Entry CRUD ────────────────────────────────────────────────────────────

  addEntry(entry: Omit<TreasuryEntry, 'id'>): void {
    this.save((d) => {
      d.entries.push({ ...entry, id: uuid() });
      d.entries.sort((a, b) => a.date.localeCompare(b.date));
      return d;
    });
  }

  addInstallments(base: Omit<TreasuryEntry, 'id' | 'installmentGroup' | 'installmentIndex' | 'installmentTotal'>, count: number): void {
    const groupId = uuid();
    this.save((d) => {
      const baseDate = new Date(base.date + 'T00:00:00');
      for (let i = 0; i < count; i++) {
        const date = new Date(baseDate);
        date.setMonth(date.getMonth() + i);
        d.entries.push({
          ...base,
          id: uuid(),
          date: date.toISOString().slice(0, 10),
          installmentGroup: groupId,
          installmentIndex: i + 1,
          installmentTotal: count,
        });
      }
      d.entries.sort((a, b) => a.date.localeCompare(b.date));
      return d;
    });
  }

  editEntry(id: string, changes: Partial<Omit<TreasuryEntry, 'id'>>): void {
    this.save((d) => {
      const idx = d.entries.findIndex((e) => e.id === id);
      if (idx >= 0) d.entries[idx] = { ...d.entries[idx], ...changes };
      d.entries.sort((a, b) => a.date.localeCompare(b.date));
      return d;
    });
  }

  deleteEntry(id: string): void {
    this.save((d) => {
      d.entries = d.entries.filter((e) => e.id !== id);
      return d;
    });
  }

  deleteInstallmentGroup(groupId: string): void {
    this.save((d) => {
      d.entries = d.entries.filter((e) => e.installmentGroup !== groupId);
      return d;
    });
  }

  // ── Member CRUD ───────────────────────────────────────────────────────────

  addMember(member: Omit<TreasuryMember, 'id'>): void {
    this.save((d) => {
      d.members.push({ ...member, id: uuid() });
      return d;
    });
  }

  editMember(id: string, changes: Partial<Omit<TreasuryMember, 'id'>>): void {
    this.save((d) => {
      const idx = d.members.findIndex((m) => m.id === id);
      if (idx >= 0) d.members[idx] = { ...d.members[idx], ...changes };
      return d;
    });
  }

  deleteMember(id: string): void {
    this.save((d) => {
      d.members = d.members.filter((m) => m.id !== id);
      d.payments = d.payments.filter((p) => p.memberId !== id);
      return d;
    });
  }

  // ── Payment ───────────────────────────────────────────────────────────────

  recordPayment(memberId: string, month: string): void {
    this.save((d) => {
      const exists = d.payments.some((p) => p.memberId === memberId && p.month === month);
      if (!exists) {
        d.payments.push({ id: uuid(), memberId, month, paidAt: new Date().toISOString() });
      }
      return d;
    });
  }

  undoPayment(memberId: string, month: string): void {
    this.save((d) => {
      d.payments = d.payments.filter((p) => !(p.memberId === memberId && p.month === month));
      return d;
    });
  }

  // ── Category CRUD ─────────────────────────────────────────────────────────

  addCategory(cat: Omit<TreasuryCategory, 'id'>): void {
    this.save((d) => {
      d.categories.push({ ...cat, id: uuid() });
      return d;
    });
  }

  renameCategory(id: string, name: string): void {
    this.save((d) => {
      const cat = d.categories.find((c) => c.id === id);
      if (cat) cat.name = name;
      return d;
    });
  }

  deleteCategory(id: string): void {
    this.save((d) => {
      d.categories = d.categories.filter((c) => c.id !== id);
      return d;
    });
  }

  // ── Class CRUD ────────────────────────────────────────────────────────────

  addClass(cls: Omit<TreasuryClass, 'id'>): void {
    this.save((d) => {
      d.classes.push({ ...cls, id: uuid() });
      return d;
    });
  }

  editClass(id: string, changes: Partial<Omit<TreasuryClass, 'id'>>): void {
    this.save((d) => {
      const idx = d.classes.findIndex((c) => c.id === id);
      if (idx >= 0) d.classes[idx] = { ...d.classes[idx], ...changes };
      return d;
    });
  }

  deleteClass(id: string): void {
    this.save((d) => {
      d.classes = d.classes.filter((c) => c.id !== id);
      return d;
    });
  }

  // ── Settings ──────────────────────────────────────────────────────────────

  updateSettings(changes: Partial<TreasurySettings>): void {
    this.save((d) => {
      d.settings = { ...d.settings, ...changes };
      return d;
    });
  }

  // ── Month navigation ──────────────────────────────────────────────────────

  prevMonth(): void {
    this.currentMonth.update((m) => {
      const [y, mo] = m.split('-').map(Number);
      const d = new Date(y, mo - 2, 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    });
  }

  nextMonth(): void {
    this.currentMonth.update((m) => {
      const [y, mo] = m.split('-').map(Number);
      const d = new Date(y, mo, 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    });
  }

  goToToday(): void {
    this.currentMonth.set(currentYearMonth());
  }

  // ── Backup ────────────────────────────────────────────────────────────────

  exportBackup(): string {
    return JSON.stringify(this.data(), null, 2);
  }

  importBackup(json: string): void {
    const parsed = JSON.parse(json) as TreasuryData;
    this.data.set(parsed);
    this.repo.saveData(parsed);
  }
}
