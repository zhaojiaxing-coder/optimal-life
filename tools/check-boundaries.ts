import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { isBuiltin } from 'node:module';
import ts from 'typescript';

const ROOT_DIR = process.cwd();
const MAGAZINE_DIRS = ['src', 'demo', 'server', 'private', 'shared', 'scripts'];
const RADAR_DIR = 'apps/ai-radar';
const LEARNING_DIR = 'apps/learning';
const MAGAZINE = 'apps/magazine';
const SCAN_DIRS = [MAGAZINE, RADAR_DIR, LEARNING_DIR, 'tools'].filter(dir => existsSync(dir));
const ROOT_ENTRIES = new Set([
  'apps', 'tools', 'docs', 'AGENTS.md', 'README.md', 'LICENSE',
  'node_modules', 'package.json', 'pnpm-lock.yaml', 'tsconfig.json',
]);
const CODE_EXTENSIONS = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']);

interface ImportRef {
  specifier: string;
  isTypeOnly: boolean;
  context: 'module' | 'frontmatter' | 'client-script' | 'css';
}

interface Violation {
  file: string;
  specifier: string;
  reason: string;
}

function loadAliases(): Array<{ prefix: string; target: string }> {
  const tsconfig = JSON.parse(readFileSync(path.join(ROOT_DIR, 'tsconfig.json'), 'utf8'));
  const paths = (tsconfig.compilerOptions?.paths ?? {}) as Record<string, string[]>;
  return Object.entries(paths)
    .filter(([, targets]) => targets.length > 0)
    .map(([key, targets]) => ({
      prefix: key.replace(/\*$/, ''),
      target: targets[0]!.replace(/\*$/, ''),
    }));
}

const ALIASES = loadAliases();

function walkFiles(dir: string, out: string[] = []): string[] {
  const entries = readdirSync(dir);
  for (const name of entries) {
    if (name === '.astro' || name === 'node_modules' || name === 'dist' || name === 'build' || name === 'test-results') {
      continue;
    }
    const full = path.join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      walkFiles(full, out);
    } else if (stat.isFile()) {
      const ext = path.extname(name);
      if (CODE_EXTENSIONS.has(ext) || ext === '.astro' || ext === '.css') {
        out.push(full);
      }
    }
  }
  return out;
}

function extractTsImports(
  fileName: string,
  sourceText: string,
  context: ImportRef['context'],
): ImportRef[] {
  const refs: ImportRef[] = [];
  const sourceFile = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true);

  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      refs.push({
        specifier: node.moduleSpecifier.text,
        isTypeOnly: node.importClause?.phaseModifier === ts.SyntaxKind.TypeKeyword,
        context,
      });
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      refs.push({
        specifier: node.moduleSpecifier.text,
        isTypeOnly: node.isTypeOnly,
        context,
      });
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      if (ts.isStringLiteral(node.moduleReference.expression)) {
        refs.push({
          specifier: node.moduleReference.expression.text,
          isTypeOnly: node.isTypeOnly,
          context,
        });
      }
    } else if (ts.isCallExpression(node) && node.arguments.length >= 1) {
      const first = node.arguments[0]!;
      if (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first)) {
        const isDynamicImport = node.expression.kind === ts.SyntaxKind.ImportKeyword;
        const isRequire = ts.isIdentifier(node.expression) && node.expression.text === 'require';
        if (isDynamicImport || isRequire) {
          refs.push({
            specifier: first.text,
            isTypeOnly: false,
            context,
          });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);

  // Also catch JSDoc / triple-slash / inline type import('...') references via preProcessFile.
  const seenRuntime = new Set(refs.map((r) => r.specifier));
  const pre = ts.preProcessFile(sourceText, true, true);
  for (const imp of pre.importedFiles) {
    if (!seenRuntime.has(imp.fileName)) {
      refs.push({
        specifier: imp.fileName,
        isTypeOnly: true,
        context,
      });
    }
  }
  return refs;
}

function extractAstroImports(filePath: string, sourceText: string): ImportRef[] {
  const refs: ImportRef[] = [];
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(sourceText);
  if (fmMatch) {
    refs.push(...extractTsImports(filePath + '.frontmatter.ts', fmMatch[1]!, 'frontmatter'));
  }
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = scriptRegex.exec(sourceText)) !== null) {
    const src = /\ssrc\s*=\s*['"]([^'"]+)['"]/i.exec(match[1]!);
    if (src) refs.push({ specifier: src[1]!, isTypeOnly: false, context: 'client-script' });
    refs.push(...extractTsImports(`${filePath}.script${idx++}.ts`, match[2]!, 'client-script'));
  }
  return refs;
}

