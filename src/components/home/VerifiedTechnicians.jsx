import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShieldCheck,
  Star,
  CheckCircle2,
  Wrench,
  MapPin,
  ArrowRight
} from 'lucide-react';

export default function VerifiedTechnicians() {
  const { technicians, openModal, navigateTo } = useApp();

  const approvedTechs = (technicians || [])
    .filter((t) => t.status === 'Approved' || t.verification_status === 'VERIFIED')
    .slice(0, 4);

  return (
    <section style={{
      padding: '72px 0',
      background: '#FFFFFF'
    }}>
      <div className="container">
        {/* Section Header */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '32px'
        }}>
          <div>
            <span style={{
              display: 'inline-block',
              fontSize: '12px',
              fontWeight: 700,
              color: '#171717',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '6px'
            }}>
              Repair Specialists
            </span>
            <h2 style={{ fontSize: 'clamp(24px, 3vw, 32px)', fontWeight: 800, color: '#111827' }}>
              Find Your Technician
            </h2>
            <p style={{ fontSize: '14.5px', color: '#64748B', marginTop: '6px' }}>
              Verified engineers for laptops, cameras, audio gear, and precision electronics.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => navigateTo('repairs')}
              className="btn btn-outline btn-sm"
              style={{ borderRadius: '999px', padding: '0 16px' }}
            >
              <span>All Technicians</span>
              <ArrowRight size={14} />
            </button>
            <button
              onClick={() => openModal('becomeTechnician')}
              className="btn btn-orange btn-sm"
              style={{ borderRadius: '999px', padding: '0 16px' }}
            >
              <Wrench size={14} />
              <span>Become a Technician</span>
            </button>
          </div>
        </div>

        {/* Cards or Empty State */}
        {approvedTechs.length === 0 ? (
          <div style={{
            background: '#F7F7F7',
            borderRadius: '20px',
            border: '1px dashed #CBD5E1',
            padding: '56px 24px',
            textAlign: 'center',
            maxWidth: '520px',
            margin: '0 auto'
          }}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: '14px',
              background: '#F4F4F5',
              color: '#171717',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <Wrench size={24} />
            </div>
            <h3 style={{ fontSize: '19px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
              No verified technicians available yet.
            </h3>
            <p style={{ fontSize: '14px', color: '#64748B', lineHeight: 1.55, marginBottom: '22px' }}>
              Are you a skilled electronics or device repair specialist? Apply to join RentiPair.
            </p>
            <button
              onClick={() => openModal('becomeTechnician')}
              className="btn btn-orange"
              style={{ borderRadius: '12px' }}
            >
              <Wrench size={16} />
              <span>Become a Technician</span>
            </button>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))',
            gap: '20px'
          }}>
            {approvedTechs.map((tech) => (
              <div
                key={tech.id}
                className="card"
                style={{
                  padding: '22px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  height: '100%'
                }}
              >
                <div>
                  {/* Profile Header */}
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '14px' }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      {tech.avatar ? (
                        <img
                          src={tech.avatar}
                          alt={tech.name}
                          style={{
                            width: '54px',
                            height: '54px',
                            borderRadius: '14px',
                            objectFit: 'cover',
                            border: '1px solid #E2E8F0'
                          }}
                        />
                      ) : (
                        <div style={{
                          width: '54px',
                          height: '54px',
                          borderRadius: '14px',
                          background: '#F4F4F5',
                          color: '#171717',
                          border: '1px solid #E5E5E5',
                          fontWeight: 800,
                          fontSize: '18px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {tech.name ? tech.name.charAt(0).toUpperCase() : 'T'}
                        </div>
                      )}
                      <div style={{
                        position: 'absolute',
                        bottom: '-3px',
                        right: '-3px',
                        background: '#171717',
                        color: '#FFFFFF',
                        borderRadius: '50%',
                        width: '18px',
                        height: '18px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '2px solid #FFFFFF'
                      }}>
                        <CheckCircle2 size={10} />
                      </div>
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <h3 style={{
                        fontSize: '16px',
                        fontWeight: 700,
                        color: '#111827',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {tech.name}
                      </h3>
                      <div style={{
                        fontSize: '11.5px',
                        fontWeight: 600,
                        color: '#171717',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        marginTop: '2px'
                      }}>
                        <ShieldCheck size={12} /> Verified Technician
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: '#64748B',
                        marginTop: '2px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        <MapPin size={11} /> {tech.city || 'India'}
                      </div>
                    </div>
                  </div>

                  {/* Specialization */}
                  <p style={{
                    fontSize: '13px',
                    color: '#475569',
                    fontWeight: 500,
                    marginBottom: '12px',
                    lineHeight: 1.45,
                    minHeight: '38px',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {tech.title}
                  </p>

                  {/* Skills */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
                    {Array.isArray(tech.categories) && tech.categories.slice(0, 2).map((c, i) => (
                      <span key={i} className="badge badge-orange">
                        {c}
                      </span>
                    ))}
                  </div>

                  {/* Experience, Starting Price, and Rating (only when reviews exist) */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    background: '#F7F7F7',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    marginBottom: '16px',
                    fontSize: '12px',
                    border: '1px solid #F1F5F9'
                  }}>
                    <div>
                      <div style={{ color: '#64748B', fontSize: '11px' }}>Experience</div>
                      <div style={{ fontWeight: 700, color: '#111827' }}>{tech.yearsExperience || 0} yrs</div>
                    </div>

                    {tech.startingPrice ? (
                      <div>
                        <div style={{ color: '#64748B', fontSize: '11px' }}>Starting at</div>
                        <div style={{ fontWeight: 700, color: '#111827' }}>₹{tech.startingPrice}</div>
                      </div>
                    ) : null}

                    {Number(tech.reviewsCount) > 0 && (
                      <div style={{ textAlign: 'right' }}>
                        <div style={{
                          fontWeight: 700,
                          color: '#111827',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          gap: '3px'
                        }}>
                          <Star size={12} fill="#525252" color="#525252" />
                          <span>{tech.rating}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748B' }}>
                          {tech.reviewsCount} reviews
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  paddingTop: '14px',
                  borderTop: '1px solid #F1F5F9'
                }}>
                  <button
                    onClick={() => openModal('techProfile', tech)}
                    className="btn btn-outline btn-sm"
                    style={{ flex: 1 }}
                  >
                    View Profile
                  </button>
                  <button
                    onClick={() => openModal('repairRequest', { initialTech: tech, initialCategory: tech.categories?.[0] })}
                    className="btn btn-orange btn-sm"
                    style={{ flex: 1 }}
                  >
                    Request Service
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
