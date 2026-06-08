import { useState, useEffect, createContext, useContext, useCallback } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now()
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }, [])

  const COLORS = {
    success: { bg: 'var(--green-dim)',  border: 'var(--green)',  color: 'var(--green)'  },
    error:   { bg: 'var(--red-dim)',    border: 'var(--red)',    color: 'var(--red)'    },
    info:    { bg: 'var(--accent-dim)', border: 'var(--accent)', color: 'var(--accent)' },
    warning: { bg: 'var(--yellow-dim)', border: 'var(--yellow)', color: 'var(--yellow)' },
  }

  const ICONS = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' }

  return (
    <ToastContext.Provider value={addToast}>
      {children}
      <div style={{ position: 'fixed', bottom: '24px', left: '24px', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {toasts.map(t => {
          const c = COLORS[t.type] || COLORS.info
          return (
            <div key={t.id} style={{
              display:      'flex',
              alignItems:   'center',
              gap:          '10px',
              padding:      '12px 16px',
              background:   c.bg,
              border:       `1px solid ${c.border}`,
              borderRadius: 'var(--radius-md)',
              boxShadow:    'var(--shadow)',
              fontSize:     '14px',
              fontWeight:   500,
              animation:    'slideIn 0.2s ease',
              maxWidth:     '320px',
            }}>
              <span style={{ color: c.color, fontWeight: 700 }}>{ICONS[t.type]}</span>
              <span style={{ color: 'var(--text-primary)' }}>{t.message}</span>
            </div>
          )
        })}
      </div>
      <style>{`@keyframes slideIn { from { transform: translateX(-20px); opacity: 0 } to { transform: translateX(0); opacity: 1 } }`}</style>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)