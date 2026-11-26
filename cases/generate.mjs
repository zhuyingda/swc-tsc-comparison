/**
 * Deterministic, original synthetic workloads. `depth` includes the base class
 * and the selected leaf class; all four leaf types have that same depth.
 */
export const CASES = Object.freeze([
  'unique-fields',
  'redeclared-fields',
  'super-chain',
]);

function options(caseName, { depth = 8, fields = 6 } = {}) {
  if (!CASES.includes(caseName)) {
    throw new RangeError(`Unknown case: ${caseName}`);
  }
  if (!Number.isInteger(depth) || depth < 2 || depth > 64) {
    throw new RangeError('depth must be an integer between 2 and 64');
  }
  if (!Number.isInteger(fields) || fields < 1 || fields > 64) {
    throw new RangeError('fields must be an integer between 1 and 64');
  }
  return { depth, fields };
}

function initialValue(level, field) {
  return (level + 1) * 17 + (field + 1) * 3;
}

function fieldName(caseName, level, field) {
  return caseName === 'unique-fields' ? `l${level}f${field}` : `f${field}`;
}

function fieldDeclarations(caseName, level, fields) {
  if (caseName === 'super-chain' && level > 0) return '';
  return Array.from({ length: fields }, (_, field) => (
    `  ${fieldName(caseName, level, field)}: number = ${initialValue(level, field)};`
  )).join('\n');
}

function mixFields(caseName, level, fields) {
  if (caseName === 'super-chain' && level > 0) return '';
  return Array.from({ length: fields }, (_, field) => (
    `    result = Math.imul(result ^ this.${fieldName(caseName, level, field)}, 33) | 0;`
  )).join('\n');
}

function scoreMethod(caseName, level, fields) {
  if (level === 0) {
    return `  score(v: number): number {
    let result = this.hook((v ^ this.seed ^ this.id) | 0);
${mixFields(caseName, level, fields)}
    return (result + this.x - this.y) | 0;
  }`;
  }
  return `  score(v: number): number {
    let result = super.score((v + ${level * 13}) | 0);
${mixFields(caseName, level, fields)}
    return (result ^ ${level * 193}) | 0;
  }`;
}

/** Return a complete TypeScript module, identical for every compiler variant. */
export function makeSource(caseName, opts = {}) {
  const { depth, fields } = options(caseName, opts);
  const parts = [
    `// Original synthetic workload: ${caseName}.
// Inheritance depth: ${depth}, including the base and each selected leaf.
// Fields per participating level: ${fields}; four equally deep leaf types.
// All instance fields are explicit, writable ordinary data properties.
export interface Row { id: number; kind: number; x: number; y: number; seed: number; }

class Level0 {
  id: number = 0;
  kind: number = 0;
  x: number = 0;
  y: number = 0;
  seed: number = 0;
${fieldDeclarations(caseName, 0, fields)}

  hook(v: number): number {
    return v | 0;
  }

${scoreMethod(caseName, 0, fields)}

  evaluate(rounds: number): number {
    let result = (this.seed ^ this.id) | 0;
    for (let round = 0; round < rounds; round++) {
      result = this.score((result + round + this.x) | 0);
      result = (result ^ Math.imul(this.y + round, 17)) | 0;
    }
    return result;
  }
}`,
  ];

  for (let level = 1; level < depth - 1; level++) {
    parts.push(`class Level${level} extends Level${level - 1} {
${fieldDeclarations(caseName, level, fields)}

${scoreMethod(caseName, level, fields)}
}`);
  }

  for (let variant = 0; variant < 4; variant++) {
    parts.push(`class Leaf${variant} extends Level${depth - 2} {
${fieldDeclarations(caseName, depth - 1, fields)}

  constructor(row: Row) {
    super();
    this.id = row.id | 0;
    this.kind = row.kind | 0;
    this.x = row.x | 0;
    this.y = row.y | 0;
    this.seed = row.seed | 0;
  }

  hook(v: number): number {
    return Math.imul(v ^ ${(variant + 1) * 97}, ${variant * 2 + 3}) | 0;
  }

${scoreMethod(caseName, depth - 1, fields)}
}`);
  }

  parts.push(`export function makeOne(row: Row): Level0 {
  switch (row.kind & 3) {
    case 0: return new Leaf0(row);
    case 1: return new Leaf1(row);
    case 2: return new Leaf2(row);
    default: return new Leaf3(row);
  }
}`);
  return `${parts.join('\n\n')}\n`;
}

/**
 * Independent arithmetic oracle: no generated source, classes, inheritance,
 * property-definition helpers or compiler runtime are used here.
 *
 * For a score call, descent adds level * 13 to the argument; the base invokes
 * the selected leaf hook, mixes its fields, then adds x - y. Unwinding mixes
 * each participating level's fields and XORs level * 193. Redeclared fields
 * contain the last level's initializers by the time evaluate() is invoked.
 */
export function expectedValue(caseName, row, rounds, opts = {}) {
  const { depth, fields } = options(caseName, opts);
  const id = row.id | 0;
  const x = row.x | 0;
  const y = row.y | 0;
  const seed = row.seed | 0;
  const variant = row.kind & 3;

  function mix(result, level) {
    const initializerLevel = caseName === 'redeclared-fields' ? depth - 1 : level;
    for (let field = 0; field < fields; field++) {
      result = Math.imul(result ^ initialValue(initializerLevel, field), 33) | 0;
    }
    return result;
  }

  let result = (seed ^ id) | 0;
  for (let round = 0; round < rounds; round++) {
    let argument = (result + round + x) | 0;
    for (let level = depth - 1; level > 0; level--) {
      argument = (argument + level * 13) | 0;
    }
    result = Math.imul((argument ^ seed ^ id) ^ ((variant + 1) * 97), variant * 2 + 3) | 0;
    result = (mix(result, 0) + x - y) | 0;
    for (let level = 1; level < depth; level++) {
      if (caseName !== 'super-chain') result = mix(result, level);
      result = (result ^ (level * 193)) | 0;
    }
    result = (result ^ Math.imul(y + round, 17)) | 0;
  }
  return result;
}
