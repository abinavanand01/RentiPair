import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import EquipmentImage from '../common/EquipmentImage';
import { MapPin, ArrowRight, PlusCircle, Box } from 'lucide-react';

export default function FeaturedEquipment() {
  const { equipment, openModal, navigateTo } = useApp();
  const [selectedFilter, setSelectedFilter] = useState('All');

  const filterOptions = ['All', 'Scientific Calculators', 'Cameras', 'Laptops', 'Electronics', 'Tools'];

  const approvedItems = (equipment || []).filter(
    (item) => item.status === 'Approved' || item.status === 'APPROVED'
  );

  const filteredItems = approvedItems
    .filter((item) => selectedFilter === 'All' || item.category === selectedFilter)
    .slice(0, 6);

  return (
    <section style={{
      padding: '72px 0',
      background: '#F7F7F7',
      borderTop: '1px solid #F1F5F9',
      borderBottom: '1px solid #F1F5F9'
    }}>
      <div className="container">
        {/* Section Header */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '24px'
        }}>
          <div>
            <span style={{
              display: 'inline-block',
              fontSize: '12px',
              fontWeight: 700,
              color: '#111111',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '6px'
            }}>
              Marketplace
            </span>
            <h2 style={{ fontSize: 'clamp(24px, 3vw, 32px)', fontWeight: 800, color: '#111827' }}>
              Recently Listed Equipment
            </h2>
            <p style={{ fontSize: '14.5px', color: '#64748B', marginTop: '6px' }}>
              Real equipment shared by verified owners, ready for rental.
            </p>
          </div>

          <button
            onClick={() => navigateTo('rent')}
            className="btn btn-outline btn-sm"
            style={{ borderRadius: '999px', padding: '0 16px' }}
          >
            <span>View All ({approvedItems.length})</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {/* Filter Pills */}
        <div style={{
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          paddingBottom: '8px',
          marginBottom: '24px'
        }}>
          {filterOptions.map((cat) => {
            const active = selectedFilter === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedFilter(cat)}
                style={{
                  padding: '7px 15px',
                  borderRadius: '999px',
                  fontSize: '13px',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  background: active ? '#111111' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#64748B',
                  border: active ? '1px solid #111111' : '1px solid #E2E8F0',
                  boxShadow: active ? '0 4px 12px rgba(17, 17, 17, 0.2)' : 'var(--shadow-xs)',
                  transition: 'all 0.18s ease'
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Equipment Cards or Empty State */}
        {filteredItems.length === 0 ? (
          <div style={{
            background: '#FFFFFF',
            borderRadius: '20px',
            border: '1px dashed #CBD5E1',
            padding: '56px 24px',
            textAlign: 'center',
            maxWidth: '520px',
            margin: '0 auto',
            boxShadow: 'var(--shadow-xs)'
          }}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: '14px',
              background: '#F4F4F5',
              color: '#111111',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <Box size={24} />
            </div>
            <h3 style={{ fontSize: '19px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
              No equipment listed yet.
            </h3>
            <p style={{ fontSize: '14px', color: '#64748B', lineHeight: 1.55, marginBottom: '22px' }}>
              Be the first to list your tech gear and start earning securely on RentiPair.
            </p>
            <button
              onClick={() => openModal('listEquipment')}
              className="btn btn-primary"
              style={{ borderRadius: '12px' }}
            >
              <PlusCircle size={16} />
              <span>List Your Equipment</span>
            </button>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '22px'
          }}>
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="card rp-equip-card"
                onClick={() => openModal('details', item)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                  cursor: 'pointer'
                }}
              >
                {/* Product Image */}
                <div className="equipment-card-img-wrapper">
                  <EquipmentImage item={item} alt={item.title} loading="lazy" />

                  <div style={{ position: 'absolute', top: '12px', left: '12px' }}>
                    <span className="badge badge-blue" style={{ background: 'rgba(255, 255, 255, 0.94)', backdropFilter: 'blur(6px)' }}>
                      {item.category}
                    </span>
                  </div>

                  <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                    <span className={`badge ${item.isAvailable ? 'badge-green' : 'badge-neutral'}`} style={{
                      background: item.isAvailable ? 'rgba(236, 253, 245, 0.95)' : 'rgba(255, 255, 255, 0.95)'
                    }}>
                      {item.isAvailable ? 'Available' : 'Rented'}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div style={{
                  padding: '18px',
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  <div>
                    <h3 style={{
                      fontSize: '16px',
                      fontWeight: 700,
                      color: '#111827',
                      lineHeight: 1.35,
                      marginBottom: '6px',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}>
                      {item.title}
                    </h3>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '12.5px',
                      color: '#64748B',
                      marginBottom: '12px'
                    }}>
                      <MapPin size={13} color="#64748B" />
                      <span>{item.city || item.location || 'India'}</span>
                    </div>
                  </div>

                  {/* Price & View Details */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '14px',
                    borderTop: '1px solid #F1F5F9'
                  }}>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#111827' }}>
                      ₹{item.dailyRate}
                      <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 500 }}>/day</span>
                    </div>

                    <button
                      onClick={(e) => { e.stopPropagation(); openModal('details', item); }}
                      className="btn btn-primary btn-sm rp-card-cta"
                      style={{ borderRadius: '10px' }}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .rp-equip-card .rp-card-cta {
          opacity: 0.92;
          transform: translateY(0);
          transition: opacity 0.2s ease, transform 0.2s ease, background 0.18s ease;
        }
        .rp-equip-card:hover .rp-card-cta {
          opacity: 1;
          transform: translateY(-1px);
        }
      `}</style>
    </section>
  );
}
