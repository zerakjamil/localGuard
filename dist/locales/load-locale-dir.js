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
exports.flattenLocale = flattenLocale;
exports.loadLocaleDirectory = loadLocaleDirectory;
exports.getMissingTranslations = getMissingTranslations;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
function flattenLocale(obj, prefix = '') {
    const keys = new Set();
    for (const [key, value] of Object.entries(obj)) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        if (typeof value === 'string') {
            keys.add(fullKey);
        }
        else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            const nested = flattenLocale(value, fullKey);
            nested.forEach(k => keys.add(k));
        }
    }
    return keys;
}
function loadJsonFile(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const obj = JSON.parse(content);
        const keys = flattenLocale(obj);
        return {
            keys,
            fileName: path.basename(filePath, '.json')
        };
    }
    catch (e) {
        return null;
    }
}
function loadLocaleDirectory(directoryPath, baseLocale) {
    const locales = {};
    const findings = [];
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
        const files = [];
        const allKeys = new Set();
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
            }
            else {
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
function getMissingTranslations(locales, baseLocale) {
    const baseData = locales[baseLocale];
    if (!baseData) {
        return [];
    }
    const baseKeys = baseData.allKeys;
    const results = [];
    for (const [locale, data] of Object.entries(locales)) {
        if (locale === baseLocale)
            continue;
        const missingKeys = new Map();
        for (const baseFile of baseData.files) {
            const missingInFile = new Set();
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
//# sourceMappingURL=load-locale-dir.js.map