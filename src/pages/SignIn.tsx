import { useAuth } from '../auth/AuthContext';
import { firebaseConfigured } from '../firebase';

export function SignIn() {
  const { signIn, startDemo, error } = useAuth();
  return (
    <div className="signin">
      <div className="signin-card">
        <img src="/icon.svg" alt="" width={64} height={64} />
        <h1>YouTube Shelf</h1>
        <p className="muted">
          Sort your YouTube subscriptions into categories. Each time you subscribe to a new channel,
          YouTube Shelf asks where it belongs, and each category gets its own video feed.
        </p>
        {firebaseConfigured ? (
          <button className="btn btn-primary btn-wide" onClick={signIn}>Sign in with Google</button>
        ) : (
          <div className="notice">
            Firebase isn't configured yet. Copy <code>.env.example</code> to <code>.env</code> and fill it in (see the README).
            Meanwhile, you can try the demo.
          </div>
        )}
        <button className={`btn btn-wide ${firebaseConfigured ? 'btn-ghost' : 'btn-primary'}`} onClick={startDemo}>
          Try the demo
        </button>
        {error && <div className="banner banner-error">{error}</div>}
        <p className="muted small">Read-only access to your subscriptions. YouTube Shelf never subscribes or unsubscribes for you.</p>
      </div>
    </div>
  );
}
