import { LocaleKeys } from '../types';
export declare function flattenLocale(obj: Record<string, any>, prefix?: string): Set<string>;
export declare function loadAllLocales(localeFiles: Record<string, string>): {
    localeKeys: LocaleKeys;
    findings: any[];
};
//# sourceMappingURL=flatten-locales.d.ts.map