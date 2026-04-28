import * as fs from 'fs';
import { Finding } from '../types';

export function loadLocaleFile(filePath: string): Record<string, any> | null {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  } catch (e) {
    return null;
  }
}

export function getLocaleError(filePath: string, error: unknown): Finding {
  const message = error instanceof Error ? error.message : 'Failed to parse locale JSON';
  return {
    category: 'config-error',
    severity: 'error',
    message: `Failed to load locale file ${filePath}: ${message}`,
    locale: filePath
  };
}