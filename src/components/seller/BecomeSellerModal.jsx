import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { RENTAL_CATEGORIES } from '../../data/mockData';
import {
  X,
  Store,
  ShieldCheck,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileCheck,
  CreditCard
} from 'lucide-react';

export default function BecomeSellerModal() {
  const {
    modalState,
    closeModal,
    currentUser,
    submitSellerApplication,
    mySellerApplication,
    navigateTo
  } = useApp();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [ownershipDocFile, setOwnershipDocFile] = useState(null);
  const docInputRef = useRef(null);

  const [formData, setFormData] = useState(() => ({
    fullName: currentUser?.name || '',
    phone: currentUser?.phone || '',
    email: currentUser?.email || '',
    address: '',
    city: currentUser?.city || 'Chennai',
    state: 'Tamil Nadu',
    pinCode: '',
    sellerType: 'Individual',
    equipmentCategories: [],
    equipmentCount: '1',
    description: '',
    previousExperience: '',
    ownershipConfirmed: false,
    policiesAccepted: false,
    payoutMethod: '',
    payoutAccountLabel: '',
    agreementAccepted: false
  }));

  useEffect(() => {
    if (!modalState.becomeSeller?.open) return;
    setSubmitted(false);
    setErrorMsg('');
    setUploadProgress(0);
    if (mySellerApplication && ['NEEDS_INFORMATION', 'MORE_INFO_REQUIRED', 'REJECTED'].includes(mySellerApplication.application_status)) {
      setFormData({
        fullName: mySellerApplication.full_name || currentUser?.name || '',
        phone: mySellerApplication.phone || currentUser?.phone || '',
        email: mySellerApplication.email || currentUser?.email || '',
        address: mySellerApplication.address || '',
        city: mySellerApplication.city || currentUser?.city || 'Chennai',
        state: mySellerApplication.state || 'Tamil Nadu',
        pinCode: mySellerApplication.pin_code || '',
        sellerType: mySellerApplication.seller_type || 'Individual',
        equipmentCategories: mySellerApplication.equipment_categories || [],
        equipmentCount: String(mySellerApplication.equipment_count || '1'),
        description: mySellerApplication.description || '',
        previousExperience: mySellerApplication.previous_experience || '',
        ownershipConfirmed: Boolean(mySellerApplication.ownership_confirmed),
        policiesAccepted: Boolean(mySellerApplication.policies_accepted),
        payoutMethod: mySellerApplication.payout_method || '',
        payoutAccountLabel: mySellerApplication.payout_account_label || '',
        agreementAccepted: Boolean(mySellerApplication.agreement_accepted)
      });
    }
  }, [modalState.becomeSeller?.open, mySellerApplication, currentUser]);

  if (!modalState.becomeSeller?.open) return null;

  const categoryOptions = (RENTAL_CATEGORIES || []).map(c => c.name || c.id);
  const effectiveCategories = categoryOptions.length > 0
    ? categoryOptions
    : ['Laptops', 'Cameras', 'Scientific Calculators', 'Projectors', 'Electronics', 'Tools'];

  const toggleCategory = (cat) => {
    setFormData(prev => {
      const exists = prev.equipmentCategories.includes(cat);
      return {
        ...prev,
        equipmentCategories: exists
          ? prev.equipmentCategories.filter(c => c !== cat)
          : [...prev.equipmentCategories, cat]
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');

    if (!formData.fullName.trim() || !formData.phone.trim() || !formData.email.trim() || !formData.address.trim() || !formData.city.trim() || !formData.state.trim() || !formData.pinCode.trim()) {
      setErrorMsg('Please complete all required Personal Information fields in Section A.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setErrorMsg('Please enter a valid email address in Section A.');
      return;
    }
    if (formData.phone.replace(/\D/g, '').length < 7) {
      setErrorMsg('Please enter a valid phone number in Section A.');
      return;
    }
    if (formData.equipmentCategories.length === 0 || !formData.description.trim()) {
      setErrorMsg('Please select at least one equipment category and provide a short seller description in Section B.');
      return;
    }
    if (!formData.ownershipConfirmed || !formData.policiesAccepted) {
      setErrorMsg('Please confirm equipment ownership and accept the seller policies in Section C.');
      return;
    }
    if (!formData.agreementAccepted) {
      setErrorMsg('Please accept the final authorization agreement in Section E.');
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(15);
    const res = await submitSellerApplication({
      ...formData,
      ownershipDocFile,
      existingDocPath: mySellerApplication?.ownership_document_path || '',
      onProgress: setUploadProgress
    });
    setIsSubmitting(false);

    if (res?.success) {
      setSubmitted(true);
    } else if (res?.error) {
      setErrorMsg(res.error);
      setUploadProgress(0);
    }
  };

  return (
    <div className="modal-overlay" onClick={() => closeModal('becomeSeller')}>
      <div
        className="modal-content wide"
        onClick={(e) => e.stopPropagation()}
        style={{ padding: '28px', maxWidth: '760px' }}
      >
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '16px',
          paddingBottom: '18px',
          borderBottom: '1px solid #E5E5E5',
          marginBottom: '22px'
        }}>
          <div>
            <div className="badge badge-neutral" style={{ marginBottom: '8px' }}>
              <Store size={12} /> SELLER ONBOARDING
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#111111' }}>
              Start Earning with RentiPair
            </h2>
            <p style={{ fontSize: '14px', color: '#525252', marginTop: '4px' }}>
              Turn your unused technology and equipment into rental income.
            </p>
          </div>

          <button
            onClick={() => closeModal('becomeSeller')}
            aria-label="Close"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '999px',
              background: '#F5F5F5',
              color: '#111111',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={17} />
          </button>
        </div>

        {/* Already Submitted / Success State */}
        {(submitted || (mySellerApplication && !['REJECTED', 'MORE_INFO_REQUIRED', 'NEEDS_INFORMATION'].includes(mySellerApplication.application_status))) ? (
          <div style={{ textAlign: 'center', padding: '28px 12px' }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: '#EFF6FF',
              color: '#2563EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <CheckCircle2 size={28} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
              Seller Application {mySellerApplication?.application_status || 'PENDING'}
            </h3>
            <p style={{ fontSize: '14px', color: '#475569', maxWidth: '480px', margin: '0 auto 22px', lineHeight: 1.6 }}>
              {mySellerApplication?.application_status === 'APPROVED'
                ? 'Your seller account is approved! You can now list equipment and manage bookings from your Seller Dashboard.'
                : 'Your seller application has been submitted successfully. Our administration team will review your application and notify you of the decision.'}
            </p>
            <button
              onClick={() => {
                closeModal('becomeSeller');
                navigateTo('dashboard');
              }}
              className="btn btn-primary"
            >
              Go to Dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {mySellerApplication && ['NEEDS_INFORMATION', 'MORE_INFO_REQUIRED', 'REJECTED'].includes(mySellerApplication.application_status) && (
              <div style={{
                padding: '12px 14px',
                borderRadius: '12px',
                background: '#FFF7ED',
                border: '1px solid #FED7AA',
                color: '#9A3412',
                fontSize: '13px',
                marginBottom: '16px'
              }}>
                <strong>
                  {mySellerApplication.application_status === 'REJECTED' ? 'Application Rejected:' : 'Administrator Requested Information:'}
                </strong>{' '}
                {mySellerApplication.rejection_reason || mySellerApplication.admin_notes || 'Please review your details and upload a clear verification document.'}
              </div>
            )}
            {errorMsg && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 14px',
                borderRadius: '12px',
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#B91C1C',
                fontSize: '13px',
                fontWeight: 600,
                marginBottom: '18px'
              }}>
                <AlertCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* SECTION A — PERSONAL INFORMATION */}
            <div style={{ marginBottom: '22px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#111111', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Section A — Personal Information
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Full Name *</label>
                  <input className="form-input" value={formData.fullName} onChange={e => setFormData({ ...formData, fullName: e.target.value })} required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Phone Number *</label>
                  <input className="form-input" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} placeholder="+91 98765 43210" required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Email *</label>
                  <input type="email" className="form-input" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">City *</label>
                  <input className="form-input" value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">State *</label>
                  <input className="form-input" value={formData.state} onChange={e => setFormData({ ...formData, state: e.target.value })} required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">PIN Code *</label>
                  <input className="form-input" value={formData.pinCode} onChange={e => setFormData({ ...formData, pinCode: e.target.value })} placeholder="600001" required />
                </div>
              </div>
              <div className="form-group" style={{ marginTop: '12px', marginBottom: 0 }}>
                <label className="form-label">Street Address *</label>
                <input className="form-input" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} placeholder="Door No, Street, Area" required />
              </div>
            </div>

            {/* SECTION B — SELLER INFORMATION */}
            <div style={{ marginBottom: '22px', paddingTop: '16px', borderTop: '1px solid #F2F2F2' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#111111', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Section B — Seller Information
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Seller Type *</label>
                  <select className="form-select" value={formData.sellerType} onChange={e => setFormData({ ...formData, sellerType: e.target.value })}>
                    <option value="Individual">Individual</option>
                    <option value="Business">Business</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Number of Equipment Items *</label>
                  <input type="number" min="1" className="form-input" value={formData.equipmentCount} onChange={e => setFormData({ ...formData, equipmentCount: e.target.value })} required />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Equipment Categories *</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                  {effectiveCategories.map(cat => {
                    const selected = formData.equipmentCategories.includes(cat);
                    return (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => toggleCategory(cat)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '999px',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          background: selected ? '#111111' : '#F7F7F7',
                          color: selected ? '#FFFFFF' : '#525252',
                          border: selected ? '1px solid #111111' : '1px solid #E5E5E5'
                        }}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Short Seller Description *</label>
                <textarea className="form-textarea" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Describe the equipment you plan to rent out and its condition..." required />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Previous Selling / Rental Experience</label>
                <input className="form-input" value={formData.previousExperience} onChange={e => setFormData({ ...formData, previousExperience: e.target.value })} placeholder="Optional (e.g. 2 years renting camera gear)" />
              </div>
            </div>

            {/* SECTION C — OWNERSHIP VERIFICATION */}
            <div style={{ marginBottom: '22px', paddingTop: '16px', borderTop: '1px solid #F2F2F2' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#111111', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Section C — Ownership Verification
              </h3>

              <div style={{
                padding: '14px',
                borderRadius: '12px',
                background: '#F7F7F7',
                border: '1px solid #E5E5E5',
                marginBottom: '12px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FileCheck size={18} color="#111111" />
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#111111' }}>
                        Upload Supporting Ownership / ID Document
                      </div>
                      <div style={{ fontSize: '12px', color: '#525252' }}>
                        Stored securely in a private Supabase Storage bucket (Admin-only review).
                      </div>
                    </div>
                  </div>
                  <input
                    ref={docInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => setOwnershipDocFile(e.target.files?.[0] || null)}
                  />
                  <button type="button" onClick={() => docInputRef.current?.click()} className="btn btn-outline btn-sm">
                    <Upload size={14} />
                    <span>{ownershipDocFile ? ownershipDocFile.name : 'Choose File'}</span>
                  </button>
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13px', color: '#111111', marginBottom: '8px', cursor: 'pointer' }}>
                <input type="checkbox" checked={formData.ownershipConfirmed} onChange={e => setFormData({ ...formData, ownershipConfirmed: e.target.checked })} style={{ marginTop: '3px' }} />
                <span>I confirm lawful ownership or legal authority to rent out all equipment I list.</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13px', color: '#111111', cursor: 'pointer' }}>
                <input type="checkbox" checked={formData.policiesAccepted} onChange={e => setFormData({ ...formData, policiesAccepted: e.target.checked })} style={{ marginTop: '3px' }} />
                <span>I accept RentiPair&apos;s Seller Policies, escrow rules, and condition-log requirements.</span>
              </label>
            </div>

            {/* SECTION D — PAYMENT INFORMATION */}
            <div style={{ marginBottom: '22px', paddingTop: '16px', borderTop: '1px solid #F2F2F2' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#111111', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Section D — Payout Preference (Optional)
              </h3>
              <p style={{ fontSize: '12.5px', color: '#525252', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CreditCard size={14} /> Sensitive bank credentials are never stored here; only your preferred payout method label is saved until payout onboarding.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Payout Method</label>
                  <select className="form-select" value={formData.payoutMethod} onChange={e => setFormData({ ...formData, payoutMethod: e.target.value })}>
                    <option value="">Configure Later</option>
                    <option value="UPI">UPI (via Verified Provider)</option>
                    <option value="Bank Transfer">Bank Payout (via Verified Provider)</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Masked Label / Handle</label>
                  <input className="form-input" value={formData.payoutAccountLabel} onChange={e => setFormData({ ...formData, payoutAccountLabel: e.target.value })} placeholder="e.g. name@upi (optional)" />
                </div>
              </div>
            </div>

            {/* SECTION E — AGREEMENT */}
            <div style={{ paddingTop: '16px', borderTop: '1px solid #F2F2F2' }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13.5px', fontWeight: 600, color: '#111111', marginBottom: '18px', cursor: 'pointer' }}>
                <input type="checkbox" checked={formData.agreementAccepted} onChange={e => setFormData({ ...formData, agreementAccepted: e.target.checked })} style={{ marginTop: '3px' }} />
                <span>I confirm that the information provided is accurate and that I am authorized to list the equipment.</span>
              </label>

              {isSubmitting && uploadProgress > 0 && (
                <div style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#475569', marginBottom: '4px' }}>
                    <span>Uploading verification document &amp; saving application...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${uploadProgress}%`, height: '100%', background: '#2563EB', transition: 'width 0.2s ease' }} />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" onClick={() => closeModal('becomeSeller')} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn btn-primary">
                  {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                  <span>{isSubmitting ? 'Submitting...' : 'Submit Seller Application'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
