import { useState, useRef } from 'react';
import { Search, Eye, Ban, CheckCircle } from "../../ui/icons/lucide-react.js";

export default function Companies({ companies, onUpdateCompany, loading, loadError, saving, enabled, onRefresh }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const selected = companies.find(c => c.id === selectedId);
  const unavailable = loading || !!loadError;
  const filtered = companies.filter(c => (filter === 'All' || c.status === filter) && [c.id,c.company,c.industry,c.email].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const stats = [['Total Companies', companies.length], ['Active Companies', companies.filter(c => c.active).length], ['Suspended Companies', companies.filter(c => !c.active).length]];
  async function changeStatus(company) {
    if (busy.current || saving || unavailable || !enabled) return;
    const active = !company.active;
    const message = active ? `Activate ${company.company}? Access still requires approval and other authentication checks.` : `Suspend ${company.company}? This restricts company and associated user access.`;
    if (!window.confirm(message)) return;
    busy.current = true;
    setError('');
    try { await onUpdateCompany(company, active); }
    catch (e) { setError(e.message || 'Status update failed. Refresh before retrying.'); }
    finally { busy.current = false; }
  }
  return <div className="companies-page">
    <h1>Company Management</h1>
    <p>Monitor and manage registered companies.</p>
    <p>Activation status is separate from registration approval. Company editing is not available in this preview.</p>
    {loadError && <p role="alert" style={{color:'#b91c1c'}}>{loadError}</p>}
    {error && <p role="alert" style={{color:'#b91c1c'}}>{error}</p>}
    {!unavailable && !enabled && <p role="status">Company management is disabled on the server. Status changes are unavailable.</p>}
    <div className="request-stats">{stats.map(([label,count]) => <div className="stat-card" key={label}><h3>{label}</h3><h2>{unavailable ? '—' : count}</h2></div>)}</div>
    <section className="content-card">
      <div className="request-toolbar">
        <div className="search-box"><Search size={18}/><input aria-label="Search registered companies" placeholder="Search companies..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
        <select aria-label="Filter company status" value={filter} onChange={e=>setFilter(e.target.value)}><option value="All">All Statuses</option><option>Active</option><option>Suspended</option></select>
        <button type="button" className="cancel-btn" disabled={loading || saving} onClick={()=>{setError('');onRefresh();}}>Refresh</button>
      </div>
      <div className="table-wrapper" style={{overflowX:'auto'}}><table className="request-table">
        <thead><tr><th>Company ID</th><th>Company Name</th><th>Industry</th><th>Email</th><th>Registration</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{!unavailable && filtered.map(c=><tr key={c.id}>
          <td>{c.id}</td><td>{c.company}</td><td>{c.industry.replaceAll('_',' ')}</td><td>{c.email}</td><td>{c.registrationStatus}</td><td><span className={`status-badge ${c.status.toLowerCase()}`}>{c.status}</span></td>
          <td><div className="request-actions"><button type="button" className="cancel-btn" onClick={()=>setSelectedId(c.id)}><Eye size={15}/> View</button><button type="button" className={c.active?'reject-btn':'approve-btn'} disabled={saving || !enabled} onClick={()=>changeStatus(c)}>{c.active?<Ban size={15}/>:<CheckCircle size={15}/>} {c.active?'Suspend':'Activate'}</button></div></td>
        </tr>)}
        {(unavailable || !filtered.length) && <tr><td colSpan={7}>{loading?'Loading companies...':loadError?'Company data unavailable. Refresh to retry.':'No matching companies found.'}</td></tr>}</tbody>
      </table></div>
      {!unavailable && selected && <div className="rejection-form"><h3>Company Information</h3>
        {[['Company ID',selected.id],['Company name',selected.company],['Industry',selected.industry],['Email',selected.email],['Joined',selected.date],['Package',selected.packageName],['Registration',selected.registrationStatus],['Company status',selected.status],['Email verification',selected.emailVerified?'Verified':'Not verified'],['Eligible by company controls',selected.eligible?'Yes':'No']].map(([label,value])=><p key={label}><strong>{label}:</strong> {value || '—'}</p>)}
        <p>Eligibility is not a guarantee of successful login; other authentication checks still apply.</p>
        <button type="button" className="cancel-btn" onClick={()=>setSelectedId(null)}>Close Details</button>
      </div>}
    </section>
  </div>;
}
