import { useState, useRef } from 'react';
import { Search, Eye, Ban, CheckCircle } from "../../ui/icons/lucide-react.js";

export default function Items({items, onUpdateItem, loading, loadError, saving, enabled, onRefresh}) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [company, setCompany] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const unavailable = loading || !!loadError;
  const selected = items.find(i => i.id === selectedId);
  const companies = [...new Map(items.map(i => [String(i.companyId ?? 'none'), i.company])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  const filtered = items.filter(i => (status === 'All' || status === i.status) && (company === 'All' || company === String(i.companyId ?? 'none')) && [i.id,i.itemCode,i.name,i.category,i.company,i.itemType].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const stats = [['Total Items', items.length], ['Active Items', items.filter(i=>i.active).length], ['Inactive Items', items.filter(i=>!i.active).length]];
  async function changeStatus(item) {
    if (busy.current || saving || unavailable || !enabled) return;
    const active = !item.active;
    if (!window.confirm(`${active ? 'Activate' : 'Deactivate'} ${item.name} (${item.company})? This changes only the item status, not stock or prices.`)) return;
    busy.current = true; setError('');
    try { await onUpdateItem(item,active); }
    catch(e) {setError(e.message || 'Status update failed. Refresh before retrying.');}
    finally {busy.current = false;}
  }
  return <div className="items-page">
    <h1>Manage Items</h1>
    <p>View registered company items and manage their activation status.</p>
    <p>Stock is read-only. Editing, deletion and price changes are not available. Inactive status is not a guarantee that all accounting workflows block this item.</p>
    {loadError && <p role="alert" style={{color:'#b91c1c'}}>{loadError}</p>}
    {error && <p role="alert" style={{color:'#b91c1c'}}>{error}</p>}
    {!unavailable && !enabled && <p role="status">Item management is disabled on the server. Status changes are unavailable.</p>}
    <div className="request-stats">{stats.map(([label,count])=><div className="stat-card" key={label}><h3>{label}</h3><h2>{unavailable?'—':count}</h2></div>)}</div>
    <section className="content-card">
      <div className="request-toolbar" style={{flexWrap:'wrap'}}>
        <div className="search-box"><Search size={18}/><input aria-label="Search items" placeholder="Search name, code or company..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
        <select aria-label="Filter item company" value={company} onChange={e=>setCompany(e.target.value)}><option value="All">All Companies</option>{companies.map(([id,name])=><option key={id} value={id}>{name} ({id})</option>)}</select>
        <select aria-label="Filter item status" value={status} onChange={e=>setStatus(e.target.value)}><option value="All">All Statuses</option><option>Active</option><option>Inactive</option></select>
        <button type="button" className="cancel-btn" disabled={loading || saving} onClick={()=>{setError('');onRefresh();}}>Refresh</button>
      </div>
      <div className="table-wrapper" style={{overflowX:'auto'}}><table className="request-table">
        <thead><tr><th>Item ID / Code</th><th>Item Name</th><th>Category</th><th>Company</th><th>Current Stock</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{!unavailable && filtered.map(i=><tr key={i.id}>
          <td>{i.id}<div>{i.itemCode ?? '—'}</div></td><td>{i.name}</td><td>{i.category ?? '—'}</td><td>{i.company}</td><td>{i.currentStock ?? '—'} {i.unit ?? ''}</td><td><span className={`status-badge ${i.active?'active':'suspended'}`}>{i.status}</span></td>
          <td><div className="request-actions"><button type="button" className="cancel-btn" onClick={()=>setSelectedId(i.id)}><Eye size={15}/> View</button><button type="button" className={i.active?'reject-btn':'approve-btn'} disabled={saving || !enabled} onClick={()=>changeStatus(i)}>{i.active?<Ban size={15}/>:<CheckCircle size={15}/>} {i.active?'Deactivate':'Activate'}</button></div></td>
        </tr>)}
        {(unavailable || !filtered.length) && <tr><td colSpan={7}>{loading?'Loading items...':loadError?'Item data unavailable. Refresh to retry.':'No matching items found.'}</td></tr>}</tbody>
      </table></div>
      {!unavailable && selected && <div className="rejection-form"><h3>Item Information</h3>
        {[['Item ID',selected.id],['Item code',selected.itemCode],['Name',selected.name],['Category',selected.category],['Item type',selected.itemType],['Company',selected.company],['Company ID',selected.companyId],['Current stock',selected.currentStock],['Unit',selected.unit],['Status',selected.status]].map(([label,value])=><p key={label}><strong>{label}:</strong> {value ?? '—'}</p>)}
        <button type="button" className="cancel-btn" onClick={()=>setSelectedId(null)}>Close Details</button>
      </div>}
    </section>
  </div>;
}
