# Development friction remediation — Phase 1

Scope: F04 version contract, F05 project browser runtime and F06 workspace/bootstrap.
No Phase 2 release lifecycle/security-policy migration, version bump or Stable
artifact change is authorized by this work.

## Version contract

The real-project test no longer assumes a particular current SemVer/vc. Existing
real Gradle/package/lock checks remain. Two independent temporary version fixtures
verify successive valid candidates, wrong owner intent, Android mismatch,
non-increasing candidate versions and unchanged development versions.

`node scripts/check-release-target.mjs --version <owner-target> --version-code <owner-vc>`
checks explicitly supplied intent against canonical AppMeta. `--candidate` also
requires strictly increasing version/vc against the current Stable version
baseline. This is read-only intent validation, not authorization, artifact
certification or a substitute for the existing full Release gates. It does not
change release-preflight rules. Phase 2 will integrate the separate lifecycle
entry points; no current-version literal is introduced as a second authority.

Browser/bootstrap implementation and final verification results will be recorded
after completion; no full PASS is claimed at this intermediate point.
