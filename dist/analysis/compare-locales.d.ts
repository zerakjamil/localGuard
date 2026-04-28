import { Finding } from '../types';
import { LocaleData } from '../locales/load-locale-dir';
export declare function compareLocaleFiles(locales: Record<string, LocaleData>, baseLocale: string): Finding[];
export declare function buildCompareReport(findings: Finding[]): {
    findings: Finding[];
    countsByCategory: Record<string, number>;
    countsBySeverity: Record<string, number>;
    exitCode: number;
};
//# sourceMappingURL=compare-locales.d.ts.map