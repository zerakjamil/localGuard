import { Finding, Severity } from '../types';
import { LocaleData, getMissingTranslations } from '../locales/load-locale-dir';

export function compareLocaleFiles(
  locales: Record<string, LocaleData>,
  baseLocale: string
): Finding[] {
  const findings: Finding[] = [];

  if (!locales[baseLocale]) {
    findings.push({
      category: 'config-error',
      severity: 'error',
      message: `Base locale '${baseLocale}' not found in directory`
    });
    return findings;
  }

  const missingResults = getMissingTranslations(locales, baseLocale);

  for (const { locale, missingKeys } of missingResults) {
    for (const [fileName, keys] of missingKeys) {
      const targetFile = locales[locale].files.find(f => f.fileName === fileName);
      if (!targetFile) {
        findings.push({
          category: 'config-error',
          severity: 'error',
          message: `File '${fileName}.json' is missing in ${locale} locale folder`,
          locale,
          location: {
            file: `${locale}/${fileName}.json`,
            line: 0,
            column: 0
          }
        });
      }
      for (const key of keys) {
        findings.push({
          category: 'missing-in-locale',
          severity: 'error',
          message: `Key '${key}' is missing in ${locale}/${fileName}.json (will fall back to ${baseLocale})`,
          locale,
          key,
          location: {
            file: `${locale}/${fileName}.json`,
            line: 0,
            column: 0
          }
        });
      }
    }
  }

  return findings;
}

export function buildCompareReport(findings: Finding[]): {
  findings: Finding[];
  countsByCategory: Record<string, number>;
  countsBySeverity: Record<string, number>;
  exitCode: number;
} {
  const countsByCategory: Record<string, number> = {};
  const countsBySeverity: Record<string, number> = { error: 0, warning: 0, info: 0 };

  for (const f of findings) {
    countsByCategory[f.category] = (countsByCategory[f.category] || 0) + 1;
    countsBySeverity[f.severity]++;
  }

  const exitCode = countsBySeverity.error > 0 ? 1 : 0;

  return {
    findings,
    countsByCategory,
    countsBySeverity,
    exitCode
  };
}