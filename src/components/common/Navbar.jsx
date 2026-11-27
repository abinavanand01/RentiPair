import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Search,
  Bell,
  PlusCircle,
  Wrench,
  Layers,
  ShieldAlert,
  Menu,
  X,
  ChevronDown,
  Database,
  Box,
  LayoutDashboard,
  CheckCircle2,
  User,
  LogOut,
  Settings,
  CreditCard,
  MessageSquare,
  LogIn,
  UserPlus
} from 'lucide-react';

export default function Navbar() {
  const {
    currentPage,
    navigateTo,
    currentUser,
    isMasterAdmin,
    isApprovedSeller,
    isApprovedTechnician,
    logout,
    unreadNotifCount,
    unreadMessagesCount,
    openModal
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!profileDropdownOpen) return;
    const handler = (e) => {
      if (!e.target.closest('.profile-dropdown-zone')) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [profileDropdownOpen]);

  const isTechnician = isApprovedTechnician;

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handleProfileMenuClick = (tab) => {
    setProfileDropdownOpen(false);
    navigateTo('dashboard', { tab });
  };

  const handleHowItWorksClick = () => {
    setMobileMenuOpen(false);
    if (currentPage !== 'home') {
      navigateTo('home');
      setTimeout(() => {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogout = async () => {
    setProfileDropdownOpen(false);
    await logout();
  };

  const navLinkStyle = (page) => ({
    padding: '7px 14px',
    borderRadius: '999px',
    fontWeight: currentPage === page ? 700 : 500,
    color: currentPage === page ? '#111111' : '#475569',
    background: currentPage === page ? '#F4F4F5' : 'transparent',
    fontSize: '13.5px',
    transition: 'all 0.18s ease',
    letterSpacing: '-0.01em',
    whiteSpace: 'nowrap'
  });

  const iconBtnStyle = {
    width: '36px',
    height: '36px',
    borderRadius: '999px',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#475569',
    background: '#FFFFFF',
    position: 'relative',
    cursor: 'pointer',
    transition: 'all 0.18s ease'
  };

  const dropdownItemStyle = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '9px 12px',
    borderRadius: '10px',
    fontSize: '13px',
    color: '#334155',
    fontWeight: 500,
    textAlign: 'left',
    transition: 'background 0.15s ease, color 0.15s ease'
  };

  const notifBadge = (count, color = '#EF4444') => count > 0 && (
    <span style={{
      position: 'absolute',
      top: '-3px',
      right: '-3px',
      background: color,
      color: '#FFFFFF',
      borderRadius: '999px',
      minWidth: '17px',
      height: '17px',
      padding: '0 4px',
      fontSize: '10px',
      fontWeight: 700,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      border: '2px solid #FFFFFF'
    }}>
      {count}
    </span>
  );

  return (
    <>
      {/* Floating Navbar Layout: Independent Brand (Left) + Floating Pill (Right) */}
      <div style={{
        position: 'fixed',
        top: scrolled ? '10px' : '14px',
        left: 0,
        right: 0,
        zIndex: 900,
        padding: '0 20px',
        pointerEvents: 'none',
        transition: 'top 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        <div style={{
          maxWidth: '1220px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          position: 'relative'
        }}>
          {/* LEFT: Independent RentiPair Brand (Outside the navigation pill) */}
          <div
            onClick={() => navigateTo('home')}
            tabIndex={0}
            role="button"
            aria-label="RentiPair Home"
            className="navbar-brand-btn"
          >
            <div className="navbar-brand-icon">
              <svg width="22" height="22" viewBox="0 0 48 48" fill="none">
                <path
                  d="M14 24 C14 18, 20 14, 24 18 C28 22, 34 26, 34 20 C34 16, 30 14, 28 14"
                  stroke="#0F172A"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                />
                <path
                  d="M34 24 C34 30, 28 34, 24 30 C20 26, 14 22, 14 28 C14 32, 18 34, 20 34"
                  stroke="#2563EB"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                />
                <circle cx="24" cy="24" r="3" fill="#0F172A" />
              </svg>
            </div>

            <span className="navbar-brand-text">
              <span className="brand-part-renti">Renti</span>
              <span className="brand-part-pair">Pair</span>
            </span>
          </div>

          {/* RIGHT: Separate Floating Rounded Navigation Pill */}
          <header style={{
            pointerEvents: 'auto',
            background: scrolled ? 'rgba(255, 255, 255, 0.94)' : 'rgba(255, 255, 255, 0.86)',
            backdropFilter: 'blur(20px) saturate(1.4)',
            WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
            borderRadius: '9999px',
            border: '1px solid #E2E8F0',
            boxShadow: scrolled
              ? '0 10px 30px -6px rgba(15, 23, 42, 0.10), 0 2px 8px -2px rgba(15, 23, 42, 0.04)'
              : '0 6px 24px -4px rgba(15, 23, 42, 0.06), 0 1px 4px rgba(15, 23, 42, 0.03)',
            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            maxWidth: '100%'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              height: '54px',
              padding: '0 10px 0 14px',
              gap: '8px'
            }}>
              {/* Role-Based Navigation Links (Desktop) */}
              <nav
                aria-label="Primary"
                className="desktop-nav-center"
                style={{
                  display: 'none',
                  alignItems: 'center',
                  gap: '2px'
                }}
              >
                {isMasterAdmin ? (
                  <>
                    <button
                      onClick={() => navigateTo('admin', { section: 'overview' })}
                      style={navLinkStyle('admin')}
                    >
                      Admin Dashboard
                    </button>
                    <button
                      onClick={() => navigateTo('admin', { section: 'users' })}
                      style={navLinkStyle('admin-users')}
                    >
                      Users
                    </button>
                    <button
                      onClick={() => navigateTo('admin', { section: 'seller_apps' })}
                      style={navLinkStyle('admin-apps')}
                    >
                      Applications
                    </button>
                    <button
                      onClick={() => navigateTo('admin', { section: 'eq_approval' })}
                      style={navLinkStyle('admin-eq')}
                    >
                      Equipment
                    </button>
                    <button
                      onClick={() => navigateTo('admin', { section: 'settings' })}
                      style={navLinkStyle('admin-settings')}
                    >
                      Settings
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => navigateTo('rent')}
                      style={navLinkStyle('rent')}
                    >
                      Rent Equipment
                    </button>

                    <button
                      onClick={() => navigateTo('repairs')}
                      style={navLinkStyle('repairs')}
                    >
                      Repair Services
                    </button>

                    {isApprovedSeller ? (
                      <>
                        <button
                          onClick={() => navigateTo('dashboard', { tab: 'seller' })}
                          style={navLinkStyle('seller')}
                        >
                          Seller Dashboard
                        </button>
                        <button
                          onClick={() => openModal('listEquipment')}
                          style={navLinkStyle('list-eq')}
                        >
                          List Equipment
                        </button>
                      </>
                    ) : null}

                    {isApprovedTechnician ? (
                      <button
                        onClick={() => navigateTo('dashboard', { tab: 'technician' })}
                        style={navLinkStyle('technician')}
                      >
                        Technician Dashboard
                      </button>
                    ) : null}

                    {!isApprovedSeller && !isApprovedTechnician && (
                      <>
                        <button
                          onClick={handleHowItWorksClick}
                          style={navLinkStyle('how-it-works')}
                        >
                          How It Works
                        </button>
                        <button
                          onClick={() => navigateTo('dashboard')}
                          style={navLinkStyle('dashboard')}
                        >
                          Dashboard
                        </button>
                      </>
                    )}
                  </>
                )}
              </nav>

              {/* Divider on Desktop */}
              <div
                className="desktop-nav-center"
                style={{
                  display: 'none',
                  width: '1px',
                  height: '22px',
                  background: '#E2E8F0',
                  margin: '0 4px'
                }}
              />

              {/* Right Actions */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexShrink: 0
              }}>
              {/* Search Pill */}
              <button
                onClick={() => openModal('search')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '0 12px',
                  borderRadius: '999px',
                  border: '1px solid #E2E8F0',
                  background: '#F7F7F7',
                  color: '#64748B',
                  fontSize: '13px',
                  fontWeight: 500,
                  height: '36px',
                  transition: 'all 0.18s ease'
                }}
                aria-label="Global Search"
              >
                <Search size={14} color="#64748B" />
                <span className="nav-search-label" style={{ display: 'none' }}>Search</span>
              </button>

              {currentUser ? (
                <>
                  {/* Messages */}
                  <button
                    onClick={() => openModal('chat')}
                    style={iconBtnStyle}
                    aria-label="Messages"
                    title="Messages"
                  >
                    <MessageSquare size={15} />
                    {notifBadge(unreadMessagesCount, '#111111')}
                  </button>

                  {/* Notifications */}
                  <button
                    onClick={() => openModal('notificationDrawer')}
                    style={iconBtnStyle}
                    aria-label="Notifications"
                    title="Notifications"
                  >
                    <Bell size={15} />
                    {notifBadge(unreadNotifCount, '#EF4444')}
                  </button>

                  {/* Dashboard Quick Link (Desktop) */}
                  <button
                    onClick={() => navigateTo('dashboard')}
                    className="btn btn-outline btn-sm nav-desktop-only"
                    style={{
                      display: 'none',
                      height: '36px',
                      borderRadius: '999px',
                      fontSize: '12.5px',
                      padding: '0 14px'
                    }}
                  >
                    <LayoutDashboard size={14} />
                    <span>Dashboard</span>
                  </button>

                  {/* Profile Avatar Dropdown */}
                  <div style={{ position: 'relative' }} className="profile-dropdown-zone">
                    <button
                      onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px',
                        padding: '3px 10px 3px 3px',
                        borderRadius: '999px',
                        border: '1px solid #E2E8F0',
                        background: '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'all 0.18s ease',
                        height: '36px'
                      }}
                      aria-label="User Profile Menu"
                    >
                      {currentUser.avatar ? (
                        <img
                          src={currentUser.avatar}
                          alt={currentUser.name}
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: '#111111',
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '11px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {getInitials(currentUser.name)}
                        </div>
                      )}

                      <span className="nav-profile-name" style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#111827',
                        display: 'none'
                      }}>
                        {currentUser.name ? currentUser.name.split(' ')[0] : 'Profile'}
                      </span>
                      <ChevronDown size={13} color="#64748B" />
                    </button>

                    {profileDropdownOpen && (
                      <div style={{
                        position: 'absolute',
                        right: 0,
                        top: '100%',
                        marginTop: '10px',
                        background: '#FFFFFF',
                        color: '#111827',
                        borderRadius: '18px',
                        boxShadow: '0 20px 48px -12px rgba(15, 23, 42, 0.16), 0 0 0 1px #E2E8F0',
                        width: '264px',
                        padding: '8px',
                        zIndex: 1000,
                        animation: 'modalFadeIn 0.2s ease forwards'
                      }}>
                        <div style={{
                          padding: '10px 12px 12px',
                          borderBottom: '1px solid #F1F5F9',
                          marginBottom: '6px'
                        }}>
                          <div style={{ fontWeight: 700, fontSize: '14px', color: '#111827' }}>
                            {currentUser.name}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                            {currentUser.email}
                          </div>
                          <div style={{
                            marginTop: '8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11px',
                            fontWeight: 600,
                            color: '#171717',
                            background: '#F4F4F5',
                            padding: '3px 8px',
                            borderRadius: '999px'
                          }}>
                            <CheckCircle2 size={11} />
                            <span>{currentUser.city || 'Verified Member'}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <button onClick={() => handleProfileMenuClick('profile')} style={dropdownItemStyle}>
                            <User size={15} color="#64748B" />
                            <span>Profile & KYC</span>
                          </button>
                          <button onClick={() => handleProfileMenuClick('rentals')} style={dropdownItemStyle}>
                            <Box size={15} color="#64748B" />
                            <span>My Rentals</span>
                          </button>
                          <button onClick={() => handleProfileMenuClick('equipment')} style={dropdownItemStyle}>
                            <Layers size={15} color="#64748B" />
                            <span>My Equipment</span>
                          </button>
                          <button onClick={() => handleProfileMenuClick('repairs')} style={dropdownItemStyle}>
                            <Wrench size={15} color="#64748B" />
                            <span>Repair Requests</span>
                          </button>
                          {isTechnician && (
                            <button
                              onClick={() => handleProfileMenuClick('technician')}
                              style={{
                                ...dropdownItemStyle,
                                color: '#171717',
                                background: '#F4F4F5',
                                fontWeight: 600
                              }}
                            >
                              <Wrench size={15} color="#171717" />
                              <span>Technician Profile</span>
                            </button>
                          )}
                          <button onClick={() => handleProfileMenuClick('messages')} style={dropdownItemStyle}>
                            <MessageSquare size={15} color="#64748B" />
                            <span>Messages</span>
                          </button>
                          <button onClick={() => handleProfileMenuClick('payments')} style={dropdownItemStyle}>
                            <CreditCard size={15} color="#64748B" />
                            <span>Payments & Escrow</span>
                          </button>
                          <button onClick={() => handleProfileMenuClick('settings')} style={dropdownItemStyle}>
                            <Settings size={15} color="#64748B" />
                            <span>Settings</span>
                          </button>
                        </div>

                        <div style={{
                          borderTop: '1px solid #F1F5F9',
                          paddingTop: '6px',
                          marginTop: '6px'
                        }}>
                          <button
                            onClick={() => { setProfileDropdownOpen(false); openModal('schemaDoc'); }}
                            style={{ ...dropdownItemStyle, color: '#64748B', fontSize: '12px' }}
                          >
                            <Database size={13} />
                            <span>Database Schema</span>
                          </button>
                          <button
                            onClick={handleLogout}
                            style={{ ...dropdownItemStyle, color: '#DC2626', fontWeight: 600 }}
                          >
                            <LogOut size={14} color="#DC2626" />
                            <span>Log Out</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="nav-auth-desktop" style={{ display: 'none', alignItems: 'center', gap: '8px' }}>
                  <button
                    onClick={() => navigateTo('login')}
                    className="btn btn-ghost btn-sm"
                    style={{
                      height: '36px',
                      borderRadius: '999px',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#334155'
                    }}
                  >
                    Log In
                  </button>

                  <button
                    onClick={() => navigateTo('signup')}
                    className="btn btn-primary btn-sm"
                    style={{
                      height: '36px',
                      borderRadius: '999px',
                      fontSize: '13px',
                      fontWeight: 600,
                      padding: '0 16px'
                    }}
                  >
                    Sign Up
                  </button>
                </div>
              )}

              {/* Mobile Hamburger */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                style={iconBtnStyle}
                className="mobile-hamburger-btn"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X size={17} /> : <Menu size={17} />}
              </button>
              </div>
            </div>
          </header>

          {/* Mobile Navigation Drawer (Floating below pill so logo & nav never overlap) */}
          {mobileMenuOpen && (
            <div style={{
              pointerEvents: 'auto',
              position: 'absolute',
              top: '64px',
              left: 0,
              right: 0,
              background: '#FFFFFF',
              borderRadius: '20px',
              border: '1px solid #E2E8F0',
              boxShadow: '0 20px 44px -12px rgba(15, 23, 42, 0.14)',
              padding: '14px 16px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              zIndex: 910
            }}>
              <button
                onClick={() => { navigateTo('rent'); setMobileMenuOpen(false); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  background: currentPage === 'rent' ? '#F4F4F5' : '#F7F7F7',
                  color: currentPage === 'rent' ? '#111111' : '#111827',
                  fontWeight: 600,
                  fontSize: '14px'
                }}
              >
                <Box size={17} color="#111111" />
                <span>Rent Equipment</span>
              </button>

              <button
                onClick={() => { navigateTo('repairs'); setMobileMenuOpen(false); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  background: currentPage === 'repairs' ? '#F4F4F5' : '#F7F7F7',
                  color: currentPage === 'repairs' ? '#171717' : '#111827',
                  fontWeight: 600,
                  fontSize: '14px'
                }}
              >
                <Wrench size={17} color="#171717" />
                <span>Repair Services</span>
              </button>

              <button
                onClick={handleHowItWorksClick}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  background: '#F7F7F7',
                  color: '#111827',
                  fontWeight: 600,
                  fontSize: '14px'
                }}
              >
                <Layers size={17} color="#64748B" />
                <span>How It Works</span>
              </button>

              <button
                onClick={() => { navigateTo('dashboard'); setMobileMenuOpen(false); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  background: currentPage === 'dashboard' ? '#F4F4F5' : '#F7F7F7',
                  color: currentPage === 'dashboard' ? '#111111' : '#111827',
                  fontWeight: 600,
                  fontSize: '14px'
                }}
              >
                <LayoutDashboard size={17} color="#64748B" />
                <span>Dashboard</span>
              </button>

              {currentUser ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' }}>
                  <button
                    onClick={() => { openModal('listEquipment'); setMobileMenuOpen(false); }}
                    className="btn btn-outline btn-sm"
                    style={{ height: '40px', borderRadius: '12px' }}
                  >
                    <PlusCircle size={15} /> List Gear
                  </button>
                  <button
                    onClick={() => {
                      if (isTechnician) {
                        navigateTo('dashboard', { tab: 'technician' });
                      } else {
                        openModal('becomeTechnician');
                      }
                      setMobileMenuOpen(false);
                    }}
                    className="btn btn-orange btn-sm"
                    style={{ height: '40px', borderRadius: '12px' }}
                  >
                    <Wrench size={15} /> {isTechnician ? 'Tech Jobs' : 'Become Tech'}
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' }}>
                  <button
                    onClick={() => { navigateTo('login'); setMobileMenuOpen(false); }}
                    className="btn btn-outline btn-sm"
                    style={{ height: '40px', borderRadius: '12px' }}
                  >
                    <LogIn size={15} /> Log In
                  </button>
                  <button
                    onClick={() => { navigateTo('signup'); setMobileMenuOpen(false); }}
                    className="btn btn-primary btn-sm"
                    style={{ height: '40px', borderRadius: '12px' }}
                  >
                    <UserPlus size={15} /> Sign Up
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        /* Navbar Brand Styling & Organic Smooth Join Motion */
        .navbar-brand-btn {
          pointer-events: auto;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          user-select: none;
          flex-shrink: 0;
          outline: none;
          padding: 6px 4px;
          text-decoration: none;
        }

        .navbar-brand-icon {
          width: 36px;
          height: 36px;
          border-radius: 11px;
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
          transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.35s ease;
        }

        .navbar-brand-btn:hover .navbar-brand-icon,
        .navbar-brand-btn:focus .navbar-brand-icon {
          transform: rotate(-5deg) scale(1.06);
          box-shadow: 0 4px 14px rgba(37, 99, 235, 0.12);
        }

        .navbar-brand-text {
          font-family: 'Satisfy', cursive;
          font-size: clamp(26px, 2.7vw, 31px);
          font-weight: 400;
          line-height: 1.1;
          display: inline-flex;
          align-items: baseline;
          position: relative;
          letter-spacing: -0.01em;
          white-space: nowrap;
        }

        .brand-part-renti {
          display: inline-block;
          color: #0F172A;
          transform: translateX(0);
          transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.35s ease;
          will-change: transform;
        }

        .brand-part-pair {
          display: inline-block;
          color: #2563EB;
          transform: translateX(0);
          transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.35s ease, text-shadow 0.35s ease;
          will-change: transform;
        }

        /* Seamless hover/focus assemble animation */
        .navbar-brand-btn:hover .brand-part-renti,
        .navbar-brand-btn:focus .brand-part-renti {
          animation: rentiJoinMotion 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .navbar-brand-btn:hover .brand-part-pair,
        .navbar-brand-btn:focus .brand-part-pair {
          animation: pairJoinMotion 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes rentiJoinMotion {
          0% {
            transform: translateX(-16px);
            opacity: 0.75;
          }
          65% {
            transform: translateX(1.5px);
            opacity: 1;
          }
          100% {
            transform: translateX(0);
            opacity: 1;
          }
        }

        @keyframes pairJoinMotion {
          0% {
            transform: translateX(16px);
            opacity: 0.75;
          }
          65% {
            transform: translateX(-1.5px);
            opacity: 1;
          }
          100% {
            transform: translateX(0);
            opacity: 1;
            text-shadow: 0 0 16px rgba(37, 99, 235, 0.32);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .navbar-brand-btn:hover .brand-part-renti,
          .navbar-brand-btn:hover .brand-part-pair,
          .navbar-brand-btn:hover .navbar-brand-icon {
            animation: none !important;
            transform: none !important;
          }
        }

        @media (min-width: 920px) {
          .desktop-nav-center {
            display: flex !important;
          }
          .mobile-hamburger-btn {
            display: none !important;
          }
        }
        @media (min-width: 640px) {
          .nav-auth-desktop {
            display: flex !important;
          }
          .nav-profile-name,
          .nav-search-label {
            display: inline !important;
          }
        }
        @media (min-width: 1100px) {
          .nav-desktop-only {
            display: inline-flex !important;
          }
        }
      `}</style>

      {/* Spacer for fixed floating navbar */}
      <div style={{ height: '86px' }} />

      {/* Mobile Bottom Navigation Bar */}
      <div className="mobile-bottom-nav">
        <button
          onClick={() => navigateTo('home')}
          className={`mobile-nav-item ${currentPage === 'home' ? 'active' : ''}`}
        >
          <Box size={19} />
          <span>Home</span>
        </button>

        <button
          onClick={() => navigateTo('rent')}
          className={`mobile-nav-item ${currentPage === 'rent' ? 'active' : ''}`}
        >
          <Layers size={19} />
          <span>Rent</span>
        </button>

        <button
          onClick={() => navigateTo('repairs')}
          className={`mobile-nav-item ${currentPage === 'repairs' ? 'repair-active' : ''}`}
        >
          <Wrench size={19} />
          <span>Repair</span>
        </button>

        <button
          onClick={() => openModal('search')}
          className="mobile-nav-item"
        >
          <Search size={19} />
          <span>Search</span>
        </button>

        <button
          onClick={() => navigateTo('dashboard')}
          className={`mobile-nav-item ${currentPage === 'dashboard' ? 'active' : ''}`}
        >
          <LayoutDashboard size={19} />
          <span>Account</span>
        </button>
      </div>
    </>
  );
}
