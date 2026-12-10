import { useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { LoadingButton, LoadingOverlay } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateEmail, validateName, validatePassword, validatePhone } from '../utils/validators.js';

export default function Auth() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') === 'signup' ? 'signup' : 'login');
  const [form, setForm] = useState({ name: '', email: '', password: '', city: '', phone: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [busy, setBusy] = useState(false);

  if (user) {
    const destination = (location.state && location.state.from && location.state.from.pathname) || '/dashboard';
    return <Navigate to={destination} replace />;
  }

  const signup = mode === 'signup';

  const triggerShake = (msg) => {
    setError(msg);
    setShakeKey((k) => k + 1);
  };

  const checkSingleField = (key, value, currentMode = mode) => {
    if (key === 'email') return validateEmail(value);
    if (key === 'password') {
      return currentMode === 'signup'
        ? validatePassword(value, { min: 8 })
        : (value ? '' : 'Please enter your password.');
    }
    if (currentMode === 'signup') {
      if (key === 'name') return validateName(value, 'name');
      if (key === 'phone') return validatePhone(value, { required: false });
      if (key === 'city' && value.trim() && value.trim().length < 2) {
        return 'City must be at least 2 characters.';
      }
    }
    return '';
  };

  const set = (key) => (e) => {
    const val = e.target.value;
    setForm((prev) => ({ ...prev, [key]: val }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: checkSingleField(key, val) }));
    }
    if (error) setError('');
  };

  const handleBlur = (key) => () => {
    const msg = checkSingleField(key, form[key]);
    setFieldErrors((prev) => ({ ...prev, [key]: msg }));
  };

  const switchMode = (next) => {
    setMode(next);
    setFieldErrors({});
    setError('');
  };

  const validateAll = () => {
    const nextErrors = {};
    nextErrors.email = validateEmail(form.email);
    nextErrors.password = signup
      ? validatePassword(form.password, { min: 8 })
      : (form.password ? '' : 'Please enter your password.');

    if (signup) {
      nextErrors.name = validateName(form.name, 'name');
      nextErrors.phone = validatePhone(form.phone, { required: false });
      if (form.city.trim() && form.city.trim().length < 2) {
        nextErrors.city = 'City must be at least 2 characters.';
      }
    }

    setFieldErrors(nextErrors);
    const firstMsg = Object.values(nextErrors).find(Boolean);
    return firstMsg || '';
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    const firstError = validateAll();
    if (firstError) {
      triggerShake(firstError);
      return;
    }

    const body = { email: form.email.trim(), password: form.password };
    if (signup) {
      Object.assign(body, {
        name: form.name.trim(),
        city: form.city.trim(),
        phone: form.phone.trim(),
      });
    }

    setBusy(true);
    const started = Date.now();
    try {
      const data = await api('/auth/' + mode, 'POST', body);
      const remaining = 700 - (Date.now() - started);
      if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
      login(data);
    } catch (err) {
      triggerShake(err.message);
      setBusy(false);
    }
  };

  const cls = (key) => (fieldErrors[key] ? 'input-invalid' : '');

  return (
    <main className="auth">
      <aside className="auth-side">
        <div className="live-pill">
          <span className="live-dot" />
          <span>Community Food Sharing</span>
        </div>
        <h2>Every meal you share is one less wasted.</h2>
        <p>Join people across Pakistan who are getting surplus food to others who need it.</p>
      </aside>

      <section className="auth-main">
        <div className="auth-box">
          <div className="seg" data-mode={mode}>
            <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => switchMode('login')}>Log in</button>
            <button type="button" className={signup ? 'on' : ''} onClick={() => switchMode('signup')}>Sign up</button>
          </div>

          <form onSubmit={submit} noValidate>
            <div className={'reveal' + (signup ? ' open' : '')}>
              <div inert={signup ? undefined : ''}>
                <label className="field"><span>Full name</span>
                  <input
                    className={cls('name')}
                    value={form.name}
                    onChange={set('name')}
                    onBlur={handleBlur('name')}
                    aria-invalid={Boolean(fieldErrors.name)}
                    autoComplete="name"
                  />
                  {fieldErrors.name && <small className="field-err">{fieldErrors.name}</small>}
                </label>
                <div className="row">
                  <label className="field"><span>City</span>
                    <input
                      className={cls('city')}
                      value={form.city}
                      onChange={set('city')}
                      onBlur={handleBlur('city')}
                      aria-invalid={Boolean(fieldErrors.city)}
                      autoComplete="address-level2"
                    />
                    {fieldErrors.city && <small className="field-err">{fieldErrors.city}</small>}
                  </label>
                  <label className="field"><span>Phone</span>
                    <input
                      className={cls('phone')}
                      type="tel"
                      value={form.phone}
                      onChange={set('phone')}
                      onBlur={handleBlur('phone')}
                      aria-invalid={Boolean(fieldErrors.phone)}
                      placeholder="03001234567"
                      autoComplete="tel"
                    />
                    {fieldErrors.phone && <small className="field-err">{fieldErrors.phone}</small>}
                  </label>
                </div>
              </div>
            </div>

            <label className="field"><span>Email</span>
              <input
                className={cls('email')}
                type="email"
                value={form.email}
                onChange={set('email')}
                onBlur={handleBlur('email')}
                aria-invalid={Boolean(fieldErrors.email)}
                placeholder="name@example.com"
                autoComplete="email"
              />
              {fieldErrors.email && <small className="field-err">{fieldErrors.email}</small>}
            </label>

            <label className="field"><span>Password</span>
              <input
                className={cls('password')}
                type="password"
                value={form.password}
                onChange={set('password')}
                onBlur={handleBlur('password')}
                aria-invalid={Boolean(fieldErrors.password)}
                autoComplete={signup ? 'new-password' : 'current-password'}
                placeholder="At least 8 characters"
              />
              {fieldErrors.password && <small className="field-err">{fieldErrors.password}</small>}
            </label>

            {!signup && (
              <p className="forgot"><Link to="/forgot-password" className="more-link">Forgot your password?</Link></p>
            )}

            <p key={shakeKey} className={'error-text' + (error ? ' shake' : '')} role="alert">{error}</p>
            <LoadingButton className="btn btn-primary btn-block" type="submit" busy={busy} busyText={signup ? 'Creating account...' : 'Logging in...'}>
              {signup ? 'Create account' : 'Log in'}
            </LoadingButton>
          </form>
        </div>
      </section>
      {busy && (
        <LoadingOverlay
          title={signup ? 'Creating your account...' : 'Logging you in...'}
          text="Just a moment"
        />
      )}
    </main>
  );
}
