import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Koden skrivs tätt med många satser per rad. Då får ingen radkommentar råka stänga av resten av raden. */
const files = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });

describe('källkoden', () => {
  it('har ingen kod gömd bakom //', () => {
    const bad: string[] = [];
    for (const f of files('src')) readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
      const t = l.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, "''").replace(/\/(?:\\.|\[[^\]]*\]|[^/\\\n*[])+\/[gimsuy]*(?=[.,;)])/g, 'R'), m = /(?<!:)\/\/(.*)$/.exec(t);
      if (m && /[;{}]\s*$|\b(?:const|let|if|for|return|this)\b.*[;({=]|=>|\);/.test(m[1]!)) bad.push(`${f}:${i + 1} //${m[1]!.slice(0, 80)}`);
    });
    expect(bad).toEqual([]);
  }, 30000);
});
