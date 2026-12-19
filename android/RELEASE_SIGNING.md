# Android release signing and migration

The original Android APKs used independent ephemeral debug certificates. A new permanently signed distribution cannot update an old installation signed with a different certificate. Do not uninstall the legacy APK before verifying an actual full JSON backup and restoring it into the replacement.

## Permanent release identity

- Certificate SHA-256: `1b6ee5904bf74c2bd506f7f7d781cd806e230ceb831c7884bd521ae8a7e0499c`
- Key alias: `plot-to-ghar-release`
- Keystore type: PKCS12
- Never commit the keystore or its password to Git. Keep an encrypted offline copy and password separately.

## GitHub Actions enrollment

An authorized repository owner must set the following repository Actions secrets (not plain variables):
`ANDROID_KEYSTORE_BASE64` (base64 of the PKCS12 file), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.

The Android workflow checks the pinned certificate before signing. Pull requests and runs with no release secrets only produce explicitly unsigned packages, never installable artifacts signed by a fallback debug key. Incomplete or mismatched credentials fail the build.

For offline signing, download the unsigned artifact from a trusted build and verify its commit. Use the official Android SDK apksigner, or the SDK's apksigner.jar from that artifact, with the original release key. Verify the resulting APK using `apksigner verify --verbose --print-certs` and match the certificate above. Never send the signing key or password to an untrusted signing service.

## Data migration

On the legacy app, export a full JSON backup from More > Backup & recovery. Verify the file and keep another copy. Restore it into the replacement app, check all balances, ledger entries, property records, tasks, and evidence, then export another backup and compare. Never clear legacy app data until the migrated app has been verified. The web origin and local backup format remain unchanged.
