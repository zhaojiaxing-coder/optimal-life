export const SHIKI_DEFAULT_BG = '#0d1117';
export const SHIKI_DEFAULT_FG = '#e6edf3';

// Known foreground colors from Shiki's `github-dark-default` theme.
// `#e6edf3` matches `.astro-code`'s default foreground color and is inherited.
export const SHIKI_COLOR_CLASS_MAP: Readonly<Record<string, string>> = {
  '#ff7b72': 'sh-0',
  '#79c0ff': 'sh-1',
  '#a5d6ff': 'sh-2',
  '#d2a8ff': 'sh-3',
  '#ffa657': 'sh-4',
  '#7ee787': 'sh-5',
  '#8b949e': 'sh-6',
  '#ffa198': 'sh-7',
  '#f0f6fc': 'sh-8',
  '#161b22': 'sh-9',
};

export interface HastElement {
  type: 'element';
  tagName: string;
  properties: Record<string, unknown>;
  children: Array<HastElement | { type: string; value?: string }>;
}

export interface ShikiStyleTransformer {
  name: string;
  pre(node: HastElement): void;
  span(node: HastElement): void;
  line(node: HastElement): void;
}

function parseDeclarations(styleValue: string): Array<{ prop: string; value: string }> {
  const result: Array<{ prop: string; value: string }> = [];
  for (const part of styleValue.split(';')) {
    const colonIdx = part.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = part.slice(0, colonIdx).trim().toLowerCase();
    const value = part.slice(colonIdx + 1).trim();
    if (prop && value) {
      result.push({ prop, value });
    }
  }
  return result;
}

function serializeDeclarations(decls: Array<{ prop: string; value: string }>): string {
  return decls.map((d) => `${d.prop}:${d.value}`).join(';');
}

function appendClass(properties: Record<string, unknown>, className: string): void {
  const existing = properties.class;
  if (Array.isArray(existing)) {
    if (!existing.includes(className)) existing.push(className);
    return;
  }
  if (typeof existing === 'string' && existing.trim()) {
    const parts = existing.trim().split(/\s+/);
    if (!parts.includes(className)) parts.push(className);
    properties.class = parts.join(' ');
    return;
  }
  properties.class = className;
}

/**
 * Replaces redundant inline `background-color`, `color`, and `overflow-x`
 * declarations on `<pre class="astro-code">` when they match the theme defaults
 * defined in `reader.css`. Any unknown/non-default declarations are preserved.
 */
export function transformPreProperties(properties: Record<string, unknown>): void {
  const rawStyle = properties.style;
  if (typeof rawStyle !== 'string') return;
  const remaining = parseDeclarations(rawStyle).filter(({ prop, value }) => {
    const normalized = value.toLowerCase();
    if (prop === 'background-color' && normalized === SHIKI_DEFAULT_BG) return false;
    if (prop === 'color' && normalized === SHIKI_DEFAULT_FG) return false;
    if (prop === 'overflow-x' && normalized === 'auto') return false;
    return true;
  });
  if (remaining.length > 0) {
    properties.style = serializeDeclarations(remaining);
  } else {
    delete properties.style;
  }
}

/**
 * Maps known `github-dark-default` foreground colors on token `<span>` nodes to
 * short CSS classes (`.sh-0`..`.sh-9`) or drops `#e6edf3` so it inherits from
 * `.astro-code`. Unknown colors and non-color declarations (such as
 * `font-style:italic`) are always preserved.
 */
export function transformSpanProperties(properties: Record<string, unknown>): void {
  const rawStyle = properties.style;
  if (typeof rawStyle !== 'string') return;
  const remaining: Array<{ prop: string; value: string }> = [];
  for (const decl of parseDeclarations(rawStyle)) {
    if (decl.prop === 'color') {
      const normalized = decl.value.toLowerCase();
      if (normalized === SHIKI_DEFAULT_FG) {
        continue;
      }
      const className = SHIKI_COLOR_CLASS_MAP[normalized];
      if (className) {
        appendClass(properties, className);
        continue;
      }
    }
    remaining.push(decl);
  }
  if (remaining.length > 0) {
    properties.style = serializeDeclarations(remaining);
  } else {
    delete properties.style;
  }
}

function isBareTextSpan(node: HastElement | { type: string; value?: string }): node is HastElement {
  return (
    node.type === 'element' &&
    'tagName' in node &&
    node.tagName === 'span' &&
    Object.keys(node.properties).length === 0 &&
    node.children.every((child) => child.type === 'text')
  );
}

/**
 * Unwraps empty propertyless `<span>` nodes left after stripping default
 * `#e6edf3` inline colors so lines stay compact without changing rendering.
 */
export function unwrapBareTextSpans(lineNode: HastElement): void {
  const nextChildren: HastElement['children'] = [];
  for (const child of lineNode.children) {
    if (isBareTextSpan(child)) {
      nextChildren.push(...child.children);
    } else {
      nextChildren.push(child);
    }
  }
  lineNode.children = nextChildren;
}

export function createShikiClassTransformer(): ShikiStyleTransformer {
  return {
    name: 'ol-shiki-color-classes',
    pre(node) {
      transformPreProperties(node.properties);
    },
    span(node) {
      transformSpanProperties(node.properties);
    },
    line(node) {
      unwrapBareTextSpans(node);
    },
  };
}
