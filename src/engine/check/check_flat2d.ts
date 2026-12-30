// Warning flat2d (never blocks): the act, or a kit of the project it uses, still builds its set with the flat cards of kits/layer2d (Card, Ring).
// Sets are 3D: a painted card has no depth, no shadow and no side, and it shows. The comic balloon (Bubble) of the same file is lettering and stays.
// update_engine.py (flat_cards) warns about the same imports for the whole project: change both together.
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import {actId} from './check_livelook';

const FROM = /^[ \t]*(?:import|export)\s+([^'";]*?)\s*from\s*['"]([^'"]+)['"]/gm;
const file = (p: string) => [p, `${p}.tsx`, `${p}.ts`, join(p, 'index.tsx'), join(p, 'index.ts')].find((f) => /\.tsx?$/.test(f) && existsSync(f));

export function flat2dIssues(): {kind: string; key: string; f: number; msg: string}[] {
  const act = resolve('src/videos', actId()), kits = resolve('src/kits'), engine = resolve('src/engine');
  if (!actId() || !existsSync(act)) return [];
  const todo = readdirSync(act).filter((f) => /\.tsx?$/.test(f)).map((f) => join(act, f)), seen = new Set<string>(), hits: string[] = [];
  while (todo.length) {
    const f = todo.pop()!; if (seen.has(f)) continue; seen.add(f);
    for (const [, names, from] of readFileSync(f, 'utf-8').matchAll(FROM)) {
      if (/layer2d\/layer2d$/.test(from)) { if (!/^type\s/.test(names) && /\b(Card|Ring)\b|\*/.test(names)) hits.push(relative(process.cwd(), f)); }
      else if (from.startsWith('.')) { const t = file(resolve(dirname(f), from)); if (t && (t.startsWith(kits) || t.startsWith(act) || (t.startsWith(join(engine, 'kits')) && !t.includes('layer2d')))) todo.push(t); }
    }
  }
  return hits.length ? [{kind: 'flat2d', key: 'set', f: 0, msg: `painted 2D cards in the set (Card / Ring from layer2d): ${[...new Set(hits)].sort().join(', ')}. Sets are 3D: use the pieces of kits/assets (kits/README.md, Assets)`}] : [];
}
