import React from 'react';
import { useApp } from '../../context/AppContext';
import { PlusCircle, Wrench } from 'lucide-react';

export default function CtaBanner() {
  const { openModal } = useApp();

  return (
    <section style={{
      padding: '64px 0',
      background: '#FFFFFF'
    }}>
      <div className="container">
        <div style={{
          background: '#F4F4F5',
          border: '1px solid #E5E5E5',
          borderRadius: '24px',
          padding: 'clamp(28px, 4vw, 48px)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '28px',
          alignItems: 'center'
        }}>
          {/* Left Copy */}
          <div>
            <span style={{
              display: 'inline-block',
              fontSize: '12px',
              fontWeight: 700,
              color: '#111111',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '10px'
            }}>
              Grow With RentiPair
            </span>

            <h2 style={{
              fontSize: 'clamp(24px, 3vw, 34px)',
              fontWeight: 800,
              color: '#111827',
              lineHeight: 1.2,
              marginBottom: '12px'
            }}>
              Have equipment? Rent it out.
              <br />
              <span style={{ color: '#111111' }}>Have a skill?</span> Become a technician.
            </h2>

            <p style={{ fontSize: '14.5px', color: '#475569', lineHeight: 1.6, maxWidth: '480px' }}>
              Turn idle tech gear into steady rental income, or offer certified electronics repair services to customers near you.
            </p>
          </div>

          {/* Right Action Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '16px',
              padding: '18px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              flexWrap: 'wrap',
              boxShadow: 'var(--shadow-xs)'
            }}>
              <div>
                <div style={{ fontSize: '15.5px', fontWeight: 700, color: '#111827', marginBottom: '2px' }}>
                  List Your Equipment
                </div>
                <div style={{ fontSize: '13px', color: '#64748B' }}>
                  Escrow-backed rentals with zero upfront listing fees
                </div>
              </div>

              <button
                onClick={() => openModal('listEquipment')}
                className="btn btn-primary btn-sm"
              >
                <PlusCircle size={15} />
                <span>List Equipment</span>
              </button>
            </div>

            <div style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '16px',
              padding: '18px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              flexWrap: 'wrap',
              boxShadow: 'var(--shadow-xs)'
            }}>
              <div>
                <div style={{ fontSize: '15.5px', fontWeight: 700, color: '#111827', marginBottom: '2px' }}>
                  Become a Technician
                </div>
                <div style={{ fontSize: '13px', color: '#64748B' }}>
                  Direct client bookings with verified profile badge
                </div>
              </div>

              <button
                onClick={() => openModal('becomeTechnician')}
                className="btn btn-orange btn-sm"
              >
                <Wrench size={15} />
                <span>Apply Now</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
