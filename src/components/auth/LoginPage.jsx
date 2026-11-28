import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Wrench,
  Box
} from 'lucide-react';

export default function LoginPage() {
  const { login, loginWithGoogle, navigateTo, openModal, intendedDestination } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setLoading(true);
    const res = await login(email, password);
    setLoading(false);

    if (!res?.success && res?.error) {
      setErrorMsg(res.error.message || 'Login failed. Please check your credentials.');
    }
  };

  const handleGoogleLogin = async () => {
    await loginWithGoogle();
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - 86px)',
      background: '#F8FAFC',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 20px'
    }}>
      {/* Main Split Authentication Card */}
      <div
        className="login-split-card"
        style={{
          width: '100%',
          maxWidth: '980px',
          background: '#FFFFFF',
          borderRadius: '20px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 20px 44px -12px rgba(15, 23, 42, 0.08), 0 4px 12px -2px rgba(15, 23, 42, 0.03)',
          display: 'grid',
          gridTemplateColumns: '1.05fr 1fr',
          overflow: 'hidden'
        }}
      >
        {/* LEFT COLUMN: RentiPair Brand & Value Proposition */}
        <div
          className="login-left-panel"
          style={{
            background: '#F8FAFC',
            padding: '44px 38px',
            color: '#111827',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderRight: '1px solid #E2E8F0'
          }}
        >
          <div>
            {/* Logo & Brand Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '28px' }}>
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '11px',
                background: '#EFF6FF',
                border: '1px solid #DBEAFE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <svg width="24" height="24" viewBox="0 0 48 48" fill="none">
                  <path d="M14 24 C14 18, 20 14, 24 18 C28 22, 34 26, 34 20 C34 16, 30 14, 28 14" stroke="#111827" strokeWidth="4.4" strokeLinecap="round" />
                  <path d="M34 24 C34 30, 28 34, 24 30 C20 26, 14 22, 14 28 C14 32, 18 34, 20 34" stroke="#2563EB" strokeWidth="4.4" strokeLinecap="round" />
                  <circle cx="24" cy="24" r="3" fill="#111827" />
                </svg>
              </div>

              <div>
                <div style={{
                  fontFamily: "'Satisfy', cursive",
                  fontSize: '25px',
                  lineHeight: 1.1,
                  color: '#111827'
                }}>
                  Renti<span style={{ color: '#2563EB' }}>Pair</span>
                </div>
                <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 500, marginTop: '2px' }}>
                  Rent it. Repair it. RentiPair it.
                </div>
              </div>
            </div>

            {/* Platform Heading & Description */}
            <h2 style={{
              fontSize: '23px',
              fontWeight: 700,
              lineHeight: 1.3,
              marginBottom: '10px',
              color: '#111827',
              letterSpacing: '-0.02em'
            }}>
              Your complete equipment rental and repair hub.
            </h2>
            <p style={{ fontSize: '14px', color: '#475569', lineHeight: 1.6, marginBottom: '28px' }}>
              Access premium hardware on demand, or connect with verified electronics technicians for reliable repairs.
            </p>

            {/* Feature Highlights */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '9px',
                  background: '#EFF6FF',
                  border: '1px solid #DBEAFE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Box size={17} color="#2563EB" />
                </div>
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#111827' }}>
                    Verified Equipment
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.5, marginTop: '2px' }}>
                    Discover quality-checked equipment with transparent rental information.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '9px',
                  background: '#EFF6FF',
                  border: '1px solid #DBEAFE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Wrench size={17} color="#2563EB" />
                </div>
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#111827' }}>
                    Trusted Technicians
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.5, marginTop: '2px' }}>
                    Connect with skilled technicians for reliable diagnostics and repairs.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '9px',
                  background: '#EFF6FF',
                  border: '1px solid #DBEAFE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <ShieldCheck size={17} color="#2563EB" />
                </div>
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#111827' }}>
                    One Account, Multiple Capabilities
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.5, marginTop: '2px' }}>
                    Rent equipment, list your own products, or offer repair services with a single account.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div style={{
            marginTop: '32px',
            paddingTop: '18px',
            borderTop: '1px solid #E2E8F0',
            fontSize: '12px',
            color: '#64748B',
            fontWeight: 500
          }}>
            Protected by Supabase Authentication &amp; Row-Level Security
          </div>
        </div>

        {/* RIGHT COLUMN: Login Form */}
        <div
          className="login-right-panel"
          style={{
            padding: '44px 38px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            background: '#FFFFFF'
          }}
        >
          <div style={{ marginBottom: '24px' }}>
            <h1 style={{
              fontSize: '26px',
              fontWeight: 700,
              color: '#111827',
              letterSpacing: '-0.025em',
              marginBottom: '6px'
            }}>
              Welcome Back
            </h1>
            <p style={{ fontSize: '14px', color: '#64748B', lineHeight: 1.5 }}>
              Log in to manage your rentals, repair requests, and listings.
            </p>
          </div>

          {/* Intended Destination Context Banner */}
          {intendedDestination && (
            <div style={{
              background: '#EFF6FF',
              border: '1px solid #BFDBFE',
              borderRadius: '10px',
              padding: '12px 14px',
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <AlertCircle size={18} color="#2563EB" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '13px', color: '#1E3A8A', lineHeight: 1.45 }}>
                {intendedDestination.modal === 'listEquipment' && (
                  <span><strong>Action Required:</strong> Please log in to list your equipment.</span>
                )}
                {intendedDestination.modal === 'becomeSeller' && (
                  <span><strong>Action Required:</strong> Please log in to apply as a seller.</span>
                )}
                {intendedDestination.modal === 'becomeTechnician' && (
                  <span><strong>Action Required:</strong> Please log in to apply as a technician.</span>
                )}
                {intendedDestination.view && (
                  <span><strong>Action Required:</strong> Please log in to access your account dashboard.</span>
                )}
              </div>
            </div>
          )}

          {errorMsg && (
            <div style={{
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: '10px',
              padding: '12px 14px',
              color: '#B91C1C',
              fontSize: '13px',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '18px'
            }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Email Field */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                Email Address
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input"
                  style={{
                    paddingLeft: '40px',
                    height: '44px',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    background: '#FFFFFF',
                    color: '#111827',
                    fontSize: '14px'
                  }}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => openModal('forgotPassword')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#2563EB',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  Forgot Password?
                </button>
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input"
                  style={{
                    paddingLeft: '40px',
                    paddingRight: '42px',
                    height: '44px',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    background: '#FFFFFF',
                    color: '#111827',
                    fontSize: '14px'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#64748B',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '6px',
                    cursor: 'pointer'
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{
                width: '100%',
                height: '46px',
                borderRadius: '10px',
                background: '#111827',
                color: '#FFFFFF',
                fontSize: '14.5px',
                fontWeight: 600,
                marginTop: '2px',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.14)'
              }}
            >
              <span>{loading ? 'Authenticating...' : 'Log In'}</span>
              {!loading && <ArrowRight size={16} />}
            </button>

            {/* OR Divider */}
            <div style={{ position: 'relative', textAlign: 'center', margin: '4px 0' }}>
              <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', background: '#E2E8F0' }} />
              <span style={{ position: 'relative', background: '#FFFFFF', padding: '0 12px', fontSize: '12px', color: '#64748B', fontWeight: 600 }}>
                OR
              </span>
            </div>

            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              style={{
                width: '100%',
                height: '44px',
                borderRadius: '10px',
                border: '1px solid #E2E8F0',
                background: '#FFFFFF',
                color: '#111827',
                fontSize: '13.5px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                cursor: 'pointer',
                transition: 'background 0.15s ease, border-color 0.15s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#F8FAFC'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = '#FFFFFF'; }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>Continue with Google</span>
            </button>
          </form>

          {/* Bottom Switch to Signup */}
          <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '13.5px', color: '#64748B' }}>
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={() => navigateTo('signup')}
              style={{
                background: 'none',
                border: 'none',
                color: '#2563EB',
                fontWeight: 700,
                cursor: 'pointer',
                padding: 0
              }}
            >
              Sign Up
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 820px) {
          .login-split-card {
            grid-template-columns: 1fr !important;
          }
          .login-left-panel {
            border-right: none !important;
            border-bottom: 1px solid #E2E8F0 !important;
            padding: 32px 24px !important;
          }
          .login-right-panel {
            padding: 32px 24px !important;
          }
        }
      `}</style>
    </div>
  );
}
