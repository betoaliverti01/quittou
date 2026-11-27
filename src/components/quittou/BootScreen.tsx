/** Single splash used while the session and the shared space are being resolved. */
export function AppBootScreen({ error, onRetry, onSignOut }: { error?: boolean; onRetry?: () => void; onSignOut?: () => void }) {
  return (
    <div className="boot-screen" role="status" aria-live="polite">
      <div className="boot-inner">
        <img src="/icon-192.png" alt="" width={72} height={72} className="boot-icon" />
        <span className="wordmark">Quittou</span>
        {error ? (
          <>
            <p className="text-muted-foreground">Não foi possível carregar seu espaço.</p>
            <div className="flex flex-wrap justify-center gap-2">
              {onRetry && <button type="button" className="btn-primary px-6" onClick={onRetry}>Tentar novamente</button>}
              {onSignOut && <button type="button" className="btn-glass px-6" onClick={onSignOut}>Sair da conta</button>}
            </div>
          </>
        ) : (
          <>
            <span className="boot-dots" aria-hidden><i /><i /><i /></span>
            <p className="boot-text">Carregando seu espaço...</p>
          </>
        )}
      </div>
    </div>
  );
}
