# Security dependency adapters

Windows, Linux and macOS builds use Node 26 LTS. The Windows SDK and Linux builder use Node 26.15.1. Keep the Electron version separate from the build SDK.

`app-builder-lib` and `electron-updater` pin older semver ranges. Their
overrides follow the launcher's semver dependency to include the fix for
GHSA-rfgr-cjwv-66j6. Other major versions of semver resolve independently.
The macOS packaging tools use plist 5.2.2 for GHSA-rwwr-mcmf-whxp.
Check the universal app and its Info.plist before publishing.

`scripts/patch-build-dependencies.cjs` runs on a clean npm install with
minimatch 11 and glob 14. It adapts
dir-compare's old callable minimatch import and moves temp's literal-path
cleanup to Node's fs.rm. Unexpected upstream source changes fail installation
so the adapters must be reviewed. Tests exercise filtered comparisons and
both cleanup APIs; all three platform builds verify ASAR packaging.

These adapters can be removed when upstream dir-compare/temp migrate their
APIs. Security audits remain enabled, without new advisory exceptions.

The release notes converter uses html-to-text 10 with a scoped htmlparser2
12 override. Its default parser depends on domutils 3, which is affected by
GHSA-f3vc-4w2g-4762 and related advisories. Keep the bounded conversion tests
and remove the override when html-to-text resolves a patched parser itself.

Helios Core 2.3 and the launcher share Got 16. The postinstall script adapts
the two static Mojang clients to the object retry policy and moves the status
URL to the request. Remove that adapter when Helios supports Got 16 directly.
Use the named error exports and the default client export. Buffer responses
are byte arrays. Convert them to Buffer before passing them to AdmZip.

The Electron view adapter and packaging tool use EJS 7. The builder shares
Electron's downloader (@electron/get 5). After upgrading these overrides,
test localized views, the packaged application and all installer formats.
