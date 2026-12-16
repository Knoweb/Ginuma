import { useState } from 'react';
import { Search, Eye } from "../../ui/icons/lucide-react.js";

const modules = {
  'Demo request': 'Demo Requests',
  'Company request': 'Company Requests',
  Company: 'Companies',
  User: 'Users',
  Item: 'Manage Items',
};

const activityTitle = (a) => `${a.type} ${a.status.toLowerCase()}`;
const moduleName = (a) => modules[a.type] || a.type;
const activityKey = (a) => a.activityId || `${a.type}-${a.id}`;

function localDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
  const valueOf = type => p.find(part => part.type === type)?.value;
  return `${valueOf('year')}-${valueOf('month')}-${valueOf('day')}`;
}

function displayDate(a) {
  const date = new Date(a.reviewedAt);
  return a.dateOnly ? date.toLocaleDateString('en-GB', { timeZone: 'Asia/Colombo' }) + ' (time not recorded)' : date.toLocaleString('en-GB', { timeZone: 'Asia/Colombo' });
}

function filterActivities(activities, search, module, status, date) {
  const query = search.trim().toLowerCase();
  return activities.filter((a) => (
    (module === 'All' || moduleName(a) === module) &&
    (status === 'All' || a.status === status) &&
    (!date || localDate(a.reviewedAt) === date) &&
    [activityTitle(a), moduleName(a), a.id, a.company, a.subject, a.name, a.rejectionReason]
      .join(' ').toLowerCase().includes(query)
  ));
}

function statusClass(status) {
  if (['Deactivated', 'Inactive', 'Suspended'].includes(status)) return 'suspended';
  if (['Renewed', 'Plan changed', 'Updated', 'Reopened'].includes(status)) return 'updated';
  if (status === 'Expired') return 'pending';
  return status.toLowerCase();
}

export default function SystemActivities({ activities = [], incomplete = false }) {
  const [search, setSearch] = useState('');
  const [module, setModule] = useState('All');
  const [status, setStatus] = useState('All');
  const [date, setDate] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  // Read the shared activity feed without modifying it.
  const ordered = [...activities].sort((a, b) => new Date(b.reviewedAt) - new Date(a.reviewedAt));
  const filtered = filterActivities(ordered, search, module, status, date);
  const selected = filtered.find((a) => activityKey(a) === selectedId);
  const statuses = [...new Set(['Received', 'Approved', 'Rejected', 'Reopened', 'Activated', 'Suspended', 'Deactivated', ...activities.map((a) => a.status)])];
  const requestDecisions = activities.filter((a) => ['Demo request', 'Company request'].includes(a.type) && ['Approved', 'Rejected', 'Reopened'].includes(a.status)).length;
  const managementActions = activities.filter((a) => ['Company', 'User', 'Item'].includes(a.type)).length;
  const stats = [
    ['Recent Activities', activities.length],
    ['Request Decisions', requestDecisions],
    ['Management Actions', managementActions],
    ['Modules Monitored', Object.keys(modules).length],
  ];

  return (
    <div className="activities-page">
      <h1>System Activities</h1>
      <p>Monitor recent activities across GINUM.</p>
      <p>Up to 20 recent activities: saved request submissions and latest reviews, plus current-session company, user and item actions. This is not a complete history. Subscription expiry alerts appear in Notifications. Dates use Sri Lanka time. Read-only.</p>

      {incomplete && <p role="status">Some request records are unavailable or loading. Activity counts are incomplete.</p>}

      <div className="stats-grid">
        {stats.map(([label, count]) => (
          <div className="stat-card" key={label}>
            <h3>{label}</h3>
            <h2>{count}</h2>
          </div>
        ))}
      </div>

      <section className="content-card">
        <h2>Recent Activities</h2>
        <div className="request-toolbar" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="search-box">
            <Search size={18} />
            <input aria-label="Search activities" placeholder="Search activities..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select aria-label="Filter by module" value={module} onChange={(e) => setModule(e.target.value)}>
            <option value="All">All Modules</option>
            {Object.values(modules).map((m) => <option key={m}>{m}</option>)}
          </select>
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="All">All Statuses</option>
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6, background: 'white', color: '#15384d' }} />
          </label>
          <button type="button" className="cancel-btn" onClick={() => { setSearch(''); setModule('All'); setStatus('All'); setDate(''); setSelectedId(null); }}>Clear Filters</button>
        </div>

        <div className="table-wrapper" style={{ overflowX: 'auto' }}>
          <table className="request-table">
            <thead><tr><th>Activity</th><th>Module</th><th>Reference ID</th><th>Company / Subject</th><th>Date and Time</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={activityKey(a)}>
                  <td>{activityTitle(a)}</td>
                  <td>{moduleName(a)}</td>
                  <td>{a.id}</td>
                  <td>{a.company || '—'}{a.subject && <div>{a.subject}</div>}</td>
                  <td>{displayDate(a)}<div>{a.source}</div></td>
                  <td><span className={`status-badge ${statusClass(a.status)}`}>{a.status}</span></td>
                  <td><button type="button" className="cancel-btn" onClick={() => setSelectedId(activityKey(a))}><Eye size={15} /> View</button></td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={7}>{activities.length ? 'No matching activities found.' : 'No recent activities recorded. Perform a management action to see it here.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <p>Showing {filtered.length} of {activities.length} recent activities</p>

        {selected && (
          <div className="rejection-form">
            <h3>Activity Information</h3>
            <p><strong>Activity:</strong> {activityTitle(selected)}</p>
            <p><strong>Module:</strong> {moduleName(selected)}</p>
            <p><strong>Reference ID:</strong> {selected.id}</p>
            <p><strong>Company:</strong> {selected.company || '—'}</p>
            {selected.subject && <p><strong>Subject:</strong> {selected.subject}</p>}
            {selected.name && <p><strong>Contact person:</strong> {selected.name}</p>}
            <p><strong>Status:</strong> {selected.status}</p>
            <p><strong>Date and time:</strong> {displayDate(selected)}</p>
            <p><strong>Source:</strong> {selected.source}</p>
            {selected.rejectionReason && <p><strong>Rejection reason:</strong> {selected.rejectionReason}</p>}
            <button type="button" className="cancel-btn" onClick={() => setSelectedId(null)}>Close Details</button>
          </div>
        )}
      </section>
    </div>
  );
}
