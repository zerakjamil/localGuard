import * as fs from 'fs';
import * as path from 'path';
import * as parser from '@babel/parser';
import * as traverse from '@babel/traverse';
import * as t from '@babel/types';
import { Finding } from './types';

interface ParseResult {
  ast: t.File;
  code: string;
}

const BABEL_PLUGINS = [
  'jsx',
  'typescript',
  'classProperties',
  'optionalChaining',
  'nullishCoalescingOperator'
] as const;

export function parseFile(filePath: string): ParseResult | null {
  const code = fs.readFileSync(filePath, 'utf-8');

  try {
    const ast = parser.parse(code, {
      sourceType: 'module',
      plugins: [...BABEL_PLUGINS]
    });
    return { ast, code };
  } catch (e) {
    return null;
  }
}

export function getParseError(
  filePath: string,
  error: unknown
): Finding {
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

export function traverseAST(ast: t.File, visitors: Record<string, (node: any) => void>): void {
  traverse.default(ast, {
    enter(path: any) {
      const visitor = visitors[path.node.type];
      if (visitor) {
        visitor(path.node);
      }
    }
  });
}

export { t };