function extractCssImports(sourceText: string): ImportRef[] {
  const refs: ImportRef[] = [];
  const stripped = sourceText.replace(/\/\*[\s\S]*?\*\//g, '');
  const importRe = /@import\s+(?:url\(\s*)?['"]([^'"]+)['"]/gi;
  let match: RegExpExecArray | null;
  while ((match = importRe.exec(stripped)) !== null) {
    refs.push({ specifier: match[1]!, isTypeOnly: false, context: 'css' });
  }
  return refs;
}

function layerOf(rel: string): string {
  if (rel === RADAR_DIR || rel.startsWith(RADAR_DIR + '/')) return RADAR_DIR;
  if (rel === LEARNING_DIR || rel.startsWith(LEARNING_DIR + '/')) return LEARNING_DIR;
  if (rel.startsWith('tools/')) return 'tools';
  if (!rel.startsWith(MAGAZINE + '/')) return rel.split('/')[0]!;
  const local = rel.slice(MAGAZINE.length + 1);
  if (local.startsWith('sites/private/')) return 'private';
  if (local.startsWith('sites/curated/')) return 'shared';
  if (local.startsWith('src/reader/')) return 'src';
  if (local.startsWith('sites/demo/')) return 'demo';
  if (local.startsWith('src/')) return 'server';
  return 'scripts';
}

function resolveTargetLayer(
  absFile: string,
  specifier: string,
): { kind: 'node:builtin' | 'layer' | 'external'; layer?: string; targetRel?: string } {
  if (isBuiltin(specifier) || specifier === 'sqlite' || specifier.startsWith('node:')) {
    return { kind: 'node:builtin' };
  }
  if (specifier === '@optimal-life/ai-radar' || specifier.startsWith('@optimal-life/ai-radar/')) {
    return { kind: 'layer', layer: RADAR_DIR };
  }
  if (specifier === '@optimal-life/learning' || specifier.startsWith('@optimal-life/learning/')) {
    return { kind: 'layer', layer: LEARNING_DIR };
  }
  for (const alias of ALIASES) {
    if (specifier.startsWith(alias.prefix)) {
      const rest = specifier.slice(alias.prefix.length);
      const targetAbs = path.resolve(ROOT_DIR, alias.target + rest);
      const rel = path.relative(ROOT_DIR, targetAbs).split(path.sep).join('/');
      return { kind: 'layer', layer: layerOf(rel), targetRel: rel };
    }
  }
  // Also catch non-aliased repo-root or relative imports across layer boundaries.
  if (specifier.startsWith('.') || /^\/?(?:src|server|scripts|private|shared|apps|tools)\//.test(specifier)) {
    const targetAbs = specifier.startsWith('.')
      ? path.resolve(path.dirname(absFile), specifier)
      : path.resolve(ROOT_DIR, specifier.replace(/^\//, ''));
    const rel = path.relative(ROOT_DIR, targetAbs).split(path.sep).join('/');
    if (!rel.startsWith('..')) {
      return { kind: 'layer', layer: layerOf(rel), targetRel: rel };
    }
  }
  return { kind: 'external' };
}

function checkFile(absFile: string): Violation[] {
  const relFile = path.relative(ROOT_DIR, absFile).split(path.sep).join('/');
  const sourceLayer = layerOf(relFile);
  const ext = path.extname(absFile);
  const content = readFileSync(absFile, 'utf8');

  let refs: ImportRef[];
  if (ext === '.astro') {
    refs = extractAstroImports(absFile, content);
  } else if (ext === '.css') {
    refs = extractCssImports(content);
  } else {
    const isClientJs = /\/sites\/(private|curated|demo)\/(static|public)\//.test(relFile);
    refs = extractTsImports(absFile, content, isClientJs ? 'client-script' : 'module');
  }

  const violations: Violation[] = [];
  for (const ref of refs) {
    const target = resolveTargetLayer(absFile, ref.specifier);
    if (relFile.startsWith('apps/ai-radar/src/web/') &&
        (target.kind === 'node:builtin' ||
          ref.specifier.startsWith('../') ||
          (target.targetRel !== undefined && !target.targetRel.startsWith('apps/ai-radar/src/web/')))) {
      violations.push({ file: relFile, specifier: ref.specifier, reason: '日报浏览器禁止直接加载后端' });
    }

    if (sourceLayer !== 'tools' && target.layer && (
      (sourceLayer === RADAR_DIR && (MAGAZINE_DIRS.includes(target.layer) || target.layer === LEARNING_DIR || target.layer === 'tools')) ||
      (sourceLayer === LEARNING_DIR && (MAGAZINE_DIRS.includes(target.layer) || target.layer === RADAR_DIR || target.layer === 'tools')) ||
      (sourceLayer !== RADAR_DIR && target.layer === RADAR_DIR) ||
      (sourceLayer !== LEARNING_DIR && target.layer === LEARNING_DIR)
    )) {
      violations.push({ file: relFile, specifier: ref.specifier, reason: '独立应用之间及与工具脚本之间禁止互相导入' });
      continue;
    }

    if (relFile.startsWith('apps/learning/src/') && target.kind === 'node:builtin') {
      violations.push({ file: relFile, specifier: ref.specifier, reason: 'apps/learning/src/ 必须保持纯静态前端，禁止引入 Node 内置模块' });
      continue;
    }

    if (relFile.startsWith('apps/learning/src/') && target.targetRel &&
        (target.targetRel.startsWith('apps/learning/bin/') || target.targetRel.startsWith('apps/learning/tests/'))) {
      violations.push({ file: relFile, specifier: ref.specifier, reason: 'apps/learning/src/ 禁止反向引入 bin/ 或 tests/' });
      continue;
    }

    if (relFile.startsWith('apps/ai-radar/src/') && target.targetRel?.startsWith('apps/ai-radar/tests/')) {
      violations.push({ file: relFile, specifier: ref.specifier, reason: 'apps/ai-radar/src/ 禁止反向引入 tests/' });
      continue;
    }

    if (sourceLayer === 'src' && ref.specifier === 'astro:content') {
      violations.push({ file: relFile, specifier: ref.specifier, reason: '样刊集合由 sites/demo 加载，阅读组件只接收数据' });
      continue;
    }

    if (sourceLayer === 'src' || sourceLayer === 'demo') {
      const label = sourceLayer === 'src' ? 'reader/' : 'sites/demo/';
      if (target.kind === 'node:builtin') {
        violations.push({ file: relFile, specifier: ref.specifier, reason: `${label} 禁止引入 Node 内置模块` });
      } else if (target.layer === 'server') {
        violations.push({ file: relFile, specifier: ref.specifier, reason: `${label} 禁止引入 后端模块` });
      } else if (target.layer === 'scripts' || target.layer === 'tools') {
        violations.push({ file: relFile, specifier: ref.specifier, reason: `${label} 禁止经 开发脚本 绕行` });
      } else if (target.layer === 'private' || target.layer === 'shared') {
        violations.push({ file: relFile, specifier: ref.specifier, reason: `${label} 禁止引入站点层 ${target.layer}/` });
      } else if (sourceLayer === 'src' && target.layer === 'demo') {
        violations.push({ file: relFile, specifier: ref.specifier, reason: 'reader/ 禁止反向引入 sites/demo/' });
      }
      continue;
    }

    if (sourceLayer === 'shared' && target.layer === 'server' && !ref.isTypeOnly) {
      violations.push({
        file: relFile,
        specifier: ref.specifier,
        reason: 'sites/curated/ 仅可使用 import type 或 export type 引用 后端模块',
      });
      continue;
    }

    if (sourceLayer === 'shared' && (target.layer === 'private' || target.layer === 'demo')) {
      violations.push({
        file: relFile,
        specifier: ref.specifier,
        reason: `sites/curated/ 禁止引入 ${target.layer}/`,
      });
      continue;
    }

    if (sourceLayer === 'private' && target.layer === 'shared') {
      violations.push({
        file: relFile,
        specifier: ref.specifier,
        reason: 'sites/private/ 禁止引入 sites/curated/',
      });
      continue;
    }

    if (sourceLayer === 'server' && (target.layer === 'private' || target.layer === 'shared' || target.layer === 'demo')) {
      violations.push({
        file: relFile,
        specifier: ref.specifier,
        reason: `后端模块禁止反向引入站点层 ${target.layer}/`,
      });
      continue;
    }

    if (sourceLayer === 'private' || sourceLayer === 'shared' || sourceLayer === 'server') {
      if (target.layer === 'scripts' || target.layer === 'tools') {
        violations.push({
          file: relFile,
          specifier: ref.specifier,
          reason: `${sourceLayer}/ 禁止反向引入 开发脚本`,
        });
      }
    }

    if (ref.context === 'client-script' && !ref.isTypeOnly) {
      if (target.kind === 'node:builtin' || target.layer === 'server' || target.layer === 'scripts' || target.layer === 'tools') {
        violations.push({
          file: relFile,
          specifier: ref.specifier,
          reason: '浏览器客户端脚本禁止在运行时引入后端、Node 内置或脚本代码',
        });
      }
    }
  }
  return violations;
}

const unexpected = readdirSync(ROOT_DIR).filter(name => !name.startsWith('.') && !ROOT_ENTRIES.has(name));
if (unexpected.length) {
  console.error('根目录出现未归类的文件或目录，请按用途放入 apps、tools 或 docs', unexpected);
  process.exit(1);
}

const started = Date.now();
const files = SCAN_DIRS.flatMap((dir) => walkFiles(path.join(ROOT_DIR, dir)));
const violations = files.flatMap(checkFile);

if (violations.length > 0) {
  console.error(`架构边界检查失败（共 ${violations.length} 处违规）：`);
  for (const v of violations) {
    console.error(`  ✗ ${v.file}: "${v.specifier}" -> ${v.reason}`);
  }
  process.exit(1);
}

console.log(`架构边界检查通过：已扫描 ${files.length} 个文件（${Date.now() - started}ms）。`);
