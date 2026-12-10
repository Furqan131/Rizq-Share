import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { SuccessMark } from '../components/icons.jsx';
import { LoadingButton } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateEmail, validateName, validateRequiredText } from '../utils/validators.js';

const CONTACT_EMAIL = '';
const SUBJECTS = ['General question', 'Report a post', 'Feedback or idea', 'Partnership or NGO', 'Something else'];

export default function Contact() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user ? user.name : '',
    email: user ? user.email : '',
    subject: SUBJECTS[0],
    message: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const checkField = (key, val) => {
    if (key === 'name') return validateName(val, 'name');
    if (key === 'email') return validateEmail(val);
    if (key === 'message') return validateRequiredText(val, 'Please write a message.', 5);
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

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const next = {
      name: checkField('name', form.name),
      email: checkField('email', form.email),
      message: checkField('message', form.message),
    };
    setFieldErrors(next);
    const first = Object.values(next).find(Boolean);
    if (first) {
      setError(first);
      setShakeKey((k) => k + 1);
      return;
    }

    setBusy(true);
    try {
      await api('/contact', 'POST', {
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject,
        message: form.message.trim(),
      });
      setSentTo(form.email.trim());
    } catch (err) {
      setError(err.message);
      setShakeKey((k) => k + 1);
      setBusy(false);
    }
  };

  return (
    <>
      <header className="page-head">
        <div className="container">
          <h1>Tell us what's on your mind.</h1>
          <p>Feedback, a problem with a post, or an idea for working together: we read every message.</p>
        </div>
      </header>

      <main className="section container">
        <div className="two-col stretch">
          <div className="form-card">
            {sentTo ? (
              <>
                <SuccessMark />
                <h2>Message sent</h2>
                <p className="muted">Thanks for writing to us. We'll reply to {sentTo}.</p>
                <button
                  className="btn btn-ghost"
                  onClick={() => { setSentTo(''); setBusy(false); setForm({ ...form, message: '' }); setFieldErrors({}); }}
                >
                  Send another message
                </button>
              </>
            ) : (
              <>
                <h2>Send a message</h2>
                <form onSubmit={submit} noValidate>
                  <div className="row">
                    <label className="field"><span>Your name</span>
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
                      <input
                        className={fieldErrors.email ? 'input-invalid' : ''}
                        type="email"
                        value={form.email}
                        onChange={set('email')}
                        onBlur={onBlur('email')}
                        autoComplete="email"
                      />
                      {fieldErrors.email && <small className="field-err">{fieldErrors.email}</small>}
                    </label>
                  </div>
                  <label className="field"><span>What is this about?</span>
                    <select value={form.subject} onChange={set('subject')}>
                      {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </label>
                  <label className="field"><span>Message</span>
                    <textarea
                      className={fieldErrors.message ? 'input-invalid' : ''}
                      rows={6}
                      maxLength={2000}
                      value={form.message}
                      onChange={set('message')}
                      onBlur={onBlur('message')}
                      placeholder="Write your message here"
                    />
                    {fieldErrors.message && <small className="field-err">{fieldErrors.message}</small>}
                  </label>
                  <p key={shakeKey} className={'error-text' + (error ? ' shake' : '')} role="alert">{error}</p>
                  <LoadingButton type="submit" busy={busy} busyText="Sending...">Send message</LoadingButton>
                </form>
              </>
            )}
          </div>

          <aside className="side-stack">
            <div className="side-card">
              <h3>Good things to include</h3>
              <ul>
                <li>For a post problem, the food title, area and donor name.</li>
                <li>For a bug, what you clicked and what you expected to happen.</li>
                <li>For a partnership, your organisation and the city you work in.</li>
              </ul>
            </div>

            <div className="side-card white">
              <h3>Looking for a quick answer?</h3>
              <p>Many questions are already answered on our About page, such as how claiming works and what happens to expired food.</p>
              <Link className="btn btn-ghost btn-sm" to="/about">Read the questions people ask</Link>
              {CONTACT_EMAIL && (
                <p style={{ marginTop: 14 }}>You can also email us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
              )}
            </div>

            <div className="side-card dark">
              <h3>What happens to your message</h3>
              <ol>
                <li>It goes straight to the Rizq Share admin team.</li>
                <li>We look into it, and remove posts that break the rules.</li>
                <li>If you asked a question, we reply to the email you gave.</li>
              </ol>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
