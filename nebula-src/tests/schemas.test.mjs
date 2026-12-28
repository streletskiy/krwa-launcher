import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { generateSchemas, SchemaTypes } from '../dist/util/SchemaUtil.js'

test('generate distribution and server metadata schemas with the installed compiler', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nebula-schemas-'))
    try {
        await generateSchemas(root)
        for (const name of Object.values(SchemaTypes)) {
            const schema = JSON.parse(await readFile(join(root, 'schemas', `${name}.schema.json`), 'utf8'))
            assert.equal(schema.$ref, `#/definitions/${name}`)
            assert.ok(schema.definitions[name])
        }
    } finally {
        await rm(root, { recursive: true, force: true })
    }
})
