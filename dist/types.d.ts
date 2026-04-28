export type Severity = 'error' | 'warning' | 'info';
export type FindingCategory = 'missing-key' | 'missing-locale' | 'missing-in-locale' | 'unused-key' | 'hardcoded-text' | 'dynamic-key' | 'config-error' | 'parse-error';
export interface SourceLocation {
    file: string;
    line: number;
    column: number;
}
export interface Finding {
    category: FindingCategory;
    severity: Severity;
    message: string;
    location?: SourceLocation;
    locale?: string;
    key?: string;
}
export interface ScanReport {
    findings: Finding[];
    countsByCategory: Record<string, number>;
    countsBySeverity: Record<string, number>;
    exitCode: number;
}
export interface Config {
    src: string[];
    ignore: string[];
    locales: {
        baseLocale: string;
        files?: Record<string, string>;
        directory?: string;
    };
    translationFunctions: string[];
    visibleProps: string[];
    literalWhitelist: string[];
    minLiteralLength: number;
    failOn: FindingCategory[];
}
export interface UsedKey {
    key: string;
    location: SourceLocation;
}
export interface LocaleKeys {
    [locale: string]: Set<string>;
}
//# sourceMappingURL=types.d.ts.map