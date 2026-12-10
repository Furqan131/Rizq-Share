import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { SuccessMark } from '../components/icons.jsx';
import { LoadingButton } from '../components/ui.jsx';
import { validatePassword } from '../utils/validators.js';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const fail = (msg) => {
    setError(msg);
    setShakeKey((k) => k + 1);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const pwErr = validatePassword(password, { min: 8 });
    if (pwErr) { fail(pwErr); return; }
    if (!confirm) { fail('Please confirm your new password.'); return; }
    if (password !== confirm) { fail('The two passwords do not match.'); return; }

    setBusy(true);
    try {
      await api('/auth/reset-password', 'POST', { token, password });
      setDone(true);
    } catch (err) {
      fail(err.message);
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <main className="container section narrow">
        <div className="form-card">
          <h2>This link is incomplete</h2>
          <p className="muted">The reset link is missing its code. Please open the link from your email again, or request a new one.</p>
          <Link className="btn btn-primary" to="/forgot-password">Request a new link</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container section narrow">
      <div className="form-card">
        {done ? (
          <>
            <SuccessMark />
            <h2>Password changed</h2>
            <p className="muted">Your password has been updated. You can log in with it now.</p>
            <Link className="btn btn-primary" to="/auth">Log in</Link>
          </>
        ) : (
          <>
            <h2>Choose a new password</h2>
            <form onSubmit={submit} noValidate>
              <label className="field"><span>New password</span>
                <input
                  className={error ? 'input-invalid' : ''}
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (error) setError(''); }}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  autoFocus
                />
              </label>
              <label className="field"><span>Confirm new password</span>
                <input
                  className={error ? 'input-invalid' : ''}
                  type="password"
                  value={confirm}
                  onChange={(e) => { setConfirm(e.target.value); if (error) setError(''); }}
                  autoComplete="new-password"
                />
              </label>
              <p key={shakeKey} className={'error-text' + (error ? ' shake' : '')} role="alert">
                {error}
                {error.includes('expired') && <> <Link to="/forgot-password" className="more-link">Request a new link</Link></>}
              </p>
              <LoadingButton type="submit" className="btn btn-primary btn-block" busy={busy} busyText="Saving...">
                Change password
              </LoadingButton>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
