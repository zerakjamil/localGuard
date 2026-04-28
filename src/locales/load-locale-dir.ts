import * as fs from 'fs';
import * as path from 'path';
import { LocaleKeys } from '../types';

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

function loadJsonFile(filePath: string): { keys: Set<string>; fileName: string } | null {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const obj = JSON.parse(content);
    const keys = flattenLocale(obj);
    return {
      keys,
      fileName: path.basename(filePath, '.json')
    };
  } catch (e) {
    return null;
  }
}

export function loadLocaleDirectory(
  directoryPath: string,
  baseLocale: string
): { locales: Record<string, LocaleData>; findings: any[] } {
  const locales: Record<string, LocaleData> = {};
  const findings: any[] = [];

  if (!fs.existsSync(directoryPath)) {
    findings.push({
      category: 'config-error',
      severity: 'error',
      message: `Locale directory not found: ${directoryPath}`
    });
    return { locales, findings };
  }

  const entries = fs.readdirSync(directoryPath, { withFileTypes: true });
  const localeFolders = entries.filter(e => e.isDirectory());

  if (localeFolders.length === 0) {
    findings.push({
      category: 'config-error',
      severity: 'error',
      message: `No locale subdirectories found in: ${directoryPath}`,
      hint: `Expected subdirectories like 'en', 'fr', 'de', etc.`
    });
    return { locales, findings };
  }

  for (const folder of localeFolders) {
    const locale = folder.name;
    const localePath = path.join(directoryPath, locale);

    const files: LocaleFileData[] = [];
    const allKeys = new Set<string>();

    const fileEntries = fs.readdirSync(localePath).filter(f => f.endsWith('.json'));

    if (fileEntries.length === 0) {
      findings.push({
        category: 'config-error',
        severity: 'error',
        message: `No JSON files found in locale folder: ${locale}`
      });
      continue;
    }

    for (const fileName of fileEntries) {
      const filePath = path.join(localePath, fileName);
      const result = loadJsonFile(filePath);

      if (result) {
        files.push({
          filePath,
          fileName: result.fileName,
          keys: result.keys
        });
        result.keys.forEach(k => allKeys.add(k));
      } else {
        findings.push({
          category: 'config-error',
          severity: 'error',
          message: `Failed to parse JSON file: ${filePath}`
        });
      }
    }

    locales[locale] = {
      locale,
      files,
      allKeys
    };
  }

  return { locales, findings };
}

export function getMissingTranslations(
  locales: Record<string, LocaleData>,
  baseLocale: string
): { locale: string; missingKeys: Map<string, Set<string>> }[] {
  const baseData = locales[baseLocale];
  if (!baseData) {
    return [];
  }

  const baseKeys = baseData.allKeys;
  const results: { locale: string; missingKeys: Map<string, Set<string>> }[] = [];

  for (const [locale, data] of Object.entries(locales)) {
    if (locale === baseLocale) continue;

    const missingKeys = new Map<string, Set<string>>();

    for (const baseFile of baseData.files) {
      const missingInFile = new Set<string>();
      const targetFile = data.files.find(f => f.fileName === baseFile.fileName);

      for (const key of baseFile.keys) {
        if (!targetFile) {
          missingInFile.add(key);
          continue;
        }

        if (!targetFile.keys.has(key)) {
          missingInFile.add(key);
        }
      }

      if (missingInFile.size > 0) {
        missingKeys.set(baseFile.fileName, missingInFile);
      }
    }

    if (missingKeys.size > 0) {
      results.push({ locale, missingKeys });
    }
  }

  return results;
}