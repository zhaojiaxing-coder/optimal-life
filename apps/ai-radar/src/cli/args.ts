export interface ParsedFlagSpec {
  valueFlags?: ReadonlySet<string>;
  booleanFlags?: ReadonlySet<string>;
  allowCommand?: boolean;
}

export interface ParsedArgs {
  command?: string;
  values: Record<string, string>;
  booleans: Set<string>;
  help: boolean;
}

export function parseStrictArgs(argv: string[], spec: ParsedFlagSpec): ParsedArgs {
  const values: Record<string, string> = {};
  const booleans = new Set<string>();
  let command: string | undefined;
  let help = false;

  const startIndex =
    spec.allowCommand && argv[0] && !argv[0].startsWith('-') ? 1 : 0;
  if (startIndex === 1) {
    command = argv[0];
  }

  for (let i = startIndex; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === '--help' || arg === '-h') {
      help = true;
      continue;
    }
    if (spec.booleanFlags?.has(arg)) {
      booleans.add(arg);
      continue;
    }
    if (spec.valueFlags?.has(arg)) {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        throw new Error(`参数 ${arg} 缺少取值`);
      }
      values[arg] = next;
      i += 1;
      continue;
    }
    throw new Error(`未知参数: ${arg}（使用 --help 查看可用参数）`);
  }

  return { command, values, booleans, help };
}
