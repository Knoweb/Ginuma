import { useEffect, useRef, useState } from 'react';
import { apiUrl } from '../../utils/api';
import './ManageAdministrators.css';

const endpoint = `${apiUrl}/api/system-admin/administrators`;

async function administratorApi(path = '', options = {}) {
  const token = sessionStorage.getItem('auth_token') || sessionStorage.getItem('token');
  if (!token) throw new Error('Session expired. Sign in again.');
  let response;
  try {
    response = await fetch(`${endpoint}${path}`, {
      ...options, credentials: 'omit', cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not reach the server. Refresh the administrator list before retrying.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = { 400: 'Check the name, email and password requirements.',
      401: 'Session expired. Sign in again.',
      403: 'Access denied or current password verification failed.',
      409: 'Email already registered or an account conflict occurred.' }[response.status];
    throw new Error(message || 'Request failed. Refresh the administrator list before retrying.');
  }
  if (data === null) throw new Error('Unexpected response. Refresh the administrator list before retrying.');
  return data;
}

export async function getAdministratorAccess(signal) {
  const result = await administratorApi('/access', { signal });
  return result.allowed === true;
}

function validateAccounts(result) {
  if (!Array.isArray(result) || result.some(row => !row || !Number.isInteger(row.id) ||
      typeof row.name !== 'string' || typeof row.email !== 'string' || row.role !== 'SUPER_ADMIN')) {
    throw new Error('Unexpected administrator list. Refresh to retry.');
  }
  return result;
}

export default function ManageAdministrators() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  const pending = useRef(false);
  const formRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    setAccounts([]);
    administratorApi('', { signal: controller.signal })
      .then(validateAccounts)
      .then(rows => { if (!controller.signal.aborted) setAccounts(rows); })
      .catch(error => { if (!controller.signal.aborted) setLoadError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  async function createAdministrator(event) {
    event.preventDefault();
    if (pending.current || loading || loadError) return;
    setFormError('');
    setNotice('');
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = String(fields.get('name') || '').trim();
    const email = String(fields.get('email') || '').trim();
    const password = String(fields.get('password') || '');
    const confirmPassword = String(fields.get('confirmPassword') || '');
    const currentPassword = String(fields.get('currentPassword') || '');
    if (!name || !email || !currentPassword || !password.trim() || password.length < 16 ||
        new TextEncoder().encode(password).length > 72) {
      setFormError('Enter all fields and a password of at least 16 characters and at most 72 UTF-8 bytes.');
      return;
    }
    if (password !== confirmPassword) { setFormError('New passwords do not match.'); return; }
    if (password === currentPassword) { setFormError('Use a different password for the new account.'); return; }
    if (!fields.has('confirmPrivilege')) { setFormError('Confirm that the account is authorized.'); return; }
    if (!window.confirm(`Create a System Administrator account for ${email}? This account will have system-wide access.`)) return;
    pending.current = true;
    setSaving(true);
    // Do not retain passwords in React state or browser storage.
    form.elements.namedItem('password').value = '';
    form.elements.namedItem('confirmPassword').value = '';
    form.elements.namedItem('currentPassword').value = '';
    try {
      const result = await administratorApi('', {
        method: 'POST', body: JSON.stringify({ name, email, password, currentPassword }),
      });
      validateAccounts([result]);
      form.reset();
      setNotice(`Administrator account created for ${result.email}.`);
      setRevision(value => value + 1);
    } catch (error) {
      setFormError(error.message);
      // The operation may have succeeded even if a response was lost. Reload before another submission.
      setRevision(value => value + 1);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="ginum-admin-management">
      <section className="content-card" aria-labelledby="ginum-create-admin-heading">
        <h2 id="ginum-create-admin-heading">Create System Administrator</h2>
        <p>Provision accounts only for authorized personnel. New accounts have system-wide access, but do not automatically receive administrator-creation permission.</p>
        <form ref={formRef} onSubmit={createAdministrator} autoComplete="off">
          <fieldset disabled={saving || loading || !!loadError}>
            <div className="ginum-admin-management-fields">
              <label>Full name<input name="name" required maxLength={100} autoComplete="off" /></label>
              <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="off" /></label>
              <label>New password<input name="password" type="password" required minLength={16} maxLength={72} autoComplete="new-password" /></label>
              <label>Confirm new password<input name="confirmPassword" type="password" required minLength={16} maxLength={72} autoComplete="new-password" /></label>
              <label>Your current administrator password<input name="currentPassword" type="password" required maxLength={256} autoComplete="current-password" /></label>
              <label>Account role<input value="System Administrator" readOnly /></label>
            </div>
            <p className="ginum-admin-password-help">Use a unique password of at least 16 characters (maximum 72 UTF-8 bytes). Deliver it through an approved secure channel. No password is included in the account list.</p>
            <label className="ginum-admin-confirm"><input name="confirmPrivilege" type="checkbox" required /> I confirm this person is authorized to have system-wide administrator access.</label>
            <div className="ginum-admin-management-actions">
              <button type="reset" className="ginum-admin-secondary" onClick={() => { setFormError(''); setNotice(''); }}>Clear</button>
              <button type="submit" className="ginum-admin-primary">{saving ? 'Creating account…' : 'Create Administrator'}</button>
            </div>
          </fieldset>
        </form>
        {formError && <p role="alert" className="ginum-admin-error">{formError}</p>}
        {notice && <p role="status" className="ginum-admin-notice">{notice}</p>}
      </section>
      <section className="content-card" aria-labelledby="ginum-admin-list-heading">
        <div className="ginum-admin-list-heading">
          <h2 id="ginum-admin-list-heading">Registered Administrators</h2>
          <button type="button" className="ginum-admin-secondary" disabled={loading || saving} onClick={() => setRevision(value => value + 1)}>Refresh list</button>
        </div>
        {loading ? <p role="status">Loading administrator accounts…</p> : loadError ? <p role="alert" className="ginum-admin-error">{loadError}</p> : accounts.length === 0 ? <p>No administrator accounts found.</p> : (
          <div className="ginum-admin-table-wrap">
            <table><thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th></tr></thead>
              <tbody>{accounts.map(account => <tr key={account.id}><td>{account.name}</td><td>{account.email}</td><td>System Administrator</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
