import { TreasuryData } from '@core/models/treasury.models';

export abstract class TreasuryRepository {
  abstract getData(): TreasuryData;
  abstract saveData(data: TreasuryData): void;
}
