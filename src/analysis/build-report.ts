import { Config, Finding, ScanReport } from '../types';

export function buildReport(
  findings: Finding[],
  config: Config
): ScanReport {
  const countsByCategory: Record<string, number> = {};
  const countsBySeverity: Record<string, number> = { error: 0, warning: 0, info: 0 };

  for (const f of findings) {
    countsByCategory[f.category] = (countsByCategory[f.category] || 0) + 1;
    countsBySeverity[f.severity]++;
  }

  let exitCode = 0;
  const hasBlockingError = findings.some(f => 
    f.severity === 'error' && config.failOn.includes(f.category)
  );

  if (hasBlockingError) {
    exitCode = 1;
  }

  return {
    findings,
    countsByCategory,
    countsBySeverity,
    exitCode
  };
}