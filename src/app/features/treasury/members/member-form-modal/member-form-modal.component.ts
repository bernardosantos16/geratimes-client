import {
  Component, inject, signal, output, input, OnInit, ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TreasuryStore } from '@core/services/treasury.store';
import { TreasuryMember } from '@core/models/treasury.models';

@Component({
  selector: 'app-member-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: 'member-form-modal.component.html',
  styleUrls: ['member-form-modal.component.scss'],
})
export class MemberFormModalComponent implements OnInit {
  protected readonly store = inject(TreasuryStore);

  readonly memberToEdit = input<TreasuryMember | null>(null);
  readonly closed = output<void>();
  readonly saved = output<void>();

  name = signal('');
  phone = signal('');
  birthday = signal('');
  position = signal('');
  number = signal<number | null>(null);
  classId = signal('');
  customFeeStr = signal('');
  entryMonth = signal('');
  exitMonth = signal('');

  ngOnInit(): void {
    const cls = this.store.data().classes;
    if (cls.length) this.classId.set(cls[0].id);

    const m = this.memberToEdit();
    if (m) {
      this.name.set(m.name);
      this.phone.set(m.phone ?? '');
      this.birthday.set(m.birthday ?? '');
      this.position.set(m.position ?? '');
      this.number.set(m.number ?? null);
      this.classId.set(m.classId);
      this.customFeeStr.set(m.customFee ? (m.customFee / 100).toFixed(2).replace('.', ',') : '');
      this.entryMonth.set(m.entryMonth);
      this.exitMonth.set(m.exitMonth ?? '');
    } else {
      this.entryMonth.set(this.store.currentMonth());
    }
  }

  parseCustomFee(): number | undefined {
    const raw = this.customFeeStr().replace(/\./g, '').replace(',', '.');
    const val = parseFloat(raw);
    return isNaN(val) || val <= 0 ? undefined : Math.round(val * 100);
  }

  submit(): void {
    if (!this.name().trim() || !this.classId() || !this.entryMonth()) return;

    const payload = {
      name: this.name().trim(),
      phone: this.phone().trim() || undefined,
      birthday: this.birthday() || undefined,
      position: this.position().trim() || undefined,
      number: this.number() ?? undefined,
      classId: this.classId(),
      customFee: this.parseCustomFee(),
      entryMonth: this.entryMonth(),
      exitMonth: this.exitMonth() || undefined,
    };

    const editing = this.memberToEdit();
    if (editing) {
      this.store.editMember(editing.id, payload);
    } else {
      this.store.addMember(payload);
    }

    this.saved.emit();
    this.closed.emit();
  }

  close(): void {
    this.closed.emit();
  }
}
