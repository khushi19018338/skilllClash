import { useEffect, useState } from 'react'
import { useParams }           from 'react-router-dom'
import { listAllUsers, sendInvite, getPendingInvites, cancelInvite } from '../api/client'

export default function CompanyUsers() {
  const { id } = useParams()
  const [users,    setUsers]    = useState([])
  const [pending,  setPending]  = useState([])
  const [search,   setSearch]   = useState('')
  const [loading,  setLoading]  = useState(true)
  const [sending,  setSending]  = useState({})
  const [tab,      setTab]      = useState('browse')

  useEffect(() => {
    Promise.all([listAllUsers(), getPendingInvites(id)])
      .then(([u, p]) => { setUsers(u.data); setPending(p.data) })
      .finally(() => setLoading(false))
  }, [id])

  const handleInvite = async (userId) => {
    setSending(s => ({ ...s, [userId]: true }))
    try {
      await sendInvite(id, userId)
      const res = await getPendingInvites(id)
      setPending(res.data)
    } catch (e) {
      alert(e.response?.data?.detail || 'Failed to send invite')
    } finally {
      setSending(s => ({ ...s, [userId]: false }))
    }
  }

  const handleCancel = async (inviteId) => {
    await cancelInvite(inviteId)
    setPending(pending.filter(p => p.invite_id !== inviteId))
  }

  const pendingUserIds = new Set(pending.map(p => p.user_id))
  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  )

  const tabStyle = (t) => ({
    padding: '8px 18px', borderRadius: 'var(--radius-sm)',
    background: tab === t ? 'var(--accent)' : 'transparent',
    color:      tab === t ? '#fff' : 'var(--text-secondary)',
    border:     tab === t ? 'none' : '1px solid var(--border)',
    fontWeight: tab === t ? 600 : 400,
    fontSize: '14px', cursor: 'pointer',
  })

  if (loading) return <div className="page" style={{ color: 'var(--text-muted)' }}>Loading...</div>

  return (
    <div className="page">
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '4px' }}>User Management</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Browse users and invite them to your company</p>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        <button style={tabStyle('browse')}  onClick={() => setTab('browse')}>Browse Users</button>
        <button style={tabStyle('pending')} onClick={() => setTab('pending')}>
          Pending Invites
          {pending.length > 0 && (
            <span style={{ marginLeft: '6px', background: 'var(--red)', color: '#fff', borderRadius: '999px', fontSize: '11px', padding: '1px 6px' }}>
              {pending.length}
            </span>
          )}
        </button>
      </div>

      {/* Browse tab */}
      {tab === 'browse' && (
        <div>
          <input
            placeholder="Search by name or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ marginBottom: '16px' }}
          />
          {filtered.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
              No available users found
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filtered.map(user => {
                const alreadyInvited = pendingUserIds.has(user.id)
                return (
                  <div key={user.id} className="card" style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', flexWrap: 'wrap', gap: '12px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <div style={{
                        width: '42px', height: '42px', borderRadius: '50%',
                        background: 'var(--accent-dim)', border: '2px solid var(--accent)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: '16px', color: 'var(--accent)',
                      }}>
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '15px', marginBottom: '2px' }}>{user.name}</div>
                        <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{user.email}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      {alreadyInvited ? (
                        <span className="badge badge-yellow">Invite Pending</span>
                      ) : (
                        <button
                          onClick={() => handleInvite(user.id)}
                          disabled={sending[user.id]}
                          className="btn-primary"
                          style={{ padding: '7px 16px', fontSize: '13px' }}>
                          {sending[user.id] ? 'Sending...' : '+ Invite'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Pending tab */}
      {tab === 'pending' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {pending.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
              No pending invites
            </div>
          ) : (
            pending.map(inv => (
              <div key={inv.invite_id} className="card" style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', flexWrap: 'wrap', gap: '12px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{
                    width: '42px', height: '42px', borderRadius: '50%',
                    background: 'var(--yellow-dim)', border: '2px solid var(--yellow)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '16px', color: 'var(--yellow)',
                  }}>
                    {inv.user_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '15px', marginBottom: '2px' }}>{inv.user_name}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{inv.user_email}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Sent {new Date(inv.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span className="badge badge-yellow">Awaiting Response</span>
                  <button
                    onClick={() => handleCancel(inv.invite_id)}
                    style={{ background: 'var(--red-dim)', color: 'var(--red)', border: 'none', borderRadius: 'var(--radius-sm)', padding: '6px 12px', fontSize: '13px', cursor: 'pointer' }}>
                    Cancel
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}