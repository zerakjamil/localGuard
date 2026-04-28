# React Native i18n Guard CLI Plan

## Purpose

Build a terminal tool for React Native apps that scans source files, finds translation key usage, compares those keys against localization JSON files, and reports two classes of problems:

1. Missing translation coverage, such as keys used in code but missing in locale files.
2. Hardcoded user-facing text, such as JSX text or visible string props that bypass localization.

This plan is written for a low-capability implementation agent. Every task is intentionally explicit, sequential, and testable.

## Why this tool exists

The project already uses React Native with localization and terminal-based tooling, so a CLI that runs inside the app repository matches the existing workflow.[cite:2][cite:4] Existing localization tooling in the React ecosystem shows two useful patterns: scan code to extract translation keys, and lint UI code to prevent literal user-facing strings from slipping into production.[cite:10][cite:13]

## Final deliverable

A Node.js and TypeScript command-line tool named `i18n-guard` that can be run like this:

```bash
npx i18n-guard scan
```

Or inside a project:

```bash
npm run i18n:scan
```

The tool must:

- Scan `.js`, `.jsx`, `.ts`, and `.tsx` files.
- Understand React Native JSX and common translation call patterns.
- Read one or more locale JSON files.
- Flatten nested locale objects into dot-path keys.
- Compare used keys against locale keys.
- Detect likely hardcoded visible text.
- Print human-readable terminal output.
- Return nonzero exit code when errors are found.

## Chosen stack

Use Node.js with TypeScript.

### Reasons

- The target codebase is React Native, so JavaScript and TypeScript parsers fit the source format naturally.[cite:2]
- Terminal tooling already matches the user’s workflow.[cite:4]
- Existing extraction tools in the React/i18n ecosystem are built around JavaScript parsing concepts, which makes the design easier to follow.[cite:10][cite:13]

## Non-goals for version 1

Do **not** implement these in the first version:

- Auto-fixing source code.
- Automatically generating missing translation text.
- Editing locale JSON files automatically.
- Full support for every i18n library on npm.
- IDE extension support.
- AI-generated translations.

Version 1 is only a scanner and reporter.

## Exact scope for version 1

The scanner must support the following patterns.

### Translation call patterns to detect

The tool must detect these calls when the first argument is a string literal:

```ts
i18n.t('common.save')
I18n.t('common.save')
t('common.save')
translate('common.save')
```

The tool must allow these function names to be configured.

### Hardcoded text patterns to detect

The tool must flag these likely user-facing cases:

```tsx
<Text>Play now</Text>
<Button title="Start battle" />
<TextInput placeholder="Enter your name" />
<Alert title="Warning" message="Low health" />
```

### Cases to ignore in version 1

The tool must skip or ignore these:

- Console logs.
- Import paths.
- Object keys.
- Enum members.
- Test files.
- Storybook files.
- Translation strings inside locale JSON files themselves.
- Strings shorter than 2 characters unless configured otherwise.
- Whitelisted literals such as `HP`, `XP`, `PvP`, `OK`, and chess notation labels.

## Required project structure

Create a standalone CLI package with this structure:

```text
i18n-guard/
├── package.json
├── tsconfig.json
├── README.md
├── src/
│   ├── cli.ts
│   ├── types.ts
│   ├── config.ts
│   ├── file-discovery.ts
│   ├── parser.ts
│   ├── extractors/
│   │   ├── translation-keys.ts
│   │   └── hardcoded-text.ts
│   ├── locales/
│   │   ├── load-locales.ts
│   │   └── flatten-locales.ts
│   ├── analysis/
│   │   ├── compare-keys.ts
│   │   └── build-report.ts
│   ├── output/
│   │   ├── print-human.ts
│   │   └── print-json.ts
│   └── utils/
│       ├── path-utils.ts
│       └── ignore-rules.ts
└── fixtures/
    ├── sample-app-good/
    └── sample-app-bad/
```

## Required dependencies

Use these packages unless there is a strong reason not to.

```bash
npm install fast-glob commander picocolors
npm install @babel/parser @babel/traverse @babel/types
npm install -D typescript tsx @types/node
```

### Dependency purpose

