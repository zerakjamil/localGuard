"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const config_1 = require("./config");
const file_discovery_1 = require("./file-discovery");
const parser_1 = require("./parser");
const translation_keys_1 = require("./extractors/translation-keys");
const hardcoded_text_1 = require("./extractors/hardcoded-text");
const flatten_locales_1 = require("./locales/flatten-locales");
const load_locale_dir_1 = require("./locales/load-locale-dir");
const compare_keys_1 = require("./analysis/compare-keys");
const compare_locales_1 = require("./analysis/compare-locales");
const build_report_1 = require("./analysis/build-report");
const print_human_1 = require("./output/print-human");
const print_json_1 = require("./output/print-json");
const program = new commander_1.Command();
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
    const findings = [];
    const usedKeys = [];
    let config;
    try {
        config = (0, config_1.loadConfig)(options.config);
    }
    catch (e) {
        if ((0, config_1.isConfigError)(e)) {
            console.error(`Config error: ${e.message}`);
            process.exit(2);
        }
        throw e;
    }
    const files = (0, file_discovery_1.discoverFiles)(config);
    for (const filePath of files) {
        const parseResult = (0, parser_1.parseFile)(filePath);
        if (!parseResult) {
            const errorFinding = {
                category: 'parse-error',
                severity: 'error',
                message: `Failed to parse ${filePath}`,
                location: { file: filePath, line: 1, column: 1 }
            };
            findings.push(errorFinding);
            continue;
        }
        const { ast, code } = parseResult;
        const { usedKeys: keys, findings: keyFindings } = (0, translation_keys_1.extractTranslationKeys)(filePath, code, ast, config);
        usedKeys.push(...keys);
        findings.push(...keyFindings);
        const hardcodedFindings = (0, hardcoded_text_1.extractHardcodedText)(filePath, code, ast, config);
        findings.push(...hardcodedFindings);
    }
    const { localeKeys, findings: localeFindings } = (0, flatten_locales_1.loadAllLocales)(config.locales.files || {});
    findings.push(...localeFindings);
    if (localeKeys[config.locales.baseLocale]) {
        const comparisonFindings = (0, compare_keys_1.compareKeys)(usedKeys, localeKeys, config);
        findings.push(...comparisonFindings);
    }
    const report = (0, build_report_1.buildReport)(findings, config);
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
        countsByCategory: {},
        countsBySeverity: { error: 0, warning: 0, info: 0 }
    };
    for (const f of filteredFindings) {
        filteredReport.countsByCategory[f.category] = (filteredReport.countsByCategory[f.category] || 0) + 1;
        filteredReport.countsBySeverity[f.severity]++;
    }
    if (options.format === 'json') {
        (0, print_json_1.printJson)(filteredReport);
    }
    else {
        (0, print_human_1.printHuman)(filteredReport);
    }
    if (options.failOnWarning && filteredReport.countsBySeverity.warning > 0) {
        process.exit(1);
    }
    const hasBlockingError = filteredFindings.some(f => f.severity === 'error' && config.failOn.includes(f.category));
    process.exit(hasBlockingError ? 1 : 0);
});
program
    .command('compare-locales')
    .description('Compare locale folders to find missing translations')
    .option('-c, --config <path>', 'Path to config file', 'i18n-guard.config.json')
    .option('-f, --format <format>', 'Output format (human|json)', 'human')
    .option('--base-locale <locale>', 'Base locale to compare against', 'en')
    .action(async (options) => {
    let config;
    try {
        config = (0, config_1.loadConfig)(options.config);
    }
    catch (e) {
        if ((0, config_1.isConfigError)(e)) {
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
    const { locales, findings } = (0, load_locale_dir_1.loadLocaleDirectory)(config.locales.directory, baseLocale);
    const comparisonFindings = (0, compare_locales_1.compareLocaleFiles)(locales, baseLocale);
    const allFindings = [...findings, ...comparisonFindings];
    const report = (0, compare_locales_1.buildCompareReport)(allFindings);
    if (options.format === 'json') {
        (0, print_json_1.printJson)(report);
    }
    else {
        (0, print_human_1.printHuman)(report);
    }
    process.exit(report.exitCode);
});
program.parse();
//# sourceMappingURL=cli.js.map