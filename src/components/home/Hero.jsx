import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import EquipmentImage from '../common/EquipmentImage';
import {
  Search,
  MapPin,
  Wrench,
  Box,
  PlusCircle,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ArrowRight,
  Layers,
  Clock
} from 'lucide-react';

// Decorative showcase imagery used ONLY when Supabase has no approved equipment listings yet.
// Contains no fake prices, ratings, availability labels, or owner names.
const DECORATIVE_SHOWCASE_ITEMS = [
  {
    id: 'decor-laptop',
    isDecorative: true,
    label: 'Laptops & Workstations',
    category: 'Laptops',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=900&auto=format&fit=crop&q=85'
  },
  {
    id: 'decor-camera',
    isDecorative: true,
    label: 'Cameras & Lenses',
    category: 'Cameras',
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900&auto=format&fit=crop&q=85'
  },
  {
    id: 'decor-calc',
    isDecorative: true,
    label: 'Scientific Calculators',
    category: 'Scientific Calculators',
    image: 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?w=900&auto=format&fit=crop&q=85'
  },
  {
    id: 'decor-projector',
    isDecorative: true,
    label: 'Projectors & Displays',
    category: 'Projectors',
    image: 'https://images.unsplash.com/photo-1535016120720-40c646be5580?w=900&auto=format&fit=crop&q=85'
  },
  {
    id: 'decor-electronics',
    isDecorative: true,
    label: 'Electronics & Lab Gear',
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=900&auto=format&fit=crop&q=85'
  }
];

