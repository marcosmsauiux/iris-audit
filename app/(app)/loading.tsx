export default function AppLoading() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-3">
        <div
          className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: 'var(--accent-soft)', borderTopColor: 'var(--accent)' }}
        />
        <span className="font-mono text-xs" style={{ color: 'var(--text-faint)' }}>
          carregando...
        </span>
      </div>
    </div>
  )
}
