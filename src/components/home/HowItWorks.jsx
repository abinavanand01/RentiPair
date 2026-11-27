import React from 'react';
import { Search, SlidersHorizontal, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function HowItWorks() {
  const steps = [
    {
      num: '01',
      title: 'Discover',
      desc: 'Search verified equipment listings or certified repair technicians in your city.',
      icon: Search,
      accent: '#111111',
      bg: '#F4F4F5'
    },
    {
      num: '02',
      title: 'Compare',
      desc: 'Review transparent daily rates, condition details, technician experience, and verified reviews.',
      icon: SlidersHorizontal,
      accent: '#404040',
      bg: '#F4F4F5'
    },
    {
      num: '03',
      title: 'Rent or Repair',
      desc: 'Book equipment with escrow-protected deposits or schedule doorstep/workshop repair service.',
      icon: ShieldCheck,
      accent: '#171717',
      bg: '#F4F4F5'
    },
    {
      num: '04',
      title: 'Complete',
      desc: 'Return gear with instant deposit release or receive your repaired device with service warranty.',
      icon: CheckCircle2,
      accent: '#171717',
      bg: '#F4F4F5'
    }
  ];

  return (
    <section
      id="how-it-works"
      style={{
        padding: '72px 0',
        background: '#F7F7F7',
        borderTop: '1px solid #F1F5F9',
        borderBottom: '1px solid #F1F5F9'
      }}
    >
      <div className="container">
        <div style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto 44px' }}>
          <span style={{
            display: 'inline-block',
            fontSize: '12px',
            fontWeight: 700,
            color: '#111111',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            marginBottom: '8px'
          }}>
            Workflow
          </span>
          <h2 style={{ fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800, color: '#111827' }}>
            How RentiPair Works
          </h2>
          <p style={{ fontSize: '15px', color: '#64748B', marginTop: '8px' }}>
            A simple four-step process built for trust, clarity, and speed.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '20px'
        }}>
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="card"
                style={{
                  padding: '26px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '20px'
                  }}>
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      background: step.bg,
                      color: step.accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Icon size={20} />
                    </div>
                    <span style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '24px',
                      fontWeight: 800,
                      color: '#CBD5E1',
                      letterSpacing: '-0.03em'
                    }}>
                      {step.num}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
                    {step.title}
                  </h3>
                  <p style={{ fontSize: '13.5px', color: '#64748B', lineHeight: 1.6 }}>
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
