# Benchmark result

Generated at 2026-11-17T14:24:00.515Z. All times in ms.

- Node v24.22.1; V8 13.6.233.17-node.58; linux/x64
- CPU: AMD EPYC 9V74 80-Core Processor
- TypeScript 4.9.5; SWC 1.4.17
- Instances: 20000; samples per variant: 3; depth: 8; fields per layer: 6; rounds: 4
- Each sample uses a fresh child process; 2 warmup passes of 10000 objects; variants shuffled within each block.
- JSON generation, compilation, module load, warmup and pre-timing GC are excluded. Natural GC during the pipeline is included.
- Total = JSON.parse + retained instance construction + method calls. SE and Student-t 95% CI describe the mean across process samples. Shared-cloud interference and other machines are not covered.

| Case | Variant | Parse | Construct | Methods | Total mean | Total SE | Total 95% CI |
|---|---|---:|---:|---:|---:|---:|---|
| unique-fields | tsc-default-es2018 | 5.44 | 4.82 | 6.29 | 16.55 | 0.58 | [14.07, 19.03] |
| unique-fields | swc-default-es2018 | 5.12 | 77.97 | 7.34 | 90.44 | 2.37 | [80.24, 100.64] |
| unique-fields | swc-set-es2018 | 5.42 | 4.95 | 6.86 | 17.23 | 0.22 | [16.28, 18.17] |
| unique-fields | tsc-define-es2018 | 4.89 | 197.17 | 7.21 | 209.27 | 10.91 | [162.34, 256.20] |
| redeclared-fields | tsc-default-es2018 | 4.98 | 1.95 | 6.17 | 13.10 | 0.18 | [12.34, 13.87] |
| redeclared-fields | swc-default-es2018 | 12.80 | 148.98 | 6.54 | 168.32 | 19.95 | [82.48, 254.15] |
| redeclared-fields | swc-set-es2018 | 5.44 | 2.69 | 6.20 | 14.33 | 0.26 | [13.21, 15.46] |
| redeclared-fields | tsc-define-es2018 | 5.41 | 159.07 | 6.32 | 170.80 | 14.78 | [107.19, 234.41] |
| super-chain | tsc-default-es2018 | 4.97 | 0.99 | 2.50 | 8.46 | 0.09 | [8.08, 8.84] |
| super-chain | swc-default-es2018 | 5.20 | 11.52 | 2.42 | 19.14 | 0.43 | [17.31, 20.97] |
| super-chain | swc-set-es2018 | 5.06 | 1.25 | 2.65 | 8.96 | 0.54 | [6.63, 11.30] |
| super-chain | tsc-define-es2018 | 5.60 | 48.25 | 3.97 | 57.82 | 6.40 | [30.28, 85.35] |

## Comparisons against tsc-default at the same target

Ratios are ratios of means; positive differences mean slower than the baseline. Paired differences use the same randomized execution block.

| Case | Variant | Total ratio | Paired total difference | Difference 95% CI |
|---|---|---:|---:|---|
| unique-fields | swc-default-es2018 | 5.464× | 73.89 | [65.64, 82.14] |
| unique-fields | swc-set-es2018 | 1.041× | 0.67 | [-1.47, 2.82] |
| unique-fields | tsc-define-es2018 | 12.643× | 192.72 | [145.21, 240.23] |
| redeclared-fields | swc-default-es2018 | 12.847× | 155.21 | [70.12, 240.31] |
| redeclared-fields | swc-set-es2018 | 1.094× | 1.23 | [0.43, 2.03] |
| redeclared-fields | tsc-define-es2018 | 13.036× | 157.70 | [94.81, 220.59] |
| super-chain | swc-default-es2018 | 2.262× | 10.68 | [8.54, 12.81] |
| super-chain | swc-set-es2018 | 1.059× | 0.50 | [-1.46, 2.46] |
| super-chain | tsc-define-es2018 | 6.832× | 49.35 | [21.96, 76.75] |

## DefineProperty audit

The audit uses separate processes with instrumentation; timed workers are not patched. Counts exclude module initialization.

| Case | Variant | Actual calls per constructed instance |
|---|---|---:|
| unique-fields | tsc-default-es2018 | 0 |
| unique-fields | swc-default-es2018 | 0 |
| unique-fields | swc-set-es2018 | 0 |
| unique-fields | tsc-define-es2018 | 53 |
| redeclared-fields | tsc-default-es2018 | 0 |
| redeclared-fields | swc-default-es2018 | 42 |
| redeclared-fields | swc-set-es2018 | 0 |
| redeclared-fields | tsc-define-es2018 | 53 |
| super-chain | tsc-default-es2018 | 0 |
| super-chain | swc-default-es2018 | 0 |
| super-chain | swc-set-es2018 | 0 |
| super-chain | tsc-define-es2018 | 11 |

Full raw observations, source/artifact hashes, explicit compiler options, memory measurements, validation and semantic probes are in the accompanying JSON.
