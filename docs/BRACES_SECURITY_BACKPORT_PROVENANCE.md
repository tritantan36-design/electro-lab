# Braces security backport provenance

2026-10-03. Owner authorization: supplied Phase 8B-RC-A2 document and prior explicit acceptance of project-maintained patch responsibility. This is NOT a published/maintainer-approved upstream fix.

Repository [micromatch/braces](https://github.com/micromatch/braces); [advisory](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm); [issue 70](https://github.com/micromatch/braces/issues/70); [open PR 72](https://github.com/micromatch/braces/pull/72).

Reference PR head `d0d575e55e74a4e0218e5248fafb79efc3e54ebb`, base `e53730e6f935498326c72d768889ac194eedc0e0`. Reference source reviewed through the GitHub PR diff/API, not fetched from a mutable branch for installation. Security semantics and boundary/AST test intent derive from that PR. Project adds deterministic hashing, differential original-source fixtures, bounded child receipts and install-tamper tests. One intentional deviation: stringify recursion keeps the original empty parent argument, avoiding unrelated escapeInvalid behavior changes; depth propagation remains.

Base npm package identity remains **braces 3.0.3**; registry tarball `https://registry.npmjs.org/braces/-/braces-3.0.3.tgz`, lock integrity `sha512-yQbXgO/OSZVD2IsiLlro+7Hf6Q18EJrKSEsdoMzKePKXct3gvD8oLcOQdIzGupr5Fj+EDe8gO/lxc1BzfMpxvA==`. No lock resolution change, replacement name, fabricated version or audit exception.

Project patch: `vendor/security/braces/patch.json`, revision `electrolab-braces-depth-v1`, SHA256 `d689e75ee5bd16a09229d5b7defd9936479f9aa447e83fc090ac8b28bf9410eb`.

Application mechanism: `scripts/patch-braces-security.mjs`, SHA256 `212ca41965a5f878c090f399c85148d0024a87e34fe76822c82be6ecce9779bd`. Root postinstall runs it before the existing locked Drizzle install. The script does not edit audit output or package metadata. Use `node scripts/patch-braces-security.mjs --check` to verify actual installed output. With lifecycle scripts disabled, explicitly run the patch and original Drizzle install; the full tests require actual patched postimages.

| Installed file | Exact original SHA256 | Exact patched SHA256 |
| --- | --- | --- |
| lib/constants.js | c18ac5adb57308f1ce42a28552da3a31f5d83709743ebd9a636336813a744d4b | f9fb688959232eee3e6ad7906a5b0e3234815db49ee857ef86983d65b917dc7c |
| lib/compile.js | dc98f22eee3d511785d92a00758d5f0d48efed5f5813bdecc2de430c529b5c9f | 3db6bbc26d3c62b640f58a5a6708cf6793c4c343199923a19023858274d91b2e |
| lib/expand.js | 41ccc196ebfa7b7781a634e721eb744e4e7bcb54cba427a7e3d6806a1b9e58f7 | 228fffe2e78bbe884000cb72fb8fe4b46e9a641f95f39e8920c57aa0a4bbd24e |
| lib/stringify.js | 379f22d77bfa1478341ccd49c5e4267464aabcbba03558bab332aac23fc6f23a | 0b4179f5c608baa48e135a1ecfbffee74faff5fbe8aba4a50301792e256a65c2 |
| lib/parse.js | e572166565f15fa6ad9865ae49d678218e32aabfd1b3720f6d0d43d39800d310 | e5d81fde60c0540af55ed6ae55d97704d5fa805f48636d000a3ef8256bb51a51 |

MIT copyright Jon Schlinkert preserved in installed package and `vendor/security/braces/LICENSE`. No license replacement. All five preimages must match before modification; mixed/unknown state fails closed. All known postimages make repeated execution a no-op. Tests compare every copied package file and permit only the listed five changes. An interrupted write requires clean reinstall, never silent acceptance.

Temporary bridge only. **REVIEW REQUIRED ON EVERY DEPENDENCY UPDATE. REMOVE WHEN OFFICIAL FIX AVAILABLE.** Project owner must track PR/release/advisory updates, re-review changing source/integrity and maintain regression evidence. No automated monitoring was created. Exit via official compatible upgrade, removal of local hook/spec/script and rerunning security/compatibility/project gates and all four audits. Registry audit status is independent and cannot be inferred from technical guard success.
