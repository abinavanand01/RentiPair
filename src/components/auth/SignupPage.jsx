import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Phone,
  MapPin,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Box,
  Store,
  Wrench
} from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabaseClient';

export default function SignupPage() {
  const { signup, loginWithGoogle, navigateTo } = useApp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Chennai');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [verificationEmail, setVerificationEmail] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg('');

    if (!fullName.trim() || !email.trim() || !password) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter.');
      return;
    }

    if (!acceptedTerms) {
      setErrorMsg('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setLoading(true);
    const res = await signup({
      fullName: fullName.trim(),
      email: email.trim(),
      password,
      phone: phone.trim(),
      city: city.trim()
    });
    setLoading(false);

    if (!res?.success && res?.error) {
      setErrorMsg(res.error.message || 'Signup failed. Please try again.');
      return;
    }

    if (res?.success && res?.needsVerification) {
      setVerificationEmail(email.trim());
    }
  };

  const handleGoogleSignup = async () => {
    setErrorMsg('');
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
      <div
        className="auth-split-card"
        style={{
          width: '100%',
          maxWidth: '1020px',
          background: '#FFFFFF',
          borderRadius: '20px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 20px 44px -12px rgba(15, 23, 42, 0.08), 0 4px 12px -2px rgba(15, 23, 42, 0.03)',
          display: 'grid',
          gridTemplateColumns: '1fr 1.15fr',
          overflow: 'hidden'
        }}
      >
        {/* LEFT PANEL: RentiPair Brand & Community Value */}
        <div
          className="auth-left-panel"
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

            {/* Heading & Description */}
            <h2 style={{
              fontSize: '23px',
              fontWeight: 700,
              lineHeight: 1.3,
              marginBottom: '10px',
              color: '#111827',
              letterSpacing: '-0.02em'
            }}>
              Join the RentiPair Community
            </h2>
            <p style={{ fontSize: '14px', color: '#475569', lineHeight: 1.6, marginBottom: '28px' }}>
              One account to rent equipment, list your products, and connect with trusted repair professionals.
            </p>

            {/* 3 Feature Sections */}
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
                    Rent Equipment
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.5, marginTop: '2px' }}>
                    Browse verified cameras, laptops, audio gear, and tools with transparent daily rates.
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
                  <Store size={17} color="#2563EB" />
                </div>
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#111827' }}>
                    Become a Seller
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.5, marginTop: '2px' }}>
                    Apply for seller verification anytime from your dashboard and earn from idle hardware.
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
                    Offer Repair Services
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.5, marginTop: '2px' }}>
                    Get verified as a certified technician and accept local repair bookings.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div style={{
            paddingTop: '20px',
            marginTop: '28px',
            borderTop: '1px solid #E2E8F0',
            fontSize: '12px',
            color: '#64748B'
          }}>
            Every new account starts with standard Renter access. Seller and Technician tools unlock after admin review.
          </div>
        </div>

        {/* RIGHT PANEL: Create Account Form */}
        <div
          className="auth-right-panel"
          style={{
            padding: '44px 40px',
            background: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center'
          }}
        >
          {verificationEmail ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: '#EFF6FF',
                border: '1px solid #BFDBFE',
                color: '#2563EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px'
              }}>
                <CheckCircle2 size={28} />
              </div>
              <h1 style={{ fontSize: '23px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
                Verify Your Email
              </h1>
              <p style={{ fontSize: '14px', color: '#475569', lineHeight: 1.6, marginBottom: '24px' }}>
                We sent a verification link to <strong style={{ color: '#111827' }}>{verificationEmail}</strong>. Confirm your email address, then log in to access your RentiPair dashboard.
              </p>
              <button
                type="button"
                onClick={() => navigateTo('login')}
                className="btn btn-primary"
                style={{ width: '100%', height: '44px', borderRadius: '10px', background: '#111827', color: '#FFFFFF' }}
              >
                Go to Log In <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: '22px' }}>
                <h1 style={{
                  fontSize: '26px',
                  fontWeight: 700,
                  color: '#111827',
                  letterSpacing: '-0.02em',
                  marginBottom: '6px'
                }}>
                  Create Your Account
                </h1>
                <p style={{ fontSize: '14px', color: '#475569', margin: 0 }}>
                  Get started with RentiPair today.
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  style={{
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: '10px',
                    padding: '11px 14px',
                    color: '#B91C1C',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '18px'
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {/* Full Name */}
                <div>
                  <label htmlFor="signup-name" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                    Full Name <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                    <input
                      id="signup-name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="e.g. Rahul Sharma"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="form-input auth-input"
                      style={{
                        width: '100%',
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

                {/* Email Address */}
                <div>
                  <label htmlFor="signup-email" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                    Email Address <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                    <input
                      id="signup-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="form-input auth-input"
                      style={{
                        width: '100%',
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

                {/* Phone & City */}
                <div className="signup-two-col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label htmlFor="signup-phone" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                      Phone Number <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 400 }}>(Optional)</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Phone size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        id="signup-phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="+91 98400 12345"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="form-input auth-input"
                        style={{
                          width: '100%',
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

                  <div>
                    <label htmlFor="signup-city" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                      City / Location
                    </label>
                    <div style={{ position: 'relative' }}>
                      <MapPin size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <select
                        id="signup-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="form-select auth-input"
                        style={{
                          width: '100%',
                          paddingLeft: '40px',
                          height: '44px',
                          borderRadius: '10px',
                          border: '1px solid #E2E8F0',
                          background: '#FFFFFF',
                          color: '#111827',
                          fontSize: '14px'
                        }}
                      >
                        <option value="Chennai">Chennai</option>
                        <option value="Bengaluru">Bengaluru</option>
                        <option value="Hyderabad">Hyderabad</option>
                        <option value="Mumbai">Mumbai</option>
                        <option value="Delhi NCR">Delhi NCR</option>
                        <option value="Pune">Pune</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Password & Confirm Password */}
                <div className="signup-two-col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label htmlFor="signup-password" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                      Password <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Lock size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        placeholder="Min 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="form-input auth-input"
                        style={{
                          width: '100%',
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
                          color: '#475569',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '6px',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="signup-confirm-password" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>
                      Confirm Password <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Lock size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        id="signup-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="form-input auth-input"
                        style={{
                          width: '100%',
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
                        onClick={() => setShowConfirmPassword(p => !p)}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: '#475569',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '6px',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Terms Acceptance */}
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: '#475569', cursor: 'pointer', marginTop: '2px' }}>
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    style={{ marginTop: '3px', accentColor: '#2563EB', width: '15px', height: '15px', flexShrink: 0 }}
                  />
                  <span>
                    I agree to the RentiPair Terms of Service and Privacy Policy.
                  </span>
                </label>

                {/* Create Account Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                  style={{
                    width: '100%',
                    height: '46px',
                    borderRadius: '10px',
                    fontSize: '15px',
                    fontWeight: 600,
                    marginTop: '4px',
                    justifyContent: 'center',
                    background: '#111827',
                    color: '#FFFFFF',
                    opacity: loading ? 0.75 : 1
                  }}
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                  {!loading && <ArrowRight size={16} />}
                </button>
              </form>

              {isSupabaseConfigured && (
                <>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    margin: '18px 0',
                    color: '#64748B',
                    fontSize: '12px',
                    fontWeight: 600
                  }}>
                    <div style={{ flex: 1, height: '1px', background: '#E2E8F0' }} />
                    <span>OR</span>
                    <div style={{ flex: 1, height: '1px', background: '#E2E8F0' }} />
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleSignup}
                    style={{
                      width: '100%',
                      height: '44px',
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      background: '#FFFFFF',
                      color: '#111827',
                      fontSize: '14px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      cursor: 'pointer'
                    }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                    <span>Continue with Google</span>
                  </button>
                </>
              )}

              <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '13.5px', color: '#475569' }}>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => navigateTo('login')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#2563EB',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  Log In
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        .auth-input::placeholder {
          color: #94A3B8;
        }
        .auth-input:focus {
          border-color: #2563EB !important;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14) !important;
          outline: none;
        }
        @media (max-width: 820px) {
          .auth-split-card {
            grid-template-columns: 1fr !important;
          }
          .auth-left-panel {
            border-right: none !important;
            border-bottom: 1px solid #E2E8F0 !important;
            padding: 30px 22px !important;
          }
          .auth-right-panel {
            padding: 30px 22px !important;
          }
        }
        @media (max-width: 520px) {
          .signup-two-col {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
