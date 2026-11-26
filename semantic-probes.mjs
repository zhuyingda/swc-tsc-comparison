import assert from 'node:assert/strict';
import vm from 'node:vm';

// These probes intentionally produce different answers under Define and Set.
// They explain configuration semantics; they are never performance workloads.
const probes = [
  {
    id: 'inherited-setter',
    source: `
class Base {
  setterCalls = 0;
  set value(next: number) { this.setterCalls += next; }
}
class Child extends Base {
  // @ts-ignore Deliberate accessor/field conflict to demonstrate runtime semantics.
  value = 7;
}
const child = new Child();
export const result = {
  setterCalls: child.setterCalls,
  hasOwnValue: Object.prototype.hasOwnProperty.call(child, 'value'),
  value: child.value === undefined ? null : child.value,
};`,
    expected: (define) => define
      ? { setterCalls: 0, hasOwnValue: true, value: 7 }
      : { setterCalls: 7, hasOwnValue: false, value: null },
  },
  {
    id: 'uninitialized-redeclaration',
    source: `
class Base { value = 123; }
class Child extends Base { value!: number; }
const child = new Child();
export const result = {
  value: child.value === undefined ? null : child.value,
  valueType: typeof child.value,
  hasOwnValue: Object.prototype.hasOwnProperty.call(child, 'value'),
};`,
    expected: (define) => ({
      value: define ? null : 123,
      valueType: define ? 'undefined' : 'number',
      hasOwnValue: true,
    }),
  },
  {
    id: 'declare-is-type-only',
    source: `
class Base { value = 123; }
class Child extends Base {
  declare value: number;
  declare typeOnly: string;
}
const child = new Child();
export const result = {
  value: child.value,
  hasOwnValue: Object.prototype.hasOwnProperty.call(child, 'value'),
  hasOwnTypeOnly: Object.prototype.hasOwnProperty.call(child, 'typeOnly'),
};`,
    expected: () => ({ value: 123, hasOwnValue: true, hasOwnTypeOnly: false }),
  },
];

function effectiveFields(variant) {
  assert.ok(['tsc', 'swc'].includes(variant.compiler), 'Unknown compiler');
  assert.ok(['es5', 'es2018', 'es2022'].includes(variant.target), 'Unknown target');
  const fields = variant.fields ?? 'default';
  assert.ok(['default', 'define', 'set'].includes(fields), 'Unknown fields mode');
  if (variant.compiler === 'swc') {
    // SWC 1.4.17 gives explicit assumptions precedence over loose defaults.
    const setFields = variant.assumptions?.setPublicClassFields;
    if (typeof setFields === 'boolean') return setFields ? 'set' : 'define';
    if (variant.loose) return 'set';
  }
  if (fields !== 'default') return fields;
  return variant.compiler === 'swc' || variant.target === 'es2022' ? 'define' : 'set';
}

/**
 * @param {Array<{id:string, compiler:'tsc'|'swc', target:string,
 *   fields?:'default'|'define'|'set', loose?:boolean, assumptions?:object}>} variants
 * @param {(source:string, variant:object) => string} compile Synchronous CJS compiler.
 * @returns {Array<object>} JSON-serializable results. Throws on unexpected semantics.
 */
export function runSemanticProbes(variants, compile) {
  return variants.map((variant) => {
    const fields = effectiveFields(variant);
    const results = probes.map((probe) => {
      const code = compile(probe.source, variant);
      assert.equal(typeof code, 'string', 'compile must return JavaScript source');
      const module = { exports: {} };
      vm.runInNewContext(code, { module, exports: module.exports }, {
        filename: `semantic-${variant.id}-${probe.id}.cjs`,
        timeout: 5000,
      });
      // Normalize cross-realm object prototypes and encode undefined explicitly
      // in the sources above, so the report survives a JSON round-trip.
      const observed = JSON.parse(JSON.stringify(module.exports.result));
      const expected = probe.expected(fields === 'define');
      assert.deepEqual(observed, expected, `${variant.id}: ${probe.id}`);
      return { id: probe.id, observed, expected, pass: true };
    });
    return { variant: variant.id, effectiveFields: fields, probes: results };
  });
}
