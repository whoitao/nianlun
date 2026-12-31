/**
 * 构建期展开繁体别名：用 OpenCC（cn→tw）把 eras 的 name / aliases 转成繁体写回 aliases。
 * 幂等：已存在的别名不重复追加；手写别名原样保留。
 */
import fs from 'node:fs';
import path from 'node:path';
import * as OpenCC from 'opencc-js';
import type { Era } from '../src/lib/types.ts';

const toTw = OpenCC.Converter({ from: 'cn', to: 'tw' });

// opencc 会把年号/地名里的「咸」误转为「鹹」（咸豐→鹹豐），这里还原
const convert = (term: string) => toTw(term).replace(/鹹/g, '咸');

export function expandAliases(eras: Era[]): number {
  let added = 0;
  for (const era of eras) {
    const aliases = new Set((era.aliases ?? []).filter((a) => !a.includes('鹹')));
    let grew = true;
    while (grew) {
      grew = false;
      for (const term of [era.name, ...aliases]) {
        const trad = convert(term);
        if (trad !== term && trad !== era.name && !aliases.has(trad)) {
          aliases.add(trad);
          added++;
          grew = true;
        }
      }
    }
    if (aliases.size > 0) era.aliases = [...aliases];
    else delete era.aliases;
  }
  return added;
}

const root = path.resolve(import.meta.dirname, '..');
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const file = path.join(root, 'src', 'data', 'eras.json');
  const eras = JSON.parse(fs.readFileSync(file, 'utf8')) as Era[];
  const added = expandAliases(eras);
  fs.writeFileSync(file, `${JSON.stringify(eras, null, 2)}\n`, 'utf8');
  console.log(`build-aliases: ${eras.length} 条纪年，新增繁体别名 ${added} 个`);
}
