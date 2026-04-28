import * as fs from 'fs';
import * as path from 'path';
import { Config, Finding, FindingCategory } from './types';

const DEFAULT_CONFIG: Partial<Config> = {
  ignore: [
    '**/*.test.*',
    '**/*.spec.*',
    '**/*.stories.*',
    '**/node_modules/**',
    '**/dist/**'
  ],
  translationFunctions: ['i18n.t', 'I18n.t', 't', 'translate'],
  visibleProps: [
    'title',
    'placeholder',
    'label',
    'accessibilityLabel',
    'message',
    'confirmText',
    'cancelText'
  ],
  literalWhitelist: ['HP', 'XP', 'PvP', 'OK'],
  minLiteralLength: 2,
  failOn: ['missing-key', 'missing-locale', 'hardcoded-text']
};

export function loadConfig(configPath?: string): Config {
  const cwd = process.cwd();
  const resolvedConfigPath = configPath
    ? path.resolve(cwd, configPath)
    : path.resolve(cwd, 'i18n-guard.config.json');

  const configDir = path.dirname(resolvedConfigPath);

  if (!fs.existsSync(resolvedConfigPath)) {
    throw createConfigError(`Config file not found: ${resolvedConfigPath}`);
  }

  let rawConfig: Partial<Config>;
  try {
    const content = fs.readFileSync(resolvedConfigPath, 'utf-8');
    rawConfig = JSON.parse(content);
  } catch (e) {
    throw createConfigError(`Failed to parse config file: ${(e as Error).message}`);
  }

  const errors: string[] = [];

  const hasLocaleConfig = rawConfig.locales?.files || rawConfig.locales?.directory;
  if (!rawConfig.src || !Array.isArray(rawConfig.src) || rawConfig.src.length === 0) {
    if (!hasLocaleConfig) {
      errors.push('src must be a non-empty array of glob patterns');
    }
  } else {
    const srcPatterns = rawConfig.src as string[];
    rawConfig.src = srcPatterns.map((pattern: string) => 
      path.isAbsolute(pattern) ? pattern : path.join(configDir, pattern)
    );
  }

  if (!rawConfig.locales || !rawConfig.locales.baseLocale) {
    errors.push('locales.baseLocale is required');
  }

  if (!rawConfig.locales?.files && !rawConfig.locales?.directory) {
    errors.push('Either locales.files or locales.directory is required');
  }

  if (rawConfig.locales?.directory && typeof rawConfig.locales.directory !== 'string') {
    errors.push('locales.directory must be a string path');
  }

  if (errors.length > 0) {
    throw createConfigError(errors.join('\n'));
  }

  const config: Config = {
    src: rawConfig.src as string[],
    ignore: rawConfig.ignore ?? DEFAULT_CONFIG.ignore!,
    locales: {
      baseLocale: rawConfig.locales!.baseLocale!
    },
    translationFunctions: rawConfig.translationFunctions ?? DEFAULT_CONFIG.translationFunctions!,
    visibleProps: rawConfig.visibleProps ?? DEFAULT_CONFIG.visibleProps!,
    literalWhitelist: rawConfig.literalWhitelist ?? DEFAULT_CONFIG.literalWhitelist!,
    minLiteralLength: rawConfig.minLiteralLength ?? DEFAULT_CONFIG.minLiteralLength!,
    failOn: rawConfig.failOn ?? DEFAULT_CONFIG.failOn!
  };

  if (rawConfig.locales?.directory) {
    config.locales.directory = path.resolve(configDir, rawConfig.locales.directory);
  } else if (rawConfig.locales?.files) {
    config.locales.files = rawConfig.locales.files;
    for (const locale of Object.keys(config.locales.files)) {
      config.locales.files[locale] = path.resolve(configDir, config.locales.files[locale]);
    }
  }

  return config;
}

function createConfigError(message: string): Error {
  const error = new Error(message);
  (error as any).category = 'config-error';
  return error;
}

export function isConfigError(error: unknown): error is Error & { category: string } {
  return error instanceof Error && (error as any).category === 'config-error';
}