const AUTH_KEY = 'skillforge_auth'

export const login = (role, id, name) => {
  localStorage.setItem(AUTH_KEY, JSON.stringify({ role, id, name }))
}

export const logout = () => {
  localStorage.removeItem(AUTH_KEY)
}

export const getAuth = () => {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY))
  } catch { return null }
}

export const isLoggedIn = () => !!getAuth()

// role = 'user' | 'company'
export const isUser    = () => getAuth()?.role === 'user'
export const isCompany = () => getAuth()?.role === 'company'
export const getMyId   = () => getAuth()?.id
export const getMyName = () => getAuth()?.name
export const getMyRole = () => getAuth()?.role