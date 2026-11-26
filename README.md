# SWC / tsc 编译产物运行性能复现

Reproducible runtime cases for TypeScript class fields, deep inheritance, and compiler configuration.

这个项目用原创的合成 TypeScript 代码，研究同一段源码经 SWC 与 TypeScript 官方编译器转换后，JavaScript **运行耗时**为何可能不同。场景是从 JSON 批量创建几十万个对象，经过多层继承、`super` 方法链和父类到子类的虚方法调用完成计算。

固定历史版本：`typescript@4.9.5`、`@swc/core@1.4.17`（2024-04-23 发布），完整依赖见 `package-lock.json`。这两个版本符合“TypeScript 4.x + 2024 年 SWC”的研究范围，并不宣称就是某个已遗失项目的原始版本。

**已经复现默认配置下的性能差距，也提供了能缩小差距的配置对照。** 结论只针对公开的源码、配置和运行环境；不将某个 case 的结果推广为“SWC 总是更慢”。

## 1. 最短运行方式：单个 JavaScript 文件

需要 Node.js 18 或以上版本。本次完整测量使用 Node.js 24.22.1。

```bash
npm ci
node repro.cjs
```

`repro.cjs` 是自包含的单文件入口，内嵌 TypeScript 源码，只依赖两个固定版本编译器与 Node 内置模块。默认创建 **600,000 个实例**，依次测试：

1. tsc 默认字段配置；
2. SWC 默认字段配置；
3. SWC 显式 `useDefineForClassFields: false`；
4. tsc 显式 `useDefineForClassFields: true`。

每组在独立 Node 进程运行，输出 JSON 解析、实例构造、方法执行、总耗时及 checksum。可以用更小或更大的实例数：

```bash
node repro.cjs 20000
node repro.cjs 800000
```

这是单个冷样本、固定执行顺序的快速复现，不用于精确的统计结论。以下正式基准使用另一套更丰富的源码；不要把两个入口的绝对耗时直接对比。

## 2. 有重复测量的完整基准

默认：600,000 个实例、8 层继承、每层 6 个字段、4 种叶子类、4 轮方法计算、每个变体 7 个独立进程样本。

```bash
# 默认重定义字段案例，ES2018，四种核心编译配置。
node bench.mjs

# 快速检查。
npm run quick

# 本仓库记录的主测量：两个字段案例。
node bench.mjs --cases unique-fields,redeclared-fields --count 600000 --samples 7 --out results/local-es2018.json

# 隔离 ES5 深继承的额外开销。
node bench.mjs --cases super-chain --targets es5 --variants tsc-default,swc-default,swc-set,swc-set-super --count 600000 --samples 7 --out results/local-es5.json

# 仅验证结果和字段语义；不执行完整计时。
node bench.mjs --verify-only --cases unique-fields,redeclared-fields,super-chain

# 仅审计实际发生的 Object.defineProperty 调用。
node bench.mjs --audit-only

# 查看所有参数。
node bench.mjs --help
```

所有结果写入 `results/` 的原始 JSON 和 Markdown 报告；编译产物在 `dist/<variant>/<case>.cjs`，完整配置及源码/产物哈希在 `dist/manifest.json`。`cases/generated/` 保留了可直接阅读的完整 TypeScript 源码。大规模运行会消耗较多内存；可先降低 `--count` 检查本机资源。

### 三个 case

| Case | 源码形态 | 隔离的问题 |
|---|---|---|
| `unique-fields` | 每层创建不同名字的字段 | 即使没有真正调用 `Object.defineProperty`，通用字段 helper 的检查、动态写入及相关运行时代价是否可见 |
| `redeclared-fields` | 每层显式初始化相同名字的字段 | 子类重复定义已有属性的成本；最直接复现大量 `Object.defineProperty` 的路径 |
| `super-chain` | 只有基类声明字段，保留长继承/方法链 | 关闭字段 Define 后，ES5 的构造与 `super` 转换是否仍有额外开销 |

这些 case 都有明确的字段初值，最终实例使用普通的可写数据属性。没有继承 setter、装饰器、代理对象或运行时原型修改。校验覆盖本负载的输出和实例自有数据属性，不承诺全部原型反射行为等同。语义不同的情况单独放在 `semantic-probes.mjs`，不会混入公平性能对比。

### 编译配置矩阵

`target` 在每个对照组内保持一致；输出均为 CommonJS；不启用压缩或 source map。

