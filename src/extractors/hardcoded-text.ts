import * as t from '@babel/types';
import { traverseAST, t as babelTypes } from '../parser';
import { Config, Finding, SourceLocation } from '../types';

export function extractHardcodedText(
  filePath: string,
  code: string,
  ast: t.File,
  config: Config
): Finding[] {
  const findings: Finding[] = [];
  const codeLines = code.split('\n');
  const whitelist = new Set(config.literalWhitelist);

  function getLocation(node: t.Node): SourceLocation {
    return {
      file: filePath,
      line: node.loc?.start.line ?? 1,
      column: node.loc?.start.column ?? 1
    };
  }

  function isIgnoredLine(lineNum: number): boolean {
    if (lineNum <= 0) return false;
    const prevLine = codeLines[lineNum - 2];
    if (!prevLine) return false;
    return prevLine.includes('i18n-guard-ignore-next-line');
  }

  function shouldIgnoreText(text: string): boolean {
    const trimmed = text.trim();
    if (trimmed.length < config.minLiteralLength) return true;
    if (whitelist.has(trimmed)) return true;
    return false;
  }

  traverseAST(ast, {
    JSXText(node: t.Node) {
      const jsxText = node as t.JSXText;
      const text = jsxText.value;

      if (shouldIgnoreText(text)) return;
      if (isIgnoredLine(jsxText.loc?.start.line ?? 0)) return;

      findings.push({
        category: 'hardcoded-text',
        severity: 'error',
        message: `Visible text is not localized: ${text.trim()}`,
        location: getLocation(jsxText)
      });
    },

    JSXAttribute(node: t.Node) {
      const attr = node as t.JSXAttribute;
      if (!t.isJSXIdentifier(attr.name)) return;
      const attrName = attr.name.name as string;

      if (!config.visibleProps.includes(attrName)) return;

      if (t.isJSXExpressionContainer(attr.value)) {
        const expression = attr.value.expression;

        if (t.isStringLiteral(expression)) {
          const text = expression.value;
          if (shouldIgnoreText(text)) return;
          if (isIgnoredLine(attr.loc?.start.line ?? 0)) return;

          findings.push({
            category: 'hardcoded-text',
            severity: 'error',
            message: `Visible text is not localized: ${text}`,
            location: getLocation(attr)
          });
        }
      } else if (t.isStringLiteral(attr.value)) {
        const text = attr.value.value;
        if (shouldIgnoreText(text)) return;
        if (isIgnoredLine(attr.loc?.start.line ?? 0)) return;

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