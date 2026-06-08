export function SkeletonCard({ height = 80 }) {
  return (
    <div style={{
      height,
      borderRadius:    'var(--radius-md)',
      background:      'var(--bg-card)',
      border:          '1px solid var(--border)',
      overflow:        'hidden',
      position:        'relative',
    }}>
      <div style={{
        position:   'absolute',
        inset:      0,
        background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.04) 50%, transparent 100%)',
        animation:  'shimmer 1.5s infinite',
      }} />
      <style>{`@keyframes shimmer { 0% { transform: translateX(-100%) } 100% { transform: translateX(100%) } }`}</style>
    </div>
  )
}

export function SkeletonText({ width = '100%', height = 14 }) {
  return (
    <div style={{
      width, height,
      borderRadius: '4px',
      background:   'var(--bg-card)',
      overflow:     'hidden',
      position:     'relative',
      marginBottom: '8px',
    }}>
      <div style={{
        position:   'absolute',
        inset:      0,
        background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.04) 50%, transparent 100%)',
        animation:  'shimmer 1.5s infinite',
      }} />
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="page">
      <SkeletonText width="40%" height={32} />
      <SkeletonText width="25%" height={16} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', margin: '24px 0' }}>
        {[1,2,3,4].map(i => <SkeletonCard key={i} height={90} />)}
      </div>
      {[1,2,3].map(i => <SkeletonCard key={i} height={100} style={{ marginBottom: '12px' }} />)}
    </div>
  )
}