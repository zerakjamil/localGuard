import { ScanReport } from '../types';

export function printJson(report: ScanReport): void {
  console.log(JSON.stringify(report, null, 2));
}