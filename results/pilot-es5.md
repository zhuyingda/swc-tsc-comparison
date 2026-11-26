# Benchmark result

Generated at 2026-11-17T14:24:21.959Z. All times in ms.

- Node v24.22.1; V8 13.6.233.17-node.58; linux/x64
- CPU: AMD EPYC 9V74 80-Core Processor
- TypeScript 4.9.5; SWC 1.4.17
- Instances: 20000; samples per variant: 3; depth: 8; fields per layer: 6; rounds: 4
- Each sample uses a fresh child process; 2 warmup passes of 10000 objects; variants shuffled within each block.
- JSON generation, compilation, module load, warmup and pre-timing GC are excluded. Natural GC during the pipeline is included.
- Total = JSON.parse + retained instance construction + method calls. SE and Student-t 95% CI describe the mean across process samples. Shared-cloud interference and other machines are not covered.

| Case | Variant | Parse | Construct | Methods | Total mean | Total SE | Total 95% CI |
|---|---|---:|---:|---:|---:|---:|---|
| super-chain | tsc-default-es5 | 4.96 | 1.45 | 2.29 | 8.70 | 0.42 | [6.91, 10.50] |
| super-chain | swc-default-es5 | 5.29 | 43.87 | 14.32 | 63.48 | 11.85 | [12.49, 114.48] |
| super-chain | swc-set-es5 | 5.54 | 24.02 | 12.54 | 42.10 | 1.50 | [35.65, 48.54] |
| super-chain | swc-set-super-es5 | 5.09 | 1.99 | 2.41 | 9.48 | 0.21 | [8.57, 10.40] |
| super-chain | swc-loose-es5 | 5.32 | 1.37 | 2.60 | 9.28 | 0.38 | [7.67, 10.90] |

## Comparisons against tsc-default at the same target

Ratios are ratios of means; positive differences mean slower than the baseline. Paired differences use the same randomized execution block.

| Case | Variant | Total ratio | Paired total difference | Difference 95% CI |
|---|---|---:|---:|---|
| super-chain | swc-default-es5 | 7.295× | 54.78 | [2.03, 107.53] |
| super-chain | swc-set-es5 | 4.838× | 33.39 | [25.19, 41.60] |
| super-chain | swc-set-super-es5 | 1.090× | 0.78 | [-0.75, 2.31] |
| super-chain | swc-loose-es5 | 1.067× | 0.58 | [-2.06, 3.22] |

## DefineProperty audit

The audit uses separate processes with instrumentation; timed workers are not patched. Counts exclude module initialization.

| Case | Variant | Actual calls per constructed instance |
|---|---|---:|
| super-chain | tsc-default-es5 | 0 |
| super-chain | swc-default-es5 | 0 |
| super-chain | swc-set-es5 | 0 |
| super-chain | swc-set-super-es5 | 0 |
| super-chain | swc-loose-es5 | 0 |

Full raw observations, source/artifact hashes, explicit compiler options, memory measurements, validation and semantic probes are in the accompanying JSON.
