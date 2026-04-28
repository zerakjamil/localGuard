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
exports.extractHardcodedText = extractHardcodedText;
const t = __importStar(require("@babel/types"));
const parser_1 = require("../parser");
function extractHardcodedText(filePath, code, ast, config) {
    const findings = [];
    const codeLines = code.split('\n');
    const whitelist = new Set(config.literalWhitelist);
    function getLocation(node) {
        return {
            file: filePath,
            line: node.loc?.start.line ?? 1,
            column: node.loc?.start.column ?? 1
        };
    }
    function isIgnoredLine(lineNum) {
        if (lineNum <= 0)
            return false;
        const prevLine = codeLines[lineNum - 2];
        if (!prevLine)
            return false;
        return prevLine.includes('i18n-guard-ignore-next-line');
    }
    function shouldIgnoreText(text) {
        const trimmed = text.trim();
        if (trimmed.length < config.minLiteralLength)
            return true;
        if (whitelist.has(trimmed))
            return true;
        return false;
    }
    (0, parser_1.traverseAST)(ast, {
        JSXText(node) {
            const jsxText = node;
            const text = jsxText.value;
            if (shouldIgnoreText(text))
                return;
            if (isIgnoredLine(jsxText.loc?.start.line ?? 0))
                return;
            findings.push({
                category: 'hardcoded-text',
                severity: 'error',
                message: `Visible text is not localized: ${text.trim()}`,
                location: getLocation(jsxText)
            });
        },
        JSXAttribute(node) {
            const attr = node;
            if (!t.isJSXIdentifier(attr.name))
                return;
            const attrName = attr.name.name;
            if (!config.visibleProps.includes(attrName))
                return;
            if (t.isJSXExpressionContainer(attr.value)) {
                const expression = attr.value.expression;
                if (t.isStringLiteral(expression)) {
                    const text = expression.value;
                    if (shouldIgnoreText(text))
                        return;
                    if (isIgnoredLine(attr.loc?.start.line ?? 0))
                        return;
                    findings.push({
                        category: 'hardcoded-text',
                        severity: 'error',
                        message: `Visible text is not localized: ${text}`,
                        location: getLocation(attr)
                    });
                }
            }
            else if (t.isStringLiteral(attr.value)) {
                const text = attr.value.value;
                if (shouldIgnoreText(text))
                    return;
                if (isIgnoredLine(attr.loc?.start.line ?? 0))
                    return;
                findings.push({
                    category: 'hardcoded-text',
                    severity: 'error',
                    message: `Visible text is not localized: ${text}`,
                    location: getLocation(attr)
                });
            }
        }
    });
    return findings;
}
//# sourceMappingURL=hardcoded-text.js.map