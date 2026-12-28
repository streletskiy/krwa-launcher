const test = require('node:test')
const assert = require('node:assert/strict')
const { createServer } = require('node:http')
const { createAccountAPI } = require('../app/assets/js/accountapi')

test('password change uses an ephemeral web token and revokes both temporary sessions', async () => {
    const requests = []
    const server = createServer(async (req, res) => {
        let raw = ''; for await (const chunk of req) raw += chunk
        const body = JSON.parse(raw || '{}'); requests.push({ route: req.url, body })
        if (req.url.endsWith('/login')) res.setHeader('Set-Cookie', ['aster_access=temporary-access; HttpOnly', 'aster_refresh=temporary-refresh; HttpOnly'])
        if (req.url.endsWith('/password')) {
            assert.equal(req.headers.authorization, 'Bearer temporary-access')
            assert.equal(req.headers.cookie, undefined)
            assert.equal(body.current_password, 'old-password')
            res.setHeader('Set-Cookie', 'aster_refresh=new-refresh; HttpOnly')
        }
        res.end(JSON.stringify({ data: {} }))
    })
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    try {
        await createAccountAPI(`http://127.0.0.1:${server.address().port}/api/yggdrasil/`).changePassword('player', 'old-password', 'new-password')
        assert.deepEqual(requests.filter(r => r.route.endsWith('/logout')).map(r => r.body.refresh_token), ['new-refresh', 'temporary-refresh'])
    } finally { server.close() }
})
test('texture upload rejects malformed profile IDs and non-PNG content before requesting', async () => {
    const api = createAccountAPI('http://127.0.0.1:1/api/yggdrasil/')
    await assert.rejects(api.upload({ uuid: '../admin', type: 'skin', bytes: Buffer.alloc(24) }), /account/)
    await assert.rejects(api.upload({ uuid: 'a'.repeat(32), type: 'skin', bytes: Buffer.alloc(24) }), /PNG/)
    await assert.rejects(api.upload({ uuid: 'a'.repeat(32), type: 'cape', bytes: Buffer.alloc(24) }), /account/)
})

test('native multipart upload sends the skin and model without a session cookie', async () => {
    const png = Buffer.alloc(24)
    png.write('89504e470d0a1a0a', 0, 'hex')
    png.writeUInt32BE(64, 16)
    png.writeUInt32BE(64, 20)
    let request
    const server = createServer(async (req, res) => {
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        request = { url: req.url, method: req.method, headers: req.headers, body: Buffer.concat(chunks) }
        res.end('{}')
    })
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    try {
        const api = createAccountAPI(`http://127.0.0.1:${server.address().port}/api/yggdrasil/`)
        const uuid = 'a'.repeat(32)
        await api.upload({ uuid, bytes: png, accessToken: 'test', model: 'slim' })
        assert.equal(request.method, 'PUT')
        assert.equal(request.url, `/api/yggdrasil/api/user/profile/${uuid}/skin`)
        assert.equal(request.headers.cookie, undefined)
        assert.equal(request.headers.authorization, 'Bearer test')
        assert.match(request.headers['content-type'], /^multipart\/form-data; boundary=/)
        assert.ok(request.body.includes('name="model"\r\n\r\nslim'))
        assert.ok(request.body.includes('filename="skin.png"'))
        assert.ok(request.body.includes(png))
    } finally { server.close() }
})
