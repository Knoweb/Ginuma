import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { apiUrl } from '../utils/api';
import ginumWhiteLogo from '../assets/branding/ginum-logo-white.svg';
import ginumWhiteMark from '../assets/branding/ginum-mark-white.svg';

import {
  LayoutDashboard,
  ClipboardList,
  ClipboardCheck,
  Building2,
  Users,
  Package,
  CreditCard,
  Activity,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  KeyRound,
  LogOut,
  ShieldPlus,
} from "../ui/icons/lucide-react.js";

import './index.css';
import './App.css';
import './Sidebar.css';
import './Dashboard.css';
import './CompactPages.css';
import './RequestGrid.css';
import './MobileSidebar.css';
import './SidebarAccount.css';
import './ChangePassword.css';
import './BrandIdentity.css';
import ChangePassword from './components/ChangePassword';
import ManageAdministrators, { getAdministratorAccess } from './pages/ManageAdministrators';
import ActivityChart from './components/ActivityChart';
import DemoRequests from './pages/DemoRequests';
import CompanyRequests from './pages/CompanyRequests';
import Companies from './pages/Companies';
import UsersPage from './pages/Users';
import ItemsPage from './pages/Items';
import SubscriptionsPage from './pages/Subscriptions';
import SystemActivitiesPage from './pages/SystemActivities';
import NotificationsPage, { buildNotifications } from './pages/Notifications';
import UiDialog from "../ui/components/Modal/Dialog.jsx";


// Validate complete paginated lists before using them for dashboard totals.
function validateListPage(result, page, priorPages, priorTotal) {
  if (!result || !Array.isArray(result.items) || result.page !== page || result.size !== 100 ||
      !Number.isSafeInteger(result.totalElements) || result.totalElements < 0 ||
      !Number.isSafeInteger(result.totalPages) || result.totalPages !== Math.ceil(result.totalElements / 100) ||
      result.totalPages > 100 || (page > 0 && (result.totalPages !== priorPages || result.totalElements !== priorTotal)) ||
      result.items.length !== Math.min(100, Math.max(0, result.totalElements - page * 100))) {
    throw new Error('List changed or local preview limit exceeded. Refresh to retry.');
  }
}

