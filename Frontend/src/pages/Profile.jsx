import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { LoadingButton } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDonate } from '../hooks/useDonate.js';
import { displayStatus, fmtDay } from '../utils.js';
import { validateName, validatePhone } from '../utils/validators.js';

export default function Profile() {
  const { login } = useAuth();
  const toast = useToast();
  const donate = useDonate();
  const [activity, setActivity] = useState(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', city: '', phone: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);

  const fill = (u) => {
    setProfile(u);
    setForm({ name: u.name, city: u.city || '', phone: u.phone || '' });
    setFieldErrors({});
  };

  const load = () => {
    setLoadError('');
    api('/me').then(fill).catch((err) => setLoadError(err.message));
  };

  useEffect(load, []);

  useEffect(() => {
    Promise.all([api('/posts/my/posts'), api('/posts/my/claims')])
      .then(([posts, claims]) => setActivity({
        shared: posts.length,
        collected: posts.filter((x) => displayStatus(x) === 'COLLECTED').length,
        claimed: claims.length,
      }))
      .catch(() => {});
  }, []);

  const checkField = (key, val) => {
    if (key === 'name') return validateName(val, 'name');
    if (key === 'phone') return validatePhone(val, { required: false });
    if (key === 'city' && val.trim() && val.trim().length < 2) {
      return 'City must be at least 2 characters.';
    }
    return '';
  };

  const set = (key) => (e) => {
    const val = e.target.value;
    setForm((prev) => ({ ...prev, [key]: val }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: checkField(key, val) }));
    }
    if (error) setError('');
  };

  const onBlur = (key) => () => {
    setFieldErrors((prev) => ({ ...prev, [key]: checkField(key, form[key]) }));
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');

    const nextErrors = {
      name: checkField('name', form.name),
      city: checkField('city', form.city),
      phone: checkField('phone', form.phone),
    };
    setFieldErrors(nextErrors);

    const first = Object.values(nextErrors).find(Boolean);
    if (first) {
      setError(first);
      setShakeKey((k) => k + 1);
      return;
    }

    setBusy(true);
    try {
      const data = await api('/me', 'PATCH', {
        name: form.name.trim(),
        city: form.city.trim(),
        phone: form.phone.trim(),
      });
      login(data);
      fill({ ...profile, ...data.user });
      toast('Profile saved');
    } catch (err) {
      setError(err.message);
      setShakeKey((k) => k + 1);
    }
    setBusy(false);
  };

  return (
    <>
      <main className="container section">
        <div className="two-col">
        <div className="form-card">
          {loadError ? (
            <>
              <h2>Couldn't load your profile</h2>
              <p className="muted">{loadError}</p>
              <button className="btn btn-primary" onClick={load}>Try again</button>
            </>
          ) : !profile ? (
            <div className="skeleton" style={{ minHeight: 260 }} />
          ) : (
            <>
              <div className="profile-top">
                <div className="big-avatar">{profile.name.charAt(0).toUpperCase()}</div>
                <div>
                  <h2>{profile.name}</h2>
                  <span className="muted">Member since {fmtDay(profile.createdAt)}</span>
                </div>
              </div>

              <form onSubmit={save} noValidate>
                <label className="field"><span>Full name</span>
                  <input
                    className={fieldErrors.name ? 'input-invalid' : ''}
                    value={form.name}
                    onChange={set('name')}
                    onBlur={onBlur('name')}
                    autoComplete="name"
                  />
                  {fieldErrors.name && <small className="field-err">{fieldErrors.name}</small>}
                </label>
                <label className="field"><span>Email</span>
                  <input value={profile.email} readOnly />
                </label>
                <div className="row">
                  <label className="field"><span>City</span>
                    <input
                      className={fieldErrors.city ? 'input-invalid' : ''}
                      value={form.city}
                      onChange={set('city')}
                      onBlur={onBlur('city')}
                    />
                    {fieldErrors.city && <small className="field-err">{fieldErrors.city}</small>}
                  </label>
                  <label className="field"><span>Phone</span>
                    <input
                      className={fieldErrors.phone ? 'input-invalid' : ''}
                      type="tel"
                      value={form.phone}
                      onChange={set('phone')}
                      onBlur={onBlur('phone')}
                      placeholder="03001234567"
                    />
                    {fieldErrors.phone && <small className="field-err">{fieldErrors.phone}</small>}
                  </label>
                </div>
                <p className="muted">
                  Account type: <strong>{profile.role === 'ADMIN' ? 'Administrator' : 'Member'}</strong>. The same account can donate and receive food.
                </p>
                <p key={shakeKey} className={'error-text' + (error ? ' shake' : '')} role="alert">{error}</p>
                <LoadingButton type="submit" busy={busy} busyText="Saving...">Save changes</LoadingButton>
              </form>
            </>
          )}
        </div>

        <aside className="side-stack">
          <div className="side-card">
            <h3>Your activity</h3>
            {activity ? (
              <div className="mini-stats">
                <div><strong>{activity.shared}</strong><span>Posts shared</span></div>
                <div><strong>{activity.collected}</strong><span>Collected</span></div>
                <div><strong>{activity.claimed}</strong><span>Claimed</span></div>
              </div>
            ) : (
              <p className="muted" style={{ margin: 0 }}>Loading your activity...</p>
            )}
            <p style={{ margin: '14px 0 0' }}><Link to="/dashboard" className="more-link">Open your dashboard</Link></p>
          </div>
          <div className="side-card dark">
            <h3>Got food to share?</h3>
            <p>Post it in under a minute and someone nearby can collect it before it spoils.</p>
            <button className="btn btn-accent btn-sm" onClick={donate}>Donate now</button>
          </div>
        </aside>
        </div>
      </main>
    </>
  );
}
