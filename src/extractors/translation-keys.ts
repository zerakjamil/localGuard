import * as t from '@babel/types';
import * as path from 'path';
import { traverseAST, t as babelTypes } from '../parser';
import { Config, Finding, SourceLocation, UsedKey } from '../types';

export function extractTranslationKeys(
  filePath: string,
  code: string,
  ast: t.File,
  config: Config
): { usedKeys: UsedKey[]; findings: Finding[] } {
  const usedKeys: UsedKey[] = [];
  const findings: Finding[] = [];
  const lineMap = code.split('\n');

  const translationFuncs = new Set(config.translationFunctions);

  function getLocation(node: t.Node): SourceLocation {
    return {
      file: filePath,
      line: node.loc?.start.line ?? 1,
      column: node.loc?.start.column ?? 1
    };
  }

  function isTranslationCall(node: t.CallExpression): boolean {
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

  traverseAST(ast, {
    CallExpression(node: t.Node) {
      const callExpr = node as t.CallExpression;
      if (!isTranslationCall(callExpr)) return;

      const args = callExpr.arguments;
      if (args.length === 0) return;

      const firstArg = args[0];

      if (t.isStringLiteral(firstArg)) {
        usedKeys.push({
          key: firstArg.value,
          location: getLocation(callExpr)
        });
      } else {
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