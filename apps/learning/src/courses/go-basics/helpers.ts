// Keep every example independently runnable as a complete Go source file.
export function program(body: string, definitions = '', imports: readonly string[] = ['fmt']): string {
  const importBlock =
    imports.length === 0
      ? ''
      : imports.length === 1
        ? `import "${imports[0]}"\n\n`
        : `import (\n${imports.map((pkg) => `    "${pkg}"`).join('\n')}\n)\n\n`;
  const defsBlock = definitions ? `${definitions}\n\n` : '';
  const lines = body
    .split('\n')
    .map((line) => (line ? '    ' + line : ''))
    .join('\n');
  return `package main\n\n${importBlock}${defsBlock}func main() {\n${lines}\n}`;
}
