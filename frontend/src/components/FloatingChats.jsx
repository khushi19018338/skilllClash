import { useState, useEffect, useRef } from 'react'
import { sendChatMessage } from '../api/client'

export default function FloatingChat({ roadmapId, data }) {
  const [open,        setOpen]        = useState(false)
  const [chatHistory, setChatHistory] = useState([])
  const [input,       setInput]       = useState('')
  const [loading,     setLoading]     = useState(false)
  const chatEndRef = useRef(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory, open])

  // greeting on first open
  useEffect(() => {
    if (open && chatHistory.length === 0) {
      const coverage = Math.round((data?.gap_analysis?.coverage_score || 0) * 100)
      const topGap   = data?.gap_analysis?.gaps?.[0]?.name || 'key skills'
      const weeks    = data?.roadmap?.estimated_weeks || 0
      setChatHistory([{
        role:    'assistant',
        content: `Hey! 👋 I'm your SkillForge coach. You're currently ${coverage}% ready for this role. Your biggest gap is ${topGap} — let's work on that. Estimated ${weeks} weeks to get you fully ready. What would you like to know?`,
      }])
    }
  }, [open])

  const send = async () => {
    if (!input.trim() || loading) return
    const msg = input.trim()
    setInput('')
    setLoading(true)

    const updated = [...chatHistory, { role: 'user', content: msg }]
    setChatHistory(updated)

    try {
      const res = await sendChatMessage({
        roadmap_id: parseInt(roadmapId),
        message:    msg,
        history:    chatHistory,
      })
      setChatHistory(res.data.history)
    } catch {
      setChatHistory([...updated, { role: 'assistant', content: 'Something went wrong. Try again!' }])
    } finally { setLoading(false) }
  }

  const suggestions = [
    'What should I learn first?',
    'How long will this take?',
    'What are my strengths?',
    'Give me a weekly plan',
  ]

  return (
    <>
      {/* Chat window */}
      {open && (
        <div style={{
          position:     'fixed',
          bottom:       '90px',
          right:        '24px',
          width:        '360px',
          height:       '500px',
          background:   'var(--bg-card)',
          border:       '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          boxShadow:    '0 20px 60px rgba(0,0,0,0.5)',
          display:      'flex',
          flexDirection: 'column',
          zIndex:       1000,
          overflow:     'hidden',
        }}>

          {/* Header */}
          <div style={{
            padding:        '14px 16px',
            borderBottom:   '1px solid var(--border)',
            background:     'var(--accent)',
            display:        'flex',
            justifyContent: 'space-between',
            alignItems:     'center',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '32px', height: '32px', borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '16px',
              }}>🤖</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '14px', color: '#fff' }}>SkillForge Coach</div>
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4ade80' }} />
                  Online
                </div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} style={{
              background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '6px',
              color: '#fff', fontSize: '16px', width: '28px', height: '28px',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>✕</button>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {chatHistory.map((msg, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', gap: '8px', alignItems: 'flex-end' }}>
                {msg.role === 'assistant' && (
                  <div style={{
                    width: '26px', height: '26px', borderRadius: '50%', flexShrink: 0,
                    background: 'var(--accent-dim)', border: '1px solid var(--accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px',
                  }}>🤖</div>
                )}
                <div style={{
                  maxWidth:     '80%',
                  padding:      '9px 13px',
                  borderRadius: msg.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                  background:   msg.role === 'user' ? 'var(--accent)' : 'var(--bg-secondary)',
                  color:        msg.role === 'user' ? '#fff' : 'var(--text-primary)',
                  fontSize:     '13px',
                  lineHeight:   1.6,
                  border:       msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
                }}>
                  {msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                <div style={{ width: '26px', height: '26px', borderRadius: '50%', background: 'var(--accent-dim)', border: '1px solid var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px' }}>🤖</div>
                <div style={{ padding: '9px 14px', background: 'var(--bg-secondary)', borderRadius: '14px 14px 14px 4px', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    {[0, 1, 2].map(i => (
                      <div key={i} style={{
                        width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent)',
                        animation: 'bounce 1s infinite',
                        animationDelay: `${i * 0.15}s`,
                      }} />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Suggestions — only show when no history past greeting */}
            {chatHistory.length === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
                {suggestions.map(s => (
                  <button key={s} onClick={() => setInput(s)} style={{
                    padding:      '7px 12px',
                    background:   'var(--bg-secondary)',
                    border:       '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    color:        'var(--text-secondary)',
                    fontSize:     '12px',
                    cursor:       'pointer',
                    textAlign:    'left',
                    transition:   'all 0.15s',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--text-primary)' }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)';  e.currentTarget.style.color = 'var(--text-secondary)' }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div style={{ padding: '12px', borderTop: '1px solid var(--border)', display: 'flex', gap: '8px' }}>
            <input
              placeholder="Ask your coach..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              style={{ flex: 1, padding: '8px 12px', fontSize: '13px', borderRadius: 'var(--radius-sm)' }}
            />
            <button onClick={send} disabled={loading} style={{
              background:   loading ? 'var(--bg-hover)' : 'var(--accent)',
              border:       'none',
              borderRadius: 'var(--radius-sm)',
              color:        '#fff',
              padding:      '8px 14px',
              fontSize:     '13px',
              cursor:       loading ? 'not-allowed' : 'pointer',
              fontWeight:   600,
            }}>
              ↑
            </button>
          </div>
        </div>
      )}

      {/* Bubble button */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          position:     'fixed',
          bottom:       '24px',
          right:        '24px',
          width:        '56px',
          height:       '56px',
          borderRadius: '50%',
          background:   open ? 'var(--bg-card)' : 'var(--accent)',
          border:       open ? '2px solid var(--accent)' : 'none',
          boxShadow:    '0 4px 20px rgba(108,99,255,0.4)',
          cursor:       'pointer',
          display:      'flex',
          alignItems:   'center',
          justifyContent: 'center',
          fontSize:     '22px',
          zIndex:       1001,
          transition:   'all 0.2s',
        }}
        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
      >
        {open ? '✕' : '🤖'}
      </button>

      {/* Bounce animation */}
      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50%       { transform: translateY(-4px); }
        }
      `}</style>
    </>
  )
}