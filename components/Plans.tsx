export default function Plans() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, margin: '0 0 14px' }}>
      {[['7 days', 50], ['30 days', 300], ['Lifetime', 700]].map(([n, p]) => (
        <div key={n} style={{ padding: '10px 4px', borderRadius: 12, textAlign: 'center', border: '1px solid rgba(250,204,21,.4)', color: '#fff', fontSize: 11 }}>
          {n}<b style={{ display: 'block', color: '#facc15', fontSize: 14 }}>LKR {p}</b>
        </div>
      ))}
    </div>
  )
}
