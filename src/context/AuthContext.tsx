import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authHeaders, getSession, signIn, signOut, type AuthSession } from '@/utils/auth'
import { USER_TABLE } from '@/types/user'
import { supabaseRest } from '@/utils/supabaseRest'

type AuthContextValue = { session: AuthSession | null; isAdmin: boolean; loading: boolean; login: (email: string, password: string) => Promise<void>; logout: () => Promise<void> }
const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<AuthSession | null>(() => getSession())
    const [isAdmin, setIsAdmin] = useState(false)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let alive = true
        const loadRole = async () => {
            if (!session) { if (alive) { setIsAdmin(false); setLoading(false) }; return }
            const result = await supabaseRest<{ is_admin: boolean }[]>(`${USER_TABLE}?select=is_admin&email=eq.${encodeURIComponent(session.user.email)}`, { headers: authHeaders() })
            if (alive) { setIsAdmin(result.ok && result.data?.[0]?.is_admin === true); setLoading(false) }
        }
        void loadRole()
        return () => { alive = false }
    }, [session])

    const value = useMemo<AuthContextValue>(() => ({
        session, isAdmin, loading,
        login: async (email, password) => { const next = await signIn(email, password); setLoading(true); setSession(next) },
        logout: async () => { await signOut(); setSession(null); setIsAdmin(false); setLoading(false) },
    }), [session, isAdmin, loading])
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export function useAuth() {
    const context = useContext(AuthContext)
    if (!context) throw new Error('useAuth must be used inside AuthProvider')
    return context
}
