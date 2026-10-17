# Project workspace boundaries

Owner instruction — 2026-10-13.

All directories created for this project must be inside
`D:/GPT/projects/electrocatalysis-lab/`. This includes temporary directories,
detached/fresh Git worktrees, verification sandboxes, dependency caches,
diagnostic outputs, release scratch and build/artifact copies.

- Use `.release-work/` for verification scratch and temporary worktrees;
  `outputs/` for deliverable artifacts and retained evidence. Prefer short names.
- Never create project scratch at `D:/GPT/.rc61-*`, `D:/GPT/.sd-*`, a sibling of
  the repository, the Downloads directory or a system temp directory.
- Resolve and validate absolute paths before creating, moving or removing any
  directory. Existing external SDK/JDK paths may be read; do not create project
  directories there. Do not redirect external tool installations or other projects.
- Inspect existing scripts before running them: if they create directories outside
  this repository, do not run them unchanged. Fix only within authorized scope;
  if a fix affects pinned security/release governance, obtain separate scope and
  preserve all security gates. Do not silently alter policy fingerprints or waive
  verification to satisfy a path rule.
- When a tool honors TEMP/TMP/cache settings, use process-scoped project-internal
  paths for project-created scratch; do not change global user/system settings.
- Preserve current and previous promoted Stable canonical APKs and all manifests,
  provenance, failure/security evidence. Do not introduce permanent APK copies;
  see `docs/PROJECT_FILE_RETENTION_POLICY.md` for the two-Stable retention rule.
- Git worktrees must be moved/removed through Git after checking status; never
  delete a directory blindly or leave worktree registration pointing to nowhere.

Owner-authorized remediation — 2026-10-17: fresh security worktrees are created
only in this project's `.release-work/sf-*/checkout`, with project-local process
TEMP/TMP/npm caches. The workspace helper rejects reparse points, replaced
directories and escaping paths. Git must remove a verified clean checkout before
its private scratch directory is deleted; unexpected worktrees are preserved.
The earlier `dirname(root)` incompatibility is historical. This path-only repair
does not change or waive any security policy, live/fresh audit, independent install,
patch fingerprint, 32-test security suite, signing or release prerequisite.
