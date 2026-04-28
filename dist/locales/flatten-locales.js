"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.flattenLocale = flattenLocale;
exports.loadAllLocales = loadAllLocales;
function flattenLocale(obj, prefix = '') {
    const keys = new Set();
    for (const [key, value] of Object.entries(obj)) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        if (typeof value === 'string') {
            keys.add(fullKey);
        }
        else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            const nested = flattenLocale(value, fullKey);
            nested.forEach(k => keys.add(k));
        }
    }
    return keys;
}
function loadAllLocales(localeFiles) {
    const localeKeys = {};
    const findings = [];
    for (const [locale, filePath] of Object.entries(localeFiles)) {
        try {
            const content = require('fs').readFileSync(filePath, 'utf-8');
            const obj = JSON.parse(content);
            localeKeys[locale] = flattenLocale(obj);
        }
        catch (e) {
            findings.push({
                category: 'config-error',
                severity: 'error',
                message: `Failed to load locale file ${filePath}: ${e.message}`,
                locale
            });
        }
    }
    return { localeKeys, findings };
}
//# sourceMappingURL=flatten-locales.js.map