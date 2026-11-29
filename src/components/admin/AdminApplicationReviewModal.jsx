import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Download,
  ExternalLink,
  Loader2,
  AlertCircle,
  FileText,
  ShieldCheck
} from 'lucide-react';
import { getSignedVerificationDocDetails } from '../../lib/storageHelper';

export default function AdminApplicationReviewModal({ app, onClose, onReview }) {
  const isSeller = app?._appType === 'SELLER';
  const bucket = isSeller ? 'seller-verifications' : 'technician-verifications';
  const docPath = isSeller ? app?.ownership_document_path : app?.verification_document_path;

  const [docState, setDocState] = useState({ loading: false, url: null, error: null, fileName: '' });
  const [actionMode, setActionMode] = useState(null); // null | 'APPROVE' | 'REJECT' | 'NEEDS_INFORMATION'
  const [notes, setNotes] = useState('');
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!app) return;
    let active = true;
    setActionMode(null);
    setNotes(app.admin_notes || '');
    setActionError('');

    if (!docPath) {
      setDocState({ loading: false, url: null, error: 'No verification document uploaded.', fileName: '' });
      return;
    }

    setDocState({ loading: true, url: null, error: null, fileName: '' });
    getSignedVerificationDocDetails(bucket, docPath).then(res => {
      if (!active) return;
      setDocState({ loading: false, url: res.url, error: res.error, fileName: res.fileName });
    });

    return () => { active = false; };
  }, [app, bucket, docPath]);

  if (!app) return null;

  const isPdf = (docState.fileName || docPath || '').toLowerCase().endsWith('.pdf');

  const handleDownload = async () => {
    if (!docState.url) return;
    try {
      const resp = await fetch(docState.url);
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = docState.fileName || 'verification-document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(docState.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleConfirmAction = async () => {
    setActionError('');
    if (actionMode === 'REJECT' && (!notes.trim() || notes.trim().length < 5)) {
      setActionError('Please enter a rejection reason (at least 5 characters) for the applicant.');
      return;
    }
    if (actionMode === 'NEEDS_INFORMATION' && (!notes.trim() || notes.trim().length < 5)) {
      setActionError('Please specify what additional information or document is required.');
      return;
    }

    const targetStatus = actionMode === 'APPROVE'
      ? 'APPROVED'
      : actionMode === 'REJECT'
        ? 'REJECTED'
        : actionMode === 'UNDER_REVIEW'
          ? 'UNDER_REVIEW'
          : 'NEEDS_INFORMATION';

    setSubmitting(true);
    const ok = await onReview(app, targetStatus, notes.trim());
    setSubmitting(false);
    if (ok !== false) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1200, padding: '20px' }}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '980px',
          width: '100%',
          maxHeight: '92vh',
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '16px 22px',
          borderBottom: '1px solid #E2E8F0',
          background: '#F8FAFC',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px'
        }}>
          <div>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isSeller ? 'Seller Application Review' : 'Technician Verification Review'} • ID: {String(app.id).slice(0, 12)}
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#1E293B', margin: '2px 0 0' }}>
              {app.full_name} — {app.application_status}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close application review"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              background: '#FFFFFF',
              color: '#475569',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={17} />
          </button>
        </div>

        {/* Body */}
        <div style={{
          padding: '22px',
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
          gap: '22px'
        }}>
          {/* LEFT: Applicant & Business Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px 16px', fontSize: '13px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div><span style={{ color: '#64748B' }}>Full Name:</span> <strong style={{ color: '#1E293B' }}>{app.full_name}</strong></div>
              <div><span style={{ color: '#64748B' }}>Email:</span> <strong style={{ color: '#1E293B' }}>{app.email}</strong></div>
              <div><span style={{ color: '#64748B' }}>Phone:</span> <strong style={{ color: '#1E293B' }}>{app.phone}</strong></div>
              <div><span style={{ color: '#64748B' }}>Location:</span> <strong style={{ color: '#1E293B' }}>{[app.city, app.state, app.pin_code].filter(Boolean).join(', ')}</strong></div>
              <div style={{ gridColumn: '1 / -1' }}><span style={{ color: '#64748B' }}>Address:</span> <strong style={{ color: '#1E293B' }}>{app.address}</strong></div>
              {isSeller ? (
                <>
                  <div><span style={{ color: '#64748B' }}>Seller Type:</span> <strong style={{ color: '#1E293B' }}>{app.seller_type}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Items Count:</span> <strong style={{ color: '#1E293B' }}>{app.equipment_count || 1}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Ownership Confirmed:</span> <strong style={{ color: '#1E293B' }}>{app.ownership_confirmed ? 'Yes' : 'No'}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Payout Preference:</span> <strong style={{ color: '#1E293B' }}>{[app.payout_method, app.payout_account_label].filter(Boolean).join(' • ') || 'Configure Later'}</strong></div>
                </>
              ) : (
                <>
                  <div><span style={{ color: '#64748B' }}>Title:</span> <strong style={{ color: '#1E293B' }}>{app.professional_title}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Experience:</span> <strong style={{ color: '#1E293B' }}>{app.years_experience || 0} yrs</strong></div>
                </>
              )}
              <div><span style={{ color: '#64748B' }}>Submitted:</span> <strong style={{ color: '#1E293B' }}>{(app.submitted_at || app.created_at) ? new Date(app.submitted_at || app.created_at).toLocaleString('en-IN') : 'Recent'}</strong></div>
              <div><span style={{ color: '#64748B' }}>Status:</span> <strong style={{ color: '#2563EB' }}>{app.application_status}</strong></div>
            </div>

            {isSeller && Array.isArray(app.equipment_categories) && app.equipment_categories.length > 0 && (
              <div>
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#1E293B', marginBottom: '6px' }}>Equipment Categories</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {app.equipment_categories.map(cat => (
                    <span key={cat} style={{ fontSize: '12px', fontWeight: 600, padding: '3px 10px', borderRadius: '999px', background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE' }}>
                      {cat}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#1E293B', marginBottom: '4px' }}>
                {isSeller ? 'Seller Description & Experience' : 'Service Description'}
              </div>
              <div style={{ fontSize: '13px', color: '#475569', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '10px 12px', lineHeight: 1.55 }}>
                <div>{isSeller ? app.description : app.service_description}</div>
                {isSeller && app.previous_experience && (
                  <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #F1F5F9' }}>
                    <strong>Previous Experience:</strong> {app.previous_experience}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Private Document Preview + Decision Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', overflow: 'hidden', background: '#F8FAFC' }}>
              <div style={{ padding: '10px 14px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>
                  <ShieldCheck size={16} color="#2563EB" />
                  <span>Ownership / ID Verification Document</span>
                </div>
                {docState.url && (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <a href={docState.url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                      <ExternalLink size={13} /> Open
                    </a>
                    <button type="button" onClick={handleDownload} className="btn btn-outline btn-sm">
                      <Download size={13} /> Download
                    </button>
                  </div>
                )}
              </div>

              <div style={{ minHeight: '240px', maxHeight: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px', background: '#FFFFFF' }}>
                {docState.loading ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: '#64748B', fontSize: '13px' }}>
                    <Loader2 size={24} className="animate-spin" color="#2563EB" />
                    <span>Generating authorized signed URL...</span>
                  </div>
                ) : docState.error ? (
                  <div style={{ textAlign: 'center', color: '#B91C1C', fontSize: '12.5px', maxWidth: '340px' }}>
                    <AlertCircle size={24} style={{ margin: '0 auto 8px' }} />
                    <div>{docState.error}</div>
                  </div>
                ) : !docState.url ? (
                  <div style={{ textAlign: 'center', color: '#64748B', fontSize: '13px' }}>
                    <FileText size={24} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    <div>No document attached.</div>
                  </div>
                ) : isPdf ? (
                  <iframe
                    src={docState.url}
                    title="Verification Document PDF"
                    style={{ width: '100%', height: '270px', border: 'none', borderRadius: '6px' }}
                  />
                ) : (
                  <img
                    src={docState.url}
                    alt="Applicant verification document"
                    style={{ maxWidth: '100%', maxHeight: '270px', objectFit: 'contain', borderRadius: '6px' }}
                  />
                )}
              </div>
            </div>

            {actionError && (
              <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: '12.5px', fontWeight: 600 }}>
                {actionError}
              </div>
            )}

            {actionMode && (
              <div style={{ padding: '12px', borderRadius: '10px', background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#1E293B', marginBottom: '6px' }}>
                  {actionMode === 'APPROVE'
                    ? 'Approval Notes (Optional)'
                    : actionMode === 'REJECT'
                      ? 'Rejection Reason (Required — visible to applicant) *'
                      : actionMode === 'UNDER_REVIEW'
                        ? 'Under Review Note (Optional)'
                        : 'Information Required (Required — sent to applicant) *'}
                </label>
                <textarea
                  className="form-textarea"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder={
                    actionMode === 'APPROVE'
                      ? 'Optional note for the applicant...'
                      : actionMode === 'REJECT'
                        ? 'Explain why the application could not be approved...'
                        : 'Specify which document or detail the applicant needs to update and resubmit...'
                  }
                  style={{ minHeight: '76px', marginBottom: '10px' }}
                />
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => { setActionMode(null); setActionError(''); }} className="btn btn-outline btn-sm" disabled={submitting}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmAction}
                    disabled={submitting}
                    className="btn btn-primary btn-sm"
                    style={{ background: actionMode === 'REJECT' ? '#DC2626' : '#2563EB', color: '#FFFFFF' }}
                  >
                    {submitting ? 'Saving...' : actionMode === 'APPROVE' ? 'Confirm Approve' : actionMode === 'REJECT' ? 'Confirm Reject' : actionMode === 'UNDER_REVIEW' ? 'Mark Under Review' : 'Send Request (NEEDS_INFORMATION)'}
                  </button>
                </div>
              </div>
            )}

            {/* Primary Decision Buttons */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto' }}>
              <button
                type="button"
                onClick={() => { setActionMode('APPROVE'); setActionError(''); }}
                className="btn btn-primary btn-sm"
                style={{ flex: 1, background: '#2563EB', color: '#FFFFFF' }}
              >
                <CheckCircle2 size={14} /> Approve
              </button>
              <button
                type="button"
                onClick={() => { setActionMode('UNDER_REVIEW'); setActionError(''); }}
                className="btn btn-outline btn-sm"
              >
                Under Review
              </button>
              <button
                type="button"
                onClick={() => { setActionMode('NEEDS_INFORMATION'); setActionError(''); }}
                className="btn btn-outline btn-sm"
                style={{ flex: 1 }}
              >
                <MessageSquare size={14} /> Request Information
              </button>
              <button
                type="button"
                onClick={() => { setActionMode('REJECT'); setActionError(''); }}
                className="btn btn-outline btn-sm"
                style={{ flex: 1, color: '#DC2626', borderColor: '#FCA5A5' }}
              >
                <XCircle size={14} /> Reject
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
