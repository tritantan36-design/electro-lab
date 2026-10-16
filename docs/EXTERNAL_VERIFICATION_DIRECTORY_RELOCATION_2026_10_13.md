# External verification directory relocation

Owner request: remove safe external residuals, otherwise organize inside this
project; all future project directories must be created inside this repository.

2026-10-13. The five rc61 checkouts were read with `git status --short` and all
were clean. They still contain raw ignored verification material. The sd roots
are historical collector verification sandboxes; y3Y7XU has recorded success,
PAQ0fd has no confirmed completion record. Conservative decision: relocate all
seven roots, preserving non-APK evidence and dependency/build files, rather than
erase independent validation material without a complete evidence comparison.

| Original root | New root | Handling |
| --- | --- | --- |
| D:/GPT/.rc61-8xXu7l | .release-work/legacy/.rc61-8xXu7l | Git worktree move for checkout |
| D:/GPT/.rc61-fsJOd9 | .release-work/legacy/.rc61-fsJOd9 | Git worktree move for checkout |
| D:/GPT/.rc61-hyywJh | .release-work/legacy/.rc61-hyywJh | Git worktree move for checkout |
| D:/GPT/.rc61-i43JPj | .release-work/legacy/.rc61-i43JPj | Git worktree move for checkout |
| D:/GPT/.rc61-pz2JyI | .release-work/legacy/.rc61-pz2JyI | Git worktree move for checkout |
| D:/GPT/.sd-y3Y7XU | .release-work/legacy/.sd-y3Y7XU | Exact native directory move |
| D:/GPT/.sd-PAQ0fd | .release-work/legacy/.sd-PAQ0fd | Exact native directory move |

Root-relative new paths above are within D:/GPT/projects/electrocatalysis-lab.
Historical logs/manifests keep their original paths as dated provenance. They
are not rewritten to assert that old runs occurred at the new location. Sandbox
metadata is not current authority and is not automatically runnable after moving.
No source commit, frozen APK provenance, version, signing policy or Stable
promotion is changed. Relocation is not disk-space reclamation.

Future boundary is recorded in root AGENTS.md. Existing main security validator
uses a sibling fresh-worktree location; do not run it unchanged from main. This
phase does not modify pinned security code/governance or weaken fresh validation.

All seven exact roots were moved successfully; the five worktree registrations
were updated by Git. Following the owner's existing two-Stable APK retention
rule, the relocated copies below are scheduled for exact APK-only deletion.
Non-APK evidence/dependencies/build files remain. Canonical current and previous
Stable archives are outside the relocated sandbox roots and are not targeted.
Existing owner edits from the 2026-10-11 APK-retention task remain untouched;
no Git commit is requested here.

## Relocated redundant APK deletion manifest

Final verification: all seven external roots are absent, all seven internal roots
exist; all five relocated worktrees remain clean and correctly registered. The
68 APK-only deletions released 298859368 bytes (about 285 MiB). Recursive project
inventory now contains exactly two APKs, both canonical Stable originals.
Current/previous full archive verification and byte-identical LATEST_STABLE check
PASS; git diff --check PASS. No production, security script/policy or frozen
archive file was changed. New AGENTS.md is a documentation/instruction input;
it may change development sourceDigest, never the frozen APK's provenance.

Recorded before removal. Ignored APK original bytes cannot be recovered from Git;
current and previous Stable exact canonical originals remain available. Other
historical Debug/RC hashes are metadata-only after deletion.

