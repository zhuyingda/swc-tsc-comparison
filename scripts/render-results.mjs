// Regenerate the README table, CSV and SVG from the two recorded full runs.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => JSON.parse(fs.readFileSync(path.join(root, 'results', name), 'utf8'));
const reports = [read('node24-es2018-600k.json'), read('node24-es5-600k.json')];
const records = reports.flatMap(r => r.summary);
const labels = { 'unique-fields': '不同字段 / ES2018', 'redeclared-fields': '同名字段 / ES2018', 'super-chain': '继承调用 / ES5' };
const number = x => x.toFixed(2);
const comparisons = reports.flatMap(r => r.comparisons);
const cmp = (caseName, variant) => comparisons.find(c => c.case === caseName && c.variant === variant);
const unique = cmp('unique-fields', 'swc-default-es2018');
const redeclared = cmp('redeclared-fields', 'swc-default-es2018');
const inherited = cmp('super-chain', 'swc-default-es5');
const inheritedSet = cmp('super-chain', 'swc-set-es5');
const inheritedTuned = cmp('super-chain', 'swc-set-super-es5');
const interval = c => `[${c.pairedTotalDifferenceMs.ci95.map(number).join(', ')}]`;
const table = '| 场景 | 编译配置 | 总耗时均值（ms） | SE（ms） | 均值 95% CI（ms） |\n|---|---|---:|---:|---|\n'
  + records.map(r => `| ${labels[r.case]} | ${r.variant.replace(/-es(2018|5)$/, '')} | ${number(r.totalMs.mean)} | ${number(r.totalMs.se)} | [${r.totalMs.ci95.map(number).join(', ')}] |`).join('\n');
const content = `<!-- RESULTS_TABLE -->\n\n![Recorded mean runtimes and 95% confidence intervals](results/summary.svg)\n\n环境：Linux x64，AMD EPYC 9V74，Node.js 24.22.1 / V8 13.6.233.17-node.58。每组 n=7；总耗时包含 JSON 解析、保留全部实例的构造及后续方法计算。\n\n${table}\n\n`
  + '**结果解读：**\n\n'
  + `- 同名字段案例中，SWC 默认总耗时是 tsc 默认的 **${number(redeclared.ratioOfTotalMeans)} 倍**；配对均值差为 **${number(redeclared.pairedTotalDifferenceMs.mean)} ms**，95% CI 为 **${interval(redeclared)} ms**。字段赋值对齐后的差值区间是 **${interval(cmp('redeclared-fields', 'swc-set-es2018'))} ms**。区间包含零不构成“严格性能等价”的证明。\n`
  + `- 不同字段案例中，SWC 默认没有真正调用字段 \`Object.defineProperty\`，总耗时为 tsc 默认的 **${number(unique.ratioOfTotalMeans)} 倍**。切换为直接字段赋值后的差值区间是 **${interval(cmp('unique-fields', 'swc-set-es2018'))} ms**。这个 case 说明通用 helper 的执行路径本身也值得检查。\n`
  + `- ES5 继承案例中，SWC 默认和只对齐字段的总耗时分别为 tsc 默认的 **${number(inherited.ratioOfTotalMeans)} 倍**、**${number(inheritedSet.ratioOfTotalMeans)} 倍**；进一步启用两个继承假设后为 **${number(inheritedTuned.ratioOfTotalMeans)} 倍**，配对总耗时差区间是 **${interval(inheritedTuned)} ms**。不能据此声称任意继承场景都已完全对齐。\n\n<!-- END_RESULTS_TABLE -->`;
const readmePath = path.join(root, 'README.md');
const readme = fs.readFileSync(readmePath, 'utf8');
const pattern = readme.includes('<!-- END_RESULTS_TABLE -->')
  ? /<!-- RESULTS_TABLE -->[\s\S]*?<!-- END_RESULTS_TABLE -->/ : /<!-- RESULTS_TABLE -->/;
