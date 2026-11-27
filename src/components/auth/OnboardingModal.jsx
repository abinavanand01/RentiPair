import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Box, Upload, Wrench, Shield, Check, ArrowRight } from 'lucide-react';

export default function OnboardingModal() {
  const { completeOnboarding, openModal, currentUser } = useApp();

  // Multi-selectable capability cards (initializes from saved preferences if available)
  const [selectedCapabilities, setSelectedCapabilities] = useState(() => {
    try {
      const key = currentUser?.id ? `rentipair_onboarding_prefs_${currentUser.id}` : 'rentipair_onboarding_prefs';
      const saved = localStorage.getItem(key);
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : ['RENTER'];
    } catch {
      return ['RENTER'];
    }
  });
  const [saving, setSaving] = useState(false);

  const capabilityCards = [
    {
      id: 'RENTER',
      title: 'RENT EQUIPMENT',
      icon: Box,
      description: 'Find laptops, calculators, cameras, electronics, lab equipment and more.',
      tag: 'Most Popular'
    },
    {
      id: 'EQUIPMENT_OWNER',
      title: 'LIST MY EQUIPMENT',
      icon: Upload,
      description: 'Earn by renting out equipment you already own with escrow protection.',
      tag: 'Earn Income'
    },
    {
      id: 'REPAIR_CUSTOMER',
      title: 'FIND REPAIR SERVICES',
      icon: Wrench,
      description: 'Find trusted technicians for laptops, phones, tablets and electronics.',
      tag: 'Fast Repairs'
    },
    {
      id: 'TECHNICIAN',
      title: 'BECOME A TECHNICIAN',
      icon: Shield,
      description: 'Offer your repair skills and get verified on RentiPair.',
      tag: 'Verified Work'
    }
  ];

  const toggleCapability = (capId) => {
    setSelectedCapabilities(prev => {
      const next = prev.includes(capId)
        ? prev.filter(c => c !== capId)
        : [...prev, capId];
      try {
        const key = currentUser?.id ? `rentipair_onboarding_prefs_${currentUser.id}` : 'rentipair_onboarding_prefs';
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleContinue = async () => {
    if (saving) return;
    setSaving(true);
    const toSave = selectedCapabilities.length > 0 ? selectedCapabilities : ['RENTER'];
    await completeOnboarding(toSave);
    setSaving(false);

    // Initiate application workflows for Seller / Technician without auto-granting privileges
    if (toSave.includes('TECHNICIAN')) {
      openModal('becomeTechnician');
    } else if (toSave.includes('EQUIPMENT_OWNER')) {
      openModal('becomeSeller');
    }
  };

  const handleSkip = async () => {
    if (saving) return;
    setSaving(true);
    await completeOnboarding(['RENTER']);
    setSaving(false);
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - 86px)',
      background: '#F8FAFC',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      position: 'relative'
    }}>
      <div
        className="onboarding-card-shell"
        style={{
          width: '100%',
          maxWidth: '780px',
          background: '#FFFFFF',
          borderRadius: '20px',
          border: '1px solid #E2E8F0',
          padding: '44px 36px',
          boxShadow: '0 20px 44px -12px rgba(15, 23, 42, 0.08), 0 4px 12px -2px rgba(15, 23, 42, 0.03)',
          position: 'relative',
          zIndex: 10
        }}
      >
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: '#EFF6FF',
            padding: '5px 14px',
            borderRadius: '999px',
            color: '#2563EB',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '14px',
            border: '1px solid #BFDBFE'
          }}>
            <span>Welcome to RentiPair</span>
          </div>

          <h1 style={{
            fontSize: '28px',
            fontWeight: 700,
            color: '#111827',
            letterSpacing: '-0.02em',
            marginBottom: '10px',
            lineHeight: 1.25
          }}>
            What brings you to RentiPair?
          </h1>

          <p style={{
            fontSize: '15px',
            color: '#475569',
            maxWidth: '540px',
            margin: '0 auto',
            lineHeight: 1.6
          }}>
            You can choose more than one. You can change these preferences anytime from your profile settings.
          </p>
        </div>

        {/* 4 Selectable Cards Grid */}
        <div
          className="onboarding-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '16px',
            marginBottom: '32px'
          }}
        >
          {capabilityCards.map(card => {
            const isSelected = selectedCapabilities.includes(card.id);
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                role="checkbox"
                aria-checked={isSelected}
                onClick={() => toggleCapability(card.id)}
                className="onboarding-option-card"
                style={{
                  textAlign: 'left',
                  width: '100%',
                  border: isSelected ? '2px solid #2563EB' : '1.5px solid #E2E8F0',
                  background: isSelected ? '#EFF6FF' : '#FFFFFF',
                  borderRadius: '16px',
                  padding: '22px 20px',
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
                  boxShadow: isSelected ? '0 8px 20px -6px rgba(37, 99, 235, 0.18)' : '0 1px 2px rgba(15, 23, 42, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  userSelect: 'none'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <div style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '10px',
                      background: isSelected ? '#2563EB' : '#F1F5F9',
                      color: isSelected ? '#FFFFFF' : '#334155',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.18s ease',
                      flexShrink: 0
                    }}>
                      <Icon size={21} />
                    </div>

                    {/* Selection Indicator */}
                    <div style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      border: isSelected ? '2px solid #2563EB' : '2px solid #94A3B8',
                      background: isSelected ? '#2563EB' : '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.15s ease',
                      flexShrink: 0
                    }}>
                      {isSelected && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                    </div>
                  </div>

                  <div style={{
                    fontSize: '15px',
                    fontWeight: 700,
                    color: isSelected ? '#111827' : '#1E293B',
                    letterSpacing: '-0.01em',
                    marginBottom: '6px'
                  }}>
                    {card.title}
                  </div>

                  <p style={{
                    fontSize: '13.5px',
                    color: isSelected ? '#475569' : '#64748B',
                    lineHeight: 1.55,
                    margin: 0
                  }}>
                    {card.description}
                  </p>
                </div>

                <div style={{ marginTop: '14px' }}>
                  <span style={{
                    display: 'inline-block',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: '6px',
                    background: isSelected ? '#DBEAFE' : '#F1F5F9',
                    color: isSelected ? '#1D4ED8' : '#334155'
                  }}>
                    {card.tag}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px'
        }}>
          <button
            type="button"
            onClick={handleContinue}
            disabled={saving}
            className="btn btn-primary"
            style={{
              width: '100%',
              maxWidth: '340px',
              height: '46px',
              fontSize: '15px',
              fontWeight: 600,
              borderRadius: '10px',
              justifyContent: 'center',
              background: '#2563EB',
              color: '#FFFFFF',
              boxShadow: '0 6px 18px rgba(37, 99, 235, 0.25)',
              opacity: saving ? 0.75 : 1
            }}
          >
            <span>{saving ? 'Saving Preferences...' : 'Continue'}</span>
            <ArrowRight size={17} />
          </button>

          <button
            type="button"
            onClick={handleSkip}
            disabled={saving}
            style={{
              background: 'none',
              border: 'none',
              color: '#475569',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: 'pointer',
              padding: '6px 14px',
              borderRadius: '6px'
            }}
          >
            Skip for now
          </button>
        </div>
      </div>

      <style>{`
        .onboarding-option-card:hover {
          border-color: #2563EB !important;
        }
        .onboarding-option-card:focus-visible {
          outline: 2px solid #2563EB;
          outline-offset: 2px;
        }
        @media (max-width: 680px) {
          .onboarding-card-shell {
            padding: 28px 18px !important;
          }
          .onboarding-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
