"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.printHuman = printHuman;
const picocolors_1 = __importDefault(require("picocolors"));
function getSuggestedFix(finding) {
    if (finding.category === 'missing-key' && finding.key) {
        return `Add "${finding.key}" to locale file or use existing key`;
    }
    if (finding.category === 'missing-locale' && finding.key && finding.locale) {
        return `Add key "${finding.key}" to ${finding.locale}.json locale file`;
    }
    if (finding.category === 'missing-in-locale' && finding.key && finding.locale) {
        return `Add key "${finding.key}" to ${finding.locale} locale folder`;
    }
    if (finding.category === 'hardcoded-text') {
        const match = finding.message.match(/:\s*(.+)$/);
        const text = match ? match[1].trim() : 'this text';
        return `Wrap text in translation function: t('common.${text.toLowerCase().replace(/\s+/g, '_').slice(0, 30)}')`;
    }
    if (finding.category === 'dynamic-key') {
        return 'Ensure the key is a string literal or add validation for dynamic keys';
    }
    if (finding.category === 'unused-key' && finding.key) {
        return `Remove unused key "${finding.key}" from locale file or use it in code`;
    }
    return '';
}
function printHuman(report) {
    console.log(picocolors_1.default.bold('\n=== LOCAL-GUARD SCAN RESULTS ==='));
    console.log(picocolors_1.default.bold(`Errors: ${picocolors_1.default.red(report.countsBySeverity.error || 0)}`));
    console.log(picocolors_1.default.bold(`Warnings: ${picocolors_1.default.yellow(report.countsBySeverity.warning || 0)}`));
    console.log(picocolors_1.default.bold(`Info: ${picocolors_1.default.blue(report.countsBySeverity.info || 0)}`));
    console.log('');
    const severityOrder = ['error', 'warning', 'info'];
    const categoryOrder = ['missing-key', 'missing-locale', 'missing-in-locale', 'hardcoded-text', 'dynamic-key', 'unused-key', 'config-error', 'parse-error'];
    for (const severity of severityOrder) {
        const byCategory = report.findings
            .filter(f => f.severity === severity)
            .sort((a, b) => categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category));
        for (const finding of byCategory) {
            const severityLabel = severity.toUpperCase();
            const color = severity === 'error' ? picocolors_1.default.red : severity === 'warning' ? picocolors_1.default.yellow : picocolors_1.default.blue;
            console.log(color(`[${severityLabel}] ${finding.category}`));
            if (finding.location) {
                const relPath = finding.location.file.replace(process.cwd() + '/', '');
                console.log(`  → ${relPath}:${finding.location.line}:${finding.location.column}`);
            }
            else if (finding.locale) {
                console.log(`  → Locale: ${finding.locale}`);
            }
            console.log(`  → ${finding.message}`);
            const fix = getSuggestedFix(finding);
            if (fix) {
                console.log(picocolors_1.default.gray(`  → Fix: ${fix}`));
            }
            console.log('');
        }
    }
    const total = report.findings.length;
    const errors = report.countsBySeverity.error || 0;
    const status = errors > 0 ? picocolors_1.default.red('FAILED') : picocolors_1.default.green('PASSED');
    console.log(picocolors_1.default.bold(`Result: ${status} (${total} findings)`));
    if (total > 0 && errors > 0) {
        console.log(picocolors_1.default.gray('\nTip: Use --ignore-missing-keys --ignore-unused-keys to focus on hardcoded text only'));
    }
}
//# sourceMappingURL=print-human.js.map