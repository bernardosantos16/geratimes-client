import { Injectable } from '@angular/core';
import { TreasuryData, DEFAULT_TREASURY_DATA } from '@core/models/treasury.models';
import { TreasuryRepository } from './treasury.repository';

const STORAGE_KEY = 'palombeta:v1';

@Injectable()
export class TreasuryLocalRepository extends TreasuryRepository {
  getData(): TreasuryData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_TREASURY_DATA);
      const parsed = JSON.parse(raw) as Partial<TreasuryData>;
      return {
        ...DEFAULT_TREASURY_DATA,
        ...parsed,
        settings: { ...DEFAULT_TREASURY_DATA.settings, ...(parsed.settings ?? {}) },
      };
    } catch {
      return structuredClone(DEFAULT_TREASURY_DATA);
    }
  }

  saveData(data: TreasuryData): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
}
