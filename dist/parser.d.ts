import * as t from '@babel/types';
import { Finding } from './types';
interface ParseResult {
    ast: t.File;
    code: string;
}
export declare function parseFile(filePath: string): ParseResult | null;
export declare function getParseError(filePath: string, error: unknown): Finding;
export declare function traverseAST(ast: t.File, visitors: Record<string, (node: any) => void>): void;
export { t };
//# sourceMappingURL=parser.d.ts.map