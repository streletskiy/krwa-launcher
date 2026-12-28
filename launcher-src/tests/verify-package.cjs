const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const asar = require('@electron/asar')

const archivePath = path.resolve(process.argv[2] || '')
const expectedVersion = process.argv[3]

assert.ok(process.argv[2], 'Usage: node tests/verify-package.cjs APP_ASAR VERSION')
assert.ok(expectedVersion, 'Expected launcher version is required')
assert.ok(fs.statSync(archivePath).isFile(), `Package archive not found: ${archivePath}`)

const entries = asar.listPackage(archivePath).map(entry => entry.replaceAll('\\', '/'))
const forbiddenRoots = ['/tests/']
const leakedEntries = entries.filter(entry =>
    forbiddenRoots.some(root => entry === root.slice(0, -1) || entry.startsWith(root))
    || /^\/dist(?:[-/]|$)/.test(entry))

assert.deepEqual(leakedEntries, [], `Build-only files leaked into app.asar: ${leakedEntries.slice(0, 10).join(', ')}`)
assert.ok(entries.includes('/app/assets/js/releasenotes.js'), 'Packaged launcher is missing the release-note converter')
assert.ok(entries.includes('/app/assets/js/usersettings.js'), 'Packaged launcher is missing settings preservation')
for (const artwork of ['krwa-cargo-port.webp', 'krwa-wordmark.svg', 'SealCircle.png',
    'steam/portrait.jpg', 'steam/landscape.jpg', 'steam/hero.jpg', 'steam/logo.png']) {
    const entry = `app/assets/images/${artwork}`
    assert.ok(entries.includes(`/${entry}`), `Packaged launcher is missing artwork: ${artwork}`)
    assert.ok(asar.extractFile(archivePath, path.normalize(entry)).equals(fs.readFileSync(path.join(__dirname, '..', entry))),
        `Packaged launcher artwork differs from source: ${artwork}`)
}
assert.ok(entries.includes('/node_modules/html-to-text/package.json'), 'Packaged launcher is missing the HTML-to-text dependency')

for (const name of ['offlineworld.js', 'wholeworld.js', 'scripts/offlineworld.js']) {
    const entry = path.join('app', 'assets', 'js', name)
    assert.ok(asar.extractFile(archivePath, entry).equals(fs.readFileSync(path.join(__dirname, '..', entry))),
        'Packaged offline world module differs from source: ' + name)
}

for (const name of ['got', 'jquery', 'ejs', '@fontsource-variable/nunito']) {
    const manifest = path.join('node_modules', name, 'package.json')
    const bundled = JSON.parse(asar.extractFile(archivePath, manifest).toString('utf8'))
    const installed = JSON.parse(fs.readFileSync(path.join(__dirname, '..', manifest), 'utf8'))
    assert.equal(bundled.version, installed.version, `Unexpected packaged ${name} version`)
}
assert.ok(!entries.includes('/node_modules/helios-core/node_modules/got/package.json'))
assert.ok(entries.includes('/node_modules/@fontsource-variable/nunito/index.css'))
const packageJson = JSON.parse(asar.extractFile(archivePath, 'package.json').toString('utf8'))
assert.equal(packageJson.version, expectedVersion, 'Packaged launcher version does not match the release version')
assert.equal(packageJson.desktopName, 'ru.krwa.launcher', 'Packaged launcher is missing its Linux desktop identity')

const maxArchiveBytes = 100 * 1024 * 1024
const archiveBytes = fs.statSync(archivePath).size
assert.ok(archiveBytes < maxArchiveBytes, `app.asar is unexpectedly large: ${archiveBytes} bytes`)

console.log(`Verified ${archivePath}: ${archiveBytes} bytes, version ${expectedVersion}`)
