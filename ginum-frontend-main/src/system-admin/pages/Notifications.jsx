import { useState } from 'react';
import { Bell, ClipboardList, Building2, CalendarClock, CalendarX, Ban, ArrowRight, CheckCheck, RefreshCw } from "../../ui/icons/lucide-react.js";

const priorities = ['Action required', 'Important', 'Information'];
const modules = ['Demo Requests', 'Company Requests', 'Companies', 'Users', 'Manage Items', 'Subscriptions'];

// Alerts describe current operational conditions, not historical events.
// A new request version or changed expiry produces a fresh unread alert.
export function buildNotifications({ requests = [], companyRequests = [], companies = [], users = [], items = [], subscriptions = [], companyActivities = [], userActivities = [], itemActivities = [] } = {}) {
  const result = [];
  for (const r of requests) {
    if (r.status === 'Pending') result.push({ id: `demo:${r.id}:${r.version}`, title: 'Pending demo request', detail: `${r.company} requires a demo request decision.`, reference: r.id, page: 'Demo Requests', priority: 'Action required', kind: 'demo' });
  }
  for (const r of companyRequests) {
    if (r.status === 'Pending') result.push({ id: `registration:${r.id}:${r.version}`, title: 'Pending company request', detail: `${r.company} requires registration review.`, reference: r.id, page: 'Company Requests', priority: 'Action required', kind: 'company' });
  }
  for (const s of subscriptions) {
    if (s.expiryStatus === 'NOT_SET') {
      result.push({ id: `expiry-not-set:${s.companyId}`, title: 'Subscription expiry not set', detail: `${s.companyName || 'Company'} has no recorded expiry date. This does not establish payment status.`, reference: s.id, page: 'Subscriptions', priority: 'Information', kind: 'expiring' });
      continue;
    }
    if (!['EXPIRED','EXPIRING_SOON'].includes(s.expiryStatus)) continue;
    const expired = s.expiryStatus === 'EXPIRED';
    const date = new Date(s.expiryDate).toLocaleString('en-LK', {timeZone:'Asia/Colombo'});
    result.push({id: `${expired ? 'expired' : 'expiring'}:${s.companyId}:${s.expiryDate}`,
      title: expired ? 'Subscription expired' : 'Subscription expiring soon',
      detail: `${s.companyName || 'Company'} — expiry ${date} (Sri Lanka time). Payment status unknown.`,
      reference: s.id, page:'Subscriptions', priority: expired ? 'Action required' : 'Important', kind: expired ? 'expired' : 'expiring'});
  }
  for (const c of companies) {
    const change = companyActivities.find(a => a.id === c.id && a.status === 'Suspended');
    if (!c.active) result.push({ id: `suspended:${c.id}:${change?.activityId || 'initial'}`, title: 'Company suspended', detail: `${c.company} is currently suspended.`, reference: c.id, page: 'Companies', priority: 'Information', kind: 'suspended' });
  }
  for (const u of users) {
    const change = userActivities.find(a => a.id === u.id && a.status === 'Suspended');
    if (!u.active) result.push({ id: `user-suspended:${u.id}:${change?.activityId || 'initial'}`, title: 'User suspended', detail: `${u.email} is individually suspended.`, reference: u.id, page: 'Users', priority: 'Information', kind: 'suspended' });
  }
  for (const i of items) {
    const change = itemActivities.find(a => a.id === i.id && a.status === 'Deactivated');
    if (!i.active) result.push({ id: `item-inactive:${i.id}:${change?.activityId || 'initial'}`, title: 'Item inactive', detail: `${i.name} (${i.company}) is currently inactive.`, reference: i.id, page: 'Manage Items', priority: 'Information', kind: 'suspended' });
  }
  return [...new Map(result.map(n => [n.id, n])).values()].sort((a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority));
}

const icons = { demo: ClipboardList, company: Building2, expired: CalendarX, expiring: CalendarClock, suspended: Ban };

