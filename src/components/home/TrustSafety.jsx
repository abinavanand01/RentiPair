import React from 'react';
import { ShieldCheck, Lock, Layers, Wrench } from 'lucide-react';

export default function TrustSafety() {
  const pillars = [
    {
      icon: ShieldCheck,
      title: 'Verified Users',
      desc: 'Identity-checked renters, equipment owners, and technicians to keep every exchange accountable and safe.',
      accent: '#111111',
      bg: '#F4F4F5'
    },
    {
      icon: Lock,
      title: 'Secure Rental Process',
      desc: 'Escrow-protected security deposits and pre-rental condition logs protect both owners and renters.',
      accent: '#404040',
      bg: '#F4F4F5'
    },
    {
      icon: Layers,
      title: 'Equipment Variety',
      desc: 'From scientific calculators and laptops to cameras, projectors, and precision testing instruments.',
      accent: '#262626',
      bg: '#F4F4F5'
    },
    {
      icon: Wrench,
      title: 'Skilled Technicians',
      desc: 'Background-screened specialists with verified credentials for reliable diagnostics and repairs.',
      accent: '#171717',
      bg: '#F4F4F5'
    }
  ];

  return (
    <section style={{
      padding: '72px 0',
      background: '#FFFFFF'
    }}>
      <div className="container">
        <div style={{ textAlign: 'center', maxWidth: '620px', margin: '0 auto 44px' }}>
          <span style={{
            display: 'inline-block',
            fontSize: '12px',
            fontWeight: 700,
            color: '#111111',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            marginBottom: '8px'
          }}>
            Trust & Reliability
          </span>
          <h2 style={{ fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800, color: '#111827' }}>
            Why Choose RentiPair?
          </h2>
          <p style={{ fontSize: '15px', color: '#64748B', marginTop: '8px', lineHeight: 1.6 }}>
            Built from the ground up to protect high-value equipment and deliver dependable repair service.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '20px'
        }}>
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="card"
                style={{ padding: '26px 24px' }}
              >
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  background: item.bg,
                  color: item.accent,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px'
                }}>
                  <Icon size={20} />
                </div>

                <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
                  {item.title}
                </h3>

                <p style={{ fontSize: '13.5px', color: '#64748B', lineHeight: 1.6 }}>
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