// Use the existing API base and the current session's explicit Bearer token.
async function demoApi(path = '', options = {}) {
  const token = sessionStorage.getItem('auth_token') || sessionStorage.getItem('token');
  if (!token) throw new Error('Session expired. Sign out and sign in again.');
  const response = await fetch(`${apiUrl}/api/system-admin/demo-requests${path}`, {
    ...options, credentials: 'omit',
    headers: { Authorization: `Bearer ${token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(response.status === 401 || response.status === 403
      ? 'Access denied. Sign out and sign in as Super Admin.'
      : data?.message || `Demo request API failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  if (!data) throw new Error('Unexpected API response. Refresh before retrying.');
  return data;
}

function mapDemoRequest(row) {
  const statuses = { PENDING: 'Pending', APPROVED: 'Approved', REJECTED: 'Rejected' };
  if (!Number.isSafeInteger(row.id) || !Number.isSafeInteger(row.version) || !statuses[row.status]) {
    throw new Error('Unexpected demo request data.');
  }
  return {
    id: `DR-${String(row.id).padStart(3, '0')}`,
    databaseId: row.id, version: row.version, company: row.companyName,
    name: row.contactName, email: row.email, date: row.requestedDate,
    status: statuses[row.status], rejectionReason: row.rejectionReason || '',
    reviewedAt: row.reviewedAt, reviewedBy: row.reviewedBy,
  };
}

async function companyRequestApi(path = '', options = {}) {
  const token = sessionStorage.getItem('auth_token') || sessionStorage.getItem('token');
  if (!token) throw new Error('Session expired. Sign out and sign in again.');
  const response = await fetch(`${apiUrl}/api/system-admin/company-requests${path}`, {
    ...options, credentials: 'omit',
    headers: { Authorization: `Bearer ${token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(response.status === 401 || response.status === 403
      ? 'Access denied. Sign out and sign in as Super Admin.'
      : data?.message || `Company request API failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  if (!data) throw new Error('Unexpected API response. Refresh before retrying.');
  return data;
}

function mapCompanyRequest(row) {
  const statuses = { PENDING: 'Pending', APPROVED: 'Approved', REJECTED: 'Rejected' };
  if (!Number.isSafeInteger(row.id) || !Number.isSafeInteger(row.version) || !statuses[row.status]) {
    throw new Error('Unexpected company request data.');
  }
  return {
    id: `CR-${String(row.id).padStart(3, '0')}`,
    databaseId: row.id, version: row.version, company: row.companyName,
    industry: row.companyCategory || "Not specified", email: row.email,
    date: row.requestedAt ? new Date(row.requestedAt).toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }) : "—",
    companyId: row.companyId, requestedAt: row.requestedAt, emailVerified: row.emailVerified, companyActive: row.companyActive,
    status: statuses[row.status], rejectionReason: row.rejectionReason || '',
    reviewedAt: row.reviewedAt, reviewedBy: row.reviewedBy,
  };
}

async function managementApi(path = '', options = {}) {
  const token = sessionStorage.getItem('auth_token') || sessionStorage.getItem('token');
  if (!token) throw new Error('Session expired. Sign out and sign in again.');
  const response = await fetch(`${apiUrl}/api/system-admin/companies${path}`, {
    ...options, credentials: 'omit',
    headers: { Authorization: `Bearer ${token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(response.status === 401 || response.status === 403
      ? 'Access denied. Sign out and sign in as Super Admin.'
      : data?.message || `Company management API failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  if (!data) throw new Error('Unexpected API response. Refresh before retrying.');
  return data;
}

function mapManagedCompany(row) {
  if (!Number.isSafeInteger(row.companyId) || typeof row.active !== 'boolean' || typeof row.emailVerified !== 'boolean' || typeof row.eligibleByCompanyControls !== 'boolean' || !['PENDING','APPROVED','REJECTED','LEGACY'].includes(row.registrationStatus)) throw new Error('Unexpected company record.');
  return { id: `COM-${String(row.companyId).padStart(3, '0')}`, databaseId: row.companyId, company: row.companyName, industry: row.companyCategory || 'Not specified', email: row.email, date: row.dateJoined, active: row.active, status: row.active ? 'Active' : 'Suspended', emailVerified: row.emailVerified, packageName: row.packageName, registrationStatus: row.registrationStatus, eligible: row.eligibleByCompanyControls };
}

async function userManagementApi(path = '', options = {}) {
  const token = sessionStorage.getItem('auth_token') || sessionStorage.getItem('token');
  if (!token) throw new Error('Session expired. Sign out and sign in again.');
  const response = await fetch(`${apiUrl}/api/system-admin/users${path}`, {
    ...options, credentials: 'omit',
    headers: { Authorization: `Bearer ${token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(response.status === 401 || response.status === 403
      ? 'Access denied. Sign out and sign in as Super Admin.'
      : data?.message || `User management API failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  if (!data) throw new Error('Unexpected API response. Refresh before retrying.');
  return data;
}

function mapManagedUser(row) {
  if (!Number.isSafeInteger(row.userId) || typeof row.email !== 'string' || typeof row.active !== 'boolean' || typeof row.eligibleByAdminControls !== 'boolean' || !['PENDING','APPROVED','REJECTED','LEGACY','NO_COMPANY'].includes(row.registrationStatus)) throw new Error('Unexpected user record.');
  return { id: `USR-${String(row.userId).padStart(3,'0')}`, databaseId: row.userId, email: row.email, role: row.role || 'Not specified', companyId: row.companyId, company: row.companyName || 'No company', active: row.active, status: row.active ? 'Active' : 'Suspended', companyActive: row.companyActive, registrationStatus: row.registrationStatus, eligible: row.eligibleByAdminControls };
}

async function itemManagementApi(path = '', options = {}) {
  const token = sessionStorage.getItem('auth_token') || sessionStorage.getItem('token');
  if (!token) throw new Error('Session expired. Sign out and sign in again.');
  const response = await fetch(`${apiUrl}/api/system-admin/items${path}`, {
    ...options, credentials: 'omit',
    headers: { Authorization: `Bearer ${token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(response.status === 401 || response.status === 403
      ? 'Access denied. Sign out and sign in as Super Admin.'
      : data?.message || `Item management API failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  if (!data) throw new Error('Unexpected API response. Refresh before retrying.');
  return data;
}

function mapManagedItem(row) {
  if (!Number.isSafeInteger(row.itemId) || row.itemId < 1 || typeof row.active !== 'boolean') throw new Error('Unexpected item record.');
  return { id: `ITM-${String(row.itemId).padStart(3,'0')}`, databaseId: row.itemId, itemCode: row.itemCode, name: row.name || 'Unnamed item', category: row.category, itemType: row.itemType, companyId: row.companyId, company: row.companyName || 'No company', currentStock: row.currentStock, unit: row.unit, active: row.active, status: row.active ? 'Active' : 'Inactive' };
}

function SidebarAccount({ collapsed = false, onChangePassword, canManageAdmins, manageAdminsActive, onManageAdmins }) {
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogout = async () => {
    if (isSigningOut) return;

    setIsSigningOut(true);

    try {
      await api.post('/api/auth/logout');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      localStorage.clear();
      sessionStorage.clear();
      navigate('/login', { replace: true });
    }
  };

  return (
    <footer
      className="ginum-sidebar-account"
      aria-label="Administrator account"
    >
      {!collapsed && (
        <div className="ginum-account-role">
          <span>Administrator account</span>
          <strong>System Administrator</strong>
        </div>
      )}

      {canManageAdmins && (
        <button
          type="button"
          className={`ginum-account-action${manageAdminsActive ? ' ginum-manage-admin-active' : ''}`}
          aria-label="Manage Administrators"
          aria-current={manageAdminsActive ? 'page' : undefined}
          title="Manage Administrators"
          onClick={onManageAdmins}
        >
          <ShieldPlus size={18} aria-hidden="true" />
          {!collapsed && <span>Manage Administrators</span>}
        </button>
      )}

      <button
        type="button"
        className="ginum-account-action"
        aria-label="Change password"
        title="Change password"
        onClick={onChangePassword}
      >
        <KeyRound size={18} aria-hidden="true" />
        {!collapsed && <span>Change password</span>}
      </button>

      <button
        type="button"
        className="ginum-account-action"
        aria-label="Sign out"
        title="Sign out"
        onClick={handleLogout}
        disabled={isSigningOut}
      >
        <LogOut size={18} aria-hidden="true" />
        {!collapsed && (
          <span>
            {isSigningOut ? 'Signing out...' : 'Sign out'}
          </span>
        )}
      </button>

      {!collapsed && (
        <small className="ginum-account-note">
          System Admin Portal · Live records
        </small>
      )}
    </footer>
  );
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard');
  const [canManageAdmins, setCanManageAdmins] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    getAdministratorAccess(controller.signal)
      .then(allowed => { if (!controller.signal.aborted) setCanManageAdmins(allowed); })
      .catch(() => { if (!controller.signal.aborted) setCanManageAdmins(false); });
    return () => controller.abort();
  }, []);
  // Mobile drawer is independent of the adjustable desktop sidebar.
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileDrawerRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 900px)');
    const closeOnDesktop = () => {
      if (!media.matches) setMobileMenuOpen(false);
    };
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, []);

  useEffect(() => {
    const drawer = mobileDrawerRef.current;
    if (!drawer) return;
    if (mobileMenuOpen && window.matchMedia('(max-width: 900px)').matches) {
      if (!drawer.open) drawer.showModal();
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = originalOverflow; };
    }
    if (drawer.open) {
      drawer.close();
      if (window.matchMedia('(max-width: 900px)').matches) {
        mobileMenuButtonRef.current?.focus();
      }
    }
  }, [mobileMenuOpen]);

  function handleMobileNavigation(name) {
    setActivePage(name);
    setMobileMenuOpen(false);
  }

  function handleDrawerBackdrop(event) {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX >= rect.right ||
        event.clientY < rect.top || event.clientY >= rect.bottom) {
      setMobileMenuOpen(false);
    }
  }
  // Adjustable sidebar: presentation only, independent of business data.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(250);
  const resizeSidebar = (width) => setSidebarWidth(Math.max(200, Math.min(360, width)));

  function handleResizeMove(event) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const left = event.currentTarget.closest('aside').getBoundingClientRect().left;
    resizeSidebar(Math.round(event.clientX - left));
  }

  function handleResizeKey(event) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') resizeSidebar(200);
    else if (event.key === 'End') resizeSidebar(360);
    else resizeSidebar(sidebarWidth + (event.key === 'ArrowRight' ? 10 : -10));
  }
  const [readNotificationIds, setReadNotificationIds] = useState([]);
  // Real demo requests.
  const [requests, setRequests] = useState([]);
  const [demoLoading, setDemoLoading] = useState(true);
  const [demoError, setDemoError] = useState('');
  const [demoRefresh, setDemoRefresh] = useState(0);
  const [demoSaving, setDemoSaving] = useState(false);
  const demoInFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setDemoLoading(true);
      setDemoError('');
      try {
        const records = new Map();
        let page = 0;
        let totalPages, expectedCount;
        do {
          const result = await demoApi(`?page=${page}&size=100`, { signal: controller.signal });
          validateListPage(result, page, totalPages, expectedCount);
          totalPages = result.totalPages;
          expectedCount = result.totalElements;
          for (const row of result.items) {
            if (records.has(row.id)) throw new Error('Duplicate demo request. Refresh to retry.');
            records.set(row.id, mapDemoRequest(row));
          }
          page += 1;
        } while (page < totalPages);
        if (records.size !== expectedCount) throw new Error('Demo request list changed. Refresh to retry.');
        if (!controller.signal.aborted) setRequests([...records.values()]);
      } catch (error) {
        if (!controller.signal.aborted) {
          setRequests([]);
          setDemoError(error.message || 'Unable to load demo requests.');
        }
      } finally {
        if (!controller.signal.aborted) setDemoLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [demoRefresh]);

  function refreshDemoRequests() {
    if (demoInFlight.current) return;
    setDemoLoading(true);
    setDemoError('');
    setDemoRefresh(value => value + 1);
  }

  // Latest saved review per demo request, not a complete audit history.
  const demoActivities = requests.filter(r => r.reviewedAt).map(r => ({
    ...r, activityId: `demo:${r.id}:${r.version}`, type: 'Demo request',
    status: r.status === 'Pending' ? 'Reopened' : r.status,
    subject: r.status === 'Pending' ? 'Returned to Pending' : undefined,
  }));

  const reviewDemoRequest = async (id, nextStatus, reason = '', version) => {
    if (demoInFlight.current || demoLoading || demoError) throw new Error('Please refresh the requests and try again.');
    const request = requests.find(r => r.id === id);
    if (!request || request.version !== version) throw new Error('Request changed. Cancel and refresh before reviewing.');
    const reopen = nextStatus === 'Pending';
    if (reopen ? !['Approved', 'Rejected'].includes(request.status)
      : request.status !== 'Pending' || !['Approved', 'Rejected'].includes(nextStatus)) {
      throw new Error('This action is no longer available.');
    }
    if (nextStatus === 'Rejected' && !reason.trim()) throw new Error('Please enter a reason for rejection.');
    demoInFlight.current = true;
    setDemoSaving(true);
    try {
      const row = await demoApi(`/${request.databaseId}/review`, {
        method: 'PATCH', body: JSON.stringify({ status: nextStatus.toUpperCase(), version,
          rejectionReason: nextStatus === 'Rejected' ? reason.trim() : null }),
      });
      const updated = mapDemoRequest(row);
      if (updated.databaseId !== request.databaseId || updated.status !== nextStatus) {
        throw new Error('Unexpected review response. Refresh before retrying.');
      }
      setRequests(previous => previous.map(r => r.id === id ? updated : r));
    } catch (error) {
      // A failed response may leave the result uncertain; reload before another review.
      setDemoError('Review not confirmed. Refresh requests before trying again.');
      throw error;
    } finally {
      demoInFlight.current = false;
      setDemoSaving(false);
    }
  };

  // Real company registration reviews, independent of company activation.
  const [companyRequests, setCompanyRequests] = useState([]);
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [companyReviewLoading, setCompanyLoading] = useState(true);
  const [companyReviewError, setCompanyError] = useState('');
  const [companyReviewRefresh, setCompanyRefresh] = useState(0);
  const [companyReviewSaving, setCompanySaving] = useState(false);
  const companyReviewInFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setCompanyLoading(true);
      setCompanyError('');
      setApprovalRequired(false);
      try {
        const records = new Map();
        let page = 0;
        let totalPages;
        let enabled;
        let expectedCount;
        do {
          const result = await companyRequestApi(`?page=${page}&size=100`, { signal: controller.signal });
          validateListPage(result, page, totalPages, expectedCount);
          if (typeof result.approvalRequired !== 'boolean' || (page > 0 && enabled !== result.approvalRequired)) {
            throw new Error('Company approval setting changed. Refresh and try again.');
          }
          if (!Number.isSafeInteger(result.totalElements) || result.totalElements < 0 || (page > 0 && expectedCount !== result.totalElements)) {
            throw new Error('Company request list changed. Refresh and try again.');
          }
          expectedCount = result.totalElements;
          enabled = result.approvalRequired;
          totalPages = result.totalPages;
          for (const row of result.items) {
            if (records.has(row.id)) throw new Error('Duplicate company request. Refresh to retry.');
            records.set(row.id, mapCompanyRequest(row));
          }
          page += 1;
        } while (page < totalPages);
        if (records.size !== expectedCount) throw new Error('Company request list changed. Refresh and try again.');
        if (!controller.signal.aborted) { setCompanyRequests([...records.values()]); setApprovalRequired(enabled); }
      } catch (error) {
        if (!controller.signal.aborted) {
          setCompanyRequests([]);
          setCompanyError(error.message || 'Unable to load company requests.');
        }
      } finally {
        if (!controller.signal.aborted) setCompanyLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [companyReviewRefresh]);

  function refreshCompanyRequests() {
    if (companyReviewInFlight.current) return;
    setCompanyLoading(true);
    setCompanyError('');
    setCompanyRefresh(value => value + 1);
  }

  // Latest saved review per company request, not a complete audit history.
  const companyReviewActivities = companyRequests.filter(r => r.reviewedAt).map(r => ({
    ...r, activityId: `companyReview:${r.id}:${r.version}`, type: 'Company request',
    status: r.status === 'Pending' ? 'Reopened' : r.status,
    subject: r.status === 'Pending' ? 'Returned to Pending' : undefined,
  }));

  const reviewCompanyRequest = async (id, nextStatus, reason = '', version) => {
    if (userInFlight.current || managementInFlight.current || !approvalRequired || companyReviewInFlight.current || companyReviewLoading || companyReviewError) throw new Error('Please refresh the company requests and try again.');
    const request = companyRequests.find(r => r.id === id);
    if (!request || request.version !== version) throw new Error('Request changed. Cancel and refresh before reviewing.');
    const reopen = nextStatus === 'Pending';
    if (reopen ? !['Approved', 'Rejected'].includes(request.status)
      : request.status !== 'Pending' || !['Approved', 'Rejected'].includes(nextStatus)) {
      throw new Error('This action is no longer available.');
    }
    if (nextStatus === 'Rejected' && !reason.trim()) throw new Error('Please enter a reason for rejection.');
    companyReviewInFlight.current = true;
    setCompanySaving(true);
    try {
      const row = await companyRequestApi(`/${request.databaseId}/review`, {
        method: 'PATCH', body: JSON.stringify({ status: nextStatus.toUpperCase(), version,
          rejectionReason: nextStatus === 'Rejected' ? reason.trim() : null }),
      });
      const updated = mapCompanyRequest(row);
      if (updated.databaseId !== request.databaseId || updated.status !== nextStatus) {
        throw new Error('Unexpected review response. Refresh before retrying.');
      }
      setCompanyRequests(previous => previous.map(r => r.id === id ? updated : r));
      refreshManagedCompanies();
    } catch (error) {
      // A failed response may leave the result uncertain; reload before another review.
      setCompanyRequests([]);
      setCompanyError('Review not confirmed. Refresh company requests before trying again.');
      refreshManagedCompanies();
      throw error;
    } finally {
      companyReviewInFlight.current = false;
      setCompanySaving(false);
      refreshManagedUsers();
    }
  };

  const [liveCompanies, setLiveCompanies] = useState([]);
  const [managementEnabled, setManagementEnabled] = useState(false);
  const [managementLoading, setManagementLoading] = useState(true);
  const [managementError, setManagementError] = useState('');
  const [managementRefresh, setManagementRefresh] = useState(0);
  const [managementSaving, setManagementSaving] = useState(false);
  const managementInFlight = useRef(false);
  const [companyActivities, setCompanyActivities] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setManagementLoading(true);
      setManagementError('');
      setManagementEnabled(false);
      try {
        const records = new Map();
        let page = 0, totalPages, total, enabled, approval;
        do {
          const result = await managementApi(`?page=${page}&size=100`, { signal: controller.signal });
          validateListPage(result, page, totalPages, total);
          if (!Array.isArray(result.items) || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0 || result.totalPages > 100 || !Number.isSafeInteger(result.totalElements) || result.totalElements < 0 || typeof result.managementEnabled !== 'boolean' || typeof result.approvalRequired !== 'boolean' || result.page !== page) throw new Error('Unexpected company list or local preview limit exceeded.');
          if (page && (total !== result.totalElements || totalPages !== result.totalPages || enabled !== result.managementEnabled || approval !== result.approvalRequired)) throw new Error('Company list changed. Refresh and try again.');
          total = result.totalElements; totalPages = result.totalPages; enabled = result.managementEnabled; approval = result.approvalRequired;
          for (const row of result.items) {
            if (records.has(row.companyId)) throw new Error('Duplicate record. Refresh to retry.');
            records.set(row.companyId, mapManagedCompany(row));
          }
          page += 1;
        } while (page < totalPages);
        if (records.size !== total) throw new Error('Company list changed. Refresh and try again.');
        if (!controller.signal.aborted) { setLiveCompanies([...records.values()]); setManagementEnabled(enabled); }
      } catch (error) {
        if (!controller.signal.aborted) { setLiveCompanies([]); setManagementError(error.message || 'Unable to load companies.'); }
      } finally {
        if (!controller.signal.aborted) setManagementLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [managementRefresh]);

  function refreshManagedCompanies() {
    if (managementInFlight.current) return;
    setManagementLoading(true);
    setManagementError('');
    setManagementRefresh(value => value + 1);
  }

  async function updateManagedCompany(company, active) {
    if (!managementEnabled || managementLoading || managementError || userInFlight.current || managementInFlight.current || companyReviewInFlight.current) throw new Error('Refresh companies before changing status.');
    const current = liveCompanies.find(c => c.databaseId === company.databaseId);
    if (!current || current.active !== company.active || active === current.active) throw new Error('Company status changed. Refresh before retrying.');
    managementInFlight.current = true;
    setManagementSaving(true);
    try {
      const row = await managementApi(`/${current.databaseId}/status`, { method: 'PATCH', body: JSON.stringify({expectedActive: current.active, active}) });
      const updated = mapManagedCompany(row);
      if (updated.databaseId !== current.databaseId || updated.active !== active) throw new Error('Unexpected status response.');
      setLiveCompanies(previous => previous.map(c => c.databaseId === updated.databaseId ? updated : c));
      setCompanyActivities(previous => [{activityId: crypto.randomUUID(), id: updated.id, company: updated.company, type: 'Company', status: active ? 'Activated' : 'Suspended', subject: 'Company status change (this session)', reviewedAt: new Date().toISOString()}, ...previous].slice(0, 20));
      refreshCompanyRequests();
    } catch (error) {
      setLiveCompanies([]);
      setManagementError('Status update not confirmed. Refresh companies before trying again.');
      refreshCompanyRequests();
      throw error;
    } finally {
      managementInFlight.current = false;
      setManagementSaving(false);
      refreshManagedUsers();
      refreshSubscriptions();
    }
  }

  // Live ordinary user accounts; company and Super Admin accounts are separate.
  const [users, setUsers] = useState([]);
  const [userEnabled, setUserEnabled] = useState(false);
  const [userLoading, setUserLoading] = useState(true);
  const [userError, setUserError] = useState('');
  const [userRefresh, setUserRefresh] = useState(0);
  const [userSaving, setUserSaving] = useState(false);
  const userInFlight = useRef(false);
  const [userActivities, setUserActivities] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setUserLoading(true);
      setUserError('');
      setUserEnabled(false);
      try {
        const records = new Map();
        let page = 0, totalPages, total, enabled;
        do {
          const result = await userManagementApi(`?page=${page}&size=100`, { signal: controller.signal });
          validateListPage(result, page, totalPages, total);
          if (!Array.isArray(result.items) || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0 || result.totalPages > 100 || !Number.isSafeInteger(result.totalElements) || result.totalElements < 0 || typeof result.managementEnabled !== 'boolean' || result.page !== page) throw new Error('Unexpected user list or local preview limit exceeded.');
          if (page && (total !== result.totalElements || totalPages !== result.totalPages || enabled !== result.managementEnabled)) throw new Error('User list changed. Refresh and try again.');
          total = result.totalElements; totalPages = result.totalPages; enabled = result.managementEnabled;
          for (const row of result.items) {
            if (records.has(row.userId)) throw new Error('Duplicate record. Refresh to retry.');
            records.set(row.userId, mapManagedUser(row));
          }
          page += 1;
        } while (page < totalPages);
        if (records.size !== total) throw new Error('User list changed. Refresh and try again.');
        if (!controller.signal.aborted) { setUsers([...records.values()]); setUserEnabled(enabled); }
      } catch (error) {
        if (!controller.signal.aborted) { setUsers([]); setUserError(error.message || 'Unable to load users.'); }
      } finally {
        if (!controller.signal.aborted) setUserLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [userRefresh]);

  function refreshManagedUsers() {
    if (userInFlight.current) return;
    setUserLoading(true);
    setUserError('');
    setUserRefresh(value => value + 1);
  }

  async function updateUser(user, active) {
    if (!userEnabled || userLoading || userError || userInFlight.current || managementInFlight.current || companyReviewInFlight.current) throw new Error('Refresh users before changing status.');
    const current = users.find(u => u.databaseId === user.databaseId);
    if (!current || current.active !== user.active || active === current.active) throw new Error('User status changed. Refresh before retrying.');
    userInFlight.current = true;
    setUserSaving(true);
    try {
      const row = await userManagementApi(`/${current.databaseId}/status`, { method: 'PATCH', body: JSON.stringify({expectedActive: current.active, active}) });
      const updated = mapManagedUser(row);
      if (updated.databaseId !== current.databaseId || updated.active !== active) throw new Error('Unexpected user status response.');
      setUsers(previous => previous.map(u => u.databaseId === updated.databaseId ? updated : u));
      setUserActivities(previous => [{activityId: crypto.randomUUID(), id: updated.id, company: updated.company, subject: `${updated.email} (this session)`, type: 'User', status: active ? 'Activated' : 'Suspended', reviewedAt: new Date().toISOString()}, ...previous].slice(0, 20));
    } catch (error) {
      setUsers([]);
      setUserError('Status update not confirmed. Refresh users before trying again.');
      throw error;
    } finally {
      userInFlight.current = false;
      setUserSaving(false);
    }
  }

  const [items, setItems] = useState([]);
  const [itemEnabled, setItemEnabled] = useState(false);
  const [itemLoading, setItemLoading] = useState(true);
  const [itemError, setItemError] = useState('');
  const [itemRefresh, setItemRefresh] = useState(0);
  const [itemSaving, setItemSaving] = useState(false);
  const itemInFlight = useRef(false);
  const [itemActivities, setItemActivities] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setItemLoading(true);
      setItemError('');
      setItemEnabled(false);
      try {
        const records = new Map();
        let page = 0, totalPages, total, enabled;
        do {
          const result = await itemManagementApi(`?page=${page}&size=100`, { signal: controller.signal });
          validateListPage(result, page, totalPages, total);
          if (!Array.isArray(result.items) || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0 || result.totalPages > 100 || !Number.isSafeInteger(result.totalElements) || result.totalElements < 0 || typeof result.managementEnabled !== 'boolean' || result.page !== page) throw new Error('Unexpected item list or local preview limit exceeded.');
          if (page && (total !== result.totalElements || totalPages !== result.totalPages || enabled !== result.managementEnabled)) throw new Error('Item list changed. Refresh and try again.');
          total = result.totalElements; totalPages = result.totalPages; enabled = result.managementEnabled;
          for (const row of result.items) {
            if (records.has(row.itemId)) throw new Error('Duplicate record. Refresh to retry.');
            records.set(row.itemId, mapManagedItem(row));
          }
          page += 1;
        } while (page < totalPages);
        if (records.size !== total) throw new Error('Item list changed. Refresh and try again.');
        if (!controller.signal.aborted) { setItems([...records.values()]); setItemEnabled(enabled); }
      } catch (error) {
        if (!controller.signal.aborted) { setItems([]); setItemError(error.message || 'Unable to load items.'); }
      } finally {
        if (!controller.signal.aborted) setItemLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [itemRefresh]);

  function refreshManagedItems() {
    if (itemInFlight.current) return;
    setItemLoading(true);
    setItemError('');
    setItemRefresh(value => value + 1);
  }

  async function updateItem(item, active) {
    if (!itemEnabled || itemLoading || itemError || itemInFlight.current) throw new Error('Refresh items before changing status.');
    const current = items.find(record => record.databaseId === item.databaseId);
    if (!current || current.active !== item.active || current.active === active) throw new Error('Item status changed. Refresh before retrying.');
    itemInFlight.current = true;
    setItemSaving(true);
    try {
      const row = await itemManagementApi(`/${current.databaseId}/status`, {method: 'PATCH', body: JSON.stringify({expectedActive: current.active, active})});
      const updated = mapManagedItem(row);
      if (updated.databaseId !== current.databaseId || updated.active !== active) throw new Error('Unexpected item status response.');
      setItems(previous => previous.map(record => record.databaseId === updated.databaseId ? updated : record));
      setItemActivities(previous => [{activityId: crypto.randomUUID(), id: updated.id, company: updated.company, subject: `${updated.name} (this session)`, type: 'Item', status: active ? 'Activated' : 'Deactivated', reviewedAt: new Date().toISOString()}, ...previous].slice(0,20));
    } catch (error) {
      setItems([]);
      setItemError('Status update not confirmed. Refresh items before trying again.');
      throw error;
    } finally {
      itemInFlight.current = false;
      setItemSaving(false);
    }
  }

  // Read-only subscription monitoring. Never infer payment status from expiry.
  const [subscriptionData, setSubscriptionData] = useState(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [subscriptionError, setSubscriptionError] = useState('');
  const [subscriptionRefresh, setSubscriptionRefresh] = useState(0);
  const subscriptions = subscriptionData?.items ?? [];
  const refreshSubscriptions = () => {
    setSubscriptionLoading(true);
    setSubscriptionError('');
    setSubscriptionRefresh(value => value + 1);
  };
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setSubscriptionLoading(true);
      setSubscriptionError('');
      try {
        const token = sessionStorage.getItem('auth_token') || sessionStorage.getItem('token');
        if (!token) throw new Error('Session expired. Sign out and sign in again.');
        const records = new Map();
        const keys = ['notSet', 'expired', 'expiringSoon', 'current'];
        const statusKeys = {NOT_SET: 'notSet', EXPIRED: 'expired', EXPIRING_SOON: 'expiringSoon', CURRENT: 'current'};
        let page = 0, totalPages, total, counts, asOf;
        do {
          const response = await fetch(`${apiUrl}/api/system-admin/subscriptions?page=${page}&size=100`, {
            signal: controller.signal, credentials: 'omit', headers: {Authorization: `Bearer ${token}`},
          });
          const result = await response.json().catch(() => null);
          if (!response.ok) throw new Error([401, 403].includes(response.status)
            ? 'Access denied. Sign out and sign in as Super Admin.'
            : result?.message || `Subscriptions API failed (${response.status}).`);
          if (!result || !Array.isArray(result.items) || result.page !== page || result.size !== 100 ||
              !Number.isSafeInteger(result.totalPages) || result.totalPages < 0 || result.totalPages > 100 ||
              !Number.isSafeInteger(result.totalElements) || result.totalElements < 0 ||
              result.totalPages !== Math.ceil(result.totalElements / 100) ||
              !keys.every(k => Number.isSafeInteger(result.counts?.[k]) && result.counts[k] >= 0) ||
              keys.reduce((sum,k) => sum + result.counts[k],0) !== result.totalElements ||
              typeof result.asOf !== 'string' || !Number.isFinite(Date.parse(result.asOf))) {
            throw new Error('Unexpected subscription list or local preview limit exceeded.');
          }
          if (page && (total !== result.totalElements || totalPages !== result.totalPages ||
              keys.some(k => counts[k] !== result.counts[k]))) throw new Error('Subscription data changed during loading. Refresh to retry.');
          total = result.totalElements; totalPages = result.totalPages; counts = result.counts; asOf = result.asOf;
          for (const row of result.items) {
            if (!Number.isSafeInteger(row.companyId) || row.companyId < 1 || records.has(row.companyId) ||
                !Object.hasOwn(statusKeys,row.expiryStatus) ||
                (row.expiryDate !== null && (typeof row.expiryDate !== 'string' || !Number.isFinite(Date.parse(row.expiryDate)))) ||
                (row.expiryStatus === 'NOT_SET') !== (row.expiryDate === null)) throw new Error('Unexpected or duplicate subscription record.');
            records.set(row.companyId, {...row, id: `COM-${String(row.companyId).padStart(3,'0')}`});
          }
          page += 1;
        } while (page < totalPages);
        const actual = {notSet:0, expired:0, expiringSoon:0, current:0};
        for (const row of records.values()) actual[statusKeys[row.expiryStatus]]++;
        if (records.size !== total || keys.some(k => actual[k] !== counts[k])) throw new Error('Subscription list changed. Refresh and try again.');
        if (!controller.signal.aborted) setSubscriptionData({items:[...records.values()], counts, asOf, total});
      } catch (error) {
        if (!controller.signal.aborted) {setSubscriptionData(null); setSubscriptionError(error.message || 'Unable to load subscriptions.');}
      } finally {
        if (!controller.signal.aborted) setSubscriptionLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [subscriptionRefresh]);

  // Refresh expiry monitoring every five minutes while this preview is open.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') setSubscriptionRefresh(value => value + 1);
    }, 300000);
    return () => clearInterval(timer);
  }, []);

  // Pending demo requests
  const pendingRequests = requests.filter(
    (request) => request.status === 'Pending'
  );

  // Pending company requests
  const pendingCompanyRequests = companyRequests.filter(
    (request) => request.status === 'Pending'
  );

  // Total pending requests
  const totalPendingRequests =
    pendingRequests.length + pendingCompanyRequests.length;

  // Use only recorded request dates and latest saved decisions, plus successful
  // actions in this mounted dashboard session. Never infer historical actions.
  const demoSubmissions = requests.filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r.date || '')).map(r => ({
    id: r.id, company: r.company, activityId: `demo-submission:${r.id}`,
    type: 'Demo request', status: 'Received', subject: 'Request submitted (date only)',
    reviewedAt: `${r.date}T00:00:00+05:30`, dateOnly: true, source: 'Saved request date',
  }));
  const companySubmissions = companyRequests.filter(r => r.requestedAt).map(r => ({
    id: r.id, company: r.company, activityId: `company-submission:${r.id}`,
    type: 'Company request', status: 'Received', subject: 'Registration submitted',
    reviewedAt: r.requestedAt, source: 'Saved registration date',
  }));
  const activityDataIncomplete = Boolean(demoLoading || demoError || companyReviewLoading || companyReviewError);
  const allAvailableActivities = [
    ...(demoLoading || demoError ? [] : [...demoSubmissions, ...demoActivities.map(r => ({ ...r, source: 'Latest saved review' }))]),
    ...(companyReviewLoading || companyReviewError ? [] : [...companySubmissions, ...companyReviewActivities.map(r => ({ ...r, source: 'Latest saved review' }))]),
    ...[...companyActivities, ...userActivities, ...itemActivities].map(r => ({ ...r, source: 'Current dashboard session' })),
  ]
    .filter(r => r.reviewedAt && Number.isFinite(Date.parse(r.reviewedAt)))
    .sort((a, b) => new Date(b.reviewedAt) - new Date(a.reviewedAt));
  const recentActivities = allAvailableActivities.slice(0, 20);

  // Current operational alerts, never a complete event history.
  const notificationSources = [
    {name: 'Demo Requests', loading: demoLoading, error: demoError},
    {name: 'Company Requests', loading: companyReviewLoading, error: companyReviewError},
    {name: 'Companies', loading: managementLoading, error: managementError},
    {name: 'Users', loading: userLoading, error: userError},
    {name: 'Manage Items', loading: itemLoading, error: itemError},
    {name: 'Subscriptions', loading: subscriptionLoading, error: subscriptionError},
  ];
  const notificationsIncomplete = notificationSources.some(s => s.loading || s.error);
  const notificationsBusy = notificationSources.some(s => s.loading) || demoSaving || companyReviewSaving || managementSaving || userSaving || itemSaving;
  const notifications = buildNotifications({
    requests: demoLoading || demoError ? [] : requests,
    companyRequests: companyReviewLoading || companyReviewError ? [] : companyRequests,
    companies: managementLoading || managementError ? [] : liveCompanies,
    users: userLoading || userError ? [] : users,
    items: itemLoading || itemError ? [] : items,
    subscriptions: subscriptionLoading || subscriptionError ? [] : subscriptions,
    companyActivities, userActivities, itemActivities,
  });
  const unreadNotifications = notifications.filter(n => !readNotificationIds.includes(n.id)).length;
  const markNotificationRead = (id, read) => setReadNotificationIds(previous =>
    read ? [...new Set([...previous, id])] : previous.filter(value => value !== id)
  );
  const markAllNotificationsRead = () => setReadNotificationIds(previous =>
    [...new Set([...previous, ...notifications.map(n => n.id)])]
  );
  // Forget resolved alerts only when all sources are available. A temporary
  // loading/error state must never erase the read state of an existing alert.
  const currentNotificationKey = JSON.stringify(notifications.map(n => n.id).sort());
  useEffect(() => {
    if (notificationsIncomplete) return;
    const current = new Set(JSON.parse(currentNotificationKey));
    setReadNotificationIds(previous => {
      const next = previous.filter(id => current.has(id));
      return next.length === previous.length ? previous : next;
    });
  }, [currentNotificationKey, notificationsIncomplete]);
  function refreshAllNotifications() {
    if (notificationsBusy || demoInFlight.current || companyReviewInFlight.current || managementInFlight.current || userInFlight.current || itemInFlight.current) return;
    refreshDemoRequests();
    refreshCompanyRequests();
    refreshManagedCompanies();
    refreshManagedUsers();
    refreshManagedItems();
    refreshSubscriptions();
  }

  // Dashboard statistics
  const stats = [
    {
      title: 'Total Companies',
      value: managementLoading || managementError ? "—" : liveCompanies.length,
      icon: Building2,
      color: 'blue',
      description: 'Registered companies from database',
    },
    {
      title: 'Individually Active Users',
      value: userLoading || userError ? '—' : users.filter(user => user.active).length,
      icon: Users,
      color: 'green',
      description: 'Individually active user accounts; parent company restrictions may still apply',
    },
    {
      title: 'Pending Requests',
      value: demoLoading || demoError || companyReviewLoading || companyReviewError ? "—" : totalPendingRequests,
      icon: ClipboardList,
      color: 'orange',
      description: 'Live demo and company registration requests',
    },
    {
      title: 'Total Items',
      value: itemLoading || itemError ? '—' : items.length,
      icon: Package,
      color: 'blue',
      description: 'Registered inventory items from database',
    },
    {
      title: 'Expired / Expiring Soon',
      value: subscriptionLoading || subscriptionError || !subscriptionData ? '—' : subscriptionData.counts.expired + subscriptionData.counts.expiringSoon,
      icon: CreditCard,
      color: 'orange',
      description: 'Company subscription expiry alerts, not payment failures',
    },
    {
      title: 'Recent System Activities',
      value: activityDataIncomplete ? '—' : recentActivities.length,
      icon: Activity,
      color: 'purple',
      description: 'Up to 20 available submissions, latest saved reviews and current-session actions; not a complete history',
    },
  ];

  // Sidebar menu
  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Demo Requests', icon: ClipboardList },
    { name: 'Company Requests', icon: ClipboardCheck },
    { name: 'Companies', icon: Building2 },
    { name: 'Users', icon: Users },
    { name: 'Manage Items', icon: Package },
    { name: 'Subscriptions', icon: CreditCard },
    { name: 'System Activities', icon: Activity },
  ];

  return (
    <div
      className={`admin-layout adjustable-sidebar-layout${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}
      style={{ '--ginum-sidebar-width': `${sidebarCollapsed ? 76 : sidebarWidth}px` }}
    >

      {/* Sidebar */}
      <aside className="sidebar" id="ginum-sidebar">
        <div className="sidebar-controls">
          <button
            type="button"
            className="sidebar-toggle"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
            aria-controls="ginum-navigation"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setSidebarCollapsed((previous) => !previous)}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={21} /> : <PanelLeftClose size={21} />}
          </button>
        </div>
        <div className="brand">
          <img
            className="ginum-admin-brand-logo"
            src={sidebarCollapsed ? ginumWhiteMark : ginumWhiteLogo}
            alt="GINUM"
          />
          {!sidebarCollapsed && <p>System Admin Portal</p>}
        </div>

        <nav className="navigation" id="ginum-navigation" aria-label="Main navigation">
          {menuItems.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${
                activePage === name ? 'active' : ''
              }`}
              type="button"
              title={name}
              aria-label={name}
              aria-current={activePage === name ? 'page' : undefined}
              onClick={() => setActivePage(name)}
            >
              <Icon size={19} aria-hidden="true" />
              {!sidebarCollapsed && <span className="sidebar-nav-label">{name}</span>}
            </button>
          ))}
        </nav>
        <SidebarAccount collapsed={sidebarCollapsed} onChangePassword={() => setActivePage('Change Password')} canManageAdmins={canManageAdmins} manageAdminsActive={activePage === 'Manage Administrators'} onManageAdmins={() => setActivePage('Manage Administrators')} />
        {!sidebarCollapsed && (
          <div
            className="sidebar-resize-handle"
            role="separator"
            tabIndex={0}
            aria-label="Resize sidebar"
            aria-orientation="vertical"
            aria-controls="ginum-sidebar"
            aria-valuemin={200}
            aria-valuemax={360}
            aria-valuenow={sidebarWidth}
            title="Drag to resize sidebar (or use arrow keys)"
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.preventDefault();
              event.currentTarget.focus();
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={handleResizeMove}
            onPointerUp={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
              }
            }}
            onKeyDown={handleResizeKey}
          />
        )}
      </aside>

      {/* Mobile navigation drawer: native dialog manages modal focus and backdrop. */}
      <UiDialog
        ref={mobileDrawerRef}
        id="ginum-mobile-navigation"
        className="ginum-mobile-drawer"
        aria-label="Mobile navigation menu"
        onCancel={(event) => { event.preventDefault(); setMobileMenuOpen(false); }}
        onClose={() => setMobileMenuOpen(false)}
        onClick={handleDrawerBackdrop}
      >
        <div className="ginum-mobile-drawer-inner">
          <div className="ginum-mobile-drawer-heading">
            <div>
              <img className="ginum-admin-brand-logo" src={ginumWhiteLogo} alt="GINUM" />
              <p>System Admin Portal</p>
            </div>
            <button
              type="button"
              className="ginum-mobile-close"
              aria-label="Close navigation menu"
              onClick={() => setMobileMenuOpen(false)}
            >
              <X size={23} aria-hidden="true" />
            </button>
          </div>
          <nav className="ginum-mobile-nav" aria-label="Mobile navigation">
            {menuItems.map(({ name, icon: Icon }) => (
              <button
                key={name}
                type="button"
                className={`ginum-mobile-nav-item${activePage === name ? ' active' : ''}`}
                aria-current={activePage === name ? 'page' : undefined}
                onClick={() => handleMobileNavigation(name)}
              >
                <Icon size={20} aria-hidden="true" />
                <span>{name}</span>
              </button>
            ))}
          </nav>
          <SidebarAccount onChangePassword={() => handleMobileNavigation('Change Password')} canManageAdmins={canManageAdmins} manageAdminsActive={activePage === 'Manage Administrators'} onManageAdmins={() => handleMobileNavigation('Manage Administrators')} />
        </div>
      </UiDialog>

      {/* Main Content */}
      <div className="main-content">

        {/* Header */}
        <header className="topbar">
          <button
            ref={mobileMenuButtonRef}
            type="button"
            className="ginum-mobile-menu-toggle"
            aria-label="Open navigation menu"
            aria-haspopup="dialog"
            aria-controls="ginum-mobile-navigation"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={24} aria-hidden="true" />
          </button>
          <h2>
            {activePage}
            <span
              className="ginum-dashboard-demo-label"
              title={activePage === 'Manage Administrators'
                ? 'Authorized system administrator account provisioning.'
                : activePage === 'Change Password'
                ? 'Changes your authenticated account password.'
                : activePage === 'System Activities'
                ? 'Saved request dates and latest reviews plus session company, user and item actions, read-only.'
                : activePage === 'Demo Requests'
                  ? 'Demo requests are saved in the database.'
                : activePage === 'Company Requests'
                  ? 'Company registration reviews are saved in the database.'
                : activePage === 'Companies'
                  ? 'Company activation status is saved in the database.'
                : activePage === 'Users'
                  ? 'Individual user status is saved in the database.'
                : activePage === 'Manage Items'
                  ? 'Item activation status is saved in the database.'
                : activePage === 'Dashboard' || activePage === 'Notifications'
                  ? 'Live business records and limited operational activity data.'
                : activePage === 'Subscriptions'
                  ? 'Read-only subscription expiry monitoring; payment processing unavailable.'
                  : 'Local prototype — sample data only.'}
            >
              {activePage === 'Manage Administrators' ? 'Restricted access' : activePage === 'Change Password' ? 'Account settings' : activePage === 'Demo Requests' ? (demoLoading || demoError ? 'Data unavailable or loading' : 'Database connected') : activePage === 'Company Requests' ? (companyReviewLoading || companyReviewError ? 'Data unavailable or loading' : 'Database connected') : activePage === 'Companies' ? (managementLoading || managementError ? 'Data unavailable or loading' : 'Database connected') : activePage === 'Users' ? (userLoading || userError ? 'Data unavailable or loading' : 'Database connected') : activePage === 'Manage Items' ? (itemLoading || itemError ? 'Data unavailable or loading' : 'Database connected') : activePage === 'Subscriptions' ? (subscriptionLoading || subscriptionError ? 'Data unavailable or loading' : 'Database connected') : activePage === 'Notifications' ? (notificationsIncomplete ? 'Partial data or loading' : 'Live alerts') : ['Dashboard', 'System Activities'].includes(activePage) ? ((activePage === 'Dashboard' ? notificationsIncomplete : activityDataIncomplete) ? 'Partial data or loading' : 'Live records') : 'Preview'}
            </span>
          </h2>
          <div className="ginum-topbar-actions">
            <div className="admin-profile">
              System Administrator
            </div>
            <button
              type="button"
              className={`ginum-topbar-notifications${activePage === 'Notifications' ? ' is-active' : ''}`}
              title={`Notifications (${unreadNotifications} unread${notificationsIncomplete ? ', data incomplete' : ''})`}
              aria-label={`Notifications (${unreadNotifications} unread${notificationsIncomplete ? ', data incomplete' : ''})`}
              aria-current={activePage === 'Notifications' ? 'page' : undefined}
              onClick={() => setActivePage('Notifications')}
            >
              <span className="ginum-notification-icon" aria-hidden="true">
                <Bell size={23} />
                {unreadNotifications > 0 && (
                  <span className="ginum-notification-count">
                    {unreadNotifications > 99 ? '99+' : unreadNotifications}
                  </span>
                )}
              </span>
            </button>
          </div>
        </header>

        <main
          className={`page-content${activePage === 'Dashboard' ? '' : ' ginum-compact-module'}`}
          data-page={activePage}
        >

          {['Dashboard', 'Notifications', 'System Activities'].includes(activePage) && (
            <p style={{ margin: '0 0 12px', color: '#64748b', fontSize: 13 }}>
              Business records use the database. Activity counts reflect available request records and current-session actions, not every system action.
              {activePage === 'System Activities' && ' Request submissions and latest saved reviews are shown; company, user and item status actions are recorded in this dashboard session only. Subscription expiry is shown in Notifications.'}
              {(demoLoading || demoError || companyReviewLoading || companyReviewError || managementLoading || managementError || userLoading || userError || itemLoading || itemError || subscriptionLoading || subscriptionError) && ' Some live data is loading or unavailable; totals and activity lists may be incomplete.'}
            </p>
          )}
          {activePage === 'Dashboard' ? (
            <>
              <div className="section-heading" style={{ marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <h2>Dashboard Statistics</h2>
                <button type="button" className="cancel-btn" disabled={notificationsBusy} onClick={refreshAllNotifications}>
                  {notificationsBusy ? 'Loading data…' : 'Refresh all data'}
                </button>
              </div>
              <p role="status" style={{ fontSize: 13, margin: '0 0 12px' }}>
                {notificationsBusy ? 'Loading or updating data.' : notificationsIncomplete ? 'Some data sources are unavailable. Refresh to retry.' : 'All six business data sources loaded.'}
                {' '}Counts are based on the latest loaded records, not a live transaction stream.
              </p>
              {notificationSources.some(source => source.error) && (
                <ul role="alert" style={{ margin: '0 0 12px', paddingLeft: 20, color: '#b91c1c', fontSize: 13 }}>
                  {notificationSources.filter(source => source.error).map(source => <li key={source.name}>{source.name}: {source.error}</li>)}
                </ul>
              )}
              {/* Compact dashboard statistics */}
              <section className="ginum-stat-badges" aria-label="Dashboard statistics">
                {stats.map(({ title, value, icon: Icon, color, description }) => (
                  <div
                    className={`ginum-stat-badge ginum-stat-badge--${color}`}
                    key={title}
                    title={description}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span className="ginum-stat-badge-label">{title}</span>
                    <strong className="ginum-stat-badge-value">{value.toLocaleString()}</strong>
                  </div>
                ))}
              </section>

              <div className="ginum-dashboard-request-grid">
                {/* Pending Demo Requests */}
                <section className="content-card">

                  <div className="section-heading">
                    <h2>Pending Demo Requests</h2>

                    <button
                      className="approve-btn"
                      onClick={() => setActivePage('Demo Requests')}
                    >
                      View All Requests
                    </button>
                  </div>

                  {demoLoading ? (
                    <p role="status">Loading demo requests...</p>
                  ) : demoError ? (
                    <p role="alert">Demo requests unavailable. Open Demo Requests to refresh.</p>
                  ) : pendingRequests.length === 0 ? (
                    <p>No pending demo requests.</p>
                  ) : (
                    pendingRequests.map((request) => (
                      <div
                        className="dashboard-request"
                        key={request.id}
                      >
                        <div>
                          <strong>{request.company}</strong>
                          <p>{request.id} - {request.name}</p>
                        </div>

                        <span className="status-badge pending">
                          Pending
                        </span>
                      </div>
                    ))
                  )}

                </section>

                {/* Pending Company Requests */}
                <section className="content-card">

                  <div className="section-heading">
                    <h2>Pending Company Requests</h2>

                    <button
                      className="approve-btn"
                      onClick={() => setActivePage('Company Requests')}
                    >
                      View All Requests
                    </button>
                  </div>

                  {companyReviewLoading ? (<p>Loading company requests...</p>) : companyReviewError ? (<p role="alert">Company requests unavailable. Open Company Requests to refresh.</p>) : pendingCompanyRequests.length === 0 ? (
                    <p>No pending company requests.</p>
                  ) : (
                    pendingCompanyRequests.map((request) => (
                      <div
                        className="dashboard-request"
                        key={request.id}
                      >
                        <div>
                          <strong>{request.company}</strong>

                          <p>
                            {request.id} - {request.industry}
                          </p>
                        </div>

                        <span className="status-badge pending">
                          Pending
                        </span>
                      </div>
                    ))
                  )}

                </section>
              </div>

              {/* Recent System Activities */}
              <section className="content-card">

                <div className="section-heading">
                  <h2>Recent System Activities</h2>
                  <button className="approve-btn" onClick={() => setActivePage('System Activities')}>
                    View All Activities
                  </button>
                </div>

                {recentActivities.length === 0 ? (
                  <p>{activityDataIncomplete ? 'Some request data is unavailable or loading.' : 'No available recent activities.'}</p>
                ) : (
                  recentActivities.map((request) => (
                    <div
                      className="dashboard-request"
                      key={request.activityId || request.id}
                    >
                      <div>
                        <strong>
                          {request.type} {request.status.toLowerCase()}
                        </strong>

                        <p>
                          {request.subject ? `${request.subject} - ` : ''}
                          {request.company} - {request.id}
                        </p>

                        {request.rejectionReason && (
                          <p>
                            Reason: {request.rejectionReason}
                          </p>
                        )}

                        <small>
                          {request.dateOnly ? new Date(request.reviewedAt).toLocaleDateString("en-GB", { timeZone: "Asia/Colombo" }) : new Date(request.reviewedAt).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })} · {request.source}
                        </small>
                      </div>

                      <span
                        className={`status-badge ${request.status === 'Deactivated' ? 'suspended' : ['Renewed', 'Plan changed', 'Reopened'].includes(request.status) ? 'updated' : request.status.toLowerCase()}`}
                      >
                        {request.status}
                      </span>
                    </div>
                  ))
                )}

              </section>

              {/* System Activity Chart */}
              <ActivityChart activities={allAvailableActivities} incomplete={activityDataIncomplete} />
            </>

          ) : activePage === 'Manage Administrators' && canManageAdmins ? (
            <ManageAdministrators />
          ) : activePage === 'Change Password' ? (
            <ChangePassword onCancel={() => setActivePage('Dashboard')} />
          ) : activePage === 'Demo Requests' ? (
            <DemoRequests
              requests={requests}
              onReview={reviewDemoRequest}
              loading={demoLoading}
              loadError={demoError}
              saving={demoSaving}
              onRefresh={refreshDemoRequests}
            />
          ) : activePage === 'Company Requests' ? (
            <CompanyRequests
              requests={companyRequests}
              onReview={reviewCompanyRequest}
              loading={companyReviewLoading}
              loadError={companyReviewError}
              saving={companyReviewSaving || userSaving}
              approvalRequired={approvalRequired}
              onRefresh={refreshCompanyRequests}
            />
          ) : activePage === 'Companies' ? (
            <Companies
              companies={liveCompanies}
              onUpdateCompany={updateManagedCompany}
              loading={managementLoading}
              loadError={managementError}
              saving={managementSaving || companyReviewSaving || userSaving}
              enabled={managementEnabled}
              onRefresh={refreshManagedCompanies}
            />
          ) : activePage === 'Users' ? (
            <UsersPage
              users={users}
              onUpdateUser={updateUser}
              loading={userLoading}
              loadError={userError}
              saving={userSaving || managementSaving || companyReviewSaving}
              enabled={userEnabled}
              onRefresh={refreshManagedUsers}
            />
          ) : activePage === 'Manage Items' ? (
            <ItemsPage
              items={items}
              onUpdateItem={updateItem}
              loading={itemLoading}
              loadError={itemError}
              saving={itemSaving}
              enabled={itemEnabled}
              onRefresh={refreshManagedItems}
            />
          ) : activePage === 'Subscriptions' ? (
            <SubscriptionsPage
              subscriptions={subscriptions}
              counts={subscriptionData?.counts}
              asOf={subscriptionData?.asOf}
              loading={subscriptionLoading}
              loadError={subscriptionError}
              onRefresh={refreshSubscriptions}
            />
          ) : activePage === 'System Activities' ? (
            <SystemActivitiesPage activities={recentActivities} incomplete={activityDataIncomplete} />
          ) : activePage === 'Notifications' ? (
            <NotificationsPage notifications={notifications} readIds={readNotificationIds} onMarkRead={markNotificationRead} onMarkAllRead={markAllNotificationsRead} onNavigate={setActivePage} sources={notificationSources} busy={notificationsBusy} onRefresh={refreshAllNotifications} />
          ) : (
            <section className="content-card">
              <h2>{activePage}</h2>
              <p>This module is under development.</p>
            </section>

          )}

        </main>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <div className="ginum-system-admin">
      <App />
    </div>
  );
}
