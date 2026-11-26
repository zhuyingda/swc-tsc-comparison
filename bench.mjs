#!/usr/bin/env node
// One entry point: compilation, validation, isolated workers, statistics and reports.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { CASES, makeSource, expectedValue } from './cases/generate.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SELF = fileURLToPath(import.meta.url);
const sha256 = value => createHash('sha256').update(value).digest('hex');
const writeJSON = (name, value) => {
  fs.mkdirSync(path.dirname(name), { recursive: true });
  fs.writeFileSync(name, JSON.stringify(value, null, 2) + '\n');
};

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state;
  };
}

function makeRows(count, seed) {
  const next = random(seed);
  const rows = new Array(count);
  for (let id = 0; id < count; id++) {
    rows[id] = { id, kind: (next() >>> 16) % 4, x: next() % 1024,
      y: next() % 1024, seed: next() & 65535 };
  }
  return rows;
}

function checksumValues(rows, evaluate) {
  let checksum = 0;
  for (let i = 0; i < rows.length; i++) checksum = (checksum + evaluate(rows[i])) >>> 0;
  return checksum;
}

function snapshot(instance, rounds) {
  const properties = {};
  for (const key of Object.keys(instance).sort()) {
    const d = Object.getOwnPropertyDescriptor(instance, key);
    properties[key] = { value: d.value, writable: d.writable,
      enumerable: d.enumerable, configurable: d.configurable };
  }
  return { properties, value: instance.evaluate(rounds) };
}

function worker(job) {
  // No compiler is loaded by timed workers. Modules are loaded before timing.
  const model = require(path.join(ROOT, job.file));
  if (job.action === 'verify') {
    const rows = makeRows(129, job.seed);
    const observed = rows.map(row => {
      const obj = model.makeOne(row);
      const value = obj.evaluate(job.rounds);
      assert.equal(value, expectedValue(job.case, row, job.rounds, job));
      return snapshot(obj, job.rounds);
    });
    return { digest: sha256(JSON.stringify(observed)), checked: rows.length };
  }
  if (job.action === 'audit') {
    const rows = makeRows(20, job.seed);
    const original = Object.defineProperty;
    const counts = { construction: 0, methods: 0 };
    let phase = 'construction';
    Object.defineProperty = function (object, key, descriptor) {
      counts[phase]++;
      return original(object, key, descriptor);
    };
    let checksum;
    try {
      const instances = rows.map(model.makeOne);
      phase = 'methods';
      checksum = checksumValues(instances, obj => obj.evaluate(job.rounds));
    } finally {
      Object.defineProperty = original;
    }
    return { instances: rows.length, actualDefinePropertyCalls: counts,
      constructionCallsPerInstance: counts.construction / rows.length, checksum };
  }
  const warmRows = makeRows(job.warmupCount, job.seed);
  let warmChecksum = 0;
  for (let pass = 0; pass < job.warmup; pass++) {
    const objects = warmRows.map(model.makeOne);
    warmChecksum = (warmChecksum + checksumValues(objects, obj => obj.evaluate(job.rounds))) >>> 0;
  }
  // Identical generated JSON, not real company data. Data generation is outside timing.
  const payload = JSON.stringify(makeRows(job.count, job.seed));
  const inputSha256 = sha256(payload);
  if (global.gc) global.gc();
  const memoryBefore = process.memoryUsage();
  const t0 = performance.now();
  const rows = JSON.parse(payload);
  const t1 = performance.now();
  const instances = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) instances[i] = model.makeOne(rows[i]);
  const t2 = performance.now();
  let checksum = 0;
  for (let i = 0; i < instances.length; i++) {
    checksum = (checksum + instances[i].evaluate(job.rounds)) >>> 0;
  }
  const t3 = performance.now();
  // Keep all objects live through all three phases and the memory observation.
  const memoryAfter = process.memoryUsage();
  assert.equal(instances.length, job.count);
  const last = snapshot(instances[instances.length - 1], job.rounds);
  return { parseMs: t1 - t0, constructMs: t2 - t1, methodsMs: t3 - t2,
    totalMs: t3 - t0, computeMs: t3 - t1, checksum, inputSha256,
    inputBytes: Buffer.byteLength(payload), retainedInstances: instances.length,
    lastDigest: sha256(JSON.stringify(last)), warmChecksum,
    gcBeforeTiming: typeof global.gc === 'function', memoryBefore, memoryAfter,
    maxRssKiB: process.resourceUsage().maxRSS };
}

