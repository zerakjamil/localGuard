import { LocaleKeys } from '../types';

export function flattenLocale(obj: Record<string, any>, prefix = ''): Set<string> {
  const keys = new Set<string>();

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === 'string') {
      keys.add(fullKey);
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const nested = flattenLocale(value, fullKey);
      nested.forEach(k => keys.add(k));
    }
  }

  return keys;
}

export function loadAllLocales(
  localeFiles: Record<string, string>
): { localeKeys: LocaleKeys; findings: any[] } {
  const localeKeys: LocaleKeys = {};
  const findings: any[] = [];

  for (const [locale, filePath] of Object.entries(localeFiles)) {
    try {
      const content = require('fs').readFileSync(filePath, 'utf-8');
      const obj = JSON.parse(content);
      localeKeys[locale] = flattenLocale(obj);
    } catch (e) {
      findings.push({
        category: 'config-error',
        severity: 'error',
        message: `Failed to load locale file ${filePath}: ${(e as Error).message}`,
        locale
      });
    }
  }

  return { localeKeys, findings };
}