| 变体 | 字段配置 | 其他配置 | 作用 |
|---|---|---|---|
| `tsc-default` | 不指定 | — | 低 target 下的历史赋值语义基准 |
| `swc-default` | 不指定 | `loose: false` | 观察 SWC 1.4.17 的默认行为 |
| `swc-set` | `useDefineForClassFields: false` | — | 显式对齐字段赋值 |
| `tsc-define` | `useDefineForClassFields: true` | — | 将 Define 成本与编译器品牌分开 |
| `swc-set-super` | `useDefineForClassFields: false` | `constantSuper: true`、`superIsCallableConstructor: true` | 有条件地简化 ES5 继承和父方法调用 |
| `swc-loose` | `useDefineForClassFields: false` | `loose: true` | 可选的更宽松语义对照，不默认当作无损优化 |

`--targets` 支持 `es5`、`es2018`、`es2022`；`--variants` 还支持显式的 `tsc-set` 和 `swc-define`。所谓“默认”仅指本表中未指定的类字段选项；target、module 等已经显式统一，并非两套编译器所有选项的原封不动默认值。

TypeScript 变体通过官方 `createProgram` 完整类型检查和 `emit` 生成，且逐个断言与官方 `transpileModule` 的输出字节一致。`lib.es2022.d.ts` 描述实际 Node 运行时提供的 API；它和要生成的 JavaScript 语法 target 是两个不同维度。

## 3. 实测结果

完整主结果与逐次原始数据：

- [ES2018 字段案例报告](results/node24-es2018-600k.md) / [原始 JSON](results/node24-es2018-600k.json)
- [ES5 继承案例报告](results/node24-es5-600k.md) / [原始 JSON](results/node24-es5-600k.json)

<!-- RESULTS_TABLE -->

![Recorded mean runtimes and 95% confidence intervals](results/summary.svg)

环境：Linux x64，AMD EPYC 9V74，Node.js 24.22.1 / V8 13.6.233.17-node.58。每组 n=7；总耗时包含 JSON 解析、保留全部实例的构造及后续方法计算。

| 场景 | 编译配置 | 总耗时均值（ms） | SE（ms） | 均值 95% CI（ms） |
|---|---|---:|---:|---|
| 不同字段 / ES2018 | tsc-default | 1021.91 | 74.30 | [840.10, 1203.72] |
| 不同字段 / ES2018 | swc-default | 2902.47 | 89.36 | [2683.82, 3121.11] |
| 不同字段 / ES2018 | swc-set | 1001.40 | 75.15 | [817.51, 1185.29] |
| 不同字段 / ES2018 | tsc-define | 6283.45 | 72.06 | [6107.13, 6459.76] |
| 同名字段 / ES2018 | tsc-default | 512.63 | 13.32 | [480.05, 545.21] |
| 同名字段 / ES2018 | swc-default | 4353.51 | 94.84 | [4121.44, 4585.57] |
| 同名字段 / ES2018 | swc-set | 591.79 | 46.03 | [479.17, 704.41] |
| 同名字段 / ES2018 | tsc-define | 4835.91 | 125.03 | [4529.98, 5141.84] |
| 继承调用 / ES5 | tsc-default | 374.33 | 13.57 | [341.12, 407.54] |
| 继承调用 / ES5 | swc-default | 1462.39 | 55.65 | [1326.23, 1598.55] |
| 继承调用 / ES5 | swc-set | 1027.49 | 27.82 | [959.42, 1095.56] |
| 继承调用 / ES5 | swc-set-super | 466.49 | 43.02 | [361.22, 571.75] |

**结果解读：**

- 同名字段案例中，SWC 默认总耗时是 tsc 默认的 **8.49 倍**；配对均值差为 **3840.88 ms**，95% CI 为 **[3632.83, 4048.93] ms**。字段赋值对齐后的差值区间是 **[-53.71, 212.04] ms**。区间包含零不构成“严格性能等价”的证明。
- 不同字段案例中，SWC 默认没有真正调用字段 `Object.defineProperty`，总耗时为 tsc 默认的 **2.84 倍**。切换为直接字段赋值后的差值区间是 **[-188.53, 147.51] ms**。这个 case 说明通用 helper 的执行路径本身也值得检查。
- ES5 继承案例中，SWC 默认和只对齐字段的总耗时分别为 tsc 默认的 **3.91 倍**、**2.74 倍**；进一步启用两个继承假设后为 **1.25 倍**，配对总耗时差区间是 **[-30.20, 214.52] ms**。不能据此声称任意继承场景都已完全对齐。

<!-- END_RESULTS_TABLE -->

所有 CI 都是对本次运行环境中的**均值**估计区间。它们不覆盖历史浏览器、其他设备、其他源码和所有生产构建。没有为了匹配历史记忆中的 10–20 秒或 2–3 秒差值而调整工作量。

## 4. `Object.defineProperty` 在兼容什么？

标准公开类字段采用定义自身属性的语义（`[[Define]]`）。TypeScript 早期使用构造函数内的普通赋值（`[[Set]]`），两者在有继承 setter、无初值重声明等情形下会产生不同结果。为了在较旧 JavaScript target 上实现字段定义语义，编译器会生成辅助代码。

例如，TypeScript 4.9.5 面向 ES2018 的默认配置通常生成：

```js
this.x = 1;
```

本项目所用的 SWC 1.4.17 默认生成 `_define_property` 调用。该 helper 的关键分支是：

```js
if (key in obj) {
  Object.defineProperty(obj, key, {
    value,
    enumerable: true,
    configurable: true,
    writable: true
  });
} else {
  obj[key] = value;
}
```

因此，代码里出现 `_define_property` **不等于**每个字段都真的执行了 `Object.defineProperty`。本项目在独立审计进程中计数，正式计时进程不修改这一内置函数。

默认 `depth=8, fields=6` 时：

| Case / 配置 | 每个实例实际发生的 `Object.defineProperty` 次数 |
|---|---:|
| `unique-fields` / SWC 默认 | 0 |
| `redeclared-fields` / SWC 默认 | 42 = (8−1) × 6 |
| 两个字段案例 / SWC Set | 0 |
| 两个字段案例 / tsc 默认 | 0 |
| 两个字段案例 / tsc Define | 53 = 8 × 6 + 5 个公共字段 |

60 万个实例的重定义案例会触发 **2,520 万次**字段 `Object.defineProperty`。审计不包含模块导出标记、类定义阶段的原型方法等初始化调用。

这里的 42 次来自刻意公开设计的“每层重初始化同名字段”场景。它用于检验机制，不声称原始应用必然采用了完全相同的类结构。

## 5. 可验证的配置调整

### 只对齐字段赋值语义

```json
{
  "jsc": {
    "parser": { "syntax": "typescript" },
    "target": "es2018",
    "transform": { "useDefineForClassFields": false }
  },
  "module": { "type": "commonjs" }
}
```

这一设置在所测试的 2024 年 SWC 版本中已存在且生效。仓库中的原始数据给出它对各阶段耗时的实际影响。

### ES5 中进一步简化继承

```json
{
  "jsc": {
    "parser": { "syntax": "typescript" },
    "target": "es5",
    "transform": { "useDefineForClassFields": false },
    "assumptions": {
      "constantSuper": true,
      "superIsCallableConstructor": true
    }
  },
  "module": { "type": "commonjs" }
}
```

这组假设适用于本项目的普通静态继承结构。它假定父类关系不会在运行时改变，且父构造器可按普通函数方式调用；继承原生类、内建类型或动态修改原型等代码需要另行验证。`loose: true` 涉及更多语义变化，不能视为只关闭字段 Define。

如果目标运行环境已支持原生类和字段，也可以单独测试更高 target；这属于目标环境调整，不能与低 target 的编译器对比混算。

## 6. 如何解释这次复现

这组实验支持“**默认配置与语言语义选择会影响编译产物的运行性能，应结合源码形态进行配置调优**”。

它也要求区分几个事实：

- `tsc` 没有通用的 `production` 优化开关。真实生产构建还可能包含 loader、bundler、minifier 等不同配置，本项目不臆测它们。
- SWC 编译速度快和其输出 JavaScript 在某个工作负载中运行快，是两项不同指标；这里没有测编译速度。
- SWC 2024 版存在字段对齐开关；不能将“原项目当时未找到完整对齐方案”改写为“该版本完全没有对齐选项”。
- 关闭字段 Define 后仍可能剩下 ES5 继承 helper 差异；要分阶段、分转换路径验证。
- 本项目可以复现一种机制与几种合成 case，无法恢复未提供的闭源源码及其历史环境。

详见[实验方法](docs/methodology.md)、[历史与官方来源](docs/sources.md)。完整版本发布时间和 npm 完整性字段保存在 `docs/provenance/`。

## 7. 扩展新的 case

在 `cases/generate.mjs` 中添加 case，提供相同接口 `makeOne(row)` / `evaluate(rounds)`，并实现与类/编译器无关的 `expectedValue()`。先运行小样本验证，再固定 count、seed、depth、fields、rounds 做完整对照。不要挑选单次最快结果，也不要把输出结果不相等的配置放进公平性能结论。

MIT License.
