import fg from 'fast-glob';
import * as path from 'path';
import { Config } from './types';

export function discoverFiles(config: Config): string[] {
  const files = fg.sync(config.src, {
    ignore: config.ignore,
    absolute: true
  });

  const validExtensions = ['.js', '.jsx', '.ts', '.tsx'];
  const filtered = files.filter(f => validExtensions.includes(path.extname(f)));

  return filtered.sort();
}