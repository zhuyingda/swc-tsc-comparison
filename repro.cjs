#!/usr/bin/env node
'use strict';

// Standalone quick reproduction: npm ci && node repro.cjs [instance-count]
// Four fresh Node processes run the same TS workload compiled to ES2018.
// Each variant has ONE cold sample. Use bench.mjs for repeated measurements.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');

// Eight class levels, four repeated fields, and both virtual and super calls.
// Explicit initializers make the final objects equivalent under Set and Define.
// There are no inherited setters or uninitialized type-only redeclarations here.
const source = `
interface Row { id: number; x: number; y: number; flags: number; }
class Base {
  id = 0; x = 0; y = 0; flags = 0;
  chain(): number { return this.x + this.y; }
  hook(): number { return this.flags; }
  evaluate(): number { return this.chain() + this.hook(); }
}
class Layer1 extends Base {
  id = 1; x = 1; y = 1; flags = 1;
  chain(): number { return super.chain() + this.x + 1; }
}
class Layer2 extends Layer1 {
  id = 2; x = 2; y = 2; flags = 2;
  chain(): number { return super.chain() + this.y + 2; }
}
class Layer3 extends Layer2 {
  id = 3; x = 3; y = 3; flags = 3;
  chain(): number { return super.chain() + this.x + 3; }
}
class Layer4 extends Layer3 {
  id = 4; x = 4; y = 4; flags = 4;
  chain(): number { return super.chain() + this.y + 4; }
}
class Layer5 extends Layer4 {
  id = 5; x = 5; y = 5; flags = 5;
  chain(): number { return super.chain() + this.x + 5; }
}
class Layer6 extends Layer5 {
  id = 6; x = 6; y = 6; flags = 6;
  chain(): number { return super.chain() + this.y + 6; }
}
export class Leaf extends Layer6 {
  id = 7; x = 7; y = 7; flags = 7;
  constructor(row: Row) {
    super();
    this.id = row.id; this.x = row.x;
    this.y = row.y; this.flags = row.flags;
  }
  chain(): number { return super.chain() + this.x + 7; }
  hook(): number { return super.hook() + (this.id % 97); }
}
`;

function parseCount(value) {
  const count = value === undefined ? 600_000 : Number(value);
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new Error('Instance count must be a positive safe integer.');
  }
  return count;
}

function makeJson(count) {
  let state = 0x12345678;
  const random = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };
  const rows = new Array(count);
  for (let i = 0; i < count; i++) {
    rows[i] = { id: i, x: random() % 1024, y: random() % 1024, flags: random() & 15 };
  }
  return JSON.stringify(rows);
}

function worker(filename, count) {
  const { Leaf } = require(filename);
  // Input generation and module initialization are outside the timed region.
  const json = makeJson(count);
  if (global.gc) global.gc();
  const start = performance.now();
  const rows = JSON.parse(json);
  const parsed = performance.now();
  const instances = new Array(count);
  for (let i = 0; i < count; i++) instances[i] = new Leaf(rows[i]);
  const constructed = performance.now();
  let checksum = 0;
  for (let i = 0; i < count; i++) checksum += instances[i].evaluate();
  const finished = performance.now();
  // Keep all instances alive through the last timestamp; consume their results.
  assert.equal(instances.length, count);
  process.stdout.write(JSON.stringify({
    count,
    parseMs: parsed - start,
    constructMs: constructed - parsed,
    methodMs: finished - constructed,
    totalMs: finished - start,
    checksum,
  }));
}

function main(count) {
  const ts = require('typescript');
  const swc = require('@swc/core');
  const variants = [
    { id: 'tsc-default', compiler: 'tsc' },
    { id: 'swc-default', compiler: 'swc' },
    { id: 'swc-set', compiler: 'swc', define: false },
    { id: 'tsc-define', compiler: 'tsc', define: true },
  ];
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'swc-tsc-repro-'));
  try {
    // Use the official compiler emitters. Compilation is never timed here.
    for (const variant of variants) {
      const fieldOption = variant.define === undefined
        ? {} : { useDefineForClassFields: variant.define };
      const code = variant.compiler === 'tsc'
        ? ts.transpileModule(source, {
          compilerOptions: {
            target: ts.ScriptTarget.ES2018,
            module: ts.ModuleKind.CommonJS,
            ...fieldOption,
          },
        }).outputText
        : swc.transformSync(source, {
          filename: 'repro.ts', swcrc: false, configFile: false,
          jsc: { parser: { syntax: 'typescript' }, target: 'es2018', transform: fieldOption },
          module: { type: 'commonjs' },
        }).code;
      variant.filename = path.join(directory, `${variant.id}.cjs`);
      fs.writeFileSync(variant.filename, code);
    }
    console.log(`Node ${process.version}; V8 ${process.versions.v8}`);
    console.log(`TypeScript ${ts.version}; SWC ${swc.version}; target ES2018; count ${count}`);
    console.log('One cold sample per variant; fixed order. Use bench.mjs for statistical results.');
    console.log('Times exclude compilation, JSON generation, module loading, and process startup.');
    const results = [];
    for (const variant of variants) {
      const output = execFileSync(process.execPath, [
        '--expose-gc', __filename, '--worker', variant.filename, String(count),
      ], { encoding: 'utf8', maxBuffer: 1024 * 1024 });
      const result = JSON.parse(output);
      assert.equal(result.count, count);
      if (results.length) assert.equal(result.checksum, results[0].checksum);
      results.push({ variant: variant.id, ...result });
    }
    console.table(results.map((result) => ({
      variant: result.variant,
      'parse ms': result.parseMs.toFixed(2),
      'construct ms': result.constructMs.toFixed(2),
      'method ms': result.methodMs.toFixed(2),
      'total ms': result.totalMs.toFixed(2),
      checksum: result.checksum,
    })));
    console.log('All checksums match. Raw results:', JSON.stringify(results));
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

if (process.argv[2] === '--worker') worker(process.argv[3], parseCount(process.argv[4]));
else main(parseCount(process.argv[2]));