export default function Notifications({ notifications = [], readIds = [], onMarkRead, onMarkAllRead, onNavigate, sources = [], busy = false, onRefresh }) {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('All');
  const [module, setModule] = useState('All');
  const readSet = new Set(readIds);
  const unread = notifications.filter(n => !readSet.has(n.id)).length;
  const loading = sources.some(s => s.loading);
  const failed = sources.filter(s => s.error);
  const incomplete = loading || failed.length > 0;
  const shown = notifications.filter(n => {
    const read = readSet.has(n.id);
    return (filter === 'All' || (filter === 'Read' ? read : !read)) &&
      (priority === 'All' || n.priority === priority) && (module === 'All' || n.page === module) &&
      `${n.title} ${n.detail} ${n.reference} ${n.page}`.toLowerCase().includes(search.trim().toLowerCase());
  });

  return (
    <div>
      <h1>Notifications</h1>
      <p>Current operational alerts from database records. Read status lasts only while this dashboard is open. No emails are sent.</p>
      {incomplete && <p role="status" style={{color:'#92400e'}}>{loading ? 'Refreshing or loading alerts. ' : ''}{failed.length ? `Unavailable sources: ${failed.map(s => s.name).join(', ')}. ` : ''}Counts below cover available records only. {failed.length ? 'Refresh to retry; sign in again if access is denied.' : ''}</p>}
      <div className="stats-grid">
        {[["Total Notifications", notifications.length], ["Unread Notifications", unread], ["Read Notifications", notifications.length - unread]].map(([label, count]) => (
          <div className="stat-card" key={label}><h3>{label}</h3><h2>{count}</h2></div>
        ))}
      </div>
      <section className="content-card">
        <div className="section-heading" style={{ flexWrap: 'wrap', gap: 12 }}>
          <h2>Current Notifications</h2>
          <div className="request-actions" style={{flexWrap:'wrap', gap:8}}>
            <button type="button" className="cancel-btn" disabled={busy} onClick={onRefresh}><RefreshCw size={16} /> {loading ? 'Loading...' : 'Refresh all'}</button>
            <button type="button" className="approve-btn" disabled={!unread} onClick={onMarkAllRead} style={{ opacity: unread ? 1 : 0.5 }}><CheckCheck size={16} /> Mark all loaded as read</button>
          </div>
        </div>
        <div className="request-toolbar" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="search-box"><Bell size={17} /><input aria-label="Search notifications" placeholder="Search notifications..." value={search} onChange={e => setSearch(e.target.value)} /></div>
          <select aria-label="Read status filter" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="All">All Notifications</option><option value="Unread">Unread</option><option value="Read">Read</option>
          </select>
          <select aria-label="Priority filter" value={priority} onChange={e => setPriority(e.target.value)}><option value="All">All Priorities</option>{priorities.map(p => <option key={p}>{p}</option>)}</select>
          <select aria-label="Module filter" value={module} onChange={e => setModule(e.target.value)}><option value="All">All Modules</option>{modules.map(m => <option key={m}>{m}</option>)}</select>
        </div>
        {shown.length === 0 ? <p>{incomplete ? 'No matching alerts among available records. Some sources are not ready.' : 'No matching notifications.'}</p> : shown.map(n => {
          const read = readSet.has(n.id);
          const Icon = icons[n.kind] || Bell;
          return (
            <div className="dashboard-request" key={n.id} style={{ gap: 16, flexWrap: 'wrap', background: read ? 'transparent' : '#f4faf8', padding: '16px 12px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: '1 1 260px' }}>
                <Icon size={22} color={n.priority === 'Action required' ? '#b91c1c' : '#16856b'} style={{ flexShrink: 0 }} />
                <div>
                  <strong style={{ fontWeight: read ? 500 : 700 }}>{n.title}</strong>
                  <p>{n.detail}</p><small>{n.reference} · {n.page} · {n.priority}</small>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <span className={`status-badge ${read ? 'updated' : 'pending'}`}>{read ? 'Read' : 'Unread'}</span>
                <button type="button" className="cancel-btn" onClick={() => onMarkRead(n.id, !read)}>{read ? 'Mark as unread' : 'Mark as read'}</button>
                <button type="button" className="approve-btn" onClick={() => { onMarkRead(n.id, true); onNavigate(n.page); }}>Open module <ArrowRight size={15} /></button>
              </div>
            </div>
          );
        })}
        <p style={{ marginTop: 16 }}>Showing {shown.length} of {notifications.length} available notifications. {incomplete ? 'Data may be incomplete.' : ''}</p>
      </section>
    </div>
  );
}