| Path | SHA256 | Bytes | Action |
| --- | --- | ---: | --- |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-hyywJh/checkout/android/app/build/outputs/apk/debug/app-debug.apk` | `16d8f5fe0218ee7257f0c87d335998f30ce6f37ed7c7f527724cbcf75f1efc57` | 4653040 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.rc61-pz2JyI/checkout/android/app/build/outputs/apk/debug/app-debug.apk` | `755f6d3e2758d335021eede55b45e004052ca31c9d0c8c3e49c5b9692e9db495` | 4653116 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/android/app/build/outputs/apk/debug/app-debug.apk` | `12c21696887729b59e45bda1c6947aa7db31d8f0032228a12640ab97b52726c6` | 5012074 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.57-vc58-legacy-no-provenance--6be7e05c666c/ElectrocatalysisLab-1.0.57-vc58-debug-6be7e05c666c.apk` | `6be7e05c666cc20caac4577a2b6195a5f5757ca68aabeae94d96276d73bfd152` | 4621961 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.58-vc59-legacy-no-provenance--7051639671c0/ElectrocatalysisLab-1.0.58-vc59-debug-7051639671c0.apk` | `7051639671c0e25d6dd8bbe843bed5f5e9007bb929add1eac1bb8e865f628f45` | 4967323 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.58-vc59-legacy-no-provenance--a108663448d4/ElectrocatalysisLab-1.0.58-vc59-debug-a108663448d4.apk` | `a108663448d480c9f91d39641c303f5eb21179d413f97515bd467ae6138586dd` | 4621897 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.58-vc59-legacy-no-provenance--d10f4ea120f7/ElectrocatalysisLab-1.0.58-vc59-debug-d10f4ea120f7.apk` | `d10f4ea120f754d52b240ebb517f2088683e3936a3f14128eca2167268faf897` | 4968048 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.59-vc60-13bb37b45366-dirty-ab6bb0a93b5706f9-mobile-20261003135734398--22695cc673d0/ElectrocatalysisLab-1.0.59-vc60-debug-22695cc673d0.apk` | `22695cc673d095b84674495bcc7c5d93328eaca06e757ba2826387d3f1c5b145` | 5008936 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.59-vc60-13bb37b45366-dirty-f3e9bbd74327847e-mobile-20261003153602554--4b5f74455959/ElectrocatalysisLab-1.0.59-vc60-debug-4b5f74455959.apk` | `4b5f74455959e31841f7c247842cf43ced6779a9ed8953701d29f03364bcbca8` | 5008910 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.59-vc60-4604879be5fc-dirty-0a51acd2ce2c8c36-mobile-20261003161651519--f180d3d5be74/ElectrocatalysisLab-1.0.59-vc60-debug-f180d3d5be74.apk` | `f180d3d5be74cf7d116e3821a5896c155086d6e596b425d77bc0959b13eee6c5` | 4650036 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.60-vc61-2d67db9e20eb-clean-ac6309c902ac4a68-mobile-20261003164510557--b5423ff7f47d/ElectrocatalysisLab-1.0.60-vc61-debug-b5423ff7f47d.apk` | `b5423ff7f47d0f03f2be193e61d295f4700d938fbb19d7e337fecb003422e5f2` | 4650040 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.60-vc61-e0964a3f2834-clean-74e53fbbd96713ed-mobile-20261004134800868--5afee2ae2a7a/ElectrocatalysisLab-1.0.60-vc61-debug-5afee2ae2a7a.apk` | `5afee2ae2a7aa0a9919759cecc009f547bd78b0641dfde77d1d910282591c7ca` | 5009222 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.61-vc62-5b26010ceef4-clean-985b0b3805f724a2-mobile-20261009084100758--12c216968877/ElectrocatalysisLab-1.0.61-vc62-debug-12c216968877.apk` | `12c21696887729b59e45bda1c6947aa7db31d8f0032228a12640ab97b52726c6` | 5012074 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.61-vc62-a666059970a3-clean-b22baa033799115d-mobile-20261009035420637--31b96f350d96/ElectrocatalysisLab-1.0.61-vc62-debug-31b96f350d96.apk` | `31b96f350d96177421e43e7d66a89af08258978f71eafd24efd3380c6d905690` | 5012081 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.61-vc62-a666059970a3-dirty-8db6ea824c23128c-mobile-20261009052109901--093cd5262fd3/ElectrocatalysisLab-1.0.61-vc62-debug-093cd5262fd3.apk` | `093cd5262fd338ffb2d619ecc644197987e658bcbb4991b23b423e86b4eb2512` | 5012078 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/debug/1.0.61-vc62-a666059970a3-dirty-c16bc9755fbe5cdc-mobile-20261009051427439--75da10f3a554/ElectrocatalysisLab-1.0.61-vc62-debug-75da10f3a554.apk` | `75da10f3a5544b3c0c88bb1c17eccbffe773d463ccf02c7bc2309516958a6803` | 5012078 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/release-history/1.0.59-vc60-61a6d80b6dd1-clean-0df1b6f491dd00ed-mobile-20261002081819094--28e62b15ae8f/ElectrocatalysisLab-1.0.59-vc60-release-28e62b15ae8f.apk` | `28e62b15ae8f3eb40045c149226fbfcb144a1a8035a0297ff36c9437ef36d57e` | 3633890 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/release-history/1.0.59-vc60-61a6d80b6dd1-clean-0df1b6f491dd00ed-mobile-20261002081819094--acf637e8e561/ElectrocatalysisLab-1.0.59-vc60-release-acf637e8e561.apk` | `acf637e8e561014b74df3c3844061311bde7b253ddb75f8b15b49e01330fa3d5` | 3637986 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/release-history/1.0.60-vc61-e0964a3f2834-clean-74e53fbbd96713ed-mobile-20261004133815247--25ae2c9685a0/ElectrocatalysisLab-1.0.60-vc61-release-25ae2c9685a0.apk` | `25ae2c9685a0aaefd9483244dad28922998ccbd3b772815170131e28a58cb63d` | 3598363 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/release-history/1.0.61-vc62-5b26010ceef4-clean-985b0b3805f724a2-mobile-20261009083633779--37936e2db212/ElectrocatalysisLab-1.0.61-vc62-release-37936e2db212.apk` | `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` | 3600591 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/release-history/1.0.61-vc62-a666059970a3-clean-b22baa033799115d-mobile-20261009035057655--07ee5c752179/ElectrocatalysisLab-1.0.61-vc62-release-07ee5c752179.apk` | `07ee5c75217949009166e507697d886794bf5a9eb693bedb90ebbf7e281590bf` | 3600531 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/stable-reference/1.0.59-vc60-c39356504202-clean-b91319187c18126e-mobile-20261003073751995--18a53e3a1f16/ElectrocatalysisLab-1.0.59-vc60-release-18a53e3a1f16.apk` | `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc` | 3598239 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/apk/stable-reference/1.0.61-vc62-5b26010ceef4-clean-985b0b3805f724a2-mobile-20261009083633779--37936e2db212/ElectrocatalysisLab-1.0.61-vc62-release-37936e2db212.apk` | `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` | 3600591 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/device-tests/1.0.59-vc60-13bb37b45366-dirty-ab6bb0a93b5706f9-mobile-20261003135734398-insights-ui/ElectrocatalysisLab-1.0.59-vc60-debug-1.0.59-vc60-13bb37b45366-dirty-ab6bb0a93b5706f9-mobile-20261003135734398.apk` | `22695cc673d095b84674495bcc7c5d93328eaca06e757ba2826387d3f1c5b145` | 5008936 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/device-tests/1.0.59-vc60-13bb37b45366-dirty-f3e9bbd74327847e-mobile-20261003153602554-insights-ui/ElectrocatalysisLab-1.0.59-vc60-debug-1.0.59-vc60-13bb37b45366-dirty-f3e9bbd74327847e-mobile-20261003153602554.apk` | `4b5f74455959e31841f7c247842cf43ced6779a9ed8953701d29f03364bcbca8` | 5008910 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/releases/1.0.57-vc58-2026-09-30/electrocatalysis-lab-1.0.57-vc58-debug-copy.apk` | `6be7e05c666cc20caac4577a2b6195a5f5757ca68aabeae94d96276d73bfd152` | 4621961 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/releases/1.0.58-vc59-2026-09-30/electrocatalysis-lab-1.0.58-vc59-debug-copy.apk` | `a108663448d480c9f91d39641c303f5eb21179d413f97515bd467ae6138586dd` | 4621897 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/releases/1.0.58-vc59-2026-09-30-android-back/electrocatalysis-lab-1.0.58-vc59-android-back-debug-copy.apk` | `d10f4ea120f754d52b240ebb517f2088683e3936a3f14128eca2167268faf897` | 4968048 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/releases/1.0.58-vc59-2026-09-30-safe-area/electrocatalysis-lab-1.0.58-vc59-safe-area-debug-copy.apk` | `7051639671c0e25d6dd8bbe843bed5f5e9007bb929add1eac1bb8e865f628f45` | 4967323 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/releases/1.0.59-vc60-2026-10-02-android16-rc/ElectrocatalysisLab-1.0.59-vc60-release-copy.apk` | `acf637e8e561014b74df3c3844061311bde7b253ddb75f8b15b49e01330fa3d5` | 3637986 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/releases/1.0.59-vc60-2026-10-02-android16-rc/ElectrocatalysisLab-1.0.59-vc60-release.apk` | `acf637e8e561014b74df3c3844061311bde7b253ddb75f8b15b49e01330fa3d5` | 3637986 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/releases/1.0.59-vc60-2026-10-02-legacy-overlay-test/ElectrocatalysisLab-1.0.59-vc60-legacy-overlay-test-copy.apk` | `28e62b15ae8f3eb40045c149226fbfcb144a1a8035a0297ff36c9437ef36d57e` | 3633890 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/releases/1.0.59-vc60-2026-10-02-legacy-overlay-test/ElectrocatalysisLab-1.0.59-vc60-legacy-overlay-test.apk` | `28e62b15ae8f3eb40045c149226fbfcb144a1a8035a0297ff36c9437ef36d57e` | 3633890 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a/ElectrocatalysisLab-1.0.59-vc60-release.apk` | `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc` | 3598239 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-PAQ0fd/outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/ElectrocatalysisLab-1.0.61-vc62-release-37936e2db212.apk` | `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` | 3600591 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/android/app/build/outputs/apk/debug/app-debug.apk` | `12c21696887729b59e45bda1c6947aa7db31d8f0032228a12640ab97b52726c6` | 5012074 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.57-vc58-legacy-no-provenance--6be7e05c666c/ElectrocatalysisLab-1.0.57-vc58-debug-6be7e05c666c.apk` | `6be7e05c666cc20caac4577a2b6195a5f5757ca68aabeae94d96276d73bfd152` | 4621961 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.58-vc59-legacy-no-provenance--7051639671c0/ElectrocatalysisLab-1.0.58-vc59-debug-7051639671c0.apk` | `7051639671c0e25d6dd8bbe843bed5f5e9007bb929add1eac1bb8e865f628f45` | 4967323 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.58-vc59-legacy-no-provenance--a108663448d4/ElectrocatalysisLab-1.0.58-vc59-debug-a108663448d4.apk` | `a108663448d480c9f91d39641c303f5eb21179d413f97515bd467ae6138586dd` | 4621897 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.58-vc59-legacy-no-provenance--d10f4ea120f7/ElectrocatalysisLab-1.0.58-vc59-debug-d10f4ea120f7.apk` | `d10f4ea120f754d52b240ebb517f2088683e3936a3f14128eca2167268faf897` | 4968048 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.59-vc60-13bb37b45366-dirty-ab6bb0a93b5706f9-mobile-20261003135734398--22695cc673d0/ElectrocatalysisLab-1.0.59-vc60-debug-22695cc673d0.apk` | `22695cc673d095b84674495bcc7c5d93328eaca06e757ba2826387d3f1c5b145` | 5008936 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.59-vc60-13bb37b45366-dirty-f3e9bbd74327847e-mobile-20261003153602554--4b5f74455959/ElectrocatalysisLab-1.0.59-vc60-debug-4b5f74455959.apk` | `4b5f74455959e31841f7c247842cf43ced6779a9ed8953701d29f03364bcbca8` | 5008910 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.59-vc60-4604879be5fc-dirty-0a51acd2ce2c8c36-mobile-20261003161651519--f180d3d5be74/ElectrocatalysisLab-1.0.59-vc60-debug-f180d3d5be74.apk` | `f180d3d5be74cf7d116e3821a5896c155086d6e596b425d77bc0959b13eee6c5` | 4650036 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.60-vc61-2d67db9e20eb-clean-ac6309c902ac4a68-mobile-20261003164510557--b5423ff7f47d/ElectrocatalysisLab-1.0.60-vc61-debug-b5423ff7f47d.apk` | `b5423ff7f47d0f03f2be193e61d295f4700d938fbb19d7e337fecb003422e5f2` | 4650040 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.60-vc61-e0964a3f2834-clean-74e53fbbd96713ed-mobile-20261004134800868--5afee2ae2a7a/ElectrocatalysisLab-1.0.60-vc61-debug-5afee2ae2a7a.apk` | `5afee2ae2a7aa0a9919759cecc009f547bd78b0641dfde77d1d910282591c7ca` | 5009222 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.61-vc62-5b26010ceef4-clean-985b0b3805f724a2-mobile-20261009084100758--12c216968877/ElectrocatalysisLab-1.0.61-vc62-debug-12c216968877.apk` | `12c21696887729b59e45bda1c6947aa7db31d8f0032228a12640ab97b52726c6` | 5012074 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.61-vc62-a666059970a3-clean-b22baa033799115d-mobile-20261009035420637--31b96f350d96/ElectrocatalysisLab-1.0.61-vc62-debug-31b96f350d96.apk` | `31b96f350d96177421e43e7d66a89af08258978f71eafd24efd3380c6d905690` | 5012081 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.61-vc62-a666059970a3-dirty-8db6ea824c23128c-mobile-20261009052109901--093cd5262fd3/ElectrocatalysisLab-1.0.61-vc62-debug-093cd5262fd3.apk` | `093cd5262fd338ffb2d619ecc644197987e658bcbb4991b23b423e86b4eb2512` | 5012078 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/debug/1.0.61-vc62-a666059970a3-dirty-c16bc9755fbe5cdc-mobile-20261009051427439--75da10f3a554/ElectrocatalysisLab-1.0.61-vc62-debug-75da10f3a554.apk` | `75da10f3a5544b3c0c88bb1c17eccbffe773d463ccf02c7bc2309516958a6803` | 5012078 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/release-history/1.0.59-vc60-61a6d80b6dd1-clean-0df1b6f491dd00ed-mobile-20261002081819094--28e62b15ae8f/ElectrocatalysisLab-1.0.59-vc60-release-28e62b15ae8f.apk` | `28e62b15ae8f3eb40045c149226fbfcb144a1a8035a0297ff36c9437ef36d57e` | 3633890 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/release-history/1.0.59-vc60-61a6d80b6dd1-clean-0df1b6f491dd00ed-mobile-20261002081819094--acf637e8e561/ElectrocatalysisLab-1.0.59-vc60-release-acf637e8e561.apk` | `acf637e8e561014b74df3c3844061311bde7b253ddb75f8b15b49e01330fa3d5` | 3637986 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/release-history/1.0.60-vc61-e0964a3f2834-clean-74e53fbbd96713ed-mobile-20261004133815247--25ae2c9685a0/ElectrocatalysisLab-1.0.60-vc61-release-25ae2c9685a0.apk` | `25ae2c9685a0aaefd9483244dad28922998ccbd3b772815170131e28a58cb63d` | 3598363 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/release-history/1.0.61-vc62-5b26010ceef4-clean-985b0b3805f724a2-mobile-20261009083633779--37936e2db212/ElectrocatalysisLab-1.0.61-vc62-release-37936e2db212.apk` | `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` | 3600591 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/release-history/1.0.61-vc62-a666059970a3-clean-b22baa033799115d-mobile-20261009035057655--07ee5c752179/ElectrocatalysisLab-1.0.61-vc62-release-07ee5c752179.apk` | `07ee5c75217949009166e507697d886794bf5a9eb693bedb90ebbf7e281590bf` | 3600531 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/stable-reference/1.0.59-vc60-c39356504202-clean-b91319187c18126e-mobile-20261003073751995--18a53e3a1f16/ElectrocatalysisLab-1.0.59-vc60-release-18a53e3a1f16.apk` | `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc` | 3598239 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/apk/stable-reference/1.0.61-vc62-5b26010ceef4-clean-985b0b3805f724a2-mobile-20261009083633779--37936e2db212/ElectrocatalysisLab-1.0.61-vc62-release-37936e2db212.apk` | `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` | 3600591 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/device-tests/1.0.59-vc60-13bb37b45366-dirty-ab6bb0a93b5706f9-mobile-20261003135734398-insights-ui/ElectrocatalysisLab-1.0.59-vc60-debug-1.0.59-vc60-13bb37b45366-dirty-ab6bb0a93b5706f9-mobile-20261003135734398.apk` | `22695cc673d095b84674495bcc7c5d93328eaca06e757ba2826387d3f1c5b145` | 5008936 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/device-tests/1.0.59-vc60-13bb37b45366-dirty-f3e9bbd74327847e-mobile-20261003153602554-insights-ui/ElectrocatalysisLab-1.0.59-vc60-debug-1.0.59-vc60-13bb37b45366-dirty-f3e9bbd74327847e-mobile-20261003153602554.apk` | `4b5f74455959e31841f7c247842cf43ced6779a9ed8953701d29f03364bcbca8` | 5008910 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/releases/1.0.57-vc58-2026-09-30/electrocatalysis-lab-1.0.57-vc58-debug-copy.apk` | `6be7e05c666cc20caac4577a2b6195a5f5757ca68aabeae94d96276d73bfd152` | 4621961 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/releases/1.0.58-vc59-2026-09-30/electrocatalysis-lab-1.0.58-vc59-debug-copy.apk` | `a108663448d480c9f91d39641c303f5eb21179d413f97515bd467ae6138586dd` | 4621897 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/releases/1.0.58-vc59-2026-09-30-android-back/electrocatalysis-lab-1.0.58-vc59-android-back-debug-copy.apk` | `d10f4ea120f754d52b240ebb517f2088683e3936a3f14128eca2167268faf897` | 4968048 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/releases/1.0.58-vc59-2026-09-30-safe-area/electrocatalysis-lab-1.0.58-vc59-safe-area-debug-copy.apk` | `7051639671c0e25d6dd8bbe843bed5f5e9007bb929add1eac1bb8e865f628f45` | 4967323 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/releases/1.0.59-vc60-2026-10-02-android16-rc/ElectrocatalysisLab-1.0.59-vc60-release-copy.apk` | `acf637e8e561014b74df3c3844061311bde7b253ddb75f8b15b49e01330fa3d5` | 3637986 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/releases/1.0.59-vc60-2026-10-02-android16-rc/ElectrocatalysisLab-1.0.59-vc60-release.apk` | `acf637e8e561014b74df3c3844061311bde7b253ddb75f8b15b49e01330fa3d5` | 3637986 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/releases/1.0.59-vc60-2026-10-02-legacy-overlay-test/ElectrocatalysisLab-1.0.59-vc60-legacy-overlay-test-copy.apk` | `28e62b15ae8f3eb40045c149226fbfcb144a1a8035a0297ff36c9437ef36d57e` | 3633890 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/releases/1.0.59-vc60-2026-10-02-legacy-overlay-test/ElectrocatalysisLab-1.0.59-vc60-legacy-overlay-test.apk` | `28e62b15ae8f3eb40045c149226fbfcb144a1a8035a0297ff36c9437ef36d57e` | 3633890 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/releases/1.0.59-vc60-2026-10-03-local-stable-18a53e3a/ElectrocatalysisLab-1.0.59-vc60-release.apk` | `18a53e3a1f167615049409169cb70c74a95cc1c44a519a385cfb403c575025dc` | 3598239 | DELETE_LEGACY_APK |
| `D:/GPT/projects/electrocatalysis-lab/.release-work/legacy/.sd-y3Y7XU/outputs/releases/1.0.61-vc62-2026-10-09-local-stable-37936e2db212/ElectrocatalysisLab-1.0.61-vc62-release-37936e2db212.apk` | `37936e2db21296c5e950ba8121c1cb74945d789029bd2dba4c32ff2fac02ae3a` | 3600591 | DELETE_LEGACY_APK |
