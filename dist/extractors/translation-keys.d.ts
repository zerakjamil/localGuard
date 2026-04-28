import * as t from '@babel/types';
import { Config, Finding, UsedKey } from '../types';
export declare function extractTranslationKeys(filePath: string, code: string, ast: t.File, config: Config): {
    usedKeys: UsedKey[];
    findings: Finding[];
};
//# sourceMappingURL=translation-keys.d.ts.map