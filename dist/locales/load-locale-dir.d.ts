export interface LocaleFileData {
    filePath: string;
    fileName: string;
    keys: Set<string>;
}
export interface LocaleData {
    locale: string;
    files: LocaleFileData[];
    allKeys: Set<string>;
}
export declare function flattenLocale(obj: Record<string, any>, prefix?: string): Set<string>;
export declare function loadLocaleDirectory(directoryPath: string, baseLocale: string): {
    locales: Record<string, LocaleData>;
    findings: any[];
};
export declare function getMissingTranslations(locales: Record<string, LocaleData>, baseLocale: string): {
    locale: string;
    missingKeys: Map<string, Set<string>>;
}[];
//# sourceMappingURL=load-locale-dir.d.ts.map