function child(job) {
  const result = spawnSync(process.execPath, ['--expose-gc', '--max-old-space-size=4096',
    SELF, '--worker', JSON.stringify(job)], { cwd: ROOT, encoding: 'utf8',
    timeout: 600000, maxBuffer: 8 * 1024 * 1024 });
  if (result.error || result.status !== 0) {
    throw new Error(`Worker ${job.case}/${job.variant} failed: ${result.error || result.stderr || result.signal}`);
  }
  return JSON.parse(result.stdout);
}

function getArguments(args) {
  const opts = { count: 600000, samples: 7, depth: 8, fields: 6, rounds: 4,
    seed: 20241117, warmup: 2, warmupCount: 10000, cases: ['redeclared-fields'],
    targets: ['es2018'], variants: ['tsc-default', 'swc-default', 'swc-set', 'tsc-define'] };
  const ints = ['count', 'samples', 'depth', 'fields', 'rounds', 'seed', 'warmup', 'warmup-count'];
  for (let i = 0; i < args.length; i++) {
    const key = args[i].replace(/^--/, '');
    if (['help', 'verify-only', 'audit-only', 'build-only'].includes(key)) { opts[key] = true; continue; }
    if (ints.includes(key)) {
      const n = Number(args[++i]);
      assert(Number.isSafeInteger(n) && n >= (key === 'warmup' ? 0 : 1), `Invalid --${key}`);
      opts[key === 'warmup-count' ? 'warmupCount' : key] = n;
    } else if (['cases', 'targets', 'variants'].includes(key)) {
      assert(args[i + 1], `Missing --${key} value`);
      opts[key] = args[++i].split(',');
    } else if (key === 'out') {
      assert(args[i + 1], 'Missing --out value');
      opts.out = args[++i];
    } else throw new Error(`Unknown argument ${args[i]}; use --help`);
  }
  assert(opts.samples >= 2, '--samples must be >= 2');
  assert(opts.depth >= 2 && opts.depth <= 32, '--depth must be between 2 and 32');
  assert(opts.fields <= 32, '--fields must be <= 32');
  for (const c of opts.cases) assert(CASES.includes(c), `Unknown case ${c}`);
  for (const t of opts.targets) assert(['es5', 'es2018', 'es2022'].includes(t), `Unknown target ${t}`);
  return opts;
}

function variantMatrix(opts) {
  const types = {
    'tsc-default': { compiler: 'tsc', fields: 'default' },
    'tsc-define': { compiler: 'tsc', fields: 'define' },
    'tsc-set': { compiler: 'tsc', fields: 'set' },
    'swc-default': { compiler: 'swc', fields: 'default' },
    'swc-set': { compiler: 'swc', fields: 'set' },
    'swc-define': { compiler: 'swc', fields: 'define' },
    'swc-loose': { compiler: 'swc', fields: 'set', loose: true },
    'swc-set-super': { compiler: 'swc', fields: 'set',
      assumptions: { constantSuper: true, superIsCallableConstructor: true } },
  };
  return opts.targets.flatMap(target => opts.variants.map(name => {
    assert(types[name], `Unknown variant ${name}`);
    return { id: `${name}-${target}`, name, target, ...types[name] };
  }));
}