- `fast-glob`: find source files.
- `commander`: CLI argument parsing.
- `picocolors`: colored terminal output.
- `@babel/parser`: parse JS, TS, JSX, and TSX.
- `@babel/traverse`: walk the AST.
- `@babel/types`: AST node checks.
- `tsx`: run TypeScript directly in development.

## Config format

The tool must read a config file named `i18n-guard.config.json` from the project root.

### Required config shape

```json
{
  "src": ["src/**/*.{js,jsx,ts,tsx}"],
  "ignore": [
    "**/*.test.*",
    "**/*.spec.*",
    "**/*.stories.*",
    "**/node_modules/**",
    "**/dist/**"
  ],
  "locales": {
    "baseLocale": "en",
    "files": {
      "en": "src/locales/en.json",
      "ar": "src/locales/ar.json",
      "ku": "src/locales/ku.json"
    }
  },
  "translationFunctions": ["i18n.t", "I18n.t", "t", "translate"],
  "visibleProps": [
    "title",
    "placeholder",
    "label",
    "accessibilityLabel",
    "message",
    "confirmText",
    "cancelText"
  ],
  "literalWhitelist": ["HP", "XP", "PvP", "OK"],
  "minLiteralLength": 2,
  "failOn": ["missing-key", "missing-locale", "hardcoded-text"]
}
```

## Command design

Implement these commands exactly.

### 1. Main scan command

```bash
i18n-guard scan
```

This command must:

- Load config.
- Discover files.
- Parse source files.
- Extract translation keys.
- Extract hardcoded text findings.
- Load locale JSON files.
- Flatten locale keys.
- Compare source usage with locale keys.
- Print findings.
- Exit with proper status code.

### 2. JSON output command

```bash
i18n-guard scan --format json
```

This must print machine-readable JSON for CI or later integrations.

### 3. Strict mode

```bash
i18n-guard scan --fail-on-warning
```

This must exit with code 1 if warnings exist.

### 4. Config path override

```bash
i18n-guard scan --config ./custom.i18n-guard.config.json
```

This must load a custom config file.

## Output categories

The tool must report findings using these exact categories.

| Category | Meaning |
|---|---|
| `missing-key` | Code uses a translation key that does not exist in the base locale file. |
| `missing-locale` | A key exists in the base locale but is missing in another locale file. |
| `unused-key` | A key exists in locale JSON but is never used in code. |
| `hardcoded-text` | Visible user-facing text exists directly in code without localization. |
| `dynamic-key` | Translation call uses a variable or expression instead of a string literal, so static validation is incomplete. |
| `config-error` | Config file or locale file is invalid. |
| `parse-error` | Source file could not be parsed. |

## Severity rules

Use these exact severities.

| Category | Severity |
|---|---|
| `missing-key` | error |
| `missing-locale` | error |
| `hardcoded-text` | error |
| `dynamic-key` | warning |
| `unused-key` | info |
| `config-error` | error |
| `parse-error` | error |

## Exit code rules

Use these exact exit code rules.

- Exit code `0`: no errors, and warnings allowed unless strict mode is enabled.
- Exit code `1`: one or more configured fail categories found.
- Exit code `2`: config file missing or invalid, or locale files could not be loaded.

## End-to-end algorithm

Follow this order exactly.

### Step 1. Load config

Implementation requirements:

- Read `i18n-guard.config.json` from the current working directory unless `--config` is passed.
- Validate required fields.
- Resolve all file paths to absolute paths.
- Fail early with `config-error` if config is invalid.

### Step 2. Discover source files

Implementation requirements:

- Use `fast-glob` with `src` patterns.
- Apply `ignore` patterns.
- Only keep files ending with `.js`, `.jsx`, `.ts`, `.tsx`.
- Sort file paths for stable output.

### Step 3. Parse source files

Implementation requirements:

- Parse each file with `@babel/parser`.
- Enable plugins: `jsx`, `typescript`, `classProperties`, `optionalChaining`, `nullishCoalescingOperator`.
- If parsing fails, record `parse-error` and continue to next file.

### Step 4. Extract translation key usage

Implementation requirements:

