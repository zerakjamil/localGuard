"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadConfig = loadConfig;
exports.isConfigError = isConfigError;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const DEFAULT_CONFIG = {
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
function loadConfig(configPath) {
    const cwd = process.cwd();
    const resolvedConfigPath = configPath
        ? path.resolve(cwd, configPath)
        : path.resolve(cwd, 'i18n-guard.config.json');
    const configDir = path.dirname(resolvedConfigPath);
    if (!fs.existsSync(resolvedConfigPath)) {
        throw createConfigError(`Config file not found: ${resolvedConfigPath}`);
    }
    let rawConfig;
    try {
        const content = fs.readFileSync(resolvedConfigPath, 'utf-8');
        rawConfig = JSON.parse(content);
    }
    catch (e) {
        throw createConfigError(`Failed to parse config file: ${e.message}`);
    }
    const errors = [];
    const hasLocaleConfig = rawConfig.locales?.files || rawConfig.locales?.directory;
    if (!rawConfig.src || !Array.isArray(rawConfig.src) || rawConfig.src.length === 0) {
        if (!hasLocaleConfig) {
            errors.push('src must be a non-empty array of glob patterns');
        }
    }
    else {
        const srcPatterns = rawConfig.src;
        rawConfig.src = srcPatterns.map((pattern) => path.isAbsolute(pattern) ? pattern : path.join(configDir, pattern));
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
    const config = {
        src: rawConfig.src,
        ignore: rawConfig.ignore ?? DEFAULT_CONFIG.ignore,
        locales: {
            baseLocale: rawConfig.locales.baseLocale
        },
        translationFunctions: rawConfig.translationFunctions ?? DEFAULT_CONFIG.translationFunctions,
        visibleProps: rawConfig.visibleProps ?? DEFAULT_CONFIG.visibleProps,
        literalWhitelist: rawConfig.literalWhitelist ?? DEFAULT_CONFIG.literalWhitelist,
        minLiteralLength: rawConfig.minLiteralLength ?? DEFAULT_CONFIG.minLiteralLength,
        failOn: rawConfig.failOn ?? DEFAULT_CONFIG.failOn
    };
    if (rawConfig.locales?.directory) {
        config.locales.directory = path.resolve(configDir, rawConfig.locales.directory);
    }
    else if (rawConfig.locales?.files) {
        config.locales.files = rawConfig.locales.files;
        for (const locale of Object.keys(config.locales.files)) {
            config.locales.files[locale] = path.resolve(configDir, config.locales.files[locale]);
        }
    }
    return config;
}
function createConfigError(message) {
    const error = new Error(message);
    error.category = 'config-error';
    return error;
}
function isConfigError(error) {
    return error instanceof Error && error.category === 'config-error';
}
//# sourceMappingURL=config.js.map