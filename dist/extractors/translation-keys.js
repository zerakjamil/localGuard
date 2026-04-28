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
exports.extractTranslationKeys = extractTranslationKeys;
const t = __importStar(require("@babel/types"));
const parser_1 = require("../parser");
function extractTranslationKeys(filePath, code, ast, config) {
    const usedKeys = [];
    const findings = [];
    const lineMap = code.split('\n');
    const translationFuncs = new Set(config.translationFunctions);
    function getLocation(node) {
        return {
            file: filePath,
            line: node.loc?.start.line ?? 1,
            column: node.loc?.start.column ?? 1
        };
    }
    function isTranslationCall(node) {
        const callee = node.callee;
        if (t.isMemberExpression(callee)) {
            const objName = t.isIdentifier(callee.object) ? callee.object.name : null;
            const propName = t.isIdentifier(callee.property) ? callee.property.name : null;
            if (objName && propName) {
                return translationFuncs.has(`${objName}.${propName}`);
            }
        }
        if (t.isIdentifier(callee)) {
            return translationFuncs.has(callee.name);
        }
        return false;
    }
    (0, parser_1.traverseAST)(ast, {
        CallExpression(node) {
            const callExpr = node;
            if (!isTranslationCall(callExpr))
                return;
            const args = callExpr.arguments;
            if (args.length === 0)
                return;
            const firstArg = args[0];
            if (t.isStringLiteral(firstArg)) {
                usedKeys.push({
                    key: firstArg.value,
                    location: getLocation(callExpr)
                });
            }
            else {
                findings.push({
                    category: 'dynamic-key',
                    severity: 'warning',
                    message: 'Dynamic translation key cannot be validated statically',
                    location: getLocation(callExpr)
                });
            }
        }
    });
    return { usedKeys, findings };
}
//# sourceMappingURL=translation-keys.js.map