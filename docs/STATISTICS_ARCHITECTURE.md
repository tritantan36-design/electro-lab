# Statistics Architecture

> CURRENT · 源码核对：2026-10-01（Phase 7G）。文档索引见 [CURRENT_DOCUMENTATION_INDEX](CURRENT_DOCUMENTATION_INDEX.md)，发布规则唯一入口为 [RELEASE_GOVERNANCE](RELEASE_GOVERNANCE.md)。

## Responsibility

`src/statistics` is the single source of truth for reusable, side-effect-free numerical rules. It has no dependency on React, Dexie, features, UI, experiment records, or database schemas.

Current modules:

- `descriptive.ts`: arithmetic mean, sample standard deviation, and relative standard deviation.
- `regression.ts`: ordinary least-squares linear regression with an intercept.
- `validation.ts`: finite-number guard used by the statistics primitives.

## Descriptive rules

- `mean(values)` returns `undefined` for an empty or non-finite sample; it never silently filters values.
- `sampleStandardDeviation(values)` uses `sqrt(Σ(xᵢ - mean)² / (n - 1))`.
- `n = 0` and `n = 1` have no sample SD and return `undefined`.
- `relativeStandardDeviationPercent(values)` is `sample SD / |mean| × 100`; it returns `undefined` when the sample SD is unavailable or mean is zero.

Business modules preserve their published outer contracts at their boundary. For example, detection `SignalStatistics` maps unavailable numbers to `null`, while the legacy Insights parallel-group API continues to expose `0` for an `n = 1` numeric SD field.

## Regression rules

`linearRegression(points)` is ordinary least squares with an intercept. It requires at least two finite points with non-degenerate x values. It returns slope, intercept, R² when defined, residual sum of squares, residual variance for `n > 2`, and regression standard error.

Curve-point filtering, residual presentation, quality flags, and UI wording remain in `calculations/standardCurve.ts`; that module delegates only the regression mathematics to `src/statistics`.

## Consumers

```text
calculations/replicates.ts       ┐
calculations/nitriteByproduct.ts ├─→ statistics
calculations/standardCurve.ts    │
features/insights/material.ts    │
features/insights/parallel.ts    ┘
```

No database schema, backup format, experiment-record shape, or UI contract is owned by this layer.
