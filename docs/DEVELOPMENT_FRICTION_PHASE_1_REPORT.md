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

## Browser and bootstrap implementation

Playwright 1.62.1 is now a locked project development dependency (not an implicit
Codex runtime); Chromium is installed/checked by explicit managed commands under
this checkout's `.release-work/browsers`. Five real browser suites share loader,
server startup, root-anchored watcher exclusions and failure-safe cleanup. Their
existing page/error instrumentation, timeout values and functional assertions
remain. The A11 runner uses the same locked loader; no new benchmark claim is made.

Project launcher/setup manages process-local tmp/npm/browser/Gradle/Android cache
locations. Native/source/signing fixtures use owned project scratch with realpath,
reparse, root/parent/directory identity and cleanup ownership checks. External-key
unit fixtures remain outside their test repo but inside the actual project. No
signing material or security policy is changed. Existing SDK/JDK installs are
read-only references, supplied by standard environment/local configuration.

CI explicitly sets Java 21, caches browser binaries by OS/architecture/lock hash,
and always runs Chromium install/system-dependency/check steps even on a cache
hit; no test skip or timeout
extension is introduced. The canonical two-worker default is explicit. This
repository change does not itself prove a remote Linux Actions run; fresh local
checkout verification and final engineering/security results are recorded below
only once actually completed.

Targeted version/native/source/signing/runtime/watch regressions: 7 files / 93
PASS. One initial Windows file-symlink fixture hit EPERM; it was replaced with a
directory junction testing the same reparse rejection without requiring an admin
account. No guard was removed. Formal browser types also exposed old nullable/
unknown test values; types/null failure handling were corrected, not assertions.

Final clean-baseline full verification is pending at this implementation commit;
no full PASS is claimed yet. Phase 2 integration of lifecycle/historical policy
boundaries is explicitly not part of this change.

References: [Playwright browsers](https://playwright.dev/docs/browsers),
[setup-java](https://github.com/actions/setup-java).
