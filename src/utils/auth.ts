const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export type AuthUser = { id: string; email: string }
export type AuthSession = { access_token: string; refresh_token: string; expires_at: number; user: AuthUser }
const SESSION_KEY = 'ems-auth-session'

export function getSession(): AuthSession | null {
    try {
        const raw = localStorage.getItem(SESSION_KEY)
        if (!raw) return null
        const session = JSON.parse(raw) as AuthSession
        if (!session.access_token || session.expires_at <= Date.now()) {
            localStorage.removeItem(SESSION_KEY)
            return null
        }
        return session
    } catch {
        localStorage.removeItem(SESSION_KEY)
        return null
    }
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('Supabase is not configured. Add the VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables.')
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY },
        body: JSON.stringify({ email, password }),
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.msg || result.message || 'Invalid email or password.')
    const session: AuthSession = {
        access_token: result.access_token,
        refresh_token: result.refresh_token,
        expires_at: Date.now() + Number(result.expires_in ?? 3600) * 1000,
        user: { id: result.user.id, email: result.user.email },
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    return session
}

export async function signOut(): Promise<void> {
    const session = getSession()
    if (session && SUPABASE_URL && SUPABASE_ANON_KEY) {
        await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
            method: 'POST',
            headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${session.access_token}` },
        }).catch(() => undefined)
    }
    localStorage.removeItem(SESSION_KEY)
}

export function authHeaders(): Record<string, string> {
    const session = getSession()
    return session ? { Authorization: `Bearer ${session.access_token}` } : {}
}