export default function Hero() {
  const { navigateTo, openModal, equipment } = useApp();
  const [activeTab, setActiveTab] = useState('rent');

  // Rent Filter State
  const [rentQuery, setRentQuery] = useState('');
  const [rentCategory, setRentCategory] = useState('');
  const [rentLocation, setRentLocation] = useState('Chennai');
  const [rentAvailability, setRentAvailability] = useState('all');

  // Repair Filter State
  const [repairDevice, setRepairDevice] = useState('');
  const [repairCategory, setRepairCategory] = useState('');
  const [repairLocation, setRepairLocation] = useState('Chennai');
  const [repairServiceType, setRepairServiceType] = useState('all');

  // Carousel State
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartX = useRef(null);
  const isDragging = useRef(false);

  // Build carousel items from real approved Supabase equipment when available
  const approvedEquipment = useMemo(() => {
    return (equipment || []).filter(
      (item) => item.status === 'Approved' || item.status === 'APPROVED'
    );
  }, [equipment]);

  const carouselItems = useMemo(() => {
    if (approvedEquipment.length >= 5) {
      return approvedEquipment.slice(0, 8).map((item) => ({
        ...item,
        isDecorative: false
      }));
    }
    if (approvedEquipment.length > 0) {
      // Combine real Supabase items first, pad with decorative visuals (no fake data) so layered carousel has 5 slots
      const realItems = approvedEquipment.map((item) => ({
        ...item,
        isDecorative: false
      }));
      const needed = 5 - realItems.length;
      return [...realItems, ...DECORATIVE_SHOWCASE_ITEMS.slice(0, needed)];
    }
    return DECORATIVE_SHOWCASE_ITEMS;
  }, [approvedEquipment]);

  const totalSlides = carouselItems.length;

  useEffect(() => {
    if (activeIndex >= totalSlides) {
      setActiveIndex(0);
    }
  }, [totalSlides, activeIndex]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  // Auto-advance respecting prefers-reduced-motion
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!isPlaying || prefersReducedMotion || totalSlides <= 1) return;

    const timer = setInterval(goNext, 4200);
    return () => clearInterval(timer);
  }, [isPlaying, goNext, totalSlides]);

  // Pointer drag / touch swipe handlers
  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    dragStartX.current = e.clientX;
    isDragging.current = true;
  };

  const handlePointerMove = (e) => {
    if (!isDragging.current || dragStartX.current === null) return;
    setDragOffset(e.clientX - dragStartX.current);
  };

  const handlePointerUp = () => {
    if (!isDragging.current) return;
    if (dragOffset > 50) {
      goPrev();
    } else if (dragOffset < -50) {
      goNext();
    }
    isDragging.current = false;
    dragStartX.current = null;
    setDragOffset(0);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (activeTab === 'rent') {
      navigateTo('rent', {
        q: rentQuery,
        category: rentCategory,
        city: rentLocation,
        availability: rentAvailability
      });
    } else {
      navigateTo('repairs', {
        q: repairDevice,
        category: repairCategory,
        city: repairLocation,
        serviceType: repairServiceType
      });
    }
  };

  // Compute relative circular offset (-2, -1, 0, +1, +2)
  const getRelativeOffset = (index) => {
    let diff = index - activeIndex;
    if (diff > totalSlides / 2) diff -= totalSlides;
    if (diff < -totalSlides / 2) diff += totalSlides;
    return diff;
  };

  const inputBoxStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    background: '#F7F7F7',
    borderRadius: '12px',
    padding: '0 14px',
    height: '46px',
    border: '1px solid #E2E8F0',
    transition: 'border-color 0.18s ease, box-shadow 0.18s ease'
  };

  const inputStyle = {
    border: 'none',
    background: 'transparent',
    width: '100%',
    fontSize: '13.5px',
    color: '#111827',
    fontWeight: 500,
    outline: 'none'
  };

  const selectStyle = {
    border: 'none',
    background: 'transparent',
    width: '100%',
    fontSize: '13.5px',
    color: '#111827',
    fontWeight: 600,
    cursor: 'pointer',
    outline: 'none'
  };

  return (
    <>
      {/* SECTION 1: Hero & Layered Equipment Showcase Carousel */}
      <section style={{
        position: 'relative',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #F7F7F7 65%, #FFFFFF 100%)',
        paddingTop: '28px',
        paddingBottom: '48px',
        overflow: 'hidden'
      }}>
        {/* Subtle soft blue top aura */}
        <div style={{
          position: 'absolute',
          top: '-120px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '900px',
          height: '420px',
          background: 'radial-gradient(ellipse at center, rgba(17, 17, 17, 0.07) 0%, rgba(17, 17, 17, 0.03) 45%, transparent 72%)',
          pointerEvents: 'none',
          zIndex: 0
        }} />

        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          {/* Hero Copy */}
          <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 36px' }}>
            <h1 style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 'clamp(34px, 4.6vw, 52px)',
              fontWeight: 800,
              lineHeight: 1.12,
              color: '#111827',
              letterSpacing: '-0.035em',
              marginBottom: '16px'
            }}>
              Rent what you <span style={{ color: '#111111' }}>need</span>.
              <br />
              <span style={{ color: '#111111' }}>Repair</span> what you own.
            </h1>

            <p style={{
              fontSize: 'clamp(15px, 1.8vw, 17.5px)',
              color: '#64748B',
              lineHeight: 1.6,
              maxWidth: '580px',
              margin: '0 auto 28px'
            }}>
              Discover equipment for rent and connect with skilled technicians for reliable repairs, all in one platform.
            </p>

            {/* Primary & Secondary Actions */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px'
            }}>
              <button
                type="button"
                onClick={() => navigateTo('rent')}
                className="btn btn-primary btn-lg hero-cta-btn"
              >
                <Box size={17} />
                <span>Explore Equipment</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('repairs')}
                className="btn btn-orange btn-lg hero-cta-btn"
              >
                <Wrench size={17} />
                <span>Find a Technician</span>
              </button>

              <button
                type="button"
                onClick={() => openModal('listEquipment')}
                className="btn btn-outline btn-lg hero-cta-btn"
              >
                <PlusCircle size={17} color="#111111" />
                <span>List Your Equipment</span>
              </button>
            </div>
          </div>

          {/* Layered Central Equipment Showcase Carousel */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            style={{
              position: 'relative',
              maxWidth: '1040px',
              margin: '0 auto',
              userSelect: 'none',
              touchAction: 'pan-y',
              cursor: 'grab'
            }}
          >
            <div className="hero-carousel-stage">
              {carouselItems.map((item, idx) => {
                const offset = getRelativeOffset(idx);
                const absOffset = Math.abs(offset);
                const isVisible = absOffset <= 2;

                if (!isVisible) return null;

                // Layered depth positioning
                const isCenter = offset === 0;
                const translateXPercent = offset * 62;
                const translateY = absOffset === 0 ? 0 : absOffset === 1 ? 16 : 28;
                const scale = absOffset === 0 ? 1 : absOffset === 1 ? 0.8 : 0.64;
                const zIndex = 30 - absOffset * 10;
                const opacity = absOffset === 0 ? 1 : absOffset === 1 ? 0.92 : 0.72;

                return (
                  <div
                    key={item.id || idx}
                    onClick={() => {
                      if (Math.abs(dragOffset) > 10) return;
                      if (isCenter) {
                        if (!item.isDecorative) openModal('details', item);
                        else navigateTo('rent', { category: item.category });
                      } else {
                        setActiveIndex(idx);
                      }
                    }}
                    className={`hero-carousel-card ${isCenter ? 'is-center' : ''}`}
                    style={{
                      transform: `translateX(calc(${translateXPercent}% + ${isCenter ? dragOffset * 0.35 : 0}px)) translateY(${translateY}px) scale(${scale})`,
                      zIndex,
                      opacity,
                      pointerEvents: 'auto'
                    }}
                  >
                    <div style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: '22px',
                      overflow: 'hidden',
                      background: '#FFFFFF',
                      border: isCenter ? '1px solid #E2E8F0' : '1px solid rgba(226, 232, 240, 0.9)',
                      boxShadow: isCenter
                        ? '0 24px 54px -14px rgba(15, 23, 42, 0.16), 0 4px 16px -4px rgba(15, 23, 42, 0.06)'
                        : '0 12px 28px -8px rgba(15, 23, 42, 0.10)',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column'
                    }}>
                      <div style={{
                        position: 'relative',
                        width: '100%',
                        flex: 1,
                        overflow: 'hidden',
                        background: '#F7F7F7'
                      }}>
                        {item.isDecorative ? (
                          <img
                            src={item.image}
                            alt={item.label}
                            draggable={false}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              display: 'block'
                            }}
                          />
                        ) : (
                          <EquipmentImage
                            item={item}
                            alt={item.title}
                            loading="eager"
                          />
                        )}

                        {/* Subtle bottom gradient for caption legibility */}
                        <div style={{
                          position: 'absolute',
                          inset: 'auto 0 0 0',
                          height: '46%',
                          background: 'linear-gradient(180deg, transparent 0%, rgba(15, 23, 42, 0.65) 100%)',
                          pointerEvents: 'none'
                        }} />

                        {/* Caption Overlay */}
                        <div style={{
                          position: 'absolute',
                          bottom: '16px',
                          left: '18px',
                          right: '18px',
                          display: 'flex',
                          alignItems: 'flex-end',
                          justifyContent: 'space-between',
                          gap: '12px',
                          color: '#FFFFFF'
                        }}>
                          <div>
                            <span style={{
                              display: 'inline-block',
                              fontSize: '11px',
                              fontWeight: 600,
                              letterSpacing: '0.02em',
                              background: 'rgba(255, 255, 255, 0.18)',
                              backdropFilter: 'blur(8px)',
                              padding: '3px 10px',
                              borderRadius: '999px',
                              marginBottom: '6px'
                            }}>
                              {item.isDecorative ? 'Equipment Showcase' : item.category}
                            </span>
                            <div style={{
                              fontFamily: 'var(--font-heading)',
                              fontSize: isCenter ? '17px' : '14px',
                              fontWeight: 700,
                              lineHeight: 1.25,
                              color: '#FFFFFF'
                            }}>
                              {item.isDecorative ? item.label : item.title}
                            </div>
                          </div>

                          {/* Show real price ONLY for real Supabase equipment */}
                          {!item.isDecorative && item.dailyRate && (
                            <div style={{
                              background: '#FFFFFF',
                              color: '#111827',
                              padding: '5px 11px',
                              borderRadius: '10px',
                              fontSize: '13px',
                              fontWeight: 800,
                              whiteSpace: 'nowrap',
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
                            }}>
                              ₹{item.dailyRate}<span style={{ fontSize: '11px', fontWeight: 500, color: '#64748B' }}>/day</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Carousel Controls Bar */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              marginTop: '22px'
            }}>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous equipment"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#111827',
                  boxShadow: 'var(--shadow-xs)',
                  transition: 'all 0.18s ease'
                }}
              >
                <ChevronLeft size={16} />
              </button>

              {/* Dot Indicators */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {carouselItems.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    style={{
                      width: activeIndex === idx ? '22px' : '7px',
                      height: '7px',
                      borderRadius: '999px',
                      background: activeIndex === idx ? '#111111' : '#CBD5E1',
                      transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next equipment"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#111827',
                  boxShadow: 'var(--shadow-xs)',
                  transition: 'all 0.18s ease'
                }}
              >
                <ChevronRight size={16} />
              </button>

              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pause carousel' : 'Play carousel'}
                title={isPlaying ? 'Pause carousel' : 'Play carousel'}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  background: '#F7F7F7',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748B',
                  transition: 'all 0.18s ease'
                }}
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Interactive Rent / Repair Search */}
      <section style={{
        padding: '12px 0 64px',
        background: '#FFFFFF'
      }}>
        <div className="container">
          <div style={{
            maxWidth: '980px',
            margin: '0 auto',
            background: '#FFFFFF',
            borderRadius: '22px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 16px 40px -12px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(15, 23, 42, 0.03)',
            padding: '22px'
          }}>
            {/* Mode Switcher */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '18px'
            }}>
              <div style={{
                display: 'inline-flex',
                background: '#F7F7F7',
                border: '1px solid #E2E8F0',
                borderRadius: '14px',
                padding: '4px',
                gap: '4px'
              }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('rent')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '9px 18px',
                    borderRadius: '10px',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    background: activeTab === 'rent' ? '#FFFFFF' : 'transparent',
                    color: activeTab === 'rent' ? '#111111' : '#64748B',
                    boxShadow: activeTab === 'rent' ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                  }}
                >
                  <Box size={15} />
                  <span>Rent Equipment</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('repair')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '9px 18px',
                    borderRadius: '10px',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    background: activeTab === 'repair' ? '#FFFFFF' : 'transparent',
                    color: activeTab === 'repair' ? '#171717' : '#64748B',
                    boxShadow: activeTab === 'repair' ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                  }}
                >
                  <Wrench size={15} />
                  <span>Repair Services</span>
                </button>
              </div>

              <span style={{ fontSize: '12.5px', color: '#64748B', fontWeight: 500 }}>
                {activeTab === 'rent'
                  ? 'Search verified rentals across India'
                  : 'Connect with background-checked technicians'}
              </span>
            </div>

            {/* Animated Search Form */}
            <form
              key={activeTab}
              onSubmit={handleSearchSubmit}
              style={{ animation: 'fadeInUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) both' }}
            >
              {activeTab === 'rent' ? (
                <div className="hero-search-grid">
                  <div style={inputBoxStyle}>
                    <Search size={16} color="#64748B" />
                    <input
                      type="text"
                      value={rentQuery}
                      onChange={(e) => setRentQuery(e.target.value)}
                      placeholder="Equipment search (e.g. MacBook, Sony A7, fx-991EX)"
                      style={inputStyle}
                    />
                  </div>

                  <div style={inputBoxStyle}>
                    <Layers size={16} color="#64748B" />
                    <select
                      value={rentCategory}
                      onChange={(e) => setRentCategory(e.target.value)}
                      style={selectStyle}
                      aria-label="Category"
                    >
                      <option value="">All Categories</option>
                      <option value="Scientific Calculators">Scientific Calculators</option>
                      <option value="Laptops">Laptops & Workstations</option>
                      <option value="Cameras">Cameras & Lenses</option>
                      <option value="Projectors">Projectors</option>
                      <option value="Electronics">Electronics & Lab Gear</option>
                      <option value="Tools">Tools & Power Gear</option>
                    </select>
                  </div>

                  <div style={inputBoxStyle}>
                    <MapPin size={16} color="#64748B" />
                    <select
                      value={rentLocation}
                      onChange={(e) => setRentLocation(e.target.value)}
                      style={selectStyle}
                      aria-label="Location"
                    >
                      <option value="all">All Cities</option>
                      <option value="Chennai">Chennai</option>
                      <option value="Bengaluru">Bengaluru</option>
                      <option value="Hyderabad">Hyderabad</option>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Pune">Pune</option>
                    </select>
                  </div>

                  <div style={inputBoxStyle}>
                    <Clock size={16} color="#64748B" />
                    <select
                      value={rentAvailability}
                      onChange={(e) => setRentAvailability(e.target.value)}
                      style={selectStyle}
                      aria-label="Availability"
                    >
                      <option value="all">Any Availability</option>
                      <option value="now">Available Now</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ height: '46px', borderRadius: '12px', padding: '0 22px' }}
                  >
                    <span>Search</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              ) : (
                <div className="hero-search-grid">
                  <div style={inputBoxStyle}>
                    <Search size={16} color="#64748B" />
                    <input
                      type="text"
                      value={repairDevice}
                      onChange={(e) => setRepairDevice(e.target.value)}
                      placeholder="Device type (e.g. MacBook Pro, DSLR, iPhone)"
                      style={inputStyle}
                    />
                  </div>

                  <div style={inputBoxStyle}>
                    <Wrench size={16} color="#64748B" />
                    <select
                      value={repairCategory}
                      onChange={(e) => setRepairCategory(e.target.value)}
                      style={selectStyle}
                      aria-label="Repair category"
                    >
                      <option value="">All Repair Categories</option>
                      <option value="Laptop Repair">Laptop & PC Repair</option>
                      <option value="Mobile & Tablet Repair">Mobile & Tablet Repair</option>
                      <option value="Camera & Lens Service">Camera & Lens Service</option>
                      <option value="Audio & Studio Gear">Audio & Studio Gear</option>
                      <option value="Electronics & Soldering">Micro-soldering & Boards</option>
                    </select>
                  </div>

                  <div style={inputBoxStyle}>
                    <MapPin size={16} color="#64748B" />
                    <select
                      value={repairLocation}
                      onChange={(e) => setRepairLocation(e.target.value)}
                      style={selectStyle}
                      aria-label="Location"
                    >
                      <option value="all">All Cities</option>
                      <option value="Chennai">Chennai</option>
                      <option value="Bengaluru">Bengaluru</option>
                      <option value="Hyderabad">Hyderabad</option>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Pune">Pune</option>
                    </select>
                  </div>

                  <div style={inputBoxStyle}>
                    <Layers size={16} color="#64748B" />
                    <select
                      value={repairServiceType}
                      onChange={(e) => setRepairServiceType(e.target.value)}
                      style={selectStyle}
                      aria-label="Service type"
                    >
                      <option value="all">Any Service Type</option>
                      <option value="doorstep">Doorstep Visit</option>
                      <option value="workshop">Workshop Drop-off</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-orange"
                    style={{ height: '46px', borderRadius: '12px', padding: '0 22px' }}
                  >
                    <span>Find Tech</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      </section>

      <style>{`
        .hero-carousel-stage {
          position: relative;
          height: 360px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: visible;
        }
        .hero-carousel-card {
          position: absolute;
          width: 440px;
          height: 310px;
          transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.35s ease;
          cursor: pointer;
          will-change: transform, opacity;
        }
        .hero-search-grid {
          display: grid;
          grid-template-columns: 1.4fr 1fr 0.9fr 0.9fr auto;
          gap: 10px;
          align-items: center;
        }
        @media (max-width: 1024px) {
          .hero-carousel-stage {
            height: 310px;
          }
          .hero-carousel-card {
            width: 360px;
            height: 260px;
          }
          .hero-search-grid {
            grid-template-columns: 1fr 1fr;
          }
          .hero-search-grid > button {
            grid-column: 1 / -1;
            width: 100%;
          }
        }
        @media (max-width: 640px) {
          .hero-carousel-stage {
            height: 250px;
          }
          .hero-carousel-card {
            width: 260px;
            height: 200px;
          }
          .hero-cta-btn {
            width: 100%;
          }
          .hero-search-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}
