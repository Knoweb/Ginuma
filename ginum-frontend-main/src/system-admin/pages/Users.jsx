import { useState, useRef } from 'react';
import { Search, Eye, Ban, CheckCircle } from "../../ui/icons/lucide-react.js";

export default function Users({ users, onUpdateUser, loading, loadError, saving, enabled, onRefresh }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const unavailable = loading || !!loadError;
  const selected = users.find(u => u.id === selectedId);
  const roles = [...new Set(users.map(u => u.role))].sort();
  const filtered = users.filter(u => (filter === 'All' || u.status === filter) && (roleFilter === 'All' || u.role === roleFilter) && [u.id,u.email,u.company,u.role].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const stats = [['Total Users', users.length], ['Individually Active', users.filter(u => u.active).length], ['Suspended Users', users.filter(u => !u.active).length]];
  async function changeStatus(user) {
    if (busy.current || saving || unavailable || !enabled) return;
    const active = !user.active;
    const message = active ? `Activate ${user.email}? Company approval and other authentication checks still apply.` : `Suspend ${user.email}? This restricts the individual user account.`;
    if (!window.confirm(message)) return;
    busy.current = true; setError('');
    try { await onUpdateUser(user, active); }
    catch (e) { setError(e.message || 'Status update failed. Refresh before retrying.'); }
    finally { busy.current = false; }
  }
  return <div className="users-page">
    <h1>User Management</h1>
    <p>Monitor and manage registered user accounts.</p>
    <p>Individual activation is separate from parent company restrictions. Company and System Admin accounts are not included. Email and role editing are not available.</p>
    {loadError && <p role="alert" style={{color:'#b91c1c'}}>{loadError}</p>}
    {error && <p role="alert" style={{color:'#b91c1c'}}>{error}</p>}
    {!unavailable && !enabled && <p role="status">User management is disabled on the server. Status changes are unavailable.</p>}
    <div className="request-stats">{stats.map(([label,count]) => <div className="stat-card" key={label}><h3>{label}</h3><h2>{unavailable ? '—' : count}</h2></div>)}</div>
    <section className="content-card">
      <div className="request-toolbar" style={{flexWrap:'wrap'}}>
        <div className="search-box"><Search size={18}/><input aria-label="Search users" placeholder="Search email or company..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
        <select aria-label="Filter user role" value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}><option value="All">All Roles</option>{roles.map(role=><option key={role}>{role}</option>)}</select>
        <select aria-label="Filter user status" value={filter} onChange={e=>setFilter(e.target.value)}><option value="All">All Statuses</option><option>Active</option><option>Suspended</option></select>
        <button type="button" className="cancel-btn" disabled={loading || saving} onClick={()=>{setError('');onRefresh();}}>Refresh</button>
      </div>
      <div className="table-wrapper" style={{overflowX:'auto'}}><table className="request-table">
        <thead><tr><th>User ID</th><th>Email</th><th>Company</th><th>Role</th><th>User Status</th><th>Admin Controls</th><th>Actions</th></tr></thead>
        <tbody>{!unavailable && filtered.map(u=><tr key={u.id}>
          <td>{u.id}</td><td>{u.email}</td><td>{u.company}</td><td>{u.role}</td><td><span className={`status-badge ${u.status.toLowerCase()}`}>{u.status}</span></td><td>{u.eligible?'Eligible':'Restricted'}</td>
          <td><div className="request-actions"><button type="button" className="cancel-btn" onClick={()=>setSelectedId(u.id)}><Eye size={15}/> View</button><button type="button" className={u.active?'reject-btn':'approve-btn'} disabled={saving || !enabled} onClick={()=>changeStatus(u)}>{u.active?<Ban size={15}/>:<CheckCircle size={15}/>} {u.active?'Suspend':'Activate'}</button></div></td>
        </tr>)}
        {(unavailable || !filtered.length) && <tr><td colSpan={7}>{loading?'Loading users...':loadError?'User data unavailable. Refresh to retry.':'No matching users found.'}</td></tr>}</tbody>
      </table></div>
      {!unavailable && selected && <div className="rejection-form"><h3>User Information</h3>
        {[['User ID',selected.id],['Email',selected.email],['Role',selected.role],['Company',selected.company],['Company ID',selected.companyId],['Individual status',selected.status],['Company status',selected.companyActive == null?'Not available':selected.companyActive?'Active':'Suspended'],['Registration',selected.registrationStatus],['Eligible by admin controls',selected.eligible?'Yes':'No']].map(([label,value])=><p key={label}><strong>{label}:</strong> {value ?? '—'}</p>)}
        <p>Eligibility is not a guarantee of successful login; other authentication checks still apply.</p>
        <button type="button" className="cancel-btn" onClick={()=>setSelectedId(null)}>Close Details</button>
      </div>}
    </section>
  </div>;
}