- Traverse `CallExpression` nodes.
- Match configured translation function names.
- If first argument is a string literal, record the key and its location.
- If first argument is not a string literal, record `dynamic-key`.
- Support member call style such as `i18n.t('x')` and direct call style such as `t('x')`.

### Step 5. Extract hardcoded visible text

Implementation requirements:

- Traverse JSX text nodes.
- Flag non-empty text that is not whitespace only.
- Traverse JSX attributes.
- If attribute name is in `visibleProps` and value is a string literal, flag it.
- Ignore literals in the whitelist.
- Ignore literals shorter than `minLiteralLength`.
- Ignore text inside explicitly ignored lines.

### Step 6. Load locale files

Implementation requirements:

- Read every locale file listed in config.
- Parse JSON.
- If JSON parsing fails, record `config-error` and stop with exit code `2`.
- Keep one in-memory object per locale.

### Step 7. Flatten locale keys

Implementation requirements:

- Convert nested objects into dot-path keys.
- Example: `{ "common": { "save": "Save" } }` becomes `common.save`.
- Only leaf string values count as valid translation keys.
- Arrays are not valid translation key containers in version 1.

### Step 8. Compare code usage against locale keys

Implementation requirements:

- Build a set of all used keys from source.
- Build a set of all keys in the base locale.
- For each used key not in base locale, create `missing-key`.
- For each base-locale key missing from another locale, create `missing-locale`.
- For each locale key never used in code, create `unused-key`.

### Step 9. Build report model

Implementation requirements:

The report model must contain:

- Summary counts by category.
- Summary counts by severity.
- All findings with file path, line, column, message, category, severity.
- Per-locale missing-key summary.
- Exit code decision.

### Step 10. Print output

Implementation requirements:

- Default output must be readable in terminal.
- Group findings by category.
- Show summary first.
- Show file path and line number for source findings.
- Show locale name for locale findings.
- Colorize severity labels.

### Step 11. Exit correctly

Implementation requirements:

- Exit using the rules defined earlier.
- CI must be able to fail reliably.

## Data structures

Use these interfaces exactly or very close to them.

```ts
export type Severity = 'error' | 'warning' | 'info';

export type FindingCategory =
  | 'missing-key'
  | 'missing-locale'
  | 'unused-key'
  | 'hardcoded-text'
  | 'dynamic-key'
  | 'config-error'
  | 'parse-error';

export interface SourceLocation {
  file: string;
  line: number;
  column: number;
}

export interface Finding {
  category: FindingCategory;
  severity: Severity;
  message: string;
  location?: SourceLocation;
  locale?: string;
  key?: string;
}

export interface ScanReport {
  findings: Finding[];
  countsByCategory: Record<string, number>;
  countsBySeverity: Record<string, number>;
  exitCode: number;
}
```

## Detailed implementation tasks

Follow these tasks in order. Do not skip ahead.

### Phase 1. Bootstrap the CLI package

1. Create the package directory.
2. Initialize `package.json`.
3. Add `bin` entry for `i18n-guard`.
4. Add TypeScript config.
5. Add dependencies.
6. Create empty source files matching the required structure.
7. Add a `dev` script and `build` script.

Required `package.json` scripts:

```json
{
  "scripts": {
    "dev": "tsx src/cli.ts scan",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/cli.js scan",
    "test:fixtures": "tsx src/cli.ts scan --config fixtures/sample-app-bad/i18n-guard.config.json"
  }
}
```

### Phase 2. Implement config loading

1. Create `src/config.ts`.
2. Read JSON config from disk.
3. Validate required fields.
4. Convert relative paths to absolute paths.
5. Return a typed config object.
6. Throw a controlled error for invalid config.

### Phase 3. Implement file discovery

1. Create `src/file-discovery.ts`.
2. Use `fast-glob` to collect matching files.
3. Exclude ignored paths.
4. Sort results.
5. Return absolute file paths.

### Phase 4. Implement AST parser helper

1. Create `src/parser.ts`.
2. Read file content.
3. Parse with Babel parser.
4. Return AST and raw source text.
5. Catch parse errors and convert them into `parse-error` findings.

### Phase 5. Implement translation key extractor

