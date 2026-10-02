# Release signing setup

Status: SIGNING CONFIGURATION READY / WAITING FOR OWNER-PROVIDED KEY MATERIAL.

The owner selects and safeguards the existing long-term Release keystore and alias. This phase does not create keys, aliases or passwords. Never send credentials in chat or commit them. Debug signing is not a Release identity.

Environment variables take precedence per field:

- ELECTRO_RELEASE_STORE_FILE
- ELECTRO_RELEASE_STORE_PASSWORD
- ELECTRO_RELEASE_KEY_ALIAS
- ELECTRO_RELEASE_KEY_PASSWORD

Alternatively use ignored `android/signing.properties`, with keys `storeFile`, `storePassword`, `keyAlias`, `keyPassword`. Use single-line ASCII `key=value` syntax, no escaping, and forward-slash paths. Relative store paths resolve from `android/`; prefer an external keystore. Local properties and internal keystores must be ignored AND untracked, including the index. CI must inject protected secret environment variables; no CI credential provisioning is claimed here.

Run `node scripts/check-release-signing-readiness.mjs`. Output contains no credential values. Exit 1 means not ready. Exit 0 checks references only, not keystore format, password validity, certificate fingerprint or owner approval. Those require later owner-authorized signing and apksigner verification. A renamed Debug keystore is not legitimized by reference checks; later certificate verification remains mandatory.

All app Release tasks run the checker before execution and fail closed. Debug tasks retain their original signing and do not require Release credentials. No Release APK is built in Phase 8B-R.