fs.writeFileSync(readmePath, readme.replace(pattern, content));
fs.writeFileSync(path.join(root, 'results/summary.csv'),
  'case,variant,n,parse_mean_ms,construct_mean_ms,methods_mean_ms,total_mean_ms,total_sd_ms,total_se_ms,ci95_lower_ms,ci95_upper_ms\n'
  + records.map(r => [r.case, r.variant, r.totalMs.n, r.parseMs.mean, r.constructMs.mean, r.methodsMs.mean,
    r.totalMs.mean, r.totalMs.sd, r.totalMs.se, ...r.totalMs.ci95].join(',')).join('\n') + '\n');
const colors = { 'tsc-default': '#304f75', 'swc-default': '#d87732', 'swc-set': '#2a8b81',
  'tsc-define': '#8b65ad', 'swc-set-super': '#337fb5' };
const panels = [
  ['unique-fields', 'Unique fields', 'ES2018 · new field names at each layer'],
  ['redeclared-fields', 'Redeclared fields', 'ES2018 · inherited field names initialized again'],
  ['super-chain', 'Super call chain', 'ES5 · fields declared in the base class only'],
];
const left = 260, top = 130, width = 720, scale = width / 7000;
const s = [`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="850" viewBox="0 0 1200 850" role="img" aria-label="Mean total runtime with 95 percent confidence intervals for three synthetic TypeScript cases">`,
  '<rect width="1200" height="850" fill="#fff"/>',
  '<style>text{font-family:Arial,Helvetica,sans-serif;fill:#203047}.title{font-size:27px;font-weight:700}.sub{font-size:15px;fill:#526276}.group{font-size:18px;font-weight:700}.label{font-size:15px}.value{font-size:14px;font-weight:700}.tick{font-size:13px;fill:#66768a}</style>',
  '<text x="36" y="46" class="title">Compiled JavaScript runtime</text>',
  '<text x="36" y="77" class="sub">600,000 instances · 7 independent processes per variant · mean and 95% CI · Node 24.22.1</text>',
  '<text x="36" y="102" class="sub">Total = JSON.parse + retained instance construction + method calls. All panels use the same scale.</text>'];
for (let tick = 0; tick <= 7; tick++) {
  const x = left + tick * 1000 * scale;
  s.push(`<line x1="${x}" y1="${top}" x2="${x}" y2="785" stroke="#e7edf3"/>`,
    `<text x="${x}" y="811" text-anchor="middle" class="tick">${tick}</text>`);
}
panels.forEach(([caseName, title, subtitle], group) => {
  const y = top + group * 220;
  s.push(`<text x="36" y="${y + 18}" class="group">${title}</text>`,
    `<text x="260" y="${y + 18}" class="sub">${subtitle}</text>`);
  records.filter(r => r.case === caseName).forEach((r, i) => {
    const cy = y + 53 + i * 40;
    const name = r.variant.replace(/-es(2018|5)$/, '');
    const [lo, hi] = r.totalMs.ci95.map(x => left + x * scale);
    s.push(`<text x="240" y="${cy + 5}" text-anchor="end" class="label">${name}</text>`,
      `<rect x="${left}" y="${cy - 11}" width="${r.totalMs.mean * scale}" height="22" rx="3" fill="${colors[name]}"/>`,
      `<line x1="${lo}" y1="${cy}" x2="${hi}" y2="${cy}" stroke="#17283e" stroke-width="2"/>`,
      `<path d="M${lo},${cy - 6}V${cy + 6} M${hi},${cy - 6}V${cy + 6}" stroke="#17283e" stroke-width="2"/>`,
      `<text x="${hi + 12}" y="${cy + 5}" class="value">${(r.totalMs.mean / 1000).toFixed(3)} s</text>`);
  });
});
s.push('<text x="620" y="839" text-anchor="middle" class="sub">Total runtime (seconds) · shared cloud environment, synthetic workloads</text>', '</svg>');
fs.writeFileSync(path.join(root, 'results/summary.svg'), s.join('\n') + '\n');
console.log('Updated README table, results/summary.csv and results/summary.svg.');
