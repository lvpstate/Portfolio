const ALLOWED_ORIGINS = new Set([
    'https://lakshitha.lvpmedia.online',
    'https://lvpstate.github.io'
]);
const ALLOWED_HOSTNAMES = new Set([
    'lakshitha.lvpmedia.online',
    'lvpstate.github.io'
]);
const VERIFY_PATH = '/api/recaptcha/verify';

function jsonResponse(data, status, origin) {
    const headers = new Headers({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    });

    if (ALLOWED_ORIGINS.has(origin)) {
        headers.set('Access-Control-Allow-Origin', origin);
        headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
        headers.set('Access-Control-Allow-Headers', 'Content-Type');
        headers.set('Vary', 'Origin');
    }

    return new Response(JSON.stringify(data), { status, headers });
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const origin = request.headers.get('Origin');

        if (url.pathname !== VERIFY_PATH) {
            return jsonResponse({ verified: false, message: 'Not found.' }, 404, origin);
        }

        if (!ALLOWED_ORIGINS.has(origin)) {
            return jsonResponse({ verified: false, message: 'Origin not allowed.' }, 403, origin);
        }

        if (request.method === 'OPTIONS') {
            return new Response(null, {
                status: 204,
                headers: {
                    'Access-Control-Allow-Origin': origin,
                    'Access-Control-Allow-Methods': 'POST, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type',
                    'Access-Control-Max-Age': '86400',
                    'Vary': 'Origin'
                }
            });
        }

        if (request.method !== 'POST') {
            return jsonResponse({ verified: false, message: 'Method not allowed.' }, 405, origin);
        }

        if (!env.RECAPTCHA_SECRET) {
            return jsonResponse({ verified: false, message: 'Verification is not configured.' }, 503, origin);
        }

        let payload;
        try {
            payload = await request.json();
        } catch {
            return jsonResponse({ verified: false, message: 'Invalid request.' }, 400, origin);
        }

        if (
            !payload ||
            typeof payload !== 'object' ||
            Array.isArray(payload) ||
            typeof payload.token !== 'string' ||
            payload.token.length === 0 ||
            payload.token.length > 4096
        ) {
            return jsonResponse({ verified: false, message: 'A valid reCAPTCHA token is required.' }, 400, origin);
        }

        let googleResponse;
        try {
            const verificationResponse = await fetch('https://www.google.com/recaptcha/api/siteverify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    secret: env.RECAPTCHA_SECRET,
                    response: payload.token
                })
            });

            if (!verificationResponse.ok) {
                return jsonResponse({ verified: false, message: 'The verification service is unavailable.' }, 502, origin);
            }

            googleResponse = await verificationResponse.json();
        } catch {
            return jsonResponse({ verified: false, message: 'The verification service is unavailable.' }, 502, origin);
        }

        if (
            !googleResponse ||
            googleResponse.success !== true ||
            !ALLOWED_HOSTNAMES.has(googleResponse.hostname)
        ) {
            return jsonResponse({ verified: false, message: 'reCAPTCHA verification failed.' }, 403, origin);
        }

        return jsonResponse({ verified: true }, 200, origin);
    }
};