// Two-sided Student t, 0.975 quantile. Exact table through df=30;
// Cornish-Fisher expansion thereafter. Samples are independent process executions.
function t975(df) {
  const table = [0, 12.706204736, 4.30265273, 3.182446305, 2.776445105, 2.570581836,
    2.446911851, 2.364624252, 2.306004135, 2.262157163, 2.228138852,
    2.20098516, 2.17881283, 2.160368656, 2.144786688, 2.131449546,
    2.119905299, 2.109815578, 2.10092204, 2.093024054, 2.085963447,
    2.079613845, 2.073873068, 2.06865761, 2.063898562, 2.059538553,
    2.055529439, 2.051830516, 2.048407142, 2.045229642, 2.042272456];
  if (df <= 30) return table[df];
  const z = 1.959963984540054;
  return z + (z ** 3 + z) / (4 * df) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * df ** 2)
    + (3 * z ** 7 + 19 * z ** 5 + 17 * z ** 3 - 15 * z) / (384 * df ** 3);
}

function statistics(values) {
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(values.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
  const se = sd / Math.sqrt(n);
  const half = t975(n - 1) * se;
  const sorted = [...values].sort((a, b) => a - b);
  return { n, mean, sd, se, ci95: [mean - half, mean + half],
    median: (sorted[Math.floor((n - 1) / 2)] + sorted[Math.floor(n / 2)]) / 2,
    min: sorted[0], max: sorted[n - 1] };
}

function summaryFor(raw, variants, cases) {
  const summary = [];
  for (const caseName of cases) for (const variant of variants) {
    const rows = raw.filter(r => r.case === caseName && r.variant === variant.id);
    if (!rows.length) continue;
    const phases = Object.fromEntries(['parseMs', 'constructMs', 'methodsMs', 'computeMs', 'totalMs']
      .map(key => [key, statistics(rows.map(r => r[key]))]));
    summary.push({ case: caseName, variant: variant.id, ...phases });
  }
  const comparisons = [];
  for (const row of summary) {
    const target = variants.find(v => v.id === row.variant).target;
    const baseId = `tsc-default-${target}`;
    const baseline = summary.find(s => s.case === row.case && s.variant === baseId);
    if (!baseline || baseline === row) continue;
    const other = raw.filter(r => r.case === row.case && r.variant === row.variant);
    const pairs = other.map(r => {
      const b = raw.find(x => x.case === row.case && x.variant === baseId && x.block === r.block);
      return { total: r.totalMs - b.totalMs, construct: r.constructMs - b.constructMs };
    });
    comparisons.push({ case: row.case, variant: row.variant, baseline: baseId,
      ratioOfTotalMeans: row.totalMs.mean / baseline.totalMs.mean,
      ratioOfConstructMeans: row.constructMs.mean / baseline.constructMs.mean,
      pairedTotalDifferenceMs: statistics(pairs.map(p => p.total)),
      pairedConstructDifferenceMs: statistics(pairs.map(p => p.construct)) });
  }
  return { summary, comparisons };
}

function reportMarkdown(result) {
  const f = x => x.toFixed(2);
  const rows = result.summary.map(r => `| ${r.case} | ${r.variant} | ${f(r.parseMs.mean)} | ${f(r.constructMs.mean)} | ${f(r.methodsMs.mean)} | ${f(r.totalMs.mean)} | ${f(r.totalMs.se)} | [${r.totalMs.ci95.map(f).join(', ')}] |`);
  const compares = result.comparisons.map(r => `| ${r.case} | ${r.variant} | ${r.ratioOfTotalMeans.toFixed(3)}× | ${f(r.pairedTotalDifferenceMs.mean)} | [${r.pairedTotalDifferenceMs.ci95.map(f).join(', ')}] |`);
  return `# Benchmark result\n\nGenerated at ${result.createdAt}. All times in ms.\n\n`
    + `- Node ${result.environment.node}; V8 ${result.environment.v8}; ${result.environment.platform}/${result.environment.arch}\n`
    + `- CPU: ${result.environment.cpu}\n- TypeScript ${result.versions.typescript}; SWC ${result.versions.swc}\n`
    + `- Instances: ${result.options.count}; samples per variant: ${result.options.samples}; depth: ${result.options.depth}; fields per layer: ${result.options.fields}; rounds: ${result.options.rounds}\n`
    + `- Each sample uses a fresh child process; ${result.options.warmup} warmup passes of ${result.options.warmupCount} objects; variants shuffled within each block.\n`
    + `- JSON generation, compilation, module load, warmup and pre-timing GC are excluded. Natural GC during the pipeline is included.\n`
    + `- Total = JSON.parse + retained instance construction + method calls. SE and Student-t 95% CI describe the mean across process samples. Shared-cloud interference and other machines are not covered.\n\n`
    + `| Case | Variant | Parse | Construct | Methods | Total mean | Total SE | Total 95% CI |\n|---|---|---:|---:|---:|---:|---:|---|\n${rows.join('\n')}\n\n`
    + `## Comparisons against tsc-default at the same target\n\n`
    + `Ratios are ratios of means; positive differences mean slower than the baseline. Paired differences use the same randomized execution block.\n\n`
    + `| Case | Variant | Total ratio | Paired total difference | Difference 95% CI |\n|---|---|---:|---:|---|\n${compares.join('\n')}\n\n`
    + `## DefineProperty audit\n\nThe audit uses separate processes with instrumentation; timed workers are not patched. Counts exclude module initialization.\n\n`
    + `| Case | Variant | Actual calls per constructed instance |\n|---|---|---:|\n`
    + result.audit.map(r => `| ${r.case} | ${r.variant} | ${r.constructionCallsPerInstance} |`).join('\n')
    + `\n\nFull raw observations, source/artifact hashes, explicit compiler options, memory measurements, validation and semantic probes are in the accompanying JSON.\n`;
}

async function main() {
  const opts = getArguments(process.argv.slice(2));
  if (opts.help) {
    console.log(`Usage: node bench.mjs [options]\n\n--count 600000 --samples 7 --depth 8 --fields 6 --rounds 4\n--seed 20241117 --warmup 2 --warmup-count 10000\n--cases redeclared-fields,unique-fields,super-chain\n--targets es2018,es5,es2022\n--variants tsc-default,swc-default,swc-set,tsc-define,swc-loose,swc-set-super\n--out results/name.json\n--verify-only | --audit-only | --build-only\n\nDefault: redeclared-fields, ES2018, first four variants.\nUse --count 20000 --samples 3 for a quick run. No source code from any company is included.`);
    return;
  }
  const ts = require('typescript');
  const swc = require('@swc/core');
  const { runSemanticProbes } = await import('./semantic-probes.mjs');
  const variants = variantMatrix(opts);
  const targetMap = { es5: ts.ScriptTarget.ES5, es2018: ts.ScriptTarget.ES2018, es2022: ts.ScriptTarget.ES2022 };
  function compilerConfig(v) {
    if (v.compiler === 'tsc') return {
      target: targetMap[v.target], module: ts.ModuleKind.CommonJS, strict: true,
      removeComments: true, sourceMap: false, skipLibCheck: true, lib: ['lib.es2022.d.ts'],
      ...(v.fields === 'default' ? {} : { useDefineForClassFields: v.fields === 'define' }),
    };
    return { filename: 'case.ts', swcrc: false, configFile: false, sourceMaps: false,
      minify: false, jsc: { target: v.target, parser: { syntax: 'typescript' },
        externalHelpers: false, loose: Boolean(v.loose),
        ...(v.fields === 'default' ? {} : { transform: { useDefineForClassFields: v.fields === 'define' } }),
        ...(v.assumptions ? { assumptions: v.assumptions } : {}),
      }, module: { type: 'commonjs' } };
  }
  function compile(source, v) {
    const config = compilerConfig(v);
    if (v.compiler === 'swc') return swc.transformSync(source, config).code;
    const emitted = ts.transpileModule(source, { compilerOptions: config,
      fileName: 'case.ts', reportDiagnostics: true });
    const errors = (emitted.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
    assert.equal(errors.length, 0, ts.formatDiagnosticsWithColorAndContext(errors, {
      getCanonicalFileName: x => x, getCurrentDirectory: () => ROOT, getNewLine: () => '\n',
    }));
    return emitted.outputText;
  }
  const artifacts = [];
  const jobs = [];
  fs.mkdirSync(path.join(ROOT, 'cases/generated'), { recursive: true });
  for (const caseName of opts.cases) {
    const source = makeSource(caseName, opts);
    const tsPath = path.join(ROOT, 'cases/generated', `${caseName}.ts`);
    fs.writeFileSync(tsPath, source);
    // Type-check the exact source with TypeScript, independently of transpileModule.
    const check = ts.createProgram([tsPath], { target: ts.ScriptTarget.ES2018,
      module: ts.ModuleKind.CommonJS, strict: true, noEmit: true, skipLibCheck: true });
    const errors = ts.getPreEmitDiagnostics(check).filter(d => d.category === ts.DiagnosticCategory.Error);
    assert.equal(errors.length, 0, ts.formatDiagnosticsWithColorAndContext(errors, {
      getCanonicalFileName: x => x, getCurrentDirectory: () => ROOT, getNewLine: () => '\n',
    }));
    for (const variant of variants) {
      let code = compile(source, variant);
      let verifiedFullProgramEmit = false;
      if (variant.compiler === 'tsc') {
        // Use the full official compiler pipeline, the same emitter as the tsc CLI.
        // The ES2022 lib describes our Node runtime, independently of output target.
        const program = ts.createProgram([tsPath], compilerConfig(variant));
        const diagnostics = ts.getPreEmitDiagnostics(program).filter(d => d.category === ts.DiagnosticCategory.Error);
        assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
          getCanonicalFileName: x => x, getCurrentDirectory: () => ROOT, getNewLine: () => '\n',
        }));
        let emitted;
        const outcome = program.emit(undefined, (name, text) => { if (name.endsWith('.js')) emitted = text; });
        assert(!outcome.emitSkipped && emitted, 'Full TypeScript emit failed');
        assert.equal(emitted, code, 'Full tsc program and single-file emitter disagree');
        code = emitted;
        verifiedFullProgramEmit = true;
      }
      const file = `dist/${variant.id}/${caseName}.cjs`;
      fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
      fs.writeFileSync(path.join(ROOT, file), code);
      artifacts.push({ case: caseName, variant: variant.id, file, bytes: Buffer.byteLength(code),
        sha256: sha256(code), sourceSha256: sha256(source),
        hasDefineProperty: code.includes('Object.defineProperty'),
        hasReflectConstruct: code.includes('Reflect.construct'), hasReflectGet: code.includes('Reflect.get'),
        verifiedFullProgramEmit, explicitConfig: compilerConfig(variant) });
      jobs.push({ ...opts, variant: variant.id, case: caseName, file });
    }
  }
  const versions = { typescript: ts.version, swc: swc.version };
  writeJSON(path.join(ROOT, 'dist/manifest.json'), { options: opts, versions, variants, artifacts });
  if (opts['build-only']) { console.log('Build complete; see dist/manifest.json'); return; }
  const probes = runSemanticProbes(variants, compile);
  const validation = [];
  for (const job of jobs) {
    validation.push({ case: job.case, variant: job.variant, ...child({ ...job, action: 'verify' }) });
  }
  for (const caseName of opts.cases) {
    const digests = new Set(validation.filter(v => v.case === caseName).map(v => v.digest));
    assert.equal(digests.size, 1, `Output/own-property mismatch in ${caseName}`);
  }
  const audit = jobs.map(job => ({ case: job.case, variant: job.variant, ...child({ ...job, action: 'audit' }) }));
  const checks = { versions, variants, validation, audit, probes };
  writeJSON(path.join(ROOT, 'dist/verification.json'), checks);
  console.log(`Verified ${jobs.length} compiled cases against an independent arithmetic reference and across variants.`);
  console.table(audit.map(a => ({ case: a.case, variant: a.variant, defineCallsPerInstance: a.constructionCallsPerInstance })));
  if (opts['verify-only'] || opts['audit-only']) return;
  const environment = { node: process.version, v8: process.versions.v8, platform: process.platform,
    arch: process.arch, osRelease: os.release(), cpu: os.cpus()[0]?.model, logicalCpus: os.cpus().length,
    availableParallelism: os.availableParallelism?.(), totalMemoryBytes: os.totalmem(),
    warning: 'Shared cloud machine; physical host memory/CPU count may exceed container allocation.' };
  const createdAt = new Date().toISOString();
  const outPath = path.resolve(ROOT, opts.out || `results/${createdAt.replace(/[:.]/g, '-')}.json`);
  const raw = [];
  const expected = {};
  for (const caseName of opts.cases) {
    expected[caseName] = checksumValues(makeRows(opts.count, opts.seed), row => expectedValue(caseName, row, opts.rounds, opts));
  }
  const inputHashes = new Set();
  const executionOrder = [];
  const next = random(opts.seed ^ 0x1934ab12);
  for (let block = 0; block < opts.samples; block++) {
    const order = [...jobs];
    for (let i = order.length - 1; i > 0; i--) {
      const j = next() % (i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const job of order) {
      const measurement = child({ ...job, action: 'measure' });
      assert.equal(measurement.checksum, expected[job.case], `Checksum mismatch ${job.case}/${job.variant}`);
      inputHashes.add(measurement.inputSha256);
      assert.equal(inputHashes.size, 1, 'Input JSON differs between workers');
      const row = { block, case: job.case, variant: job.variant, ...measurement };
      raw.push(row);
      executionOrder.push({ block, case: job.case, variant: job.variant });
      console.log(`[${block + 1}/${opts.samples}] ${job.case} ${job.variant}: parse ${row.parseMs.toFixed(1)} + construct ${row.constructMs.toFixed(1)} + methods ${row.methodsMs.toFixed(1)} = ${row.totalMs.toFixed(1)} ms`);
      // A crash leaves a visibly incomplete checkpoint instead of a misleading complete report.
      writeJSON(outPath + '.partial', { completed: false, createdAt, options: opts, environment, versions, raw });
    }
  }
  const result = { schemaVersion: 1, completed: true, createdAt, finishedAt: new Date().toISOString(),
    options: opts, environment, versions, variants, artifacts, packageLockSha256: sha256(fs.readFileSync(path.join(ROOT, 'package-lock.json'))),
    scriptSha256: Object.fromEntries(['bench.mjs', 'cases/generate.mjs', 'semantic-probes.mjs'].map(file =>
      [file, sha256(fs.readFileSync(path.join(ROOT, file)))])),
    validation, audit, probes, expectedChecksums: expected, executionOrder, raw, ...summaryFor(raw, variants, opts.cases) };
  writeJSON(outPath, result);
  fs.writeFileSync(outPath.replace(/\.json$/i, '') + '.md', reportMarkdown(result));
  fs.unlinkSync(outPath + '.partial');
  console.log(`Saved ${path.relative(ROOT, outPath)} and Markdown report.`);
}

try {
  if (process.argv[2] === '--worker') process.stdout.write(JSON.stringify(worker(JSON.parse(process.argv[3]))));
  else await main();
} catch (error) {
  console.error(error.stack || error);
  process.exitCode = 1;
}
