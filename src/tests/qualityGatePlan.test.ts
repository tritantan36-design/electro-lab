import { describe, expect, it } from 'vitest';
import { runQualityGates } from '../../scripts/quality-gate-plan.mjs';

const initial = { git: { gitAvailable: true, gitDirty: false, gitCommit: 'a'.repeat(40) }, versions: { appVersion: '2.3.4', versionCode: 17, formulaVersion: 'formula' }, sourceSha256: 'b'.repeat(64) };
function simulate(mutation?: (gate: string, state: typeof initial, tree: { treeSha256: string; identity: Record<string, unknown> }) => number) {
  const state = structuredClone(initial), tree = { treeSha256: 'c'.repeat(64), identity: { ...initial.versions, ...initial.git, sourceSha256: initial.sourceSha256, platform: 'mobile' } };
  const calls: string[] = [];
  const result = runQualityGates('', (gate: string, command: string) => { calls.push(command); return mutation?.(gate, state, tree) ?? 0; }, () => structuredClone(state), () => structuredClone(tree));
  return { result, calls };
}
describe('single-run quality gate dependency plan', () => {
  it('builds Web and Mobile once, then syncs those exact assets and assembles Debug', () => {
    const { result, calls } = simulate();
    expect(result).toMatchObject({ ok: true, artifactCertified: false, reuseScope: 'same-invocation-only' });
    expect(calls).toEqual(['npm run test', 'npm run lint', 'npm run typecheck', 'npm run build', 'npm run build:mobile', 'node scripts/run-project-command.mjs android:sync', 'node scripts/run-project-command.mjs android:assemble-debug']);
  });
  it.each(['git', 'source', 'version', 'wrong build', 'assets', 'command failure'])("stops on %s and preserves failure evidence", reason => {
    const { result, calls } = simulate((gate, state, tree) => {
      if (gate === 'build:mobile') {
        if (reason === 'git') state.git.gitCommit = 'd'.repeat(40);
        if (reason === 'source') state.sourceSha256 = 'd'.repeat(64);
        if (reason === 'version') state.versions.versionCode++;
        if (reason === 'wrong build') tree.identity.versionCode = 16;
      }
      if (gate === 'android:sync-built' && reason === 'assets') tree.treeSha256 = 'd'.repeat(64);
      return gate === 'test' && reason === 'command failure' ? 1 : 0;
    });
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(calls).not.toContain('node scripts/run-project-command.mjs android:assemble-debug');
  });
  it('does not persist a reusable PASS across independent invocations', () => {
    expect(simulate().calls.filter(command => command === 'npm run build:mobile')).toHaveLength(1);
    expect(simulate().calls.filter(command => command === 'npm run build:mobile')).toHaveLength(1);
  });
  it.each(['dirty', 'unknown'])("%s baseline cannot reuse Mobile and keeps the original Android rebuild path", kind => {
    const state = structuredClone(initial);
    state.git.gitDirty = kind === 'dirty'; state.git.gitAvailable = kind !== 'unknown';
    const calls: string[] = [];
    const result = runQualityGates('', (_gate: string, command: string) => { calls.push(command); return 0; }, () => structuredClone(state), () => ({ treeSha256: 'x', identity: {} }));
    expect(result.ok).toBe(true);
    expect(calls).toContain('npm run android:debug');
    expect(calls).not.toContain('node scripts/run-project-command.mjs android:sync');
  });
});
