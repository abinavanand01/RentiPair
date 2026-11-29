import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  MapPin,
  Calendar,
  Tag,
  ShieldCheck
} from 'lucide-react';
import { getSignedEquipmentImageUrl } from '../../lib/storageHelper';

const CHECKLIST_ITEMS = [
  { key: 'imagesClear', label: 'Product images are clear' },
  { key: 'appearsGenuine', label: 'Product appears genuine' },
  { key: 'descriptionMatches', label: 'Description matches the images' },
  { key: 'conditionAccurate', label: 'Equipment condition is adequately represented' },
  { key: 'rentalInfoComplete', label: 'Rental information is complete' },
  { key: 'noProhibitedContent', label: 'No obvious prohibited or suspicious content' }
];

export default function AdminEquipmentReviewModal({ item, onClose, onApprove, onReject }) {
  const rawImages = Array.isArray(item?.images) && item.images.length > 0
    ? item.images
    : item?.image
      ? [item.image]
      : [];

  const [resolvedUrls, setResolvedUrls] = useState([]);
  const [loadingImages, setLoadingImages] = useState(true);
  const [failedIndices, setFailedIndices] = useState({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [checklist, setChecklist] = useState({
    imagesClear: false,
    appearsGenuine: false,
    descriptionMatches: false,
    conditionAccurate: false,
    rentalInfoComplete: false,
    noProhibitedContent: false
  });
  const [confirmingApprove, setConfirmingApprove] = useState(false);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingImages(true);
    setFailedIndices({});
    setActiveIndex(0);
    setZoomLevel(1);

    Promise.all(
      rawImages.map(async (pathOrUrl) => {
        const signed = await getSignedEquipmentImageUrl(pathOrUrl, 900);
        return signed || pathOrUrl;
      })
    ).then(urls => {
      if (!active) return;
      setResolvedUrls(urls);
      setLoadingImages(false);
    }).catch(() => {
      if (!active) return;
      setResolvedUrls(rawImages);
      setLoadingImages(false);
    });

    return () => { active = false; };
  }, [item?.id]);

  if (!item) return null;

  const activeUrl = resolvedUrls[activeIndex] || '';
  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex < resolvedUrls.length - 1;

  const handleApproveClick = async () => {
    setActionError('');
    if (!confirmingApprove) {
      setConfirmingApprove(true);
      setShowRejectBox(false);
      return;
    }
    setSubmitting(true);
    const ok = await onApprove(item.id, checklist);
    setSubmitting(false);
    if (ok) onClose();
  };

  const handleRejectClick = async () => {
    setActionError('');
    if (!showRejectBox) {
      setShowRejectBox(true);
      setConfirmingApprove(false);
      return;
    }
    if (!rejectionReason.trim() || rejectionReason.trim().length < 5) {
      setActionError('Please enter a clear rejection reason (at least 5 characters) for the seller.');
      return;
    }
    setSubmitting(true);
    const ok = await onReject(item.id, rejectionReason.trim(), checklist);
    setSubmitting(false);
    if (ok) onClose();
  };

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{ zIndex: 1200, padding: isFullscreen ? 0 : '20px' }}
    >
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: isFullscreen ? '100vw' : '1060px',
          width: '100%',
          maxHeight: isFullscreen ? '100vh' : '92vh',
          height: isFullscreen ? '100vh' : 'auto',
          borderRadius: isFullscreen ? 0 : '14px',
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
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
              Equipment Verification &amp; Moderation • ID: {String(item.id).slice(0, 12)}
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#111827', margin: '2px 0 0' }}>
              {item.title}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setIsFullscreen(p => !p)}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="btn btn-outline btn-sm"
            >
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close review modal"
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
        </div>

        {/* Body */}
        <div style={{
          padding: '22px',
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '24px'
        }}>
          {/* LEFT: Full Product Image Gallery */}
          <div>
            <div style={{
              position: 'relative',
              background: '#0F172A',
              borderRadius: '12px',
              overflow: 'hidden',
              height: isFullscreen ? '58vh' : '360px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid #E2E8F0'
            }}>
              {loadingImages ? (
                <div style={{ color: '#E2E8F0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                  <Loader2 size={28} className="animate-spin" />
                  <span style={{ fontSize: '13px' }}>Loading authorized images...</span>
                </div>
              ) : resolvedUrls.length === 0 ? (
                <div style={{ color: '#94A3B8', fontSize: '13.5px' }}>No product images uploaded.</div>
              ) : failedIndices[activeIndex] ? (
                <div style={{ color: '#FCA5A5', textAlign: 'center', padding: '20px', fontSize: '13px' }}>
                  <AlertCircle size={26} style={{ margin: '0 auto 8px' }} />
                  <div>Failed to load image #{activeIndex + 1}. Check Storage permissions.</div>
                </div>
              ) : (
                <img
                  src={activeUrl}
                  alt={`${item.title} photo ${activeIndex + 1}`}
                  onError={() => setFailedIndices(p => ({ ...p, [activeIndex]: true }))}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    transform: `scale(${zoomLevel})`,
                    transition: 'transform 0.2s ease'
                  }}
                />
              )}

              {/* Image Navigation & Zoom Overlay */}
              {resolvedUrls.length > 0 && (
                <>
                  <div style={{
                    position: 'absolute',
                    top: '12px',
                    left: '12px',
                    background: 'rgba(15, 23, 42, 0.78)',
                    color: '#FFFFFF',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 600
                  }}>
                    Photo {activeIndex + 1} of {resolvedUrls.length}
                  </div>

                  <div style={{ position: 'absolute', top: '12px', right: '12px', display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setZoomLevel(z => Math.max(1, Number((z - 0.5).toFixed(1))))}
                      aria-label="Zoom out"
                      style={{ background: 'rgba(15,23,42,0.78)', color: '#FFFFFF', padding: '6px', borderRadius: '8px' }}
                    >
                      <ZoomOut size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoomLevel(z => Math.min(2.5, Number((z + 0.5).toFixed(1))))}
                      aria-label="Zoom in"
                      style={{ background: 'rgba(15,23,42,0.78)', color: '#FFFFFF', padding: '6px', borderRadius: '8px' }}
                    >
                      <ZoomIn size={16} />
                    </button>
                  </div>

                  {hasPrev && (
                    <button
                      type="button"
                      onClick={() => { setActiveIndex(i => i - 1); setZoomLevel(1); }}
                      aria-label="Previous image"
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'rgba(15,23,42,0.78)',
                        color: '#FFFFFF',
                        width: '36px',
                        height: '36px',
                        borderRadius: '999px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <ChevronLeft size={20} />
                    </button>
                  )}

                  {hasNext && (
                    <button
                      type="button"
                      onClick={() => { setActiveIndex(i => i + 1); setZoomLevel(1); }}
                      aria-label="Next image"
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'rgba(15,23,42,0.78)',
                        color: '#FFFFFF',
                        width: '36px',
                        height: '36px',
                        borderRadius: '999px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <ChevronRight size={20} />
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Thumbnails */}
            {resolvedUrls.length > 1 && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                {resolvedUrls.map((url, idx) => (
                  <button
                    key={`${idx}-${url.slice(0, 20)}`}
                    type="button"
                    onClick={() => { setActiveIndex(idx); setZoomLevel(1); }}
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      border: idx === activeIndex ? '2px solid #2563EB' : '1px solid #E2E8F0',
                      padding: 0,
                      background: '#F8FAFC'
                    }}
                  >
                    <img
                      src={url}
                      alt={`Thumbnail ${idx + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Details, Verification Checklist & Decision */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Key Metadata */}
            <div style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '10px',
              padding: '14px 16px',
              fontSize: '13px',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px'
            }}>
              <div><span style={{ color: '#64748B' }}>Seller:</span> <strong style={{ color: '#111827' }}>{item.owner?.name || 'Verified Seller'}</strong></div>
              <div><span style={{ color: '#64748B' }}>Category:</span> <strong style={{ color: '#111827' }}>{item.category}</strong></div>
              <div><span style={{ color: '#64748B' }}>Brand / Model:</span> <strong style={{ color: '#111827' }}>{[item.brand, item.model].filter(Boolean).join(' ') || 'N/A'}</strong></div>
              <div><span style={{ color: '#64748B' }}>Condition:</span> <strong style={{ color: '#111827' }}>{item.condition || 'Good'}</strong></div>
              <div><span style={{ color: '#64748B' }}>Daily Rate:</span> <strong style={{ color: '#111827' }}>₹{item.dailyRate}/day</strong></div>
              <div><span style={{ color: '#64748B' }}>Security Deposit:</span> <strong style={{ color: '#111827' }}>₹{item.securityDeposit || 0}</strong></div>
              <div><span style={{ color: '#64748B' }}>Location:</span> <strong style={{ color: '#111827' }}>{item.location}, {item.city}</strong></div>
              <div><span style={{ color: '#64748B' }}>Submitted:</span> <strong style={{ color: '#111827' }}>{item.submitted_at ? new Date(item.submitted_at).toLocaleDateString('en-IN') : 'Recent'}</strong></div>
              {item.purchase_year && <div><span style={{ color: '#64748B' }}>Purchase Year:</span> <strong style={{ color: '#111827' }}>{item.purchase_year}</strong></div>}
              {item.serial_number && <div><span style={{ color: '#64748B' }}>Serial No:</span> <strong style={{ color: '#111827' }}>{item.serial_number}</strong></div>}
            </div>

            {/* Description */}
            <div>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#111827', marginBottom: '4px' }}>Seller Description</div>
              <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.55, margin: 0, background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '10px 12px' }}>
                {item.description || 'No description provided.'}
              </p>
            </div>

            {/* Admin Verification Checklist */}
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: '#111827', marginBottom: '10px' }}>
                <ShieldCheck size={16} color="#2563EB" />
                <span>Administrator Inspection Checklist</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '7px' }}>
                {CHECKLIST_ITEMS.map(c => (
                  <label key={c.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(checklist[c.key])}
                      onChange={e => setChecklist(p => ({ ...p, [c.key]: e.target.checked }))}
                      style={{ accentColor: '#2563EB', width: '15px', height: '15px' }}
                    />
                    <span>{c.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {actionError && (
              <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: '12.5px', fontWeight: 600 }}>
                {actionError}
              </div>
            )}

            {confirmingApprove && (
              <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#EFF6FF', border: '1px solid #BFDBFE', color: '#1E40AF', fontSize: '12.5px', fontWeight: 600 }}>
                Confirm approval: Click &ldquo;Confirm Approve Listing&rdquo; below to publish &ldquo;{item.title}&rdquo; to the public marketplace.
              </div>
            )}

            {showRejectBox && (
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#B91C1C', marginBottom: '6px' }}>
                  Rejection Reason (Visible to Seller) *
                </label>
                <textarea
                  className="form-textarea"
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="Explain why the listing or images could not be approved so the seller can fix and resubmit..."
                  style={{ minHeight: '78px' }}
                />
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: 'auto' }}>
              <button
                type="button"
                disabled={submitting}
                onClick={handleApproveClick}
                className="btn btn-primary"
                style={{ flex: 1, background: '#2563EB', color: '#FFFFFF', minWidth: '170px' }}
              >
                <CheckCircle2 size={16} />
                <span>{confirmingApprove ? 'Confirm Approve Listing' : 'Approve Listing'}</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleRejectClick}
                className="btn btn-outline"
                style={{ flex: 1, color: '#DC2626', borderColor: '#FCA5A5', minWidth: '170px' }}
              >
                <XCircle size={16} />
                <span>{showRejectBox ? 'Confirm Reject Listing' : 'Reject Listing'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
