import { useState } from 'react';
import { Search, Eye, RefreshCw } from "../../ui/icons/lucide-react.js";

const labels = { CURRENT:'Current', EXPIRING_SOON:'Expiring Soon', EXPIRED:'Expired', NOT_SET:'Not Set' };
const badgeClasses = { CURRENT:'active', EXPIRING_SOON:'pending', EXPIRED:'suspended', NOT_SET:'updated' };
const dateLabel = value => value ? new Date(value).toLocaleString('en-LK', {timeZone:'Asia/Colombo'}) : 'Not set';
const companyStatus = value => value === true ? 'Active' : value === false ? 'Inactive' : 'Not set';
const packageKey = row => String(row.packageId ?? 'none');

export default function Subscriptions({subscriptions = [], counts, asOf, loading, loadError, onRefresh}) {
  const [search,setSearch] = useState('');
  const [plan,setPlan] = useState('All');
  const [status,setStatus] = useState('All');
  const [selectedId,setSelectedId] = useState(null);
  const unavailable = loading || !!loadError || !counts;
  const packages = [...new Map(subscriptions.map(row=>[packageKey(row),row.packageName || 'Not assigned'])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  const filtered = subscriptions.filter(row => (plan === 'All' || packageKey(row) === plan) && (status === 'All' || row.expiryStatus === status) && [row.id,row.companyName,row.email,row.packageName].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const selected = subscriptions.find(row=>row.companyId === selectedId);
  const stats = [['Company Records',subscriptions.length],['Current',counts?.current],['Expiring Soon',counts?.expiringSoon],['Expired',counts?.expired],['Expiry Not Set',counts?.notSet]];
  return <div className="subscriptions-page">
    <h1>Billing &amp; Subscriptions</h1>
    <p>Monitor real company packages and subscription expiry dates.</p>
    <p>Read-only. Expiry is not a payment status. Renewals, plan changes, invoice payments and payment retries are unavailable.</p>
    {loadError && <p role="alert" style={{color:'#b91c1c'}}>{loadError}</p>}
    {!unavailable && <p>Last checked: {dateLabel(asOf)} (Sri Lanka time). Expiring soon means within 7 days.</p>}
    <div className="stats-grid">{stats.map(([label,value])=><div className="stat-card" key={label}><h3>{label}</h3><h2>{unavailable?'—':value}</h2></div>)}</div>
    <section className="content-card">
      <div className="request-toolbar" style={{flexWrap:'wrap',gap:12}}>
        <div className="search-box"><Search size={18}/><input aria-label="Search subscriptions" placeholder="Search company, email or package..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
        <select aria-label="Filter subscription package" value={plan} onChange={e=>setPlan(e.target.value)}><option value="All">All Packages</option>{packages.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
        <select aria-label="Filter expiry status" value={status} onChange={e=>setStatus(e.target.value)}><option value="All">All Statuses</option>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
        <button type="button" className="cancel-btn" disabled={loading} onClick={onRefresh}><RefreshCw size={15}/> Refresh</button>
      </div>
      <div className="table-wrapper" style={{overflowX:'auto'}}><table className="request-table">
        <thead><tr><th>Company ID</th><th>Company</th><th>Package</th><th>Expiry (Sri Lanka time)</th><th>Expiry Status</th><th>Company Status</th><th>Actions</th></tr></thead>
        <tbody>{!unavailable && filtered.map(row=><tr key={row.companyId}>
          <td>{row.id}</td><td>{row.companyName || '—'}<div>{row.email || '—'}</div></td><td>{row.packageName || 'Not assigned'}</td><td>{dateLabel(row.expiryDate)}</td><td><span className={`status-badge ${badgeClasses[row.expiryStatus]}`}>{labels[row.expiryStatus]}</span></td><td>{companyStatus(row.companyActive)}</td><td><button type="button" className="cancel-btn" onClick={()=>setSelectedId(row.companyId)}><Eye size={15}/> View</button></td>
        </tr>)}{(unavailable || !filtered.length) && <tr><td colSpan={7}>{loading?'Loading subscriptions...':unavailable?'Subscription data unavailable. Refresh to retry.':'No matching company records.'}</td></tr>}</tbody>
      </table></div>
      {!unavailable && <p>Showing {filtered.length} of {subscriptions.length} company records.</p>}
      {!unavailable && selected && <div className="rejection-form"><h3>Subscription Information</h3>
        {[['Company ID',selected.id],['Company',selected.companyName],['Email',selected.email],['Package ID',selected.packageId],['Package',selected.packageName || 'Not assigned'],['Expiry (Sri Lanka time)',dateLabel(selected.expiryDate)],['Expiry status',labels[selected.expiryStatus]],['Company status',companyStatus(selected.companyActive)],['Payment status','Unavailable']].map(([label,value])=><p key={label}><strong>{label}:</strong> {value ?? '—'}</p>)}
        <button type="button" className="cancel-btn" onClick={()=>setSelectedId(null)}>Close Details</button>
      </div>}
    </section>
  </div>;
}
