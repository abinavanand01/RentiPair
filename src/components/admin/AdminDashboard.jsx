import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getSignedVerificationDocUrl } from '../../lib/storageHelper';
import {
  ShieldAlert,
  Users,
  Wrench,
  Layers,
  Box,
  FileCheck,
  CheckCircle,
  XCircle,
  AlertTriangle,
  CreditCard,
  Sliders,
  Ban,
  FileText,
  Store,
  Activity,
  MessageSquareWarning,
  ExternalLink
} from 'lucide-react';

export default function AdminDashboard() {
  const {
    currentUser,
    isMasterAdmin,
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
    updateEquipmentStatus,
    deleteEquipment,
    reviewSellerApplication,
    reviewTechnicianApplication,
    suspendOrReactivateUser,
    updatePlatformSetting,
    resolveDisputeReport,
    showToast,
    navigateTo,
    pageParams
  } = useApp();

  const [activeSection, setActiveSection] = useState(pageParams?.section || 'overview');
  const [reviewNotes, setReviewNotes] = useState({});

  // Strict frontend guard (enforced server-side by Supabase RLS & RPCs as well)
  if (!currentUser || !isMasterAdmin) {
    return (
      <div style={{ minHeight: 'calc(100vh - 86px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', textAlign: 'center' }}>
        <ShieldAlert size={40} color="#111111" style={{ marginBottom: '12px' }} />
        <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#111111', marginBottom: '8px' }}>
          Master Admin Access Required
        </h2>
        <p style={{ fontSize: '14px', color: '#525252', maxWidth: '420px', marginBottom: '20px' }}>
          This area is restricted to authorized RentiPair Master Administrators.
        </p>
        <button onClick={() => navigateTo('home')} className="btn btn-primary">
          Return Home
        </button>
      </div>
    );
  }

  const usersList = allProfiles.length > 0
    ? allProfiles
    : [{
        id: currentUser.id,
        full_name: currentUser.name,
        email: currentUser.email,
        city: currentUser.city,
        is_admin: currentUser.isAdmin,
        account_status: currentUser.accountStatus || 'ACTIVE'
      }];

  const pendingSellerApps = sellerApplications.filter(a => a.application_status === 'PENDING' || a.application_status === 'UNDER_REVIEW');
  const pendingTechApps = technicianApplications.filter(a => a.application_status === 'PENDING' || a.application_status === 'UNDER_REVIEW');
  const pendingEquipment = equipment.filter(e => e.status === 'Pending' || e.status === 'PENDING');
  const totalRevenue = rentals
    .filter(r => r.status === 'Completed' || r.status === 'COMPLETED')
    .reduce((sum, r) => sum + Number(r.rental_price || r.totalAmount || 0), 0);

  const handleOpenPrivateDoc = async (bucket, path) => {
    if (!path) {
      showToast('No document path attached.', 'info');
      return;
    }
    const url = await getSignedVerificationDocUrl(bucket, path);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      showToast(`Document reference: ${path}`, 'info');
    }
  };

  const modules = [
    { id: 'overview', label: 'Platform Overview', icon: Activity },
    { id: 'users', label: 'User Management', icon: Users, count: usersList.length },
    { id: 'seller_apps', label: 'Seller Applications', icon: Store, count: pendingSellerApps.length },
    { id: 'tech_apps', label: 'Technician Applications', icon: Wrench, count: pendingTechApps.length },
    { id: 'eq_approval', label: 'Equipment Approval', icon: FileCheck, count: pendingEquipment.length },
    { id: 'equipment', label: 'Equipment Management', icon: Box, count: equipment.length },
    { id: 'rentals', label: 'Rental Management', icon: Layers, count: rentals.length },
    { id: 'repairs', label: 'Repair Management', icon: Wrench, count: repairs.length },
    { id: 'payments', label: 'Payments & Transactions', icon: CreditCard },
    { id: 'reports', label: 'Reviews & Reports', icon: MessageSquareWarning },
    { id: 'disputes', label: 'Dispute Management', icon: AlertTriangle, count: disputes.filter(d => d.status === 'OPEN').length },
    { id: 'verifications', label: 'Verification Management', icon: FileCheck },
    { id: 'settings', label: 'Platform Settings', icon: Sliders },
    { id: 'audit', label: 'Audit Logs', icon: FileText, count: auditLogs.length }
  ];

  return (
    <div style={{ background: '#F7F7F7', minHeight: 'calc(100vh - 86px)', padding: '28px 0 80px' }}>
      <div className="container">
        {/* Header */}
        <div style={{
          background: '#FFFFFF',
          borderRadius: '18px',
          border: '1px solid #E5E5E5',
          padding: '22px 26px',
          marginBottom: '22px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: '#111111',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <ShieldAlert size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: '21px', fontWeight: 800, color: '#111111', margin: 0 }}>
                Master Admin Dashboard
              </h1>
              <p style={{ fontSize: '13px', color: '#525252', marginTop: '2px' }}>
                Signed in as {currentUser.name} • Database-backed RBAC &amp; Audit Control
              </p>
            </div>
          </div>

          <button onClick={() => navigateTo('dashboard')} className="btn btn-outline btn-sm">
            View User Mode
          </button>
        </div>

        {/* Layout: Sidebar + Content */}
        <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr', gap: '20px', alignItems: 'start' }} className="dashboard-grid">
          {/* Sidebar */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E5E5E5',
            borderRadius: '16px',
            padding: '10px',
            boxShadow: 'var(--shadow-xs)'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {modules.map(m => {
                const Icon = m.icon;
                const active = activeSection === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setActiveSection(m.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      fontSize: '13px',
                      fontWeight: active ? 700 : 500,
                      background: active ? '#111111' : 'transparent',
                      color: active ? '#FFFFFF' : '#525252',
                      textAlign: 'left',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                      <Icon size={15} />
                      <span>{m.label}</span>
                    </span>
                    {m.count !== undefined && m.count > 0 && (
                      <span style={{
                        fontSize: '11px',
                        padding: '1px 7px',
                        borderRadius: '999px',
                        background: active ? '#FFFFFF' : '#F4F4F5',
                        color: '#111111',
                        fontWeight: 700
                      }}>
                        {m.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Content Panel */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #E5E5E5',
            borderRadius: '18px',
            padding: '24px',
            boxShadow: 'var(--shadow-sm)',
            minHeight: '520px'
          }}>
            {/* 1. PLATFORM OVERVIEW */}
            {activeSection === 'overview' && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '16px' }}>Platform Overview</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px', marginBottom: '24px' }}>
                  {[
                    { label: 'Registered Users', val: usersList.length },
                    { label: 'Pending Sellers', val: pendingSellerApps.length },
                    { label: 'Pending Technicians', val: pendingTechApps.length },
                    { label: 'Pending Equipment', val: pendingEquipment.length },
                    { label: 'Active Rentals', val: rentals.filter(r => r.status === 'Active' || r.status === 'ACTIVE').length },
                    { label: 'Repair Requests', val: repairs.length },
                    { label: 'Completed Revenue', val: `₹${totalRevenue.toLocaleString('en-IN')}` }
                  ].map(stat => (
                    <div key={stat.label} style={{ background: '#F7F7F7', border: '1px solid #E5E5E5', borderRadius: '14px', padding: '16px' }}>
                      <div style={{ fontSize: '12px', color: '#525252', fontWeight: 600 }}>{stat.label}</div>
                      <div style={{ fontSize: '24px', fontWeight: 800, color: '#111111', marginTop: '4px' }}>{stat.val}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. USER MANAGEMENT */}
            {activeSection === 'users' && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '16px' }}>User Management ({usersList.length})</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {usersList.map(u => (
                    <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', padding: '14px', borderRadius: '12px', border: '1px solid #E5E5E5', background: '#FAFAFA' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: '#111111' }}>
                          {u.full_name || u.name || 'User'} {u.is_admin ? '(MASTER_ADMIN)' : ''}
                        </div>
                        <div style={{ fontSize: '12.5px', color: '#525252' }}>
                          {u.email || u.id} • {u.city || 'India'} • Status: <strong>{u.account_status || 'ACTIVE'}</strong>
                        </div>
                      </div>
                      {!u.is_admin && (
                        <button
                          onClick={() => suspendOrReactivateUser(u.id, (u.account_status === 'SUSPENDED') ? 'ACTIVE' : 'SUSPENDED', 'Admin moderation')}
                          className="btn btn-outline btn-sm"
                        >
                          <Ban size={14} />
                          <span>{u.account_status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. SELLER APPLICATIONS */}
            {activeSection === 'seller_apps' && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '16px' }}>
                  Seller Applications ({sellerApplications.length})
                </h2>
                {sellerApplications.length === 0 ? (
                  <p style={{ fontSize: '14px', color: '#525252' }}>No seller applications submitted yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {sellerApplications.map(app => (
                      <div key={app.id} style={{ padding: '16px', borderRadius: '14px', border: '1px solid #E5E5E5', background: '#FAFAFA' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: '15px', color: '#111111' }}>{app.full_name} ({app.seller_type})</div>
                            <div style={{ fontSize: '12.5px', color: '#525252' }}>{app.email} • {app.phone} • {app.city}, {app.state}</div>
                          </div>
                          <span className="badge badge-neutral">{app.application_status}</span>
                        </div>
                        <p style={{ fontSize: '13px', color: '#111111', marginBottom: '8px' }}>{app.description}</p>
                        <div style={{ fontSize: '12px', color: '#525252', marginBottom: '10px' }}>
                          Categories: {(app.equipment_categories || []).join(', ')} • Items: {app.equipment_count}
                        </div>
                        {app.ownership_document_path && (
                          <button onClick={() => handleOpenPrivateDoc('seller-verifications', app.ownership_document_path)} className="btn btn-ghost btn-sm" style={{ marginBottom: '10px' }}>
                            <ExternalLink size={13} /> View Ownership Document
                          </button>
                        )}
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                          <input
                            className="form-input"
                            style={{ flex: '1 1 200px', padding: '7px 12px', fontSize: '12.5px' }}
                            placeholder="Review notes (optional)"
                            value={reviewNotes[app.id] || ''}
                            onChange={e => setReviewNotes(prev => ({ ...prev, [app.id]: e.target.value }))}
                          />
                          <button onClick={() => reviewSellerApplication(app.id, 'APPROVED', reviewNotes[app.id])} className="btn btn-primary btn-sm">
                            <CheckCircle size={14} /> Approve
                          </button>
                          <button onClick={() => reviewSellerApplication(app.id, 'MORE_INFO_REQUIRED', reviewNotes[app.id] || 'Please provide additional ownership details.')} className="btn btn-outline btn-sm">
                            Request More Info
                          </button>
                          <button onClick={() => reviewSellerApplication(app.id, 'REJECTED', reviewNotes[app.id])} className="btn btn-outline btn-sm" style={{ color: '#DC2626' }}>
                            <XCircle size={14} /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. TECHNICIAN APPLICATIONS */}
            {activeSection === 'tech_apps' && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '16px' }}>
                  Technician Applications ({technicianApplications.length})
                </h2>
                {technicianApplications.length === 0 ? (
                  <p style={{ fontSize: '14px', color: '#525252' }}>No technician applications submitted yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {technicianApplications.map(app => (
                      <div key={app.id} style={{ padding: '16px', borderRadius: '14px', border: '1px solid #E5E5E5', background: '#FAFAFA' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: '15px', color: '#111111' }}>{app.full_name} — {app.professional_title}</div>
                            <div style={{ fontSize: '12.5px', color: '#525252' }}>{app.email} • {app.city} • {app.years_experience} yrs exp</div>
                          </div>
                          <span className="badge badge-neutral">{app.application_status}</span>
                        </div>
                        <p style={{ fontSize: '13px', color: '#111111', marginBottom: '8px' }}>{app.service_description}</p>
                        {app.verification_document_path && (
                          <button onClick={() => handleOpenPrivateDoc('technician-verifications', app.verification_document_path)} className="btn btn-ghost btn-sm" style={{ marginBottom: '10px' }}>
                            <ExternalLink size={13} /> View Verification Document
                          </button>
                        )}
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                          <input
                            className="form-input"
                            style={{ flex: '1 1 200px', padding: '7px 12px', fontSize: '12.5px' }}
                            placeholder="Review notes (optional)"
                            value={reviewNotes[app.id] || ''}
                            onChange={e => setReviewNotes(prev => ({ ...prev, [app.id]: e.target.value }))}
                          />
                          <button onClick={() => reviewTechnicianApplication(app.id, 'APPROVED', reviewNotes[app.id])} className="btn btn-primary btn-sm">
                            <CheckCircle size={14} /> Approve
                          </button>
                          <button onClick={() => reviewTechnicianApplication(app.id, 'MORE_INFO_REQUIRED', reviewNotes[app.id] || 'Additional verification document required.')} className="btn btn-outline btn-sm">
                            Request Docs
                          </button>
                          <button onClick={() => reviewTechnicianApplication(app.id, 'REJECTED', reviewNotes[app.id])} className="btn btn-outline btn-sm" style={{ color: '#DC2626' }}>
                            <XCircle size={14} /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 5 & 6. EQUIPMENT APPROVAL & MANAGEMENT */}
            {(activeSection === 'eq_approval' || activeSection === 'equipment') && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '16px' }}>
                  {activeSection === 'eq_approval' ? `Pending Equipment Approvals (${pendingEquipment.length})` : `All Equipment Listings (${equipment.length})`}
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(activeSection === 'eq_approval' ? pendingEquipment : equipment).map(item => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', padding: '14px', borderRadius: '12px', border: '1px solid #E5E5E5', background: '#FAFAFA' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: '#111111' }}>{item.title}</div>
                        <div style={{ fontSize: '12.5px', color: '#525252' }}>{item.category} • {item.city} • ₹{item.dailyRate}/day • Status: <strong>{item.status}</strong></div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {item.status !== 'Approved' && item.status !== 'APPROVED' && (
                          <button onClick={() => updateEquipmentStatus(item.id, 'Approved')} className="btn btn-primary btn-sm">Approve</button>
                        )}
                        {item.status !== 'Rejected' && item.status !== 'REJECTED' && (
                          <button onClick={() => updateEquipmentStatus(item.id, 'Rejected')} className="btn btn-outline btn-sm">Reject</button>
                        )}
                        <button onClick={() => deleteEquipment(item.id)} className="btn btn-ghost btn-sm" style={{ color: '#DC2626' }}>Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. RENTAL MANAGEMENT */}
            {activeSection === 'rentals' && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '16px' }}>Rental Transactions ({rentals.length})</h2>
                {rentals.length === 0 ? <p style={{ color: '#525252' }}>No rentals recorded yet.</p> : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {rentals.map(r => (
                      <div key={r.id} style={{ padding: '14px', borderRadius: '12px', border: '1px solid #E5E5E5', background: '#FAFAFA' }}>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: '#111111' }}>{r.equipmentTitle || r.equipment?.title || `Rental ${String(r.id).slice(0, 8)}`}</div>
                        <div style={{ fontSize: '12.5px', color: '#525252' }}>Status: {r.status} • ₹{Number(r.rental_price || r.totalAmount || 0).toLocaleString('en-IN')}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 8. REPAIR MANAGEMENT */}
            {activeSection === 'repairs' && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '16px' }}>Repair Requests ({repairs.length})</h2>
                {repairs.length === 0 ? <p style={{ color: '#525252' }}>No repair requests recorded yet.</p> : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {repairs.map(r => (
                      <div key={r.id} style={{ padding: '14px', borderRadius: '12px', border: '1px solid #E5E5E5', background: '#FAFAFA' }}>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: '#111111' }}>{r.deviceModel || r.device_model || 'Device Repair'}</div>
                        <div style={{ fontSize: '12.5px', color: '#525252' }}>Status: {r.status} • {r.location}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 9. PAYMENTS & TRANSACTIONS */}
            {activeSection === 'payments' && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '12px' }}>Payments &amp; Escrow Overview</h2>
                <div style={{ background: '#F7F7F7', border: '1px solid #E5E5E5', borderRadius: '14px', padding: '18px' }}>
                  <div style={{ fontSize: '13px', color: '#525252' }}>Completed Rental Volume</div>
                  <div style={{ fontSize: '28px', fontWeight: 800, color: '#111111', marginTop: '4px' }}>₹{totalRevenue.toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: '12.5px', color: '#525252', marginTop: '6px' }}>
                    Platform Commission Rate: {platformSettings.platformCommissionPercent}%
                  </div>
                </div>
              </div>
            )}

            {/* 10 & 11. REVIEWS, REPORTS & DISPUTES */}
            {(activeSection === 'reports' || activeSection === 'disputes') && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '16px' }}>
                  {activeSection === 'reports' ? 'Reviews & Reported Accounts' : 'Dispute Management'}
                </h2>
                {disputes.length === 0 ? (
                  <p style={{ fontSize: '14px', color: '#525252' }}>No open reports or disputes.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {disputes.map(d => (
                      <div key={d.id} style={{ padding: '14px', borderRadius: '12px', border: '1px solid #E5E5E5', background: '#FAFAFA', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px', color: '#111111' }}>{d.target_type} • {d.status}</div>
                          <div style={{ fontSize: '13px', color: '#525252' }}>{d.reason}</div>
                        </div>
                        {d.status !== 'RESOLVED' && (
                          <button onClick={() => resolveDisputeReport(d.id, 'RESOLVED', 'Resolved by Master Admin')} className="btn btn-primary btn-sm">
                            Resolve
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 12. VERIFICATION MANAGEMENT */}
            {activeSection === 'verifications' && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '12px' }}>Verification Management</h2>
                <p style={{ fontSize: '13.5px', color: '#525252', marginBottom: '16px' }}>
                  Approved Technicians: {technicians.filter(t => t.status === 'Approved' || t.verification_status === 'VERIFIED').length} •
                  Approved Sellers: {sellerApplications.filter(a => a.application_status === 'APPROVED').length}
                </p>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button onClick={() => setActiveSection('seller_apps')} className="btn btn-outline btn-sm">Review Seller Applications ({pendingSellerApps.length})</button>
                  <button onClick={() => setActiveSection('tech_apps')} className="btn btn-outline btn-sm">Review Technician Applications ({pendingTechApps.length})</button>
                </div>
              </div>
            )}

            {/* 13. PLATFORM SETTINGS */}
            {activeSection === 'settings' && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '16px' }}>Platform Settings</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '460px' }}>
                  <div className="form-group">
                    <label className="form-label">Platform Commission (%)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={platformSettings.platformCommissionPercent}
                      onChange={e => updatePlatformSetting('platformCommissionPercent', Number(e.target.value))}
                    />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(platformSettings.autoApproveEquipment)}
                      onChange={e => updatePlatformSetting('autoApproveEquipment', e.target.checked)}
                    />
                    <span>Auto-approve equipment from verified sellers</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(platformSettings.maintenanceMode)}
                      onChange={e => updatePlatformSetting('maintenanceMode', e.target.checked)}
                    />
                    <span>Maintenance Mode</span>
                  </label>
                </div>
              </div>
            )}

            {/* 14. AUDIT LOGS */}
            {activeSection === 'audit' && (
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111111', marginBottom: '16px' }}>Admin Audit Logs ({auditLogs.length})</h2>
                {auditLogs.length === 0 ? (
                  <p style={{ fontSize: '14px', color: '#525252' }}>No administrative actions logged yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {auditLogs.map(log => (
                      <div key={log.id} style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #E5E5E5', background: '#FAFAFA', fontSize: '13px' }}>
                        <div style={{ fontWeight: 700, color: '#111111' }}>{log.action}</div>
                        <div style={{ fontSize: '12px', color: '#525252' }}>
                          Target: {log.target_table || 'system'} ({log.target_record_id || log.target_user_id || '—'}) • {new Date(log.created_at).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