1. Create `src/extractors/translation-keys.ts`.
2. Build helper to recognize configured function names.
3. Traverse call expressions.
4. Extract string-literal key usages.
5. Emit `dynamic-key` finding for non-literal keys.
6. Preserve file and line metadata.

### Phase 6. Implement hardcoded text extractor

1. Create `src/extractors/hardcoded-text.ts`.
2. Traverse `JSXText` nodes.
3. Normalize whitespace before checking.
4. Ignore empty text.
5. Ignore whitelisted values.
6. Traverse JSX attributes in `visibleProps`.
7. If attribute value is a string literal, emit `hardcoded-text`.
8. Add support for a source comment escape hatch:

```ts
// i18n-guard-ignore-next-line
```

9. If this comment exists on the previous line, skip findings on the next line.

### Phase 7. Implement locale loading and flattening

1. Create `src/locales/load-locales.ts`.
2. Read locale JSON files.
3. Create `src/locales/flatten-locales.ts`.
4. Recursively flatten nested keys.
5. Keep only leaf string values.
6. Return `Map<locale, Set<key>>`.

### Phase 8. Implement comparison logic

1. Create `src/analysis/compare-keys.ts`.
2. Compare used keys against base locale keys.
3. Generate `missing-key` findings.
4. Generate `missing-locale` findings for each non-base locale.
5. Generate `unused-key` findings.

### Phase 9. Implement report builder

1. Create `src/analysis/build-report.ts`.
2. Merge parser findings, extractor findings, and comparison findings.
3. Count findings by category.
4. Count findings by severity.
5. Decide exit code.
6. Return a `ScanReport` object.

### Phase 10. Implement terminal formatter

1. Create `src/output/print-human.ts`.
2. Print summary counts first.
3. Group findings by severity and category.
4. Format paths relative to current working directory.
5. Use clear symbols like `ERROR`, `WARN`, `INFO`.
6. Print a final one-line result summary.

### Phase 11. Implement JSON formatter

1. Create `src/output/print-json.ts`.
2. Serialize the full `ScanReport` as JSON.
3. Do not add ANSI colors.

### Phase 12. Wire the CLI

1. Create `src/cli.ts`.
2. Add command parsing with `commander`.
3. Support options `--config`, `--format`, and `--fail-on-warning`.
4. Call all modules in the required order.
5. Print output.
6. Exit with the computed code.

## Pseudocode for the entire program

Use this as the implementation blueprint.

```ts
load config
find source files
initialize arrays for findings and used keys

for each source file:
  parse file
  if parse failed:
    record parse-error
    continue

  extract translation keys
  add literal keys to usedKeys
  add dynamic-key findings

  extract hardcoded text findings
  add those findings

load locale JSON files
flatten locale keys
compare used keys with locale keys
build final report
print report in selected format
exit with final exit code
```

## Example expected terminal output

```text
Summary
Errors: 3
Warnings: 1
Info: 2

ERROR missing-key
src/screens/Profile.tsx:42:17
Key used in code but missing in base locale: profile.edit.username

ERROR hardcoded-text
src/components/StartButton.tsx:18:9
Visible text is not localized: Start battle

ERROR missing-locale
Locale ar is missing key: settings.audio.music

WARN dynamic-key
src/screens/Shop.tsx:29:11
Dynamic translation key cannot be validated statically

INFO unused-key
Locale en contains unused key: old.shop.banner.subtitle
```

## Fixture-based testing plan

Create two test fixture apps.

### Fixture A: clean project

`fixtures/sample-app-good/` must contain:

- A few React Native files using only valid translation keys.
- Locale JSON files with full coverage.
- Expected result: zero errors.

### Fixture B: broken project

`fixtures/sample-app-bad/` must contain:

- One missing base locale key.
- One missing non-base locale key.
- One hardcoded JSX text node.
- One hardcoded visible prop.
- One dynamic translation key.
- One unused locale key.

Expected result: all categories appear.

## Manual test checklist

Run these checks after implementation.

### Basic command tests

- `i18n-guard scan`
- `i18n-guard scan --format json`
- `i18n-guard scan --fail-on-warning`
- `i18n-guard scan --config fixtures/sample-app-bad/i18n-guard.config.json`

### Expected behavior tests

