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
exports.t = void 0;
exports.parseFile = parseFile;
exports.getParseError = getParseError;
exports.traverseAST = traverseAST;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const parser = __importStar(require("@babel/parser"));
const traverse = __importStar(require("@babel/traverse"));
const t = __importStar(require("@babel/types"));
exports.t = t;
const BABEL_PLUGINS = [
    'jsx',
    'typescript',
    'classProperties',
    'optionalChaining',
    'nullishCoalescingOperator'
];
function parseFile(filePath) {
    const code = fs.readFileSync(filePath, 'utf-8');
    try {
        const ast = parser.parse(code, {
            sourceType: 'module',
            plugins: [...BABEL_PLUGINS]
        });
        return { ast, code };
    }
    catch (e) {
        return null;
    }
}
function getParseError(filePath, error) {
    const message = error instanceof Error ? error.message : 'Unknown parse error';
    return {
        category: 'parse-error',
        severity: 'error',
        message: `Failed to parse ${path.basename(filePath)}: ${message}`,
        location: {
            file: filePath,
            line: 1,
            column: 1
        }
    };
}
function traverseAST(ast, visitors) {
    traverse.default(ast, {
        enter(path) {
            const visitor = visitors[path.node.type];
            if (visitor) {
                visitor(path.node);
            }
        }
    });
}
//# sourceMappingURL=parser.js.map