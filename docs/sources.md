# Sources and historical context

This project reconstructs a mechanism with synthetic code. It does not contain
the original closed-source application and does not establish its exact historical
configuration, runtime, or timing.

## Pinned packages

Official npm registry publication metadata:

| Package | Version | Published (UTC) |
| --- | --- | --- |
| `typescript` | `4.9.5` | `2023-01-30T21:05:37.231Z` |
| `@swc/core` | `1.4.17` | `2024-04-23T05:02:58.627Z` |

Sources: [TypeScript registry metadata](https://registry.npmjs.org/typescript)
and [SWC registry metadata](https://registry.npmjs.org/@swc/core), queried on
2026-11-17. The timestamps are the respective `time[version]` values. These
versions fit TypeScript 4.x and a SWC release from 2024; they are not claimed to
be the original application's exact versions.

## Class fields and compiler defaults

- [TypeScript 3.7: useDefineForClassFields and declare](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-7.html#the-usedefineforclassfields-flag-and-the-declare-property-modifier)
  explains Define versus Set, inherited setters, uninitialized fields overwriting
  base-class values, and the type-only `declare` modifier.
- [TypeScript 4.3 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-3.html)
  document the default changing to Define for ESNext and eventually ES2022. Lower targets retain
  the historical Set default.
- [SWC PR #7055](https://github.com/swc-project/swc/pull/7055), merged 2023-03-12,
  records the decision to choose Define when the option is omitted, including
  lower targets. Explicit `useDefineForClassFields: false` was already supported
  before the 2024 version used here.
- [SWC issue #8577](https://github.com/swc-project/swc/issues/8577), opened
  2024-01-30 for version 1.3.107, shows an uninitialized subclass field overwriting
  its base-class value in a real migration report. This is evidence of a semantic
  migration issue, not a performance measurement.
- [SWC migration guide](https://swc.rs/docs/migrating-from-tsc#usedefineforclassfields)
  recommends aligning the field setting explicitly.
- [SWC compilation configuration](https://swc.rs/docs/configuration/compilation)
  documents `jsc.transform.useDefineForClassFields` and the broader `jsc.loose`
  setting. Loose mode changes more than class-field assignment.

## Version-specific helper implementations

These links are pinned to the SWC version under test:

- [`_define_property.js`](https://github.com/swc-project/swc/blob/v1.4.17/crates/swc_ecma_transforms_base/src/helpers/_define_property.js):
  calls `Object.defineProperty` only when the key already exists on the object or
  its prototype chain; otherwise it assigns the value. Seeing the helper in
  emitted code does not prove every initialization invokes `Object.defineProperty`.
- [`_create_super.js`](https://github.com/swc-project/swc/blob/v1.4.17/crates/swc_ecma_transforms_base/src/helpers/_create_super.js):
  can call `Reflect.construct` for downleveled derived constructors.
- [`_get.js`](https://github.com/swc-project/swc/blob/v1.4.17/crates/swc_ecma_transforms_base/src/helpers/_get.js):
  uses `Reflect.get` where available for transformed super-property lookup.

The definitions of [compiler assumptions](https://babeljs.io/docs/assumptions),
linked by SWC's documentation, explain the restrictions behind `constantSuper`,
`setPublicClassFields`, `setClassMethods`, and `superIsCallableConstructor`.
Changing these assumptions can change observable behavior.

The runtime semantic probes are deliberately separate from performance workloads:
inherited setters and uninitialized redeclarations do not have equivalent results
under Define and Set. Module metadata and prototype-method definitions can also
use `Object.defineProperty`, but these initialization-time calls must be separated
from repeated instance-field definitions.
