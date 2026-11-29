import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { RENTAL_CATEGORIES, REPAIR_SERVICES } from '../../data/mockData';
import { getSignedVerificationDocDetails } from '../../lib/storageHelper';
import AdminEquipmentReviewModal from './AdminEquipmentReviewModal';
import AdminApplicationReviewModal from './AdminApplicationReviewModal';
import EquipmentImage from '../common/EquipmentImage';
import KanbanBoard from '../common/KanbanBoard';
import {
  LayoutDashboard,
  Users,
  Store,
  Wrench,
  ShieldCheck,
  Box,
  Tags,
  Layers,
  AlertTriangle,
  MessageSquare,
  Megaphone,
  Bell,
  CreditCard,
  BarChart3,
  FileText,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  LogOut,
  User,
  Search,
  CheckCircle2,
  XCircle,
  Ban,
  Eye,
  Trash2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Menu,
  X,
  ShieldAlert
} from 'lucide-react';

const PERMISSION_MODULES = [
  { id: 'dashboard_overview', label: 'Dashboard Overview' },
  { id: 'user_management', label: 'User Management' },
  { id: 'seller_applications', label: 'Seller Applications' },
  { id: 'technician_applications', label: 'Technician Applications' },
  { id: 'equipment_management', label: 'Equipment Management' },
  { id: 'rental_management', label: 'Rental Management' },
  { id: 'repair_requests', label: 'Repair Requests' },
  { id: 'messages', label: 'Messages' },
  { id: 'payments_escrow', label: 'Payments & Escrow' },
  { id: 'reports_analytics', label: 'Reports & Analytics' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'platform_settings', label: 'Platform Settings' },
  { id: 'audit_logs', label: 'Audit Logs' }
];

const DEFAULT_PERMISSIONS_MATRIX = {
  dashboard_overview: { admin: true, seller: true, technician: true, user: true },
  user_management: { admin: true, seller: false, technician: false, user: false },
  seller_applications: { admin: true, seller: false, technician: false, user: false },
  technician_applications: { admin: true, seller: false, technician: false, user: false },
  equipment_management: { admin: true, seller: true, technician: false, user: false },
  rental_management: { admin: true, seller: true, technician: false, user: true },
  repair_requests: { admin: true, seller: false, technician: true, user: true },
  messages: { admin: true, seller: true, technician: true, user: true },
  payments_escrow: { admin: true, seller: true, technician: true, user: true },
  reports_analytics: { admin: true, seller: true, technician: true, user: false },
  notifications: { admin: true, seller: true, technician: true, user: true },
  platform_settings: { admin: true, seller: false, technician: false, user: false },
  audit_logs: { admin: true, seller: false, technician: false, user: false }
};

