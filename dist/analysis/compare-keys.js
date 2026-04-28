"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.compareKeys = compareKeys;
function compareKeys(usedKeys, localeKeys, config) {
    const findings = [];
    const baseLocale = config.locales.baseLocale;
    const baseKeys = localeKeys[baseLocale] || new Set();
    const usedKeySet = new Set(usedKeys.map(k => k.key));
    for (const { key, location } of usedKeys) {
        if (!baseKeys.has(key)) {
            findings.push({
                category: 'missing-key',
                severity: 'error',
                message: `Key used in code but missing in base locale: ${key}`,
                location,
                key
            });
        }
    }
    const locales = Object.keys(localeKeys);
    for (const locale of locales) {
        if (locale === baseLocale)
            continue;
        const localeSet = localeKeys[locale];
        for (const key of baseKeys) {
            if (!localeSet.has(key)) {
                findings.push({
                    category: 'missing-locale',
                    severity: 'error',
                    message: `Locale ${locale} is missing key: ${key}`,
                    locale,
                    key
                });
            }
        }
    }
    for (const key of baseKeys) {
        if (!usedKeySet.has(key)) {
            findings.push({
                category: 'unused-key',
                severity: 'info',
                message: `Locale ${baseLocale} contains unused key: ${key}`,
                key
            });
        }
    }
    return findings;
}
//# sourceMappingURL=compare-keys.js.map