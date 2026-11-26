# Benchmark result

Generated at 2026-11-17T14:29:07.488Z. All times in ms.

- Node v24.22.1; V8 13.6.233.17-node.58; linux/x64
- CPU: AMD EPYC 9V74 80-Core Processor
- TypeScript 4.9.5; SWC 1.4.17
- Instances: 600000; samples per variant: 7; depth: 8; fields per layer: 6; rounds: 4
- Each sample uses a fresh child process; 2 warmup passes of 10000 objects; variants shuffled within each block.
- JSON generation, compilation, module load, warmup and pre-timing GC are excluded. Natural GC during the pipeline is included.
- Total = JSON.parse + retained instance construction + method calls. SE and Student-t 95% CI describe the mean across process samples. Shared-cloud interference and other machines are not covered.

| Case | Variant | Parse | Construct | Methods | Total mean | Total SE | Total 95% CI |
|---|---|---:|---:|---:|---:|---:|---|
| super-chain | tsc-default-es5 | 202.96 | 120.57 | 50.80 | 374.33 | 13.57 | [341.12, 407.54] |
| super-chain | swc-default-es5 | 219.98 | 900.80 | 341.60 | 1462.39 | 55.65 | [1326.23, 1598.55] |
| super-chain | swc-set-es5 | 216.42 | 490.32 | 320.75 | 1027.49 | 27.82 | [959.42, 1095.56] |
| super-chain | swc-set-super-es5 | 239.55 | 183.27 | 43.67 | 466.49 | 43.02 | [361.22, 571.75] |

## Comparisons against tsc-default at the same target

Ratios are ratios of means; positive differences mean slower than the baseline. Paired differences use the same randomized execution block.

| Case | Variant | Total ratio | Paired total difference | Difference 95% CI |
|---|---|---:|---:|---|
| super-chain | swc-default-es5 | 3.907× | 1088.06 | [945.44, 1230.68] |
| super-chain | swc-set-es5 | 2.745× | 653.16 | [583.06, 723.27] |
| super-chain | swc-set-super-es5 | 1.246× | 92.16 | [-30.20, 214.52] |

## DefineProperty audit

The audit uses separate processes with instrumentation; timed workers are not patched. Counts exclude module initialization.

| Case | Variant | Actual calls per constructed instance |
|---|---|---:|
| super-chain | tsc-default-es5 | 0 |
| super-chain | swc-default-es5 | 0 |
| super-chain | swc-set-es5 | 0 |
| super-chain | swc-set-super-es5 | 0 |

Full raw observations, source/artifact hashes, explicit compiler options, memory measurements, validation and semantic probes are in the accompanying JSON.