- Missing base-locale key is reported as error.
- Missing secondary-locale key is reported as error.
- JSX literal text is reported as error.
- Visible prop literal is reported as error.
- Dynamic key call is reported as warning.
- Unused locale key is reported as info.
- Invalid config returns exit code `2`.
- Invalid JSON locale returns exit code `2`.
- Unparseable source file produces `parse-error`.

## Rules for avoiding false positives

The tool must be conservative.

### Ignore rules

Do not report:

- `console.log('hello')`
- `navigation.navigate('Profile')`
- `const status = 'idle'`
- `type Mode = 'wild' | 'classic'`
- `test('renders title', () => {})`
- import strings like `from './utils'`

### Report only when likely visible to users

Report:

- JSX text nodes.
- String literals in configured visible props.
- Text passed to known alert-like visible props.

Do **not** report plain string literals in normal variables unless a later version adds flow analysis.

## Recommended development order for the agent

The implementation agent must follow this sequence exactly.

1. Create package structure.
2. Implement config loading.
3. Implement file discovery.
4. Implement parser helper.
5. Implement translation key extraction.
6. Implement locale loading and flattening.
7. Implement comparison logic.
8. Implement human-readable output.
9. Implement hardcoded text detection.
10. Implement JSON output.
11. Add fixture projects.
12. Run manual tests.
13. Improve ignore rules only after core behavior works.

This order matters because translation-key comparison is the core feature. Hardcoded text detection is secondary and easier to destabilize with false positives.

## Definition of done

The tool is done only if all conditions below are true.

- Running `i18n-guard scan` works on a fixture project.
- The tool scans JS, JSX, TS, and TSX.
- The tool finds literal translation keys.
- The tool compares them against locale JSON files.
- The tool reports missing base-locale keys.
- The tool reports missing non-base locale keys.
- The tool reports unused locale keys.
- The tool reports likely hardcoded visible text.
- The tool handles dynamic keys as warnings.
- The tool prints readable terminal output.
- The tool supports JSON output.
- The tool exits with stable, documented exit codes.
- The tool has fixture apps proving good and bad cases.

## Version 2 ideas

Do not start these until version 1 works.

- Autofix suggestions.
- Support for custom wrapper hooks like `useI18n()`.
- Namespace-aware reports.
- SARIF output for code scanning platforms.
- Git pre-commit integration.
- Watch mode.
- Auto-generated markdown or HTML reports.
- Support for YAML locale files.
- Optional AI-assisted migration suggestions.

## Copy-paste implementation brief for the coding agent

Use this brief as the direct instruction block.

```text
Build a Node.js + TypeScript CLI named i18n-guard.

Goal:
Scan React Native source files and locale JSON files.
Report missing translation keys, missing locale coverage, unused keys, dynamic translation keys, and hardcoded visible text.

Required commands:
- i18n-guard scan
- i18n-guard scan --format json
- i18n-guard scan --fail-on-warning
- i18n-guard scan --config <path>

Required categories:
- missing-key
- missing-locale
- unused-key
- hardcoded-text
- dynamic-key
- config-error
- parse-error

Required stack:
- Node.js
- TypeScript
- fast-glob
- commander
- picocolors
- @babel/parser
- @babel/traverse
- @babel/types

Required behavior:
- Parse .js .jsx .ts .tsx
- Recognize translation calls like i18n.t('x'), I18n.t('x'), t('x'), translate('x')
- Load locale JSON files from config
- Flatten nested locale objects into dot-path keys
- Compare used keys with base locale and other locales
- Detect JSX text and configured visible prop string literals as hardcoded-text
- Print terminal summary
- Support JSON output
- Use stable exit codes

Implementation order:
1. config
2. file discovery
3. parser
4. translation extraction
5. locale load + flatten
6. compare
7. report builder
8. human output
9. hardcoded text extraction
10. JSON output
11. fixtures
12. manual tests

Do not add advanced features before version 1 works.
Keep code modular and easy to test.
```

## Notes for future integration

Once the CLI is stable, it can be added to app scripts and CI so localization regressions fail early, which is exactly how lint and extraction workflows are typically used in modern React localization setups.[cite:13][cite:17]