function StatusBadge({ status }) {
  const norm = String(status || 'PENDING').toUpperCase();
  const map = {
    APPROVED: { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0', label: 'Approved' },
    VERIFIED: { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0', label: 'Verified' },
    ACTIVE: { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE', label: 'Active' },
    COMPLETED: { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0', label: 'Completed' },
    RESOLVED: { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0', label: 'Resolved' },
    PENDING: { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A', label: 'Pending' },
    UNDER_REVIEW: { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE', label: 'Under Review' },
    NEEDS_INFORMATION: { bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA', label: 'Needs Info' },
    MORE_INFO_REQUIRED: { bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA', label: 'Info Needed' },
    REJECTED: { bg: '#FEF2F2', color: '#B91C1C', border: '#FECACA', label: 'Rejected' },
    SUSPENDED: { bg: '#FEF2F2', color: '#B91C1C', border: '#FECACA', label: 'Suspended' },
    CANCELLED: { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0', label: 'Cancelled' },
    OPEN: { bg: '#FEF2F2', color: '#B91C1C', border: '#FECACA', label: 'Open' }
  };
  const s = map[norm] || { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0', label: status || 'Pending' };
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: '3px 9px',
      borderRadius: '999px',
      fontSize: '11.5px',
      fontWeight: 600,
      background: s.bg,
      color: s.color,
      border: `1px solid ${s.border}`,
      whiteSpace: 'nowrap'
    }}>
      {s.label}
    </span>
  );
}

function ToggleSwitch({ checked, disabled, onChange, ariaLabel }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      style={{
        width: '40px',
        height: '22px',
        borderRadius: '999px',
        padding: '2px',
        background: checked ? '#2563EB' : '#CBD5E1',
        opacity: disabled ? 0.65 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background 0.18s ease',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        border: 'none'
      }}
    >
      <span style={{
        width: '18px',
        height: '18px',
        borderRadius: '50%',
        background: '#FFFFFF',
        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.2)'
      }} />
    </button>
  );
}

export default function AdminDashboard() {
  const {
    currentUser,
    isMasterAdmin,
    logout,
    equipment,
    technicians,
    rentals,
    repairs,
    sellerApplications,
    technicianApplications,
    allProfiles,
    auditLogs,
    platformSettings,
    disputes,
    conversations,
    notifications,
    markNotificationAsRead,
    markAllNotificationsRead,
    broadcastAnnouncement,
    updateEquipmentStatus,
    deleteEquipment,
    updateTechnicianStatus,
    reviewSellerApplication,
    reviewTechnicianApplication,
    suspendOrReactivateUser,
    updatePlatformSetting,
    resolveDisputeReport,
    openModal,
    showToast,
    navigateTo,
    pageParams
  } = useApp();

  const [activeSection, setActiveSection] = useState(pageParams?.section || 'overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [softContrast, setSoftContrast] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [appTypeTab, setAppTypeTab] = useState('ALL'); // 'ALL' | 'SELLER' | 'TECHNICIAN'
  const [kanbanMode, setKanbanMode] = useState('ALL'); // 'ALL' | 'APPLICATIONS' | 'EQUIPMENT'

  // Table Search, Filter, Sort, Pagination & Confirm Dialog State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [reviewNotes, setReviewNotes] = useState({});
  const [confirmDialog, setConfirmDialog] = useState(null); // { title, message, onConfirm, danger }
  const [detailModal, setDetailModal] = useState(null); // { title, rows }
  const [reviewingEquipment, setReviewingEquipment] = useState(null);
  const [reviewingApplication, setReviewingApplication] = useState(null);
  const [announcementForm, setAnnouncementForm] = useState({ title: '', message: '' });

  useEffect(() => {
    if (pageParams?.section) {
      setActiveSection(pageParams.section);
      setPage(1);
      setSearchQuery('');
      setStatusFilter(['all_apps', 'seller_apps', 'tech_apps'].includes(pageParams.section) ? 'PENDING' : 'ALL');
    }
  }, [pageParams?.section]);

  const selectSection = (sectionId) => {
    setActiveSection(sectionId);
    setPage(1);
    setSearchQuery('');
    setStatusFilter(['all_apps', 'seller_apps', 'tech_apps'].includes(sectionId) ? 'PENDING' : 'ALL');
    setMobileDrawerOpen(false);
  };

  const usersList = useMemo(() => {
    if (allProfiles.length > 0) return allProfiles;
    if (!currentUser) return [];
    return [{
      id: currentUser.id,
      full_name: currentUser.name,
      email: currentUser.email,
      city: currentUser.city,
      is_admin: currentUser.isAdmin,
      account_status: currentUser.accountStatus || 'ACTIVE'
    }];
  }, [allProfiles, currentUser]);

  // Strict frontend guard (enforced server-side by Supabase RLS & RPCs)
  if (!currentUser || !isMasterAdmin) {
    return (
      <div style={{ minHeight: '100vh', background: '#F8FAFC', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', textAlign: 'center' }}>
        <ShieldAlert size={40} color="#2563EB" style={{ marginBottom: '12px' }} />
        <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
          Master Admin Access Required
        </h2>
        <p style={{ fontSize: '14px', color: '#64748B', maxWidth: '420px', marginBottom: '20px' }}>
          This area is restricted to verified RentiPair Master Administrators.
        </p>
        <button onClick={() => navigateTo('home')} className="btn btn-primary" style={{ background: '#2563EB' }}>
          Return Home
        </button>
      </div>
    );
  }

  const permissionsMatrix = platformSettings?.rbacPermissionsMatrix || DEFAULT_PERMISSIONS_MATRIX;

  const handleTogglePermission = async (moduleId, roleKey, newVal) => {
    if (roleKey === 'admin') return; // Master Admin access cannot be disabled
    const updated = {
      ...permissionsMatrix,
      [moduleId]: {
        ...(permissionsMatrix[moduleId] || { admin: true, seller: false, technician: false, user: false }),
        [roleKey]: newVal
      }
    };
    await updatePlatformSetting('rbacPermissionsMatrix', updated);
  };

  // Live Real Metrics
  const pendingSellerApps = sellerApplications.filter(a => ['PENDING', 'UNDER_REVIEW'].includes(a.application_status));
  const pendingTechApps = technicianApplications.filter(a => ['PENDING', 'UNDER_REVIEW'].includes(a.application_status));
  const approvedSellersCount = sellerApplications.filter(a => a.application_status === 'APPROVED').length;
  const verifiedTechsCount = technicians.filter(t => t.status === 'Approved' || t.verification_status === 'VERIFIED').length;
  const activeEquipmentCount = equipment.filter(e => ['Approved', 'APPROVED', 'ACTIVE'].includes(e.status)).length;
  const pendingEquipmentCount = equipment.filter(e => ['Pending', 'PENDING'].includes(e.status)).length;
  const unreadNotifCount = notifications.filter(n => !n.read).length;
  const activeRentalsCount = rentals.filter(r => ['Active', 'ACTIVE', 'CONFIRMED'].includes(r.status)).length;
  const openRepairsCount = repairs.filter(r => !['Completed', 'COMPLETED', 'Cancelled', 'CANCELLED'].includes(r.status)).length;
  const pendingDisputesCount = disputes.filter(d => ['OPEN', 'UNDER_REVIEW'].includes(d.status)).length;
  const completedRevenue = rentals
    .filter(r => r.status === 'Completed' || r.status === 'COMPLETED')
    .reduce((sum, r) => sum + Number(r.rental_price || r.totalAmount || 0), 0);

  const handleOpenPrivateDoc = async (bucket, path) => {
    if (!path) {
      showToast('No document uploaded for this application.', 'info');
      return;
    }
    const res = await getSignedVerificationDocDetails(bucket, path);
    if (res.url) {
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } else {
      showToast(res.error || 'Unable to open verification document.', 'error');
    }
  };

  const navGroups = [
    {
      label: 'OVERVIEW',
      items: [{ id: 'overview', label: 'Dashboard', icon: LayoutDashboard }]
    },
    {
      label: 'USERS',
      items: [
        { id: 'users', label: 'Users', icon: Users, badge: usersList.length },
        { id: 'all_apps', label: 'All Applications', icon: Layers, badge: pendingSellerApps.length + pendingTechApps.length },
        { id: 'seller_apps', label: 'Seller Applications', icon: Store, badge: pendingSellerApps.length },
        { id: 'tech_apps', label: 'Technician Applications', icon: Wrench, badge: pendingTechApps.length },
        { id: 'roles_permissions', label: 'Roles & Permissions', icon: ShieldCheck }
      ]
    },
    {
      label: 'MARKETPLACE',
      items: [
        { id: 'pending_equipment', label: 'Pending Approvals', icon: ShieldAlert, badge: pendingEquipmentCount },
        { id: 'equipment', label: 'Equipment Listings', icon: Box, badge: equipment.length },
        { id: 'categories', label: 'Categories', icon: Tags },
        { id: 'rentals', label: 'Rental Management', icon: Layers, badge: rentals.length },
        { id: 'disputes', label: 'Rental Disputes', icon: AlertTriangle, badge: pendingDisputesCount }
      ]
    },
    {
      label: 'REPAIR SERVICES',
      items: [
        { id: 'repairs', label: 'Repair Requests', icon: Wrench, badge: openRepairsCount },
        { id: 'technicians', label: 'Technicians', icon: Users, badge: technicians.length },
        { id: 'service_categories', label: 'Service Categories', icon: Tags }
      ]
    },
    {
      label: 'COMMUNICATION',
      items: [
        { id: 'messages', label: 'Messages', icon: MessageSquare, badge: conversations.length },
        { id: 'announcements', label: 'Announcements', icon: Megaphone },
        { id: 'notifications', label: 'Notifications', icon: Bell, badge: notifications.filter(n => !n.read).length }
      ]
    },
    {
      label: 'PLATFORM',
      items: [
        { id: 'payments', label: 'Payments & Escrow', icon: CreditCard },
        { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
        { id: 'audit', label: 'Audit Logs', icon: FileText, badge: auditLogs.length },
        { id: 'settings', label: 'Settings', icon: Settings }
      ]
    }
  ];

  const pageMeta = {
    overview: { title: 'RentiPair Administration', subtitle: 'Monitor marketplace activity and manage platform operations.' },
    users: { title: 'Users', subtitle: 'View registered accounts, inspect profiles, and manage account status.' },
    all_apps: { title: 'Applications Center', subtitle: 'Review all Seller and Technician verification applications in one place.' },
    seller_apps: { title: 'Seller Applications', subtitle: 'Review ownership documents and approve or reject seller onboarding requests.' },
    tech_apps: { title: 'Technician Applications', subtitle: 'Verify technician credentials, experience, and identity documents.' },
    roles_permissions: { title: 'Roles & Permissions', subtitle: 'Manage administrator access, seller permissions, and technician capabilities across RentiPair.' },
    pending_equipment: { title: 'Pending Equipment Approvals', subtitle: 'Inspect seller-uploaded product photographs and approve or reject listings before publishing.' },
    equipment: { title: 'Equipment Listings', subtitle: 'Approve, reject, or remove equipment listings across the marketplace.' },
    categories: { title: 'Categories', subtitle: 'Monitor active equipment categories and listing distribution.' },
    rentals: { title: 'Rental Management', subtitle: 'Track active, pending, and completed equipment rental orders.' },
    disputes: { title: 'Rental Disputes', subtitle: 'Investigate and resolve reported rental or account disputes.' },
    repairs: { title: 'Repair Requests', subtitle: 'Monitor customer repair tickets and technician assignment progress.' },
    technicians: { title: 'Technicians', subtitle: 'Manage verified technician profiles and marketplace visibility.' },
    service_categories: { title: 'Service Categories', subtitle: 'Review repair service categories and active specialist coverage.' },
    messages: { title: 'Messages', subtitle: 'Review platform conversation threads and launch support chats.' },
    announcements: { title: 'Announcements', subtitle: 'Send platform-wide in-app notices to RentiPair users.' },
    notifications: { title: 'Notifications', subtitle: 'System alerts, moderation updates, and activity notifications.' },
    payments: { title: 'Payments & Escrow', subtitle: 'Monitor escrow holds, completed rental volume, and commission settings.' },
    analytics: { title: 'Reports & Analytics', subtitle: 'Platform operational metrics calculated from live database records.' },
    audit: { title: 'Audit Logs', subtitle: 'Immutable record of administrative actions and role changes.' },
    settings: { title: 'Platform Settings', subtitle: 'Configure marketplace commission, approval rules, and maintenance mode.' }
  }[activeSection] || { title: 'Admin Panel', subtitle: '' };

  const bgCanvas = softContrast ? '#E8F3F0' : '#F0F7F5';
  const cardBg = '#FFFFFF';
  const borderCol = '#E2E8F0';
  const textPrimary = '#1E293B';
  const textMuted = '#64748B';
  const accentBlue = '#2563EB';
  const accentTeal = '#0D9488';

  const getInitials = (name) => {
    if (!name) return 'A';
    const p = name.trim().split(' ');
    return p.length === 1 ? p[0].slice(0, 2).toUpperCase() : (p[0][0] + p[p.length - 1][0]).toUpperCase();
  };

  // Pagination Helper
  const paginate = (items) => {
    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const slice = items.slice((safePage - 1) * pageSize, safePage * pageSize);
    return { slice, totalPages, safePage, totalCount: items.length };
  };

  const renderPagination = (safePage, totalPages, totalCount) => (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '12px 16px',
      borderTop: `1px solid ${borderCol}`,
      fontSize: '12.5px',
      color: textMuted
    }}>
      <span>Showing page {safePage} of {totalPages} ({totalCount} records)</span>
      <div style={{ display: 'flex', gap: '6px' }}>
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => setPage(p => Math.max(1, p - 1))}
          style={{
            padding: '5px 10px',
            borderRadius: '6px',
            border: `1px solid ${borderCol}`,
            background: '#FFFFFF',
            color: safePage <= 1 ? '#CBD5E1' : textPrimary,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          <ChevronLeft size={14} /> Prev
        </button>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          style={{
            padding: '5px 10px',
            borderRadius: '6px',
            border: `1px solid ${borderCol}`,
            background: '#FFFFFF',
            color: safePage >= totalPages ? '#CBD5E1' : textPrimary,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );

  const renderToolbar = (placeholder, filterOptions = null) => (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '10px',
      padding: '14px 16px',
      borderBottom: `1px solid ${borderCol}`,
      background: '#FFFFFF'
    }}>
      <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '340px' }}>
        <Search size={15} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
        <input
          type="text"
          value={searchQuery}
          onChange={e => { setSearchQuery(e.target.value); setPage(1); }}
          placeholder={placeholder}
          style={{
            width: '100%',
            padding: '8px 12px 8px 34px',
            borderRadius: '8px',
            border: `1px solid ${borderCol}`,
            fontSize: '13px',
            color: textPrimary,
            background: '#F8FAFC'
          }}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        {filterOptions && (
          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: `1px solid ${borderCol}`,
              fontSize: '13px',
              color: textPrimary,
              background: '#FFFFFF',
              cursor: 'pointer'
            }}
          >
            {filterOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={() => setSortAsc(s => !s)}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: `1px solid ${borderCol}`,
            background: '#FFFFFF',
            color: textPrimary,
            fontSize: '12.5px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px'
          }}
        >
          <ArrowUpDown size={13} />
          <span>{sortAsc ? 'Oldest / A-Z' : 'Newest / Z-A'}</span>
        </button>
      </div>
    </div>
  );

  const sidebarContent = (isMobile = false) => (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      background: cardBg,
      borderRight: `1px solid ${borderCol}`
    }}>
      {/* Top Brand + Collapse + Theme Toggle */}
      <div style={{
        padding: sidebarCollapsed && !isMobile ? '16px 12px' : '16px 18px',
        borderBottom: `1px solid ${borderCol}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px'
      }}>
        {(!sidebarCollapsed || isMobile) && (
          <div onClick={() => selectSection('overview')} style={{ display: 'flex', alignItems: 'center', gap: '9px', cursor: 'pointer' }}>
            <div style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              background: '#EFF6FF',
              border: '1px solid #DBEAFE',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <svg width="18" height="18" viewBox="0 0 48 48" fill="none">
                <path d="M14 24 C14 18, 20 14, 24 18 C28 22, 34 26, 34 20 C34 16, 30 14, 28 14" stroke="#111827" strokeWidth="4.4" strokeLinecap="round" />
                <path d="M34 24 C34 30, 28 34, 24 30 C20 26, 14 22, 14 28 C14 32, 18 34, 20 34" stroke="#2563EB" strokeWidth="4.4" strokeLinecap="round" />
                <circle cx="24" cy="24" r="3" fill="#111827" />
              </svg>
            </div>
            <span style={{ fontFamily: "'Satisfy', cursive", fontSize: '21px', lineHeight: 1.1 }}>
              <span style={{ color: '#111827' }}>Renti</span>
              <span style={{ color: '#2563EB' }}>Pair</span>
            </span>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: sidebarCollapsed && !isMobile ? 'auto' : 0, marginRight: sidebarCollapsed && !isMobile ? 'auto' : 0 }}>
          {!isMobile && (
            <button
              type="button"
              onClick={() => setSoftContrast(s => !s)}
              title="Toggle surface contrast"
              aria-label="Toggle surface contrast"
              style={{ width: '30px', height: '30px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: textMuted, border: `1px solid ${borderCol}`, background: '#FFFFFF' }}
            >
              {softContrast ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          )}
          {!isMobile ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(c => !c)}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              style={{ width: '30px', height: '30px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: textMuted, border: `1px solid ${borderCol}`, background: '#FFFFFF' }}
            >
              {sidebarCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Close navigation"
              style={{ width: '30px', height: '30px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: textPrimary }}
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Grouped Navigation */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 10px' }}>
        {navGroups.map(group => (
          <div key={group.label} style={{ marginBottom: '16px' }}>
            {(!sidebarCollapsed || isMobile) && (
              <div style={{
                fontSize: '10.5px',
                fontWeight: 700,
                color: '#94A3B8',
                letterSpacing: '0.07em',
                padding: '0 10px 6px'
              }}>
                {group.label}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {group.items.map(item => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    title={item.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: sidebarCollapsed && !isMobile ? 'center' : 'space-between',
                      padding: sidebarCollapsed && !isMobile ? '9px' : '8px 10px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: active ? 600 : 500,
                      background: active ? '#EFF6FF' : 'transparent',
                      color: active ? accentBlue : '#475569',
                      transition: 'all 0.15s ease',
                      textAlign: 'left'
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                      <Icon size={16} style={{ flexShrink: 0 }} />
                      {(!sidebarCollapsed || isMobile) && (
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
                      )}
                    </span>
                    {(!sidebarCollapsed || isMobile) && item.badge !== undefined && item.badge > 0 && (
                      <span style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '1px 7px',
                        borderRadius: '999px',
                        background: active ? '#DBEAFE' : '#F1F5F9',
                        color: active ? accentBlue : '#64748B'
                      }}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Admin Profile + Logout */}
      <div style={{ padding: '12px', borderTop: `1px solid ${borderCol}`, position: 'relative' }}>
        {profileMenuOpen && (
          <div style={{
            position: 'absolute',
            bottom: '100%',
            left: '12px',
            right: '12px',
            marginBottom: '6px',
            background: '#FFFFFF',
            border: `1px solid ${borderCol}`,
            borderRadius: '10px',
            boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12)',
            padding: '6px',
            zIndex: 20
          }}>
            <button
              type="button"
              onClick={() => { setProfileMenuOpen(false); navigateTo('dashboard', { tab: 'profile' }); }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '6px', fontSize: '12.5px', color: textPrimary, fontWeight: 500 }}
            >
              <User size={14} /> My Profile
            </button>
            <button
              type="button"
              onClick={() => { setProfileMenuOpen(false); navigateTo('dashboard'); }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '6px', fontSize: '12.5px', color: textPrimary, fontWeight: 500 }}
            >
              <LayoutDashboard size={14} /> Switch to User View
            </button>
          </div>
        )}

        <div
          onClick={() => setProfileMenuOpen(o => !o)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '8px',
            borderRadius: '8px',
            cursor: 'pointer',
            background: '#F8FAFC',
            border: `1px solid ${borderCol}`,
            marginBottom: '8px'
          }}
        >
          {currentUser.avatar ? (
            <img src={currentUser.avatar} alt={currentUser.name} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
          ) : (
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: accentBlue, color: '#FFFFFF', fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {getInitials(currentUser.name)}
            </div>
          )}
          {(!sidebarCollapsed || isMobile) && (
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: textPrimary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{currentUser.name}</div>
              <div style={{ fontSize: '11px', color: textMuted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{currentUser.email}</div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={logout}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '8px 10px',
            borderRadius: '8px',
            fontSize: '12.5px',
            fontWeight: 600,
            color: '#DC2626',
            background: '#FEF2F2',
            border: '1px solid #FECACA'
          }}
        >
          <LogOut size={14} />
          {(!sidebarCollapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: bgCanvas, display: 'flex', color: textPrimary }}>
      {/* Desktop Fixed Sidebar */}
      <aside className="admin-desktop-sidebar" style={{
        width: sidebarCollapsed ? '72px' : '256px',
        flexShrink: 0,
        position: 'fixed',
        top: 0,
        bottom: 0,
        left: 0,
        zIndex: 40,
        transition: 'width 0.22s ease'
      }}>
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.45)', zIndex: 60 }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{ width: '270px', height: '100%', background: '#FFFFFF' }}
          >
            {sidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="admin-main-wrap" style={{
        flex: 1,
        marginLeft: sidebarCollapsed ? '72px' : '256px',
        minWidth: 0,
        transition: 'margin-left 0.22s ease',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Mobile Top Bar */}
        <div className="admin-mobile-topbar" style={{
          display: 'none',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          background: '#FFFFFF',
          borderBottom: `1px solid ${borderCol}`,
          position: 'sticky',
          top: 0,
          zIndex: 30
        }}>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open admin menu"
            style={{ width: '36px', height: '36px', borderRadius: '8px', border: `1px solid ${borderCol}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Menu size={18} />
          </button>
          <span style={{ fontWeight: 700, fontSize: '14px', color: textPrimary }}>{pageMeta.title}</span>
          <span className="badge badge-neutral">Admin</span>
        </div>

        <div style={{ padding: '28px clamp(16px, 3vw, 36px)', maxWidth: '1320px', width: '100%', margin: '0 auto' }}>
          {/* Page Header */}
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            marginBottom: '24px'
          }}>
            <div>
              <h1 style={{ fontSize: '22px', fontWeight: 700, color: textPrimary, letterSpacing: '-0.02em', margin: 0 }}>
                {pageMeta.title}
              </h1>
              <p style={{ fontSize: '13.5px', color: textMuted, marginTop: '4px' }}>
                {pageMeta.subtitle}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', position: 'relative' }}>
              {activeSection !== 'overview' && (
                <button type="button" onClick={() => selectSection('overview')} className="btn btn-outline btn-sm">
                  Back to Overview
                </button>
              )}
              <button type="button" onClick={() => openModal('search')} className="btn btn-outline btn-sm">
                <Search size={14} /> Global Search
              </button>

              {/* Persistent Real-Time Admin Notification Bell */}
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setNotifDropdownOpen(p => !p)}
                  aria-label="Admin notifications"
                  className="btn btn-outline btn-sm"
                  style={{ position: 'relative', padding: '7px 10px' }}
                >
                  <Bell size={16} color={unreadNotifCount > 0 ? accentBlue : textPrimary} />
                  {unreadNotifCount > 0 && (
                    <span style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      minWidth: '18px',
                      height: '18px',
                      borderRadius: '999px',
                      background: '#DC2626',
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 4px'
                    }}>
                      {unreadNotifCount > 99 ? '99+' : unreadNotifCount}
                    </span>
                  )}
                </button>

                {notifDropdownOpen && (
                  <div style={{
                    position: 'absolute',
                    right: 0,
                    top: '42px',
                    width: '360px',
                    maxWidth: '90vw',
                    background: '#FFFFFF',
                    border: `1px solid ${borderCol}`,
                    borderRadius: '12px',
                    boxShadow: '0 16px 40px rgba(15, 23, 42, 0.14)',
                    zIndex: 60,
                    overflow: 'hidden'
                  }}>
                    <div style={{ padding: '12px 14px', borderBottom: `1px solid ${borderCol}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
                      <span style={{ fontWeight: 700, fontSize: '13.5px', color: textPrimary }}>
                        Admin Alerts ({unreadNotifCount} unread)
                      </span>
                      {unreadNotifCount > 0 && (
                        <button type="button" onClick={markAllNotificationsRead} style={{ fontSize: '12px', color: accentBlue, fontWeight: 600 }}>
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
                      {notifications.length === 0 ? (
                        <div style={{ padding: '24px', textAlign: 'center', fontSize: '13px', color: textMuted }}>
                          No notifications yet.
                        </div>
                      ) : notifications.slice(0, 8).map(n => (
                        <div
                          key={n.id}
                          onClick={() => {
                            markNotificationAsRead(n.id);
                            setNotifDropdownOpen(false);
                            if (n.target_section && n.target_section !== 'dashboard') {
                              selectSection(n.target_section);
                            } else {
                              selectSection('notifications');
                            }
                          }}
                          style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid #F1F5F9',
                            background: n.read ? '#FFFFFF' : '#EFF6FF',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                            <span style={{ fontWeight: 600, fontSize: '13px', color: textPrimary }}>{n.title}</span>
                            <span style={{ fontSize: '11px', color: textMuted, flexShrink: 0 }}>
                              {n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (n.time || '')}
                            </span>
                          </div>
                          <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>{n.message}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ padding: '10px 14px', borderTop: `1px solid ${borderCol}`, textAlign: 'center', background: '#F8FAFC' }}>
                      <button
                        type="button"
                        onClick={() => { setNotifDropdownOpen(false); selectSection('notifications'); }}
                        style={{ fontSize: '12.5px', fontWeight: 600, color: accentBlue }}
                      >
                        Open Notification Center →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Floating Horizontal Navigation Tabs */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexWrap: 'wrap',
            background: '#FFFFFF',
            border: `1px solid ${borderCol}`,
            borderRadius: '14px',
            padding: '6px',
            marginBottom: '22px',
            boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
          }}>
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'users', label: 'Users' },
              { id: 'pending_equipment', label: 'Equipment' },
              { id: 'rentals', label: 'Rentals' },
              { id: 'all_apps', label: 'Applications' },
              { id: 'repairs', label: 'Repair Services' },
              { id: 'analytics', label: 'Reports' }
            ].map(tab => {
              const isTabActive = activeSection === tab.id ||
                (tab.id === 'pending_equipment' && activeSection === 'equipment') ||
                (tab.id === 'all_apps' && (activeSection === 'seller_apps' || activeSection === 'tech_apps'));
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectSection(tab.id)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: isTabActive ? 700 : 500,
                    background: isTabActive ? '#EFF6FF' : 'transparent',
                    color: isTabActive ? accentBlue : textMuted,
                    border: isTabActive ? '1px solid #BFDBFE' : '1px solid transparent',
                    cursor: 'pointer'
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* ── 1. OVERVIEW ─────────────────────────────────────────── */}
          {activeSection === 'overview' && (
            <>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                gap: '12px',
                marginBottom: '24px'
              }}>
                {[
                  { label: 'Total Users', value: usersList.length, target: 'users', accent: accentBlue },
                  { label: 'Active Sellers', value: approvedSellersCount, target: 'seller_apps', accent: accentTeal },
                  { label: 'Verified Technicians', value: verifiedTechsCount, target: 'technicians', accent: '#0891B2' },
                  { label: 'Pending Applications', value: pendingSellerApps.length + pendingTechApps.length, target: 'all_apps', accent: '#DB2777' },
                  { label: 'Equipment Listings', value: equipment.length, target: 'equipment', accent: '#EA580C' },
                  { label: 'Pending Approvals', value: pendingEquipmentCount, target: 'pending_equipment', accent: '#DC2626' },
                  { label: 'Active Rentals', value: activeRentalsCount, target: 'rentals', accent: '#7C3AED' },
                  { label: 'Open Repair Requests', value: openRepairsCount, target: 'repairs', accent: '#334155' }
                ].map(card => (
                  <div
                    key={card.label}
                    onClick={() => selectSection(card.target)}
                    style={{
                      background: cardBg,
                      border: `1px solid ${borderCol}`,
                      borderRadius: '14px',
                      padding: '15px 16px',
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div style={{ fontSize: '12px', color: textMuted, fontWeight: 600 }}>{card.label}</div>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '8px' }}>
                      <span style={{ fontSize: '24px', fontWeight: 800, color: textPrimary }}>{card.value}</span>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: card.accent }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* SaaS Pastel Moderation Kanban Board */}
              <div style={{
                background: cardBg,
                border: `1px solid ${borderCol}`,
                borderRadius: '18px',
                padding: '18px',
                marginBottom: '24px',
                boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                  marginBottom: '16px'
                }}>
                  <div>
                    <h2 style={{ fontSize: '16px', fontWeight: 700, color: textPrimary, margin: 0 }}>
                      Moderation &amp; Verification Board
                    </h2>
                    <p style={{ fontSize: '12.5px', color: textMuted, margin: '2px 0 0' }}>
                      Live applications and equipment listings across approval stages.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'ALL', label: 'All Moderation' },
                      { id: 'APPLICATIONS', label: 'Applications' },
                      { id: 'EQUIPMENT', label: 'Equipment Approvals' }
                    ].map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setKanbanMode(m.id)}
                        className={kanbanMode === m.id ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
                        style={kanbanMode === m.id ? { background: accentBlue, color: '#FFFFFF' } : {}}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const appItems = [
                    ...sellerApplications.map(a => ({ ...a, _kind: 'SELLER_APP' })),
                    ...technicianApplications.map(a => ({ ...a, _kind: 'TECH_APP' }))
                  ];
                  const eqItems = equipment.map(e => ({ ...e, _kind: 'EQUIPMENT' }));
                  const combined = kanbanMode === 'APPLICATIONS'
                    ? appItems
                    : kanbanMode === 'EQUIPMENT'
                      ? eqItems
                      : [...appItems, ...eqItems];

                  const toCard = (item) => {
                    if (item._kind === 'EQUIPMENT') {
                      const imgCount = Array.isArray(item.images) ? item.images.length : (item.image ? 1 : 0);
                      return {
                        key: `eq-${item.id}`,
                        badge: 'Equipment',
                        badgeBg: '#EFF6FF',
                        badgeColor: '#1D4ED8',
                        metaRight: `₹${item.dailyRate || 0}/day`,
                        media: (
                          <div style={{ width: '44px', height: '44px', borderRadius: '10px', overflow: 'hidden', flexShrink: 0, border: '1px solid #E2E8F0' }}>
                            <EquipmentImage item={item} />
                          </div>
                        ),
                        title: item.title,
                        subtitle: `${item.owner?.name || 'Seller'} • ${imgCount} photo${imgCount === 1 ? '' : 's'}`,
                        footerLeft: item.submitted_at ? new Date(item.submitted_at).toLocaleDateString('en-IN') : 'Recent',
                        actions: (
                          <button
                            type="button"
                            onClick={() => setReviewingEquipment(item)}
                            className="btn btn-primary btn-sm"
                            style={{ background: accentBlue, color: '#FFFFFF', height: '30px', padding: '0 10px', fontSize: '12px' }}
                          >
                            Review
                          </button>
                        )
                      };
                    }
                    const isSellerApp = item._kind === 'SELLER_APP';
                    return {
                      key: `${item._kind}-${item.id}`,
                      badge: isSellerApp ? 'Seller App' : 'Tech App',
                      badgeBg: isSellerApp ? '#F0FDFA' : '#F5F3FF',
                      badgeColor: isSellerApp ? '#0F766E' : '#5B21B6',
                      metaRight: String(item.id).slice(0, 8),
                      media: (
                        <div style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '50%',
                          background: '#EFF6FF',
                          color: accentBlue,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '12px',
                          flexShrink: 0
                        }}>
                          {getInitials(item.full_name)}
                        </div>
                      ),
                      title: item.full_name,
                      subtitle: `${isSellerApp ? item.seller_type : item.professional_title} • ${item.city}`,
                      footerLeft: item.created_at ? new Date(item.created_at).toLocaleDateString('en-IN') : 'Recent',
                      actions: (
                        <button
                          type="button"
                          onClick={() => selectSection(isSellerApp ? 'seller_apps' : 'tech_apps')}
                          className="btn btn-outline btn-sm"
                          style={{ height: '30px', padding: '0 10px', fontSize: '12px' }}
                        >
                          View Details
                        </button>
                      )
                    };
                  };

                  const getColKey = (item) => {
                    const st = (item._kind === 'EQUIPMENT' ? item.status : item.application_status || 'PENDING').toUpperCase();
                    if (['UNDER_REVIEW', 'MORE_INFO_REQUIRED'].includes(st)) return 'IN_REVIEW';
                    if (['APPROVED', 'ACTIVE'].includes(st)) return 'APPROVED';
                    if (['REJECTED', 'SUSPENDED'].includes(st)) return 'REJECTED';
                    return 'PENDING';
                  };

                  return (
                    <KanbanBoard
                      columns={[
                        {
                          id: 'PENDING',
                          title: 'Pending Applications',
                          tone: 'pink',
                          emptyText: 'No pending items awaiting review',
                          items: combined.filter(i => getColKey(i) === 'PENDING').slice(0, 8).map(toCard)
                        },
                        {
                          id: 'IN_REVIEW',
                          title: 'In Review',
                          tone: 'peach',
                          emptyText: 'No items currently under review',
                          items: combined.filter(i => getColKey(i) === 'IN_REVIEW').slice(0, 8).map(toCard)
                        },
                        {
                          id: 'APPROVED',
                          title: 'Approved',
                          tone: 'cyan',
                          emptyText: 'No approved items yet',
                          items: combined.filter(i => getColKey(i) === 'APPROVED').slice(0, 8).map(toCard)
                        },
                        {
                          id: 'REJECTED',
                          title: 'Rejected',
                          tone: 'lavender',
                          emptyText: 'No rejected items',
                          items: combined.filter(i => getColKey(i) === 'REJECTED').slice(0, 8).map(toCard)
                        }
                      ]}
                    />
                  );
                })()}
              </div>

              {/* Recent Activity Grids */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
                {/* Pending Seller Applications */}
                <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Pending Seller Applications</h3>
                    <button type="button" onClick={() => selectSection('seller_apps')} style={{ fontSize: '12.5px', color: accentBlue, fontWeight: 600 }}>View all</button>
                  </div>
                  {pendingSellerApps.length === 0 ? (
                    <p style={{ fontSize: '13px', color: textMuted }}>No pending seller applications.</p>
                  ) : pendingSellerApps.slice(0, 4).map(a => (
                    <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: `1px solid #F1F5F9` }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{a.full_name}</div>
                        <div style={{ fontSize: '12px', color: textMuted }}>{a.city} • {a.seller_type}</div>
                      </div>
                      <StatusBadge status={a.application_status} />
                    </div>
                  ))}
                </div>

                {/* Pending Technician Applications */}
                <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Pending Technician Applications</h3>
                    <button type="button" onClick={() => selectSection('tech_apps')} style={{ fontSize: '12.5px', color: accentBlue, fontWeight: 600 }}>View all</button>
                  </div>
                  {pendingTechApps.length === 0 ? (
                    <p style={{ fontSize: '13px', color: textMuted }}>No pending technician applications.</p>
                  ) : pendingTechApps.slice(0, 4).map(a => (
                    <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: `1px solid #F1F5F9` }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{a.full_name}</div>
                        <div style={{ fontSize: '12px', color: textMuted }}>{a.professional_title} • {a.city}</div>
                      </div>
                      <StatusBadge status={a.application_status} />
                    </div>
                  ))}
                </div>

                {/* Recent Registrations */}
                <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Recent Registrations</h3>
                    <button type="button" onClick={() => selectSection('users')} style={{ fontSize: '12.5px', color: accentBlue, fontWeight: 600 }}>View all</button>
                  </div>
                  {usersList.slice(0, 4).map(u => (
                    <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: `1px solid #F1F5F9` }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{u.full_name || u.name || 'User'}</div>
                        <div style={{ fontSize: '12px', color: textMuted }}>{u.email || u.city || 'Member'}</div>
                      </div>
                      <StatusBadge status={u.account_status || 'ACTIVE'} />
                    </div>
                  ))}
                </div>

                {/* Recent Equipment Listings */}
                <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Recent Equipment Listings</h3>
                    <button type="button" onClick={() => selectSection('equipment')} style={{ fontSize: '12.5px', color: accentBlue, fontWeight: 600 }}>View all</button>
                  </div>
                  {equipment.length === 0 ? (
                    <p style={{ fontSize: '13px', color: textMuted }}>No equipment listings yet.</p>
                  ) : equipment.slice(0, 4).map(e => (
                    <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: `1px solid #F1F5F9` }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{e.title}</div>
                        <div style={{ fontSize: '12px', color: textMuted }}>{e.category} • ₹{e.dailyRate}/day</div>
                      </div>
                      <StatusBadge status={e.status} />
                    </div>
                  ))}
                </div>

                {/* Recent Rental Activity */}
                <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Recent Rental Activity</h3>
                    <button type="button" onClick={() => selectSection('rentals')} style={{ fontSize: '12.5px', color: accentBlue, fontWeight: 600 }}>View all</button>
                  </div>
                  {rentals.length === 0 ? (
                    <p style={{ fontSize: '13px', color: textMuted }}>No rental orders recorded yet.</p>
                  ) : rentals.slice(0, 4).map(r => (
                    <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: `1px solid #F1F5F9` }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{r.equipmentTitle || r.equipment?.title || `Rental #${String(r.id).slice(0, 8)}`}</div>
                        <div style={{ fontSize: '12px', color: textMuted }}>₹{Number(r.rental_price || r.totalAmount || 0).toLocaleString('en-IN')}</div>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                  ))}
                </div>

                {/* Recent Repair Requests */}
                <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ fontSize: '14.5px', fontWeight: 700 }}>Recent Repair Requests</h3>
                    <button type="button" onClick={() => selectSection('repairs')} style={{ fontSize: '12.5px', color: accentBlue, fontWeight: 600 }}>View all</button>
                  </div>
                  {repairs.length === 0 ? (
                    <p style={{ fontSize: '13px', color: textMuted }}>No repair requests submitted yet.</p>
                  ) : repairs.slice(0, 4).map(r => (
                    <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: `1px solid #F1F5F9` }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{r.deviceModel || r.device_model || 'Device Repair'}</div>
                        <div style={{ fontSize: '12px', color: textMuted }}>{r.location || 'Chennai'}</div>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ── 2. ROLES & PERMISSIONS ──────────────────────────────── */}
          {activeSection === 'roles_permissions' && (
            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', overflow: 'hidden', boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)' }}>
              <div style={{ padding: '16px 20px', borderBottom: `1px solid ${borderCol}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ fontSize: '13px', color: textMuted }}>
                  Server-enforced via Supabase RLS &amp; <code>user_roles</code>. Master Admin access is locked on.
                </div>
                <span className="badge badge-neutral">Authoritative Matrix</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
                  <thead>
                    <tr style={{ background: '#F8FAFC', borderBottom: `1px solid ${borderCol}`, color: textMuted, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      <th style={{ padding: '12px 20px' }}>Admin Section</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center' }}>Administrator Access</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center' }}>Seller Access</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center' }}>Technician Access</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center' }}>Normal User Access</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PERMISSION_MODULES.map(mod => {
                      const row = permissionsMatrix[mod.id] || { admin: true, seller: false, technician: false, user: false };
                      return (
                        <tr key={mod.id} style={{ borderBottom: `1px solid #F1F5F9` }}>
                          <td style={{ padding: '13px 20px', fontWeight: 600, color: textPrimary }}>{mod.label}</td>
                          <td style={{ padding: '13px 16px', textAlign: 'center' }}>
                            <ToggleSwitch checked={true} disabled={true} onChange={() => {}} ariaLabel={`${mod.label} Administrator Access`} />
                          </td>
                          <td style={{ padding: '13px 16px', textAlign: 'center' }}>
                            <ToggleSwitch checked={Boolean(row.seller)} onChange={(val) => handleTogglePermission(mod.id, 'seller', val)} ariaLabel={`${mod.label} Seller Access`} />
                          </td>
                          <td style={{ padding: '13px 16px', textAlign: 'center' }}>
                            <ToggleSwitch checked={Boolean(row.technician)} onChange={(val) => handleTogglePermission(mod.id, 'technician', val)} ariaLabel={`${mod.label} Technician Access`} />
                          </td>
                          <td style={{ padding: '13px 16px', textAlign: 'center' }}>
                            <ToggleSwitch checked={Boolean(row.user)} onChange={(val) => handleTogglePermission(mod.id, 'user', val)} ariaLabel={`${mod.label} Normal User Access`} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── 3. USERS ────────────────────────────────────────────── */}
          {activeSection === 'users' && (() => {
            const filtered = usersList
              .filter(u => {
                const q = searchQuery.trim().toLowerCase();
                const matchQ = !q || (u.full_name || u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q) || (u.city || '').toLowerCase().includes(q);
                const st = u.account_status || 'ACTIVE';
                const matchSt = statusFilter === 'ALL' || st === statusFilter;
                return matchQ && matchSt;
              })
              .sort((a, b) => {
                const nameA = (a.full_name || a.name || '').toLowerCase();
                const nameB = (b.full_name || b.name || '').toLowerCase();
                return sortAsc ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
              });
            const { slice, totalPages, safePage, totalCount } = paginate(filtered);

            return (
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', overflow: 'hidden' }}>
                {renderToolbar('Search users by name, email, city...', [
                  { value: 'ALL', label: 'All Status' },
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'SUSPENDED', label: 'Suspended' }
                ])}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#F8FAFC', borderBottom: `1px solid ${borderCol}`, color: textMuted, fontSize: '12px' }}>
                        <th style={{ padding: '11px 16px' }}>User</th>
                        <th style={{ padding: '11px 16px' }}>City</th>
                        <th style={{ padding: '11px 16px' }}>Role</th>
                        <th style={{ padding: '11px 16px' }}>Status</th>
                        <th style={{ padding: '11px 16px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slice.length === 0 ? (
                        <tr><td colSpan={5} style={{ padding: '28px', textAlign: 'center', color: textMuted }}>No matching users found.</td></tr>
                      ) : slice.map(u => (
                        <tr key={u.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ fontWeight: 600, color: textPrimary }}>{u.full_name || u.name || 'User'}</div>
                            <div style={{ fontSize: '12px', color: textMuted }}>{u.email || u.id}</div>
                          </td>
                          <td style={{ padding: '12px 16px', color: textMuted }}>{u.city || 'India'}</td>
                          <td style={{ padding: '12px 16px' }}>
                            <span className="badge badge-neutral">{u.is_admin ? 'MASTER_ADMIN' : 'USER'}</span>
                          </td>
                          <td style={{ padding: '12px 16px' }}><StatusBadge status={u.account_status || 'ACTIVE'} /></td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              onClick={() => setDetailModal({
                                title: u.full_name || 'User Profile',
                                rows: [
                                  ['User ID', u.id],
                                  ['Email', u.email || '—'],
                                  ['City', u.city || '—'],
                                  ['Account Status', u.account_status || 'ACTIVE'],
                                  ['Admin Role', u.is_admin ? 'MASTER_ADMIN' : 'Standard User']
                                ]
                              })}
                              className="btn btn-outline btn-sm"
                              style={{ marginRight: '6px' }}
                            >
                              <Eye size={13} /> Details
                            </button>
                            {!u.is_admin && (
                              <button
                                type="button"
                                onClick={() => setConfirmDialog({
                                  title: u.account_status === 'SUSPENDED' ? 'Reactivate User' : 'Suspend User',
                                  message: `Are you sure you want to ${u.account_status === 'SUSPENDED' ? 'reactivate' : 'suspend'} ${u.full_name || u.email}?`,
                                  danger: u.account_status !== 'SUSPENDED',
                                  onConfirm: () => suspendOrReactivateUser(u.id, u.account_status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED', 'Admin moderation')
                                })}
                                className="btn btn-outline btn-sm"
                              >
                                <Ban size={13} /> {u.account_status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {renderPagination(safePage, totalPages, totalCount)}
              </div>
            );
          })()}

          {/* ── 4. ALL / SELLER / TECHNICIAN APPLICATIONS ──────────── */}
          {(activeSection === 'all_apps' || activeSection === 'seller_apps' || activeSection === 'tech_apps') && (() => {
            const unifiedList = [
              ...sellerApplications.map(a => ({ ...a, _appType: 'SELLER' })),
              ...technicianApplications.map(a => ({ ...a, _appType: 'TECHNICIAN' }))
            ].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

            const baseList = activeSection === 'seller_apps'
              ? sellerApplications.map(a => ({ ...a, _appType: 'SELLER' }))
              : activeSection === 'tech_apps'
                ? technicianApplications.map(a => ({ ...a, _appType: 'TECHNICIAN' }))
                : unifiedList.filter(a => appTypeTab === 'ALL' || a._appType === appTypeTab);

            const list = baseList
              .filter(a => {
                const q = searchQuery.trim().toLowerCase();
                const matchQ = !q ||
                  (a.full_name || '').toLowerCase().includes(q) ||
                  (a.email || '').toLowerCase().includes(q) ||
                  (a.city || '').toLowerCase().includes(q) ||
                  String(a.id || '').toLowerCase().includes(q);
                const st = (a.application_status || 'PENDING').toUpperCase();
                const matchSt = statusFilter === 'ALL'
                  ? true
                  : statusFilter === 'NEEDS_INFORMATION'
                    ? ['NEEDS_INFORMATION', 'MORE_INFO_REQUIRED'].includes(st)
                    : st === statusFilter;
                return matchQ && matchSt;
              })
              .sort((a, b) => {
                const da = new Date(a.submitted_at || a.created_at || 0).getTime();
                const db = new Date(b.submitted_at || b.created_at || 0).getTime();
                return sortAsc ? da - db : db - da;
              });
            const { slice, totalPages, safePage, totalCount } = paginate(list);

            const countByStatus = (stKey) => {
              if (stKey === 'ALL') return baseList.length;
              if (stKey === 'NEEDS_INFORMATION') {
                return baseList.filter(a => ['NEEDS_INFORMATION', 'MORE_INFO_REQUIRED'].includes((a.application_status || '').toUpperCase())).length;
              }
              return baseList.filter(a => (a.application_status || 'PENDING').toUpperCase() === stKey).length;
            };

            return (
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', overflow: 'hidden' }}>
                {activeSection === 'all_apps' && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', padding: '12px 16px', borderBottom: `1px solid ${borderCol}`, background: '#F8FAFC' }}>
                    {[
                      { id: 'ALL', label: 'All Types' },
                      { id: 'SELLER', label: 'Seller Applications' },
                      { id: 'TECHNICIAN', label: 'Technician Applications' }
                    ].map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => { setAppTypeTab(tab.id); setPage(1); }}
                        className={appTypeTab === tab.id ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
                        style={appTypeTab === tab.id ? { background: accentBlue, color: '#FFFFFF' } : {}}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Dedicated Application Status Queue Tabs */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', padding: '12px 16px', borderBottom: `1px solid ${borderCol}`, background: '#FFFFFF' }}>
                  {[
                    { id: 'PENDING', label: 'Pending Applications' },
                    { id: 'UNDER_REVIEW', label: 'Under Review' },
                    { id: 'NEEDS_INFORMATION', label: 'Needs Information' },
                    { id: 'APPROVED', label: 'Approved' },
                    { id: 'REJECTED', label: 'Rejected' },
                    { id: 'ALL', label: 'All Applications' }
                  ].map(tab => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => { setStatusFilter(tab.id); setPage(1); }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '999px',
                          fontSize: '12.5px',
                          fontWeight: active ? 700 : 500,
                          background: active ? '#EFF6FF' : '#F8FAFC',
                          color: active ? accentBlue : textMuted,
                          border: active ? '1px solid #BFDBFE' : `1px solid ${borderCol}`,
                          cursor: 'pointer'
                        }}
                      >
                        {tab.label} ({countByStatus(tab.id)})
                      </button>
                    );
                  })}
                </div>

                {renderToolbar('Search applications by name, email, city, ID...', [
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'UNDER_REVIEW', label: 'Under Review' },
                  { value: 'NEEDS_INFORMATION', label: 'Needs Information' },
                  { value: 'APPROVED', label: 'Approved' },
                  { value: 'REJECTED', label: 'Rejected' },
                  { value: 'ALL', label: 'All Status' }
                ])}
                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {slice.length === 0 ? (
                    <div style={{ padding: '28px', textAlign: 'center', color: textMuted }}>No applications found.</div>
                  ) : slice.map(app => {
                    const isSeller = app._appType === 'SELLER';
                    return (
                    <div key={`${app._appType}-${app.id}`} style={{ padding: '16px', borderRadius: '10px', border: `1px solid ${borderCol}`, background: '#FAFAFA' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14.5px', color: textPrimary }}>
                            {app.full_name} • {isSeller ? `Seller (${app.seller_type})` : `Technician (${app.professional_title})`}
                          </div>
                          <div style={{ fontSize: '12.5px', color: textMuted }}>
                            {app.email} • {app.phone} • {app.city} • ID: {String(app.id).slice(0, 8)}
                          </div>
                        </div>
                        <StatusBadge status={app.application_status} />
                      </div>
                      <p style={{ fontSize: '13px', color: textPrimary, marginBottom: '10px' }}>
                        {isSeller ? app.description : app.service_description}
                      </p>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <button
                          type="button"
                          onClick={() => setReviewingApplication(app)}
                          className="btn btn-outline btn-sm"
                        >
                          <Eye size={13} /> Review &amp; Inspect
                        </button>
                        {(isSeller ? app.ownership_document_path : app.verification_document_path) && (
                          <button
                            type="button"
                            onClick={() => handleOpenPrivateDoc(isSeller ? 'seller-verifications' : 'technician-verifications', isSeller ? app.ownership_document_path : app.verification_document_path)}
                            className="btn btn-outline btn-sm"
                          >
                            <ExternalLink size={13} /> View Document
                          </button>
                        )}
                        <input
                          className="form-input"
                          style={{ flex: '1 1 200px', padding: '6px 10px', fontSize: '12.5px' }}
                          placeholder="Admin review notes..."
                          value={reviewNotes[app.id] || ''}
                          onChange={e => setReviewNotes(p => ({ ...p, [app.id]: e.target.value }))}
                        />
                        <button
                          type="button"
                          onClick={() => isSeller ? reviewSellerApplication(app.id, 'APPROVED', reviewNotes[app.id]) : reviewTechnicianApplication(app.id, 'APPROVED', reviewNotes[app.id])}
                          className="btn btn-primary btn-sm"
                          style={{ background: accentBlue }}
                        >
                          <CheckCircle2 size={13} /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewingApplication(app)}
                          className="btn btn-outline btn-sm"
                        >
                          Request Info
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDialog({
                            title: 'Reject Application',
                            message: `Reject ${app.full_name}'s application?`,
                            danger: true,
                            onConfirm: () => isSeller ? reviewSellerApplication(app.id, 'REJECTED', reviewNotes[app.id]) : reviewTechnicianApplication(app.id, 'REJECTED', reviewNotes[app.id])
                          })}
                          className="btn btn-outline btn-sm"
                          style={{ color: '#DC2626' }}
                        >
                          <XCircle size={13} /> Reject
                        </button>
                      </div>
                    </div>
                  );})}
                </div>
                {renderPagination(safePage, totalPages, totalCount)}
              </div>
            );
          })()}

          {/* ── 5. EQUIPMENT LISTINGS & PENDING APPROVALS ──────────── */}
          {(activeSection === 'pending_equipment' || activeSection === 'equipment') && (() => {
            const isPendingOnly = activeSection === 'pending_equipment';
            const filtered = equipment
              .filter(item => {
                const q = searchQuery.trim().toLowerCase();
                const matchQ = !q ||
                  (item.title || '').toLowerCase().includes(q) ||
                  (item.owner?.name || '').toLowerCase().includes(q) ||
                  String(item.id || '').toLowerCase().includes(q) ||
                  (item.category || '').toLowerCase().includes(q) ||
                  (item.city || '').toLowerCase().includes(q);
                const st = (item.status || '').toUpperCase();
                const matchSt = isPendingOnly
                  ? st === 'PENDING'
                  : (statusFilter === 'ALL' || st === statusFilter);
                return matchQ && matchSt;
              })
              .sort((a, b) => sortAsc ? (a.dailyRate || 0) - (b.dailyRate || 0) : (b.dailyRate || 0) - (a.dailyRate || 0));
            const { slice, totalPages, safePage, totalCount } = paginate(filtered);

            return (
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', overflow: 'hidden' }}>
                {renderToolbar(
                  'Search by product name, seller name, listing ID, category...',
                  isPendingOnly
                    ? [{ value: 'PENDING', label: 'Pending Only' }]
                    : [
                        { value: 'ALL', label: 'All Listings' },
                        { value: 'PENDING', label: 'Pending' },
                        { value: 'APPROVED', label: 'Approved' },
                        { value: 'REJECTED', label: 'Rejected' }
                      ]
                )}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#F8FAFC', borderBottom: `1px solid ${borderCol}`, color: textMuted, fontSize: '12px' }}>
                        <th style={{ padding: '11px 16px' }}>Equipment &amp; ID</th>
                        <th style={{ padding: '11px 16px' }}>Seller &amp; Location</th>
                        <th style={{ padding: '11px 16px' }}>Category</th>
                        <th style={{ padding: '11px 16px' }}>Rate / Deposit</th>
                        <th style={{ padding: '11px 16px' }}>Submitted</th>
                        <th style={{ padding: '11px 16px' }}>Status</th>
                        <th style={{ padding: '11px 16px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slice.length === 0 ? (
                        <tr><td colSpan={7} style={{ padding: '28px', textAlign: 'center', color: textMuted }}>No equipment listings found.</td></tr>
                      ) : slice.map(item => (
                        <tr key={item.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ width: '44px', height: '44px', borderRadius: '8px', overflow: 'hidden', flexShrink: 0, border: `1px solid ${borderCol}` }}>
                                <EquipmentImage item={item} />
                              </div>
                              <div>
                                <div style={{ fontWeight: 600, color: textPrimary }}>{item.title}</div>
                                <div style={{ fontSize: '11.5px', color: textMuted }}>
                                  {[item.brand, item.model].filter(Boolean).join(' ') || 'Listing'} • {String(item.id).slice(0, 8)}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ fontWeight: 500, color: textPrimary }}>{item.owner?.name || 'Verified Seller'}</div>
                            <div style={{ fontSize: '12px', color: textMuted }}>{item.location || item.city || 'India'}</div>
                          </td>
                          <td style={{ padding: '12px 16px', color: textMuted }}>{item.category}</td>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ fontWeight: 600 }}>₹{item.dailyRate}/day</div>
                            <div style={{ fontSize: '11.5px', color: textMuted }}>Deposit ₹{item.securityDeposit || 0}</div>
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '12px', color: textMuted }}>
                            {item.submitted_at ? new Date(item.submitted_at).toLocaleDateString('en-IN') : 'Recent'}
                          </td>
                          <td style={{ padding: '12px 16px' }}><StatusBadge status={item.status} /></td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              onClick={() => setReviewingEquipment(item)}
                              className="btn btn-primary btn-sm"
                              style={{ background: accentBlue, marginRight: '6px' }}
                            >
                              <Eye size={13} /> Review Listing
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDialog({
                                title: 'Remove Equipment Listing',
                                message: `Permanently delete "${item.title}"?`,
                                danger: true,
                                onConfirm: () => deleteEquipment(item.id)
                              })}
                              className="btn btn-ghost btn-sm"
                              style={{ color: '#DC2626' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {renderPagination(safePage, totalPages, totalCount)}
              </div>
            );
          })()}

          {/* ── 6. CATEGORIES & SERVICE CATEGORIES ──────────────────── */}
          {(activeSection === 'categories' || activeSection === 'service_categories') && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '14px' }}>
              {(activeSection === 'categories'
                ? RENTAL_CATEGORIES.filter(c => c.id !== 'all')
                : REPAIR_SERVICES
              ).map(cat => {
                const count = activeSection === 'categories'
                  ? equipment.filter(e => e.category === cat.id || e.category === cat.name).length
                  : technicians.filter(t => Array.isArray(t.categories) && t.categories.includes(cat.id)).length;
                return (
                  <div key={cat.id} style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '18px' }}>
                    <div style={{ fontWeight: 700, fontSize: '14.5px', color: textPrimary, marginBottom: '4px' }}>{cat.name}</div>
                    <div style={{ fontSize: '12.5px', color: textMuted }}>
                      {count} {activeSection === 'categories' ? 'listed items' : 'verified specialists'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── 7. RENTAL MANAGEMENT ────────────────────────────────── */}
          {activeSection === 'rentals' && (() => {
            const filtered = rentals.filter(r => {
              const q = searchQuery.trim().toLowerCase();
              const title = (r.equipmentTitle || r.equipment?.title || String(r.id)).toLowerCase();
              const st = (r.status || '').toUpperCase();
              return (!q || title.includes(q)) && (statusFilter === 'ALL' || st === statusFilter);
            });
            const { slice, totalPages, safePage, totalCount } = paginate(filtered);
            return (
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', overflow: 'hidden' }}>
                {renderToolbar('Search rentals...', [
                  { value: 'ALL', label: 'All Status' },
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'COMPLETED', label: 'Completed' },
                  { value: 'CANCELLED', label: 'Cancelled' }
                ])}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#F8FAFC', borderBottom: `1px solid ${borderCol}`, color: textMuted, fontSize: '12px' }}>
                        <th style={{ padding: '11px 16px' }}>Rental</th>
                        <th style={{ padding: '11px 16px' }}>Dates</th>
                        <th style={{ padding: '11px 16px' }}>Amount</th>
                        <th style={{ padding: '11px 16px' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slice.length === 0 ? (
                        <tr><td colSpan={4} style={{ padding: '28px', textAlign: 'center', color: textMuted }}>No rental orders recorded.</td></tr>
                      ) : slice.map(r => (
                        <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: 600 }}>{r.equipmentTitle || r.equipment?.title || `Rental #${String(r.id).slice(0, 8)}`}</td>
                          <td style={{ padding: '12px 16px', color: textMuted }}>{r.start_date || r.startDate || '—'} → {r.end_date || r.endDate || '—'}</td>
                          <td style={{ padding: '12px 16px', fontWeight: 600 }}>₹{Number(r.rental_price || r.totalAmount || 0).toLocaleString('en-IN')}</td>
                          <td style={{ padding: '12px 16px' }}><StatusBadge status={r.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {renderPagination(safePage, totalPages, totalCount)}
              </div>
            );
          })()}

          {/* ── 8. RENTAL DISPUTES ──────────────────────────────────── */}
          {activeSection === 'disputes' && (
            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '18px' }}>
              {disputes.length === 0 ? (
                <p style={{ fontSize: '13.5px', color: textMuted }}>No open disputes or reported accounts.</p>
              ) : disputes.map(d => (
                <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', padding: '14px 0', borderBottom: '1px solid #F1F5F9' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '14px' }}>{d.target_type}</div>
                    <div style={{ fontSize: '13px', color: textMuted }}>{d.reason}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <StatusBadge status={d.status} />
                    {d.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        onClick={() => setConfirmDialog({
                          title: 'Resolve Dispute',
                          message: 'Mark this dispute as resolved?',
                          onConfirm: () => resolveDisputeReport(d.id, 'RESOLVED', 'Resolved by Master Admin')
                        })}
                        className="btn btn-primary btn-sm"
                        style={{ background: accentBlue }}
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── 9. REPAIR REQUESTS ──────────────────────────────────── */}
          {activeSection === 'repairs' && (() => {
            const filtered = repairs.filter(r => {
              const q = searchQuery.trim().toLowerCase();
              const model = (r.deviceModel || r.device_model || '').toLowerCase();
              const st = (r.status || '').toUpperCase().replace(/\s+/g, '_');
              return (!q || model.includes(q)) && (statusFilter === 'ALL' || st === statusFilter);
            });
            const { slice, totalPages, safePage, totalCount } = paginate(filtered);
            return (
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', overflow: 'hidden' }}>
                {renderToolbar('Search repair requests...', [
                  { value: 'ALL', label: 'All Status' },
                  { value: 'REQUESTED', label: 'Requested' },
                  { value: 'TECHNICIAN_ASSIGNED', label: 'Assigned' },
                  { value: 'IN_PROGRESS', label: 'In Progress' },
                  { value: 'COMPLETED', label: 'Completed' }
                ])}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#F8FAFC', borderBottom: `1px solid ${borderCol}`, color: textMuted, fontSize: '12px' }}>
                        <th style={{ padding: '11px 16px' }}>Device</th>
                        <th style={{ padding: '11px 16px' }}>Location</th>
                        <th style={{ padding: '11px 16px' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slice.length === 0 ? (
                        <tr><td colSpan={3} style={{ padding: '28px', textAlign: 'center', color: textMuted }}>No repair requests found.</td></tr>
                      ) : slice.map(r => (
                        <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: 600 }}>{r.deviceModel || r.device_model || 'Device Repair'}</td>
                          <td style={{ padding: '12px 16px', color: textMuted }}>{r.location || '—'}</td>
                          <td style={{ padding: '12px 16px' }}><StatusBadge status={r.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {renderPagination(safePage, totalPages, totalCount)}
              </div>
            );
          })()}

          {/* ── 10. TECHNICIANS ─────────────────────────────────────── */}
          {activeSection === 'technicians' && (() => {
            const filtered = technicians.filter(t => {
              const q = searchQuery.trim().toLowerCase();
              return !q || (t.name || '').toLowerCase().includes(q) || (t.city || '').toLowerCase().includes(q);
            });
            const { slice, totalPages, safePage, totalCount } = paginate(filtered);
            return (
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', overflow: 'hidden' }}>
                {renderToolbar('Search technicians by name or city...')}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#F8FAFC', borderBottom: `1px solid ${borderCol}`, color: textMuted, fontSize: '12px' }}>
                        <th style={{ padding: '11px 16px' }}>Technician</th>
                        <th style={{ padding: '11px 16px' }}>City</th>
                        <th style={{ padding: '11px 16px' }}>Experience</th>
                        <th style={{ padding: '11px 16px' }}>Status</th>
                        <th style={{ padding: '11px 16px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slice.length === 0 ? (
                        <tr><td colSpan={5} style={{ padding: '28px', textAlign: 'center', color: textMuted }}>No technicians found.</td></tr>
                      ) : slice.map(t => (
                        <tr key={t.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: 600 }}>{t.name}</td>
                          <td style={{ padding: '12px 16px', color: textMuted }}>{t.city || '—'}</td>
                          <td style={{ padding: '12px 16px', color: textMuted }}>{t.yearsExperience || 0} yrs</td>
                          <td style={{ padding: '12px 16px' }}><StatusBadge status={t.status || t.verification_status} /></td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button type="button" onClick={() => openModal('techProfile', t)} className="btn btn-outline btn-sm" style={{ marginRight: '6px' }}>
                              <Eye size={13} /> Profile
                            </button>
                            {t.status !== 'Approved' && t.verification_status !== 'VERIFIED' && (
                              <button type="button" onClick={() => updateTechnicianStatus(t.id, 'Approved')} className="btn btn-primary btn-sm" style={{ background: accentBlue }}>
                                Verify
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {renderPagination(safePage, totalPages, totalCount)}
              </div>
            );
          })()}

          {/* ── 11. MESSAGES ────────────────────────────────────────── */}
          {activeSection === 'messages' && (
            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Active Conversations ({conversations.length})</h3>
                <button type="button" onClick={() => openModal('chat')} className="btn btn-primary btn-sm" style={{ background: accentBlue }}>
                  Open Chat Drawer
                </button>
              </div>
              {conversations.length === 0 ? (
                <p style={{ fontSize: '13.5px', color: textMuted }}>No conversations yet.</p>
              ) : conversations.map(c => (
                <div key={c.id} onClick={() => openModal('chat', c)} style={{ padding: '12px', borderRadius: '8px', border: `1px solid ${borderCol}`, marginBottom: '8px', cursor: 'pointer' }}>
                  <div style={{ fontWeight: 600, fontSize: '13.5px' }}>{c.title}</div>
                  <div style={{ fontSize: '12px', color: textMuted }}>{c.lastMessage || 'Open conversation'}</div>
                </div>
              ))}
            </div>
          )}

          {/* ── 12. ANNOUNCEMENTS ───────────────────────────────────── */}
          {activeSection === 'announcements' && (
            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '20px', maxWidth: '580px' }}>
              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!announcementForm.title.trim() || !announcementForm.message.trim()) return;
                const ok = await broadcastAnnouncement(announcementForm.title.trim(), announcementForm.message.trim());
                if (ok) {
                  setAnnouncementForm({ title: '', message: '' });
                  showToast('Announcement broadcasted to active users.', 'success');
                }
              }}>
                <div className="form-group">
                  <label className="form-label">Announcement Title</label>
                  <input className="form-input" value={announcementForm.title} onChange={e => setAnnouncementForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Scheduled Maintenance Notice" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Message</label>
                  <textarea className="form-textarea" value={announcementForm.message} onChange={e => setAnnouncementForm(p => ({ ...p, message: e.target.value }))} placeholder="Write announcement details..." required />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" style={{ background: accentBlue }}>
                  <Megaphone size={14} /> Broadcast Announcement
                </button>
              </form>
            </div>
          )}

          {/* ── 13. NOTIFICATIONS ───────────────────────────────────── */}
          {activeSection === 'notifications' && (
            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: textPrimary }}>
                  Admin Notification Feed ({notifications.length} total • {unreadNotifCount} unread)
                </h3>
                {notifications.some(n => !n.read) && (
                  <button type="button" onClick={markAllNotificationsRead} className="btn btn-outline btn-sm">Mark All Read</button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p style={{ fontSize: '13.5px', color: textMuted }}>No notifications yet.</p>
              ) : notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => markNotificationAsRead(n.id)}
                  style={{
                    padding: '14px',
                    borderRadius: '8px',
                    border: `1px solid ${n.read ? borderCol : '#BFDBFE'}`,
                    marginBottom: '8px',
                    background: n.read ? '#FFFFFF' : '#EFF6FF',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '13.5px', color: textPrimary }}>{n.title}</span>
                      {!n.read && <span style={{ fontSize: '11px', fontWeight: 700, color: accentBlue, background: '#DBEAFE', padding: '1px 7px', borderRadius: '999px' }}>Unread</span>}
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '3px' }}>{n.message}</div>
                    <div style={{ fontSize: '11.5px', color: textMuted, marginTop: '4px' }}>
                      {n.created_at ? new Date(n.created_at).toLocaleString('en-IN') : (n.time || 'Just now')}
                    </div>
                  </div>
                  {n.target_section && n.target_section !== 'dashboard' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markNotificationAsRead(n.id);
                        selectSection(n.target_section);
                      }}
                      className="btn btn-outline btn-sm"
                    >
                      {n.type === 'equipment_moderation' ? 'Review Listing →' : 'View Record →'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* ── 14. PAYMENTS & ESCROW ───────────────────────────────── */}
          {activeSection === 'payments' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '20px' }}>
                <div style={{ fontSize: '12.5px', color: textMuted }}>Completed Rental Volume</div>
                <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '6px' }}>₹{completedRevenue.toLocaleString('en-IN')}</div>
              </div>
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '20px' }}>
                <div style={{ fontSize: '12.5px', color: textMuted }}>Platform Commission Rate</div>
                <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '6px' }}>{platformSettings.platformCommissionPercent}%</div>
              </div>
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '20px' }}>
                <div style={{ fontSize: '12.5px', color: textMuted }}>Total Rental Orders</div>
                <div style={{ fontSize: '28px', fontWeight: 700, marginTop: '6px' }}>{rentals.length}</div>
              </div>
            </div>
          )}

          {/* ── 15. REPORTS & ANALYTICS ─────────────────────────────── */}
          {activeSection === 'analytics' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '20px' }}>
                <div style={{ fontSize: '12.5px', color: textMuted }}>Seller Approval Rate</div>
                <div style={{ fontSize: '26px', fontWeight: 700, marginTop: '6px' }}>
                  {sellerApplications.length ? `${Math.round((approvedSellersCount / sellerApplications.length) * 100)}%` : '0%'}
                </div>
              </div>
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '20px' }}>
                <div style={{ fontSize: '12.5px', color: textMuted }}>Equipment Approval Rate</div>
                <div style={{ fontSize: '26px', fontWeight: 700, marginTop: '6px' }}>
                  {equipment.length ? `${Math.round((activeEquipmentCount / equipment.length) * 100)}%` : '0%'}
                </div>
              </div>
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '20px' }}>
                <div style={{ fontSize: '12.5px', color: textMuted }}>Completed Repairs</div>
                <div style={{ fontSize: '26px', fontWeight: 700, marginTop: '6px' }}>
                  {repairs.filter(r => r.status === 'Completed' || r.status === 'COMPLETED').length}
                </div>
              </div>
            </div>
          )}

          {/* ── 16. AUDIT LOGS ──────────────────────────────────────── */}
          {activeSection === 'audit' && (() => {
            const filtered = auditLogs.filter(l => {
              const q = searchQuery.trim().toLowerCase();
              return !q || (l.action || '').toLowerCase().includes(q) || (l.target_table || '').toLowerCase().includes(q);
            });
            const { slice, totalPages, safePage, totalCount } = paginate(filtered);
            return (
              <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', overflow: 'hidden' }}>
                {renderToolbar('Search audit logs by action or table...')}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#F8FAFC', borderBottom: `1px solid ${borderCol}`, color: textMuted, fontSize: '12px' }}>
                        <th style={{ padding: '11px 16px' }}>Action</th>
                        <th style={{ padding: '11px 16px' }}>Target</th>
                        <th style={{ padding: '11px 16px' }}>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slice.length === 0 ? (
                        <tr><td colSpan={3} style={{ padding: '28px', textAlign: 'center', color: textMuted }}>No audit logs recorded yet.</td></tr>
                      ) : slice.map(log => (
                        <tr key={log.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: 600 }}>{log.action}</td>
                          <td style={{ padding: '12px 16px', color: textMuted }}>{log.target_table || 'system'} ({log.target_record_id || log.target_user_id || '—'})</td>
                          <td style={{ padding: '12px 16px', color: textMuted }}>{new Date(log.created_at).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {renderPagination(safePage, totalPages, totalCount)}
              </div>
            );
          })()}

          {/* ── 17. SETTINGS ────────────────────────────────────────── */}
          {activeSection === 'settings' && (
            <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '10px', padding: '22px', maxWidth: '520px' }}>
              <div className="form-group">
                <label className="form-label">Platform Commission (%)</label>
                <input
                  type="number"
                  className="form-input"
                  value={platformSettings.platformCommissionPercent}
                  onChange={e => updatePlatformSetting('platformCommissionPercent', Number(e.target.value))}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderTop: `1px solid #F1F5F9` }}>
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Auto-approve verified seller equipment</div>
                  <div style={{ fontSize: '12px', color: textMuted }}>Publish listings immediately without manual queue.</div>
                </div>
                <ToggleSwitch
                  checked={Boolean(platformSettings.autoApproveEquipment)}
                  onChange={(val) => updatePlatformSetting('autoApproveEquipment', val)}
                  ariaLabel="Auto-approve verified seller equipment"
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderTop: `1px solid #F1F5F9` }}>
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Maintenance Mode</div>
                  <div style={{ fontSize: '12px', color: textMuted }}>Display maintenance banner to non-admin users.</div>
                </div>
                <ToggleSwitch
                  checked={Boolean(platformSettings.maintenanceMode)}
                  onChange={(val) => updatePlatformSetting('maintenanceMode', val)}
                  ariaLabel="Maintenance Mode"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmDialog && (
        <div className="modal-overlay" onClick={() => setConfirmDialog(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px', padding: '24px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '8px' }}>{confirmDialog.title}</h3>
            <p style={{ fontSize: '13.5px', color: textMuted, marginBottom: '20px' }}>{confirmDialog.message}</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" onClick={() => setConfirmDialog(null)} className="btn btn-outline btn-sm">Cancel</button>
              <button
                type="button"
                onClick={() => { confirmDialog.onConfirm(); setConfirmDialog(null); }}
                className="btn btn-primary btn-sm"
                style={{ background: confirmDialog.danger ? '#DC2626' : accentBlue }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Details Modal */}
      {detailModal && (
        <div className="modal-overlay" onClick={() => setDetailModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '480px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>{detailModal.title}</h3>
              <button type="button" onClick={() => setDetailModal(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {detailModal.rows.map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', paddingBottom: '8px', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: textMuted }}>{k}</span>
                  <span style={{ fontWeight: 600, color: textPrimary }}>{String(v)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {reviewingEquipment && (
        <AdminEquipmentReviewModal
          item={reviewingEquipment}
          onClose={() => setReviewingEquipment(null)}
          onApprove={(id, checklist) => updateEquipmentStatus(id, 'APPROVED', null, checklist)}
          onReject={(id, reason, checklist) => updateEquipmentStatus(id, 'REJECTED', reason, checklist)}
        />
      )}

      {reviewingApplication && (
        <AdminApplicationReviewModal
          app={reviewingApplication}
          onClose={() => setReviewingApplication(null)}
          onReview={(targetApp, status, note) =>
            targetApp._appType === 'SELLER'
              ? reviewSellerApplication(targetApp.id, status, note)
              : reviewTechnicianApplication(targetApp.id, status, note)
          }
        />
      )}

      <style>{`
        @media (max-width: 960px) {
          .admin-desktop-sidebar {
            display: none !important;
          }
          .admin-main-wrap {
            margin-left: 0 !important;
          }
          .admin-mobile-topbar {
            display: flex !important;
          }
        }
      `}</style>
    </div>
  );
}
