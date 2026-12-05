import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const source = await readFile(new URL('./worker.js', import.meta.url), 'utf8');
const workerModuleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const { default: worker } = await import(workerModuleUrl);

function createRequest(origin, payload) {
    return new Request('https://worker.example/api/recaptcha/verify', {
        method: 'POST',
        headers: {
            Origin: origin,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });
}

test('verification allows the configured site hostnames and rejects malformed payloads', async () => {
    const originalFetch = globalThis.fetch;
    const hostnames = [
        ['https://lakshitha.lvpmedia.online', 'lakshitha.lvpmedia.online'],
        ['https://lvpstate.github.io', 'lvpstate.github.io']
    ];
    let verificationHostname = '';

    try {
        globalThis.fetch = async (_url, options) => {
            assert.equal(new URLSearchParams(options.body).get('response'), 'test-token');
            return new Response(JSON.stringify({ success: true, hostname: verificationHostname }), {
                headers: { 'Content-Type': 'application/json' }
            });
        };

        for (const [origin, hostname] of hostnames) {
            verificationHostname = hostname;
            const response = await worker.fetch(createRequest(origin, { token: 'test-token' }), {
                RECAPTCHA_SECRET: 'test-secret'
            });
            assert.equal(response.status, 200);
            assert.deepEqual(await response.json(), { verified: true });
        }

        verificationHostname = 'unlisted.example';
        const unlistedHostnameResponse = await worker.fetch(
            createRequest('https://lakshitha.lvpmedia.online', { token: 'test-token' }),
            { RECAPTCHA_SECRET: 'test-secret' }
        );
        assert.equal(unlistedHostnameResponse.status, 403);

        const malformedResponse = await worker.fetch(
            createRequest('https://lakshitha.lvpmedia.online', null),
            { RECAPTCHA_SECRET: 'test-secret' }
        );
        assert.equal(malformedResponse.status, 400);
        assert.deepEqual(await malformedResponse.json(), {
            verified: false,
            message: 'A valid reCAPTCHA token is required.'
        });
    } finally {
        globalThis.fetch = originalFetch;
    }
});
