import { useState, useRef } from 'react';
import { KeyRound } from "../../ui/icons/lucide-react.js";
import { apiUrl } from '../../utils/api';

const emptyForm = {
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
};

export default function ChangePassword({ onCancel }) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);

  function updateField(event) {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
    setError('');
    setSuccess('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (inFlight.current) return;
    setError('');
    setSuccess('');

    if (!form.oldPassword || !form.newPassword.trim() || !form.confirmPassword) {
      setError('Please complete all password fields.');
      return;
    }
    if (form.newPassword.length < 12) {
      setError('Use at least 12 characters for your new password.');
      return;
    }
    if (new TextEncoder().encode(form.newPassword).length > 72) {
      setError('Your new password must not exceed 72 UTF-8 bytes.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (form.oldPassword === form.newPassword) {
      setError('Choose a password different from your current password.');
      return;
    }

    const token = sessionStorage.getItem('auth_token') || sessionStorage.getItem('token');
    if (!token) {
      setError('Your session is missing. Please sign out and sign in again.');
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    try {
      const response = await fetch(`${apiUrl}/api/users/profile/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          oldPassword: form.oldPassword,
          newPassword: form.newPassword,
        }),
      });
      const data = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) {
        setError('Your session is not authorized. Please sign in again.');
      } else if (!response.ok) {
        setError(data?.message === 'Incorrect current password'
          ? 'Incorrect current password.'
          : 'Password change failed. Please check your details and try again.');
      } else if (data?.message === 'Password changed successfully!') {
        setForm(emptyForm);
        setSuccess('Password changed successfully. Sign out and sign in with your new password.');
      } else {
        setForm(emptyForm);
        setError('Unexpected server response. Verify your password before trying again.');
      }
    } catch {
      setForm(emptyForm);
      setError('Unable to confirm the password change. Check your connection and verify your password before retrying.');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  const fields = [
    { name: 'oldPassword', label: 'Current Password', autoComplete: 'current-password' },
    { name: 'newPassword', label: 'New Password', autoComplete: 'new-password' },
    { name: 'confirmPassword', label: 'Confirm New Password', autoComplete: 'new-password' },
  ];

  return (
    <section className="ginum-password-card" aria-labelledby="ginum-password-title">
      <header className="ginum-password-heading">
        <KeyRound size={24} aria-hidden="true" />
        <div>
          <h2 id="ginum-password-title">Change Password</h2>
          <p>Update your own administrator account password.</p>
        </div>
      </header>
      <form className="ginum-password-form" onSubmit={handleSubmit} aria-busy={submitting}>
        {error && <p className="ginum-password-error" role="alert">{error}</p>}
        {success && <p className="ginum-password-success" role="status">{success}</p>}
        {fields.map(field => (
          <div className="ginum-password-field" key={field.name}>
            <label htmlFor={`ginum-password-${field.name}`}>{field.label}</label>
            <input
              id={`ginum-password-${field.name}`}
              name={field.name}
              type="password"
              autoComplete={field.autoComplete}
              value={form[field.name]}
              onChange={updateField}
              disabled={submitting}
              required
            />
          </div>
        ))}
        <p className="ginum-password-hint">Use a strong, unique password with at least 12 characters.</p>
        <div className="ginum-password-actions">
          <button type="button" className="ginum-password-cancel" onClick={onCancel} disabled={submitting}>Cancel</button>
          <button type="submit" className="ginum-password-submit" disabled={submitting}>
            {submitting ? 'Changing password...' : 'Change Password'}
          </button>
        </div>
      </form>
    </section>
  );
}
