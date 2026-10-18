import { describe, expect, it } from 'vitest';
import { validateProfileIntent, parseDoctorOptions } from '../../scripts/release-doctor.mjs';
import { parseFrozenOptions } from '../../scripts/verify-frozen-artifact.mjs';

const actual = { appVersion: '2.4.8', versionCode: 122 }, previous = { appVersion: '2.4.7', versionCode: 121 };
const clean = { gitAvailable: true, gitDirty: false };
describe('Explicit release task roles (not authorization)', () => {
  it('allows development equal to Stable, including uncommitted work', () => {
    expect(validateProfileIntent('development', actual, undefined, actual, { ...clean, gitDirty: true })).toEqual([]);
  });
  it('requires independent owner intent and both increments for a new candidate', () => {
    expect(validateProfileIntent('new-candidate', actual, actual, previous, clean)).toEqual([]);
    expect(validateProfileIntent('new-candidate', actual, undefined, previous, clean)).not.toEqual([]);
    expect(validateProfileIntent('new-candidate', actual, { ...actual, versionCode: 123 }, previous, clean)).not.toEqual([]);
    expect(validateProfileIntent('new-candidate', actual, actual, actual, clean)).not.toEqual([]);
    expect(validateProfileIntent('new-candidate', actual, actual, previous, { ...clean, gitDirty: true })).not.toEqual([]);
    expect(validateProfileIntent('new-candidate', actual, actual, previous, { ...clean, gitAvailable: false })).not.toEqual([]);
  });
  it('does not relabel a frozen artifact after docs/tool source changes', () => {
    expect(validateProfileIntent('frozen-artifact', actual, undefined, actual, { ...clean, gitDirty: true })).toEqual([]);
    expect(validateProfileIntent('promotion-preparation', actual, undefined, actual, clean)).toEqual([]);
    expect(validateProfileIntent('bypass', actual, actual, previous, clean)).not.toEqual([]);
  });
  it('strictly parses options without an inferred target or bypass', () => {
    expect(parseDoctorOptions(['--profile', 'new-candidate', '--version', '2.4.8', '--version-code', '122']).expected).toEqual(actual);
    expect(() => parseDoctorOptions(['--profile', 'development', '--profile', 'development'])).toThrow();
    expect(() => parseDoctorOptions(['--skip-live', 'true'])).toThrow();
    expect(() => parseFrozenOptions(['--directory', 'x', '--skip-security', 'true'])).toThrow();
    expect(() => parseFrozenOptions(['--directory', 'x', '--directory', 'y'])).toThrow();
    expect(() => parseFrozenOptions(['--directory'])).toThrow();
  });
});
