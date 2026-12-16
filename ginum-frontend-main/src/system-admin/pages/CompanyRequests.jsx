import { useEffect, useRef, useState } from 'react';
import { Search, Check, X, Undo2, Eye } from "../../ui/icons/lucide-react.js";
import UiDialog from "../../ui/components/Modal/Dialog.jsx";


export default function CompanyRequests({ requests, onReview, loading, loadError, saving, onRefresh, approvalRequired }) {
  const [selectedId, setSelectedId] = useState(null);
  const details = requests.find(r => r.id === selectedId);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [decision, setDecision] = useState(null);
  const dialogRef = useRef(null);
  const inFlight = useRef(false);
  const [notice, setNotice] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const statuses = ['Pending', 'Approved', 'Rejected'];
  const visible = requests.filter(r =>
    (statusFilter === 'All' || r.status === statusFilter) &&
    [r.id, r.company, r.industry, r.email, r.date].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  );
  const selected = decision && requests.find(r => r.id === decision.id);
  const validDecision = selected && selected.version === decision.version && approvalRequired && !loading && !loadError && (decision.status === 'Pending'
    ? ['Approved', 'Rejected'].includes(selected.status)
    : selected.status === 'Pending');
  const reopening = decision?.status === 'Pending';
  const rejecting = decision?.status === 'Rejected';
  const action = reopening ? 'Reopen' : rejecting ? 'Reject' : 'Approve';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (decision && !dialog.open) dialog.showModal();
    else if (!decision && dialog.open) dialog.close();
  }, [decision]);

  function askConfirmation(r, status) {
    setReason('');
    setError('');
    setNotice('');
    setDecision({ id: r.id, status, version: r.version });
  }
  function cancelDecision() {
    if (inFlight.current) return;
    setDecision(null);
    setReason('');
    setError('');
  }
  async function confirmDecision(event) {
    event.preventDefault();
    if (!validDecision || inFlight.current || saving) return;
    if (rejecting && !reason.trim()) {
      setError('Please enter a reason for rejection.');
      return;
    }
    inFlight.current = true;
    setError('');
    try {
      await onReview(selected.id, decision.status, rejecting ? reason.trim() : '', decision.version);
      if (reopening && statusFilter !== 'All') setStatusFilter('Pending');
      setNotice(`Company registration request ${reopening ? 'reopened' : decision.status.toLowerCase()} successfully.`);
      inFlight.current = false;
      cancelDecision();
    } catch (failure) {
      setError(failure.message || 'Review could not be confirmed. Cancel and refresh.');
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <div className="company-requests-page">
      <h1>Company Requests</h1>
      <p>Review and manage company registration requests.</p>
      <p>Database records · Approval is separate from email verification and company activation.</p>
      {!loading && !loadError && !approvalRequired && <p role="alert">Approval enforcement is disabled. Reviews are unavailable.</p>}
      {notice && <p role="status" style={{ color: '#16856b' }}>{notice}</p>}
      {loadError && <p role="alert" style={{ color: '#b91c1c' }}>{loadError}</p>}
      {loading && <p role="status">Loading company registration requests...</p>}
      <div className="request-stats">
        {statuses.map(status => (
          <div className="stat-card" key={status}>
            <h3>{status} Requests</h3>
            <h2>{loading || loadError ? "—" : requests.filter(r => r.status === status).length}</h2>
          </div>
        ))}
      </div>
      <section className="content-card">
        <div className="request-toolbar" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="search-box">
            <Search size={18} />
            <input aria-label="Search company registration requests" placeholder="Search company registration requests..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select aria-label="Filter request status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            {statuses.map(status => <option key={status}>{status}</option>)}
          </select>
          <button type="button" className="edit-btn" onClick={() => { setNotice(''); onRefresh(); }} disabled={loading || saving}>Refresh</button>
        </div>
        <div className="table-wrapper" style={{ overflowX: 'auto' }}>
          <table className="request-table">
            <thead><tr><th>Request ID</th><th>Company</th><th>Industry</th><th>Email</th><th>Requested Date</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {visible.map(r => (
                <tr key={r.id}>
                  <td>{r.id}</td><td>{r.company}</td><td>{r.industry}</td><td>{r.email}</td><td>{r.date}</td>
                  <td><span className={`status-badge ${r.status.toLowerCase()}`}>{r.status}</span></td>
                  <td>
                    <button type="button" className="cancel-btn" onClick={() => setSelectedId(r.id)} disabled={loading || !!loadError}><Eye size={15} /> View</button>
                    {r.status === 'Pending' ? (
                      <div className="request-actions">
                        <button type="button" className="approve-btn" disabled={!approvalRequired || loading || !!loadError || saving} onClick={() => askConfirmation(r, 'Approved')}><Check size={15} /> Approve</button>
                        <button type="button" className="reject-btn" disabled={!approvalRequired || loading || !!loadError || saving} onClick={() => askConfirmation(r, 'Rejected')}><X size={15} /> Reject</button>
                      </div>
                    ) : (
                      <div>
                        <button type="button" className="edit-btn" disabled={!approvalRequired || loading || !!loadError || saving} onClick={() => askConfirmation(r, 'Pending')}><Undo2 size={15} /> Reopen Request</button>
                        {r.rejectionReason && <p>Reason: {r.rejectionReason}</p>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && !loadError && visible.length === 0 && <tr><td colSpan={7}>No matching company registration requests found.</td></tr>}
            </tbody>
          </table>
        </div>
        {details && !loading && !loadError && <div className="rejection-form" style={{ marginTop: 16 }}>
          <h3>Company information</h3>
          <p><strong>Request ID:</strong> {details.id}</p>
          <p><strong>Company ID:</strong> {details.companyId}</p>
          <p><strong>Company:</strong> {details.company}</p>
          <p><strong>Industry:</strong> {details.industry}</p>
          <p><strong>Email:</strong> {details.email}</p>
          <p><strong>Email verified:</strong> {details.emailVerified ? 'Yes' : 'No'}</p>
          <p><strong>Company status:</strong> {details.companyActive ? 'Active' : 'Inactive'}</p>
          <p><strong>Registration approval:</strong> {details.status}</p>
          <p><strong>Requested date:</strong> {details.date}</p>
          {details.rejectionReason && <p><strong>Rejection reason:</strong> {details.rejectionReason}</p>}
          {details.reviewedAt && <p><strong>Last reviewed:</strong> {new Date(details.reviewedAt).toLocaleString()}</p>}
          <button type="button" className="cancel-btn" onClick={() => setSelectedId(null)}>Close Details</button>
        </div>}
        <UiDialog
          ref={dialogRef}
          className="ginum-company-decision-dialog"
          aria-labelledby="company-decision-title"
          aria-describedby="company-decision-description"
          onCancel={event => { event.preventDefault(); cancelDecision(); }}
        >
          {decision && (
            <form onSubmit={confirmDecision}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="ginum-company-decision-icon" style={{ color: rejecting ? '#b91c1c' : '#16856b', background: rejecting ? '#feecec' : '#eaf7f1' }}>
                  {reopening ? <Undo2 size={24} /> : rejecting ? <X size={24} /> : <Check size={24} />}
                </div>
                <h2 id="company-decision-title" style={{ margin: 0, fontSize: 20 }}>{action} company registration request?</h2>
              </div>
              <p id="company-decision-description" style={{ margin: '16px 0', lineHeight: 1.6 }}>
                {validDecision ? (reopening
                  ? `Return ${selected.company} (${selected.id}) to Pending for another review?`
                  : `Are you sure you want to ${action.toLowerCase()} the company registration request for ${selected.company} (${selected.id})?`)
                  : 'This request is no longer available for this action.'}
              </p>
              {validDecision && rejecting && (
                <>
                  <label htmlFor="company-reject-reason">Reason for rejection</label>
                  <textarea id="company-reject-reason" value={reason} placeholder="Enter the reason for rejection..." onChange={e => { setReason(e.target.value); setError(''); }} required maxLength={1000} disabled={saving} rows={3} style={{ display: 'block', width: '100%', boxSizing: 'border-box', margin: '10px 0', padding: 12, border: '1px solid #cbd5e1', borderRadius: 8, font: 'inherit' }} />
                </>
              )}
              {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
              <p style={{ fontSize: 12, color: '#64748b', margin: '12px 0 20px' }}>{reopening || rejecting ? 'This restricts company access while approval enforcement is enabled.' : 'Approval removes the registration approval restriction. Email verification and other access checks still apply.'}</p>
              <div className="ginum-company-decision-actions">
                <button type="button" className="ginum-company-cancel" autoFocus disabled={saving} onClick={cancelDecision}>Cancel</button>
                <button type="submit" className="ginum-company-confirm" disabled={!validDecision || saving} style={{ background: rejecting ? '#b91c1c' : '#16856b' }}>{saving ? 'Saving...' : 'Confirm'}</button>
              </div>
            </form>
          )}
        </UiDialog>
        <style>{`
          .ginum-company-decision-dialog {
            position: fixed; inset: 0; margin: auto; padding: 24px;
            box-sizing: border-box; width: min(440px, calc(100% - 32px));
            max-width: none; max-height: calc(100% - 32px); overflow: auto;
            border: 1px solid #e2e8f0; border-radius: 14px;
            background: #fff; color: #15384d; box-shadow: 0 20px 60px #0f172a40;
          }
          .ginum-company-decision-dialog:not([open]) { display: none; }
          .ginum-company-decision-dialog::backdrop { background: #0f172a80; }
          .ginum-company-decision-icon { display: grid; place-items: center; width: 44px; height: 44px; flex: 0 0 44px; border-radius: 50%; }
          .ginum-company-decision-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 10px; }
          .ginum-company-decision-actions button { min-height: 44px; padding: 10px 18px; border-radius: 8px; font: inherit; font-weight: 600; cursor: pointer; }
          .ginum-company-decision-actions .ginum-company-cancel { color: #334155; background: #f1f5f9; border: 1px solid #cbd5e1; }
          .ginum-company-decision-actions .ginum-company-confirm { color: #fff; border: 1px solid transparent; }
          .ginum-company-decision-actions button:focus-visible { outline: 2px solid #16856b; outline-offset: 3px; }
          .ginum-company-decision-actions button:disabled { opacity: .5; cursor: not-allowed; }
        `}</style>
      </section>
    </div>
  );
}
