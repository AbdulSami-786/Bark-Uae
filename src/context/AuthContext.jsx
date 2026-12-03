import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { call } from '../lib/api'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)
const KEY = 'barq_user_token'
// localStorage can throw (private mode / blocked cookies) – never let that break the app
const store = {
  get: () => { try { return localStorage.getItem(KEY) || '' } catch { return '' } },
  set: (v) => { try { localStorage.setItem(KEY, v) } catch { /* ignore */ } },
  del: () => { try { localStorage.removeItem(KEY) } catch { /* ignore */ } },
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => store.get())
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(() => !store.get()) // false while we verify a saved login

  const clear = useCallback(() => {
    store.del()
    setToken('')
    setUser(null)
  }, [])

  const start = useCallback((res) => {
    store.set(res.token)
    setToken(res.token)
    setUser(res.user)
  }, [])

  // Restore the session on page load.
  useEffect(() => {
    if (!token) return
    let alive = true
    call('userMe', { userToken: token })
      .then((r) => alive && setUser(r.user))
      .catch((e) => {
        if (e.code === 'AUTH') clear() // expired / account removed
      })
      .finally(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /** Call an API action as the logged-in customer. */
  const authed = useCallback(
    async (action, payload = {}) => {
      try {
        return await call(action, { ...payload, userToken: token })
      } catch (e) {
        if (e.code === 'AUTH') clear()
        throw e
      }
    },
    [token, clear],
  )

  const value = useMemo(
    () => ({
      user,
      token,
      ready,
      authed,
      setUser,
      renewToken: (t) => { if (t) { store.set(t); setToken(t) } },
      signup: async (d) => start(await call('userSignup', d)),
      login: async (identifier, password) => start(await call('userLogin', { identifier, password })),
      logout: clear,
    }),
    [user, token, ready, authed, start, clear],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
