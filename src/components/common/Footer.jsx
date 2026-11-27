import React from 'react';
import { useApp } from '../../context/AppContext';
import { Shield, CheckCircle2, Lock, Mail, MapPin, Database } from 'lucide-react';

export default function Footer() {
  const { navigateTo, openModal } = useApp();

  const linkBtnStyle = {
    color: '#64748B',
    textAlign: 'left',
    fontSize: '13.5px',
    transition: 'color 0.15s ease'
  };

  return (
    <footer style={{
      background: '#F7F7F7',
      color: '#111827',
      borderTop: '1px solid #E2E8F0',
      paddingTop: '56px',
      paddingBottom: '28px'
    }}>
      <div className="container">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '36px',
          marginBottom: '40px'
        }}>
          {/* Brand Column */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <div style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background: '#F5F5F5',
                border: '1px solid #E5E5E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <svg width="22" height="22" viewBox="0 0 48 48" fill="none">
                  <path d="M14 24 C14 18, 20 14, 24 18 C28 22, 34 26, 34 20 C34 16, 30 14, 28 14" stroke="#111111" strokeWidth="4.2" strokeLinecap="round" />
                  <path d="M34 24 C34 30, 28 34, 24 30 C20 26, 14 22, 14 28 C14 32, 18 34, 20 34" stroke="#525252" strokeWidth="4.2" strokeLinecap="round" />
                  <circle cx="24" cy="24" r="3" fill="#111111" />
                </svg>
              </div>
              <div>
                <span style={{
                  fontFamily: "'Satisfy', cursive",
                  fontSize: '25px',
                  fontWeight: 400,
                  fontStyle: 'normal',
                  letterSpacing: '-0.01em',
                  lineHeight: 1.1,
                  color: '#0F172A'
                }}>
                  Renti<span style={{ color: '#2563EB' }}>Pair</span>
                </span>
                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 500 }}>
                  Rent it. Repair it. RentiPair it.
                </div>
              </div>
            </div>

            <p style={{
              fontSize: '13.5px',
              color: '#64748B',
              lineHeight: 1.6,
              marginBottom: '16px'
            }}>
              Unified technology marketplace connecting verified equipment owners and skilled repair technicians.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12.5px', color: '#64748B' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Shield size={13} color="#171717" />
                <span>Escrow-backed security deposits</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={13} color="#111111" />
                <span>Verified technician credentials</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Lock size={13} color="#171717" />
                <span>Protected user & KYC privacy</span>
              </div>
            </div>
          </div>

          {/* Rent Equipment */}
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#111827', marginBottom: '14px' }}>
              Rent Equipment
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '9px' }}>
              <li>
                <button onClick={() => navigateTo('rent')} style={linkBtnStyle}>
                  Browse All Equipment
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('rent', { category: 'Scientific Calculators' })} style={linkBtnStyle}>
                  Scientific Calculators
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('rent', { category: 'Laptops' })} style={linkBtnStyle}>
                  Laptops & Workstations
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('rent', { category: 'Cameras' })} style={linkBtnStyle}>
                  Cameras & Lenses
                </button>
              </li>
              <li>
                <button
                  onClick={() => openModal('listEquipment')}
                  style={{ ...linkBtnStyle, color: '#111111', fontWeight: 600 }}
                >
                  + List Your Equipment
                </button>
              </li>
            </ul>
          </div>

          {/* Repair Services */}
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#111827', marginBottom: '14px' }}>
              Repair Services
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '9px' }}>
              <li>
                <button onClick={() => navigateTo('repairs')} style={linkBtnStyle}>
                  Find a Technician
                </button>
              </li>
              <li>
                <button onClick={() => openModal('repairRequest')} style={linkBtnStyle}>
                  Book a Repair
                </button>
              </li>
              <li>
                <button
                  onClick={() => openModal('becomeTechnician')}
                  style={{ ...linkBtnStyle, color: '#171717', fontWeight: 600 }}
                >
                  + Become a Technician
                </button>
              </li>
            </ul>
          </div>

          {/* Platform & Contact */}
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#111827', marginBottom: '14px' }}>
              Platform
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '9px' }}>
              <li>
                <button onClick={() => navigateTo('dashboard')} style={linkBtnStyle}>
                  User Dashboard
                </button>
              </li>
              <li>
                <button onClick={() => openModal('schemaDoc')} style={{ ...linkBtnStyle, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Database size={13} />
                  <span>System Architecture</span>
                </button>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#64748B', marginTop: '4px' }}>
                <Mail size={13} />
                <span>support@rentipair.in</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#64748B' }}>
                <MapPin size={13} />
                <span>Chennai • Bengaluru • Mumbai</span>
              </li>
            </ul>
          </div>
        </div>

        <div style={{
          borderTop: '1px solid #E2E8F0',
          paddingTop: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          fontSize: '12.5px',
          color: '#64748B'
        }}>
          <div>© {new Date().getFullYear()} RentiPair. All rights reserved.</div>
          <div>Rent what you need. Repair what you own.</div>
        </div>
      </div>
    </footer>
  );
}
