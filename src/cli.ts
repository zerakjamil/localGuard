import { Command } from 'commander';
import { loadConfig, isConfigError } from './config';
import { discoverFiles } from './file-discovery';
import { parseFile, getParseError } from './parser';
import { extractTranslationKeys } from './extractors/translation-keys';
import { extractHardcodedText } from './extractors/hardcoded-text';
import { loadAllLocales } from './locales/flatten-locales';
import { loadLocaleDirectory } from './locales/load-locale-dir';
import { compareKeys } from './analysis/compare-keys';
import { compareLocaleFiles, buildCompareReport } from './analysis/compare-locales';
import { buildReport } from './analysis/build-report';
import { printHuman } from './output/print-human';
import { printJson } from './output/print-json';
import { Config, Finding, ScanReport, UsedKey } from './types';

const program = new Command();

program
  .name('local-guard')
  .description('Scan React Native source files for missing translations and hardcoded text')
  .version('1.1.1');

program
  .command('scan')
  .description('Scan source files for i18n issues')
  .option('-c, --config <path>', 'Path to config file', 'i18n-guard.config.json')
  .option('-f, --format <format>', 'Output format (human|json)', 'human')
  .option('--fail-on-warning', 'Exit with error code if warnings exist', false)
  .option('--ignore-missing-keys', 'Ignore missing translation key errors', false)
  .option('--ignore-missing-locale', 'Ignore missing locale key errors', false)
  .option('--ignore-unused-keys', 'Ignore unused locale key info', false)
  .option('--ignore-dynamic-keys', 'Ignore dynamic translation key warnings', false)
  .option('--ignore-hardcoded', 'Ignore hardcoded text errors', false)
  .option('--errors-only', 'Show only errors (no warnings/info)', false)
  .action(async (options) => {
    const findings: Finding[] = [];
    const usedKeys: UsedKey[] = [];

    let config: Config;
    try {
      config = loadConfig(options.config);
    } catch (e) {
      if (isConfigError(e)) {
        console.error(`Config error: ${e.message}`);
        process.exit(2);
      }
      throw e;
    }

    const files = discoverFiles(config);

    for (const filePath of files) {
      const parseResult = parseFile(filePath);

      if (!parseResult) {
        const errorFinding: Finding = {
          category: 'parse-error',
          severity: 'error',
          message: `Failed to parse ${filePath}`,
          location: { file: filePath, line: 1, column: 1 }
        };
        findings.push(errorFinding);
        continue;
      }

      const { ast, code } = parseResult;

      const { usedKeys: keys, findings: keyFindings } = extractTranslationKeys(
        filePath,
        code,
        ast,
        config
      );
      usedKeys.push(...keys);
      findings.push(...keyFindings);

      const hardcodedFindings = extractHardcodedText(filePath, code, ast, config);
      findings.push(...hardcodedFindings);
    }

    const { localeKeys, findings: localeFindings } = loadAllLocales(config.locales.files || {});
    findings.push(...localeFindings);

    if (localeKeys[config.locales.baseLocale]) {
      const comparisonFindings = compareKeys(usedKeys, localeKeys, config);
      findings.push(...comparisonFindings);
    }

    const report = buildReport(findings, config);

    let filteredFindings = report.findings;

    if (options.errorsOnly) {
      filteredFindings = filteredFindings.filter(f => f.severity === 'error');
    }
    if (options.ignoreMissingKeys) {
      filteredFindings = filteredFindings.filter(f => f.category !== 'missing-key');
    }
    if (options.ignoreMissingLocale) {
      filteredFindings = filteredFindings.filter(f => f.category !== 'missing-locale');
    }
    if (options.ignoreUnusedKeys) {
      filteredFindings = filteredFindings.filter(f => f.category !== 'unused-key');
    }
    if (options.ignoreDynamicKeys) {
      filteredFindings = filteredFindings.filter(f => f.category !== 'dynamic-key');
    }
    if (options.ignoreHardcoded) {
      filteredFindings = filteredFindings.filter(f => f.category !== 'hardcoded-text');
    }

    const filteredReport = {
      ...report,
      findings: filteredFindings,
      countsByCategory: {} as Record<string, number>,
      countsBySeverity: { error: 0, warning: 0, info: 0 }
    };

    for (const f of filteredFindings) {
      filteredReport.countsByCategory[f.category] = (filteredReport.countsByCategory[f.category] || 0) + 1;
      filteredReport.countsBySeverity[f.severity]++;
    }

    if (options.format === 'json') {
      printJson(filteredReport);
    } else {
      printHuman(filteredReport);
    }

    if (options.failOnWarning && filteredReport.countsBySeverity.warning > 0) {
      process.exit(1);
    }

    const hasBlockingError = filteredFindings.some(f => 
      f.severity === 'error' && config.failOn.includes(f.category)
    );
    process.exit(hasBlockingError ? 1 : 0);
  });

program
  .command('compare-locales')
  .description('Compare locale folders to find missing translations')
  .option('-c, --config <path>', 'Path to config file', 'i18n-guard.config.json')
  .option('-f, --format <format>', 'Output format (human|json)', 'human')
  .option('--base-locale <locale>', 'Base locale to compare against', 'en')
  .action(async (options) => {
    let config: Config;
    try {
      config = loadConfig(options.config);
    } catch (e) {
      if (isConfigError(e)) {
        console.error(`Config error: ${e.message}`);
        process.exit(2);
      }
      throw e;
    }

    if (!config.locales.directory) {
      console.error('Error: locales.directory is required in config for compare-locales command');
      console.error('Example config: { "locales": { "baseLocale": "en", "directory": "src/locales" } }');
      process.exit(2);
    }

    const baseLocale = options.baseLocale || config.locales.baseLocale;
    const { locales, findings } = loadLocaleDirectory(config.locales.directory, baseLocale);
    
    const comparisonFindings = compareLocaleFiles(locales, baseLocale);
    const allFindings = [...findings, ...comparisonFindings];
    
    const report = buildCompareReport(allFindings);

    if (options.format === 'json') {
      printJson(report);
    } else {
      printHuman(report);
    }

    process.exit(report.exitCode);
  });

program.parse();