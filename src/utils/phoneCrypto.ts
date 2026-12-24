
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

import { authHeaders } from '@/utils/auth'

interface CryptoResponse {
    encrypted?: string
    decrypted?: string[]
    error?: string
}

async function callPhoneCrypto(
    body: Record<string, unknown>
): Promise<CryptoResponse> {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        throw new Error('Supabase configuration is missing.')
    }

    const headers = authHeaders()

    if (!headers.Authorization) {
        throw new Error('Please log in before using phone encryption.')
    }

    const response = await fetch(
        `${SUPABASE_URL}/functions/v1/phone-crypto`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_ANON_KEY,
                ...headers,
            },
            body: JSON.stringify(body),
        }
    )

    const result = await response.json() as CryptoResponse

    if (!response.ok) {
        throw new Error(result.error || 'Phone encryption request failed.')
    }

    return result
}

export async function encryptPhone(phone: string): Promise<string> {
    if (!phone) return ''

    const result = await callPhoneCrypto({
        action: 'encrypt',
        phone,
    })

    if (!result.encrypted) {
        throw new Error('Phone encryption returned no result.')
    }

    return result.encrypted
}

export async function decryptPhone(value: string): Promise<string> {
    if (!value) return ''

    if (!value.startsWith('enc:v2:')) {
        throw new Error('Phone number is not using the current encryption format.')
    }

    const result = await callPhoneCrypto({
        action: 'decrypt',
        phone: value,
    })

    if (!result.decrypted?.length) {
        throw new Error('Phone decryption returned no result.')
    }

    return result.decrypted[0]
}
