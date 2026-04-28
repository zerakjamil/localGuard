import { Config } from './types';
export declare function loadConfig(configPath?: string): Config;
export declare function isConfigError(error: unknown): error is Error & {
    category: string;
};
//# sourceMappingURL=config.d.ts.map