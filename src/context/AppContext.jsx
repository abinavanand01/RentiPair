import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  INITIAL_EQUIPMENT,
  INITIAL_TECHNICIANS,
  INITIAL_RENTAL_ORDERS,
  INITIAL_REPAIR_REQUESTS,
  INITIAL_NOTIFICATIONS
} from '../data/mockData';
import { supabase, isSupabaseConfigured, localStorageAuth } from '../lib/supabaseClient';
import {
  uploadEquipmentImage,
  uploadProfileAvatar,
  uploadTechnicianPortfolio,
  uploadTechnicianVerificationDoc,
  uploadSellerVerificationDoc
} from '../lib/storageHelper';

const AppContext = createContext();

const PAGE_TO_PATH = {
  home: '/',
  rent: '/rent',
  repairs: '/repairs',
  login: '/login',
  signup: '/signup',
  onboarding: '/onboarding',
  dashboard: '/dashboard',
  admin: '/admin/dashboard'
};

function getPageFromPathname(pathname) {
  const clean = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/admin/dashboard' || clean === '/admin') return 'admin';
  if (clean === '/dashboard') return 'dashboard';
  if (clean === '/rent') return 'rent';
  if (clean === '/repairs') return 'repairs';
  if (clean === '/login') return 'login';
  if (clean === '/signup') return 'signup';
  if (clean === '/onboarding') return 'onboarding';
  return 'home';
}

export function AppProvider({ children }) {
  // Navigation & Page State synced with URL pathname
  const [currentPage, setCurrentPage] = useState(() => getPageFromPathname(window.location.pathname));
  const [pageParams, setPageParams] = useState({});

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(getPageFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Intended Destination after login (e.g. { modal: 'listEquipment' } or { modal: 'becomeTechnician' })
  const [intendedDestination, setIntendedDestination] = useState(null);

  // Real Supabase Auth & RBAC State
  const [session, setSession] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [userRoles, setUserRoles] = useState([]); // Authoritative DB roles: 'USER', 'SELLER', 'TECHNICIAN', 'MASTER_ADMIN'
  const [userCapabilities, setUserCapabilities] = useState([]);
  const [authLoading, setAuthLoading] = useState(true);

  // Active Role View Filter for Dashboard: 'user' | 'technician' | 'seller' | 'admin'
  const [currentRole, setCurrentRole] = useState('user');

  // RBAC Applications, Audit Logs, Settings & Disputes
  const [sellerApplications, setSellerApplications] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_seller_apps');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [technicianApplications, setTechnicianApplications] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_tech_apps');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [auditLogs, setAuditLogs] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_audit_logs');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [platformSettings, setPlatformSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_platform_settings');
      return saved ? JSON.parse(saved) : {
        platformCommissionPercent: 10,
        autoApproveEquipment: false,
        maintenanceMode: false,
        requireOwnershipDoc: true
      };
    } catch {
      return {
        platformCommissionPercent: 10,
        autoApproveEquipment: false,
        maintenanceMode: false,
        requireOwnershipDoc: true
      };
    }
  });

  const [allProfiles, setAllProfiles] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [technicianServices, setTechnicianServices] = useState([]);

  // Helper to filter out legacy demo data
  const isRealItem = (item) => {
    if (!item) return false;
    const isDemoId = typeof item.id === 'string' && (item.id.startsWith('eq-10') || item.id.startsWith('eq-11') || item.id.startsWith('eq-12') || item.id.startsWith('tech-30') || item.id.startsWith('RNT-90') || item.id.startsWith('RNT-88') || item.id.startsWith('REP-40') || item.id.startsWith('REP-39'));
    const isDemoName = item.owner?.name === 'Karthik Subramanian' || item.renterName === 'Aditya Narayan' || item.name === 'Rajesh Kannan';
    return !isDemoId && !isDemoName;
  };

  // State Collections — 100% data-driven from real user actions and Supabase
  const [equipment, setEquipment] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_equipment');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.filter(isRealItem) : [];
      }
    } catch {
      // ignore
    }
    return INITIAL_EQUIPMENT;
  });

  const [technicians, setTechnicians] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_technicians');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.filter(isRealItem) : [];
      }
    } catch {
      // ignore
    }
    return INITIAL_TECHNICIANS;
  });

  const [rentals, setRentals] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_rentals');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.filter(isRealItem) : [];
      }
    } catch {
      // ignore
    }
    return INITIAL_RENTAL_ORDERS;
  });

  const [repairs, setRepairs] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_repairs');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.filter(isRealItem) : [];
      }
    } catch {
      // ignore
    }
    return INITIAL_REPAIR_REQUESTS;
  });

  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_notifications');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.filter(n => !n.id?.startsWith('notif-1') && !n.id?.startsWith('notif-2')) : [];
      }
    } catch {
      // ignore
    }
    return INITIAL_NOTIFICATIONS;
  });

  // Purge legacy storage keys on boot
  useEffect(() => {
    try {
      localStorage.removeItem('rentipair_eq_catalog_ver');
    } catch {
      // ignore
    }
  }, []);

  // Toast Notification System (deduplicates identical active messages)
  const [toasts, setToasts] = useState([]);
  const showToast = useCallback((message, type = 'success') => {
    if (!message) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => {
      if (prev.some(t => t.message === message && t.type === type)) {
        return prev;
      }
      return [...prev, { id, message, type }];
    });
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  // Wishlist State (equipment IDs)
  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Compare Gadgets State (equipment items array, max 4)
  const [compareList, setCompareList] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_compare');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Availability Alerts State
  const [availabilityAlerts, setAvailabilityAlerts] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_availability_alerts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // In-App Chat Conversations & Messages State
  const [conversations, setConversations] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_conversations');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_messages');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeConversation, setActiveConversation] = useState(null);

  // Referrals State
  const [referrals, setReferrals] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_referrals');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Student Verifications State
  const [studentVerifications, setStudentVerifications] = useState(() => {
    try {
      const saved = localStorage.getItem('rentipair_student_verifications');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync new state collections to local storage
  useEffect(() => {
    localStorage.setItem('rentipair_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem('rentipair_compare', JSON.stringify(compareList));
  }, [compareList]);

  useEffect(() => {
    localStorage.setItem('rentipair_availability_alerts', JSON.stringify(availabilityAlerts));
  }, [availabilityAlerts]);

  useEffect(() => {
    localStorage.setItem('rentipair_conversations', JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    localStorage.setItem('rentipair_messages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('rentipair_referrals', JSON.stringify(referrals));
  }, [referrals]);

  useEffect(() => {
    localStorage.setItem('rentipair_student_verifications', JSON.stringify(studentVerifications));
  }, [studentVerifications]);

  // Modals Controller
  const [modalState, setModalState] = useState({
    details: { open: false, data: null },
    rent: { open: false, data: null },
    repairRequest: { open: false, initialCategory: null, initialTech: null },
    techProfile: { open: false, data: null },
    listEquipment: { open: false },
    becomeSeller: { open: false },
    becomeTechnician: { open: false },
    search: { open: false },
    schemaDoc: { open: false },
    forgotPassword: { open: false },
    notificationDrawer: { open: false },
    compare: { open: false },
    chat: { open: false, data: null },
    studentVerify: { open: false }
  });

  const openModal = (name, data = null) => {
    // Require Login Before Adding Equipment
    if (name === 'listEquipment' && !currentUser) {
      showToast('Please log in before listing equipment.', 'info');
      setIntendedDestination({ modal: 'listEquipment', data });
      navigateTo('login');
      return;
    }

    // Enforce Approved Seller Role Before Listing Equipment
    if (name === 'listEquipment' && currentUser) {
      const canSell = userRoles.includes('SELLER') || userRoles.includes('MASTER_ADMIN') || currentUser.isAdmin;
      if (!canSell) {
        showToast('Only approved sellers can list equipment. Apply to become a seller first.', 'info');
        setModalState(prev => ({ ...prev, becomeSeller: { open: true, data: null } }));
        return;
      }
    }

    // Require Login Before Becoming a Seller
    if (name === 'becomeSeller' && !currentUser) {
      showToast('Please log in before applying as a seller.', 'info');
      setIntendedDestination({ modal: 'becomeSeller', data });
      navigateTo('login');
      return;
    }

    // Require Login Before Becoming a Technician
    if (name === 'becomeTechnician' && !currentUser) {
      showToast('Please log in before applying as a technician.', 'info');
      setIntendedDestination({ modal: 'becomeTechnician', data });
      navigateTo('login');
      return;
    }

    setModalState(prev => ({
      ...prev,
      [name]: { open: true, data: data, ...(typeof data === 'object' ? data : {}) }
    }));
  };

  const closeModal = (name) => {
    setModalState(prev => ({
      ...prev,
      [name]: { open: false, data: null }
    }));
  };

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('rentipair_equipment', JSON.stringify(equipment));
  }, [equipment]);

  useEffect(() => {
    localStorage.setItem('rentipair_technicians', JSON.stringify(technicians));
  }, [technicians]);

  useEffect(() => {
    localStorage.setItem('rentipair_rentals', JSON.stringify(rentals));
  }, [rentals]);

  useEffect(() => {
    localStorage.setItem('rentipair_repairs', JSON.stringify(repairs));
  }, [repairs]);

  useEffect(() => {
    localStorage.setItem('rentipair_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('rentipair_seller_apps', JSON.stringify(sellerApplications));
  }, [sellerApplications]);

  useEffect(() => {
    localStorage.setItem('rentipair_tech_apps', JSON.stringify(technicianApplications));
  }, [technicianApplications]);

  useEffect(() => {
    localStorage.setItem('rentipair_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem('rentipair_platform_settings', JSON.stringify(platformSettings));
  }, [platformSettings]);

  // Load Remote Data from Supabase when available
  const refreshMarketplaceData = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      const { data: eqData } = await supabase
        .from('equipment')
        .select('*, equipment_images(id, image_url, storage_path, display_order)')
        .order('created_at', { ascending: false });
      if (eqData) {
        const ownerIds = Array.from(new Set(eqData.map(e => e.owner_id).filter(Boolean)));
        let ownerMap = {};
        if (ownerIds.length > 0) {
          const { data: ownerProfs } = await supabase
            .from('profiles')
            .select('id, full_name, avatar_url, city')
            .in('id', ownerIds);
          (ownerProfs || []).forEach(p => { ownerMap[p.id] = p; });
        }

        setEquipment(eqData.map(e => {
          const orderedImgs = Array.isArray(e.equipment_images) && e.equipment_images.length > 0
            ? [...e.equipment_images]
                .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
                .map(img => img.storage_path || img.image_url)
                .filter(Boolean)
            : (e.images || [e.image].filter(Boolean));
          const ownerProf = ownerMap[e.owner_id];

          return {
            ...e,
            title: e.name || e.title,
            ownerId: e.owner_id,
            owner: {
              id: e.owner_id,
              name: ownerProf?.full_name || 'Verified Seller',
              avatar: ownerProf?.avatar_url || '',
              city: ownerProf?.city || e.city || '',
              verified: true
            },
            dailyRate: Number(e.price_per_day || e.dailyRate || 0),
            weeklyRate: e.price_per_week ? Number(e.price_per_week) : null,
            securityDeposit: Number(e.security_deposit || e.securityDeposit || 0),
            image: orderedImgs[0] || '',
            images: orderedImgs,
            isAvailable: e.is_available ?? e.isAvailable ?? true,
            status: e.status === 'APPROVED' || e.status === 'ACTIVE'
              ? 'Approved'
              : e.status === 'PENDING'
                ? 'Pending'
                : e.status === 'REJECTED'
                  ? 'Rejected'
                  : e.status === 'INACTIVE'
                    ? 'Inactive'
                    : e.status
          };
        }));
      }

      const { data: techData } = await supabase
        .from('technicians')
        .select('*, profiles(*)')
        .order('created_at', { ascending: false });
      if (techData) {
        setTechnicians(techData.map(t => ({
          ...t,
          userId: t.user_id,
          name: t.profiles?.full_name || t.name || 'Technician',
          avatar: t.profiles?.avatar_url || t.avatar || '',
          status: t.verification_status === 'VERIFIED' ? 'Approved' : t.verification_status === 'REJECTED' ? 'Rejected' : 'Pending',
          yearsExperience: t.experience_years || t.yearsExperience || 0,
          serviceArea: t.service_area || t.serviceArea || '',
          categories: t.categories || []
        })));
      }

      const { data: rentData } = await supabase
        .from('rentals')
        .select('*, equipment(id, name, owner_id, images)')
        .order('created_at', { ascending: false });
      if (rentData) {
        setRentals(rentData.map(r => ({
          ...r,
          renterId: r.renter_id,
          equipmentId: r.equipment_id,
          ownerId: r.equipment?.owner_id || r.ownerId,
          equipmentTitle: r.equipment?.name || r.equipmentTitle || 'Equipment Rental',
          equipmentImage: r.equipment?.images?.[0] || r.equipmentImage || '',
          startDate: r.start_date,
          endDate: r.end_date,
          rentalFee: Number(r.rental_price || 0),
          securityDeposit: Number(r.deposit || 0),
          createdAt: r.created_at?.split('T')[0] || r.createdAt
        })));
      }

      const { data: repData } = await supabase
        .from('repair_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (repData) {
        setRepairs(repData.map(r => ({
          ...r,
          userId: r.customer_id,
          customerId: r.customer_id,
          technicianId: r.technician_id,
          deviceType: r.device_type,
          deviceModel: r.device_model,
          problemDescription: r.problem_description,
          preferredDate: r.preferred_date,
          createdAt: r.created_at?.split('T')[0] || r.createdAt
        })));
      }

      const { data: settingsData } = await supabase.from('platform_settings').select('*');
      if (settingsData && settingsData.length > 0) {
        const merged = {};
        settingsData.forEach(row => {
          merged[row.key] = row.value;
        });
        setPlatformSettings(prev => ({ ...prev, ...merged }));
      }
    } catch (err) {
      console.error('Error fetching data from Supabase:', err);
    }
  }, []);

  useEffect(() => {
    refreshMarketplaceData();
  }, [refreshMarketplaceData]);

  // Load User Profile, Roles & Capabilities from Supabase
  const loadUserData = useCallback(async (userSession) => {
    if (!userSession?.user) {
      setCurrentUser(null);
      setUserRoles([]);
      setUserCapabilities([]);
      setAuthLoading(false);
      return;
    }

    try {
      const authUser = userSession.user;
      let profile = null;
      let capabilities = ['RENTER'];
      let roles = ['USER'];

      if (isSupabaseConfigured) {
        const { data: profileData, error: profileErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .single();

        if (profileData) {
          profile = profileData;
        } else if (profileErr) {
          // Gracefully create missing profile row if auth user exists without a profile
          const fallbackProfile = {
            id: authUser.id,
            user_id: authUser.id,
            full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'User',
            avatar_url: authUser.user_metadata?.avatar_url || '',
            phone: authUser.user_metadata?.phone || '',
            city: authUser.user_metadata?.city || 'Chennai',
            onboarding_completed: false,
            is_admin: false,
            account_status: 'ACTIVE'
          };
          await supabase.from('profiles').upsert(fallbackProfile);
          profile = fallbackProfile;
        }

        // Fetch authoritative active roles from user_roles
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role, status')
          .eq('user_id', authUser.id);

        if (roleData && roleData.length > 0) {
          const activeRoles = roleData.filter(r => r.status === 'ACTIVE').map(r => r.role);
          if (activeRoles.length > 0) roles = activeRoles;
        }

        const { data: capData } = await supabase
          .from('user_capabilities')
          .select('capability')
          .eq('user_id', authUser.id);

        if (capData && capData.length > 0) {
          capabilities = capData.map(c => c.capability);
        }

        // Load seller & technician applications (RLS scopes to own or all if MASTER_ADMIN)
        const { data: sApps } = await supabase.from('seller_applications').select('*');
        if (sApps) setSellerApplications(sApps);

        const { data: tApps } = await supabase.from('technician_applications').select('*');
        if (tApps) setTechnicianApplications(tApps);

        const { data: srvData } = await supabase.from('technician_services').select('*');
        if (srvData) setTechnicianServices(srvData);

        const { data: notifData } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', authUser.id)
          .order('created_at', { ascending: false })
          .limit(100);
        if (notifData) setNotifications(notifData);

        await refreshMarketplaceData();

        // Single source of truth: synchronize effective roles with verified DB records
        const roleSet = new Set(roles);
        if (profile?.is_admin) roleSet.add('MASTER_ADMIN');
        if (capabilities.includes('EQUIPMENT_OWNER') || sApps?.some(a => a.user_id === authUser.id && a.application_status === 'APPROVED')) {
          roleSet.add('SELLER');
        }
        if (capabilities.includes('TECHNICIAN') || tApps?.some(a => a.user_id === authUser.id && a.application_status === 'APPROVED')) {
          roleSet.add('TECHNICIAN');
        }
        roles = Array.from(roleSet);

        const isAdminVerified = roles.includes('MASTER_ADMIN');
        if (isAdminVerified) {
          const { data: profs } = await supabase.from('profiles').select('*');
          if (profs) setAllProfiles(profs);

          const { data: logs } = await supabase.from('admin_audit_logs').select('*');
          if (logs) setAuditLogs(logs);

          const { data: disp } = await supabase.from('reports_disputes').select('*');
          if (disp) setDisputes(disp);
        }
      } else {
        profile = localStorageAuth.getProfile(authUser.id);
        const storedCaps = localStorageAuth.getCapabilities(authUser.id);
        if (storedCaps && storedCaps.length > 0) {
          capabilities = storedCaps;
        }
        const storedRoles = localStorageAuth.getTableRecords('user_roles')
          .filter(r => r.user_id === authUser.id && r.status === 'ACTIVE')
          .map(r => r.role);
        const roleSet = new Set(storedRoles.length > 0 ? storedRoles : roles);
        if (profile?.is_admin) roleSet.add('MASTER_ADMIN');
        if (capabilities.includes('EQUIPMENT_OWNER')) roleSet.add('SELLER');
        if (capabilities.includes('TECHNICIAN')) roleSet.add('TECHNICIAN');
        roles = Array.from(roleSet);
      }

      // Enforce suspended account block
      if (profile?.account_status === 'SUSPENDED') {
        await supabase.auth.signOut();
        setCurrentUser(null);
        setUserRoles([]);
        setUserCapabilities([]);
        showToast('Your account has been suspended. Contact support@rentipair.in.', 'error');
        setAuthLoading(false);
        return;
      }

      const displayName = profile?.full_name || authUser.user_metadata?.full_name || authUser.email.split('@')[0];
      const avatarUrl = profile?.avatar_url || authUser.user_metadata?.avatar_url || '';

      const joinedYear = new Date(authUser.created_at || Date.now()).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric'
      });

      const defaultRefCode = `${displayName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) || 'USER'}-RP26`;
      const userRefCode = profile?.referral_code || authUser.user_metadata?.referral_code || defaultRefCode;

      const studentRec = studentVerifications.find(s => s.userId === authUser.id && s.status === 'VERIFIED');
      const isStudentVerified = Boolean(studentRec || profile?.is_student_verified);

      const qualifiedRefs = referrals.filter(r => r.referrerId === authUser.id && (r.status === 'QUALIFIED' || r.status === 'REWARDED')).length;
      const walletCredits = qualifiedRefs * 100;

      // Authoritative admin flag strictly from database (never email string)
      const isMasterAdminUser = roles.includes('MASTER_ADMIN') || Boolean(profile?.is_admin);

      setCurrentUser({
        id: authUser.id,
        email: authUser.email,
        name: displayName,
        avatar: avatarUrl,
        phone: profile?.phone || authUser.user_metadata?.phone || '',
        city: profile?.city || authUser.user_metadata?.city || 'Chennai',
        onboardingCompleted: profile?.onboarding_completed || false,
        isAdmin: isMasterAdminUser,
        accountStatus: profile?.account_status || 'ACTIVE',
        joinedDate: joinedYear,
        referralCode: userRefCode,
        isStudentVerified,
        studentInstitution: studentRec?.institutionName || profile?.institution_name || '',
        walletBalance: walletCredits
      });

      setUserRoles(roles);
      setUserCapabilities(capabilities);
    } catch (err) {
      console.error('Error loading Supabase profile:', err);
    } finally {
      setAuthLoading(false);
    }
  }, [referrals, showToast, studentVerifications]);

  // Initialize Auth Session on Load
  useEffect(() => {
    let mounted = true;

    async function initSession() {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (mounted) {
          setSession(initialSession);
          await loadUserData(initialSession);
        }
      } catch (err) {
        console.error('Failed to get session:', err);
        if (mounted) setAuthLoading(false);
      }
    }

    initSession();

    // Listen to real-time auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      if (!mounted) return;
      setSession(currentSession);
      if (currentSession) {
        await loadUserData(currentSession);
      } else {
        setCurrentUser(null);
        setUserCapabilities([]);
        setAuthLoading(false);
      }
    });

    return () => {
      mounted = false;
      authListener?.subscription?.unsubscribe?.();
    };
  }, [loadUserData]);

  // Supabase Realtime Subscriptions for Cross-Device Notifications & Live Updates
  useEffect(() => {
    if (!isSupabaseConfigured || !currentUser?.id) return;

    const uid = currentUser.id;
    const isAdminUser = Boolean(currentUser.isAdmin || userRoles.includes('MASTER_ADMIN'));

    const channel = supabase
      .channel(`rentipair-rt-${uid}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` },
        (payload) => {
          const incoming = payload.new;
          if (!incoming) return;
          setNotifications(prev => {
            if (prev.some(n => n.id === incoming.id)) return prev;
            return [incoming, ...prev];
          });
          showToast(incoming.title || 'New notification', 'info');
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` },
        (payload) => {
          const updated = payload.new;
          if (!updated) return;
          setNotifications(prev => prev.map(n => n.id === updated.id ? updated : n));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'equipment' },
        () => { refreshMarketplaceData(); }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rentals' },
        () => { refreshMarketplaceData(); }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'repair_requests' },
        () => { refreshMarketplaceData(); }
      );

    if (isAdminUser) {
      channel
        .on('postgres_changes', { event: '*', schema: 'public', table: 'seller_applications' }, async () => {
          const { data } = await supabase.from('seller_applications').select('*').order('created_at', { ascending: false });
          if (data) setSellerApplications(data);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'technician_applications' }, async () => {
          const { data } = await supabase.from('technician_applications').select('*').order('created_at', { ascending: false });
          if (data) setTechnicianApplications(data);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'reports_disputes' }, async () => {
          const { data } = await supabase.from('reports_disputes').select('*').order('created_at', { ascending: false });
          if (data) setDisputes(data);
        });
    }

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser?.id, currentUser?.isAdmin, userRoles, refreshMarketplaceData, showToast]);

  // Auth Operations (Real Supabase Auth Only)
  const login = async (email, password) => {
    if (!isSupabaseConfigured) {
      const configErr = new Error('Supabase is not configured. Please check .env and restart the dev server.');
      showToast(configErr.message, 'error');
      return { success: false, error: configErr };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (error) {
        let friendlyMessage = error.message || 'Failed to sign in.';
        if (/invalid login credentials/i.test(friendlyMessage)) {
          friendlyMessage = 'Invalid email or password. If you do not have an account yet, please sign up.';
        } else if (/email not confirmed/i.test(friendlyMessage)) {
          friendlyMessage = 'Please verify your email address before logging in.';
        }
        const mappedError = new Error(friendlyMessage);
        showToast(friendlyMessage, 'error');
        return { success: false, error: mappedError };
      }

      setSession(data.session);
      await loadUserData(data.session);

      // Check onboarding & authoritative admin state from Supabase
      const { data: prof } = await supabase
        .from('profiles')
        .select('onboarding_completed, is_admin')
        .eq('id', data.user.id)
        .single();
      const isOnboardingDone = Boolean(prof?.onboarding_completed);

      const { data: roleRows } = await supabase
        .from('user_roles')
        .select('role, status')
        .eq('user_id', data.user.id);
      const isAdminAccount =
        Boolean(prof?.is_admin) ||
        Boolean(roleRows?.some(r => r.role === 'MASTER_ADMIN' && r.status === 'ACTIVE'));

      showToast(`Welcome back, ${data.user.user_metadata?.full_name || data.user.email}!`, 'success');

      if (isAdminAccount) {
        navigateTo('admin');
      } else if (intendedDestination) {
        const dest = intendedDestination;
        setIntendedDestination(null);
        if (dest.modal) {
          openModal(dest.modal, dest.data);
        } else if (dest.page) {
          navigateTo(dest.page, dest.params);
        }
      } else if (!isOnboardingDone) {
        navigateTo('onboarding');
      } else {
        navigateTo('dashboard');
      }

      return { success: true };
    } catch (err) {
      const msg = err?.message || 'Failed to sign in. Please verify your credentials.';
      showToast(msg, 'error');
      return { success: false, error: err };
    }
  };

  const signup = async ({ fullName, email, password, phone, city, avatarUrl = '' }) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: fullName,
            phone: phone || '',
            city: city || 'Chennai',
            avatar_url: avatarUrl || ''
          }
        }
      });

      if (error) {
        throw error;
      }

      if (data.user) {
        const profilePayload = {
          id: data.user.id,
          user_id: data.user.id,
          full_name: fullName,
          avatar_url: avatarUrl || '',
          phone: phone || '',
          city: city || 'Chennai',
          onboarding_completed: false,
          is_admin: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        if (isSupabaseConfigured) {
          await supabase.from('profiles').upsert(profilePayload);
          await supabase.from('user_roles').insert({ user_id: data.user.id, role: 'USER', status: 'ACTIVE' });
          await supabase.from('user_capabilities').insert({ user_id: data.user.id, capability: 'RENTER' });
        } else {
          localStorageAuth.saveProfile(data.user.id, profilePayload);
          const existingRoles = localStorageAuth.getTableRecords('user_roles');
          localStorageAuth.saveTableRecords('user_roles', [
            ...existingRoles.filter(r => r.user_id !== data.user.id),
            { id: `role-${Date.now()}`, user_id: data.user.id, role: 'USER', status: 'ACTIVE', created_at: new Date().toISOString() }
          ]);
          localStorageAuth.saveCapabilities(data.user.id, ['RENTER']);
        }

        // Handle Email Verification if enabled on Supabase
        if (!data.session) {
          showToast('Account created! Please check your email to verify your registration before logging in.', 'info');
          return { success: true, needsVerification: true };
        }

        setSession(data.session);
        await loadUserData(data.session);
        showToast('Account created successfully! Welcome to RentiPair.', 'success');

        if (intendedDestination) {
          const dest = intendedDestination;
          setIntendedDestination(null);
          if (dest.modal) {
            openModal(dest.modal, dest.data);
          } else if (dest.page) {
            navigateTo(dest.page, dest.params);
          }
        } else {
          navigateTo('onboarding');
        }
      }

      return { success: true };
    } catch (err) {
      const rawMsg = err?.message || 'Failed to create account.';
      const friendlyMsg = /rate limit/i.test(rawMsg)
        ? 'Email sending limit reached on the authentication server. Please wait a few minutes before requesting another confirmation email, or log in if you already registered.'
        : rawMsg;
      showToast(friendlyMsg, 'error');
      return { success: false, error: new Error(friendlyMsg) };
    }
  };

  const logout = async () => {
    const wasMasterAdmin = userRoles.includes('MASTER_ADMIN') || Boolean(currentUser?.isAdmin);
    try {
      await supabase.auth.signOut();
      setSession(null);
      setCurrentUser(null);
      setUserRoles([]);
      setUserCapabilities([]);
      setIntendedDestination(null);
      showToast('You have been logged out successfully.', 'info');
      navigateTo(wasMasterAdmin ? 'login' : 'home');
    } catch (err) {
      showToast('Error during logout', 'error');
    }
  };

  const resetPassword = async (email) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/login`
      });
      if (error) throw error;
      showToast(`Password reset link sent to ${email}`, 'success');
      return { success: true };
    } catch (err) {
      const rawMsg = err?.message || 'Could not send reset link.';
      const friendlyMsg = /rate limit/i.test(rawMsg)
        ? 'Email rate limit exceeded. Please wait a few minutes before requesting another password reset link.'
        : rawMsg;
      showToast(friendlyMsg, 'error');
      return { success: false, error: new Error(friendlyMsg) };
    }
  };

  const loginWithGoogle = async () => {
    if (!isSupabaseConfigured) {
      showToast('Connect your Supabase URL and Anon Key in .env to enable Google OAuth.', 'info');
      return { success: false };
    }
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) throw error;
      return { success: true };
    } catch (err) {
      showToast(err.message || 'Google login failed.', 'error');
      return { success: false, error: err };
    }
  };

  const updateProfilePhoto = async (newAvatarUrl) => {
    if (!currentUser) return;
    try {
      setCurrentUser(prev => ({ ...prev, avatar: newAvatarUrl }));
      if (isSupabaseConfigured) {
        await supabase.from('profiles').update({ avatar_url: newAvatarUrl }).eq('id', currentUser.id);
      } else {
        localStorageAuth.saveProfile(currentUser.id, { avatar_url: newAvatarUrl });
      }
      showToast('Profile photo updated successfully!', 'success');
    } catch (err) {
      showToast('Failed to update profile photo.', 'error');
    }
  };

  // Complete User Onboarding Flow (never auto-grants SELLER, TECHNICIAN, or ADMIN privileges)
  const completeOnboarding = async (selectedCapabilities) => {
    if (!currentUser) return;

    try {
      const requestedCaps = selectedCapabilities && selectedCapabilities.length > 0
        ? selectedCapabilities
        : ['RENTER'];

      // Only standard user capabilities can be activated immediately;
      // EQUIPMENT_OWNER & TECHNICIAN require admin approval via their application workflows.
      const immediateCaps = requestedCaps.filter(c => c === 'RENTER' || c === 'REPAIR_CUSTOMER');
      if (immediateCaps.length === 0) immediateCaps.push('RENTER');

      if (isSupabaseConfigured) {
        await supabase
          .from('profiles')
          .update({ onboarding_completed: true, updated_at: new Date().toISOString() })
          .eq('id', currentUser.id);

        const rows = immediateCaps.map(cap => ({
          user_id: currentUser.id,
          capability: cap
        }));
        await supabase.from('user_capabilities').upsert(rows, { onConflict: 'user_id,capability' });
      } else {
        localStorageAuth.saveProfile(currentUser.id, { onboarding_completed: true });
        localStorageAuth.saveCapabilities(currentUser.id, immediateCaps);
      }

      setUserCapabilities(prev => Array.from(new Set([...prev, ...immediateCaps])));
      setCurrentUser(prev => prev ? { ...prev, onboardingCompleted: true } : prev);

      showToast('Preferences saved! Welcome to your dashboard.', 'success');
      navigateTo('dashboard');
    } catch (err) {
      console.error('Error saving onboarding preferences:', err);
      navigateTo('dashboard');
    }
  };

  // Notifications (Persistent in Supabase + Real-Time)
  const addNotification = (notif) => {
    const newNotif = {
      id: `notif-${Date.now()}`,
      created_at: new Date().toISOString(),
      time: 'Just now',
      read: false,
      ...notif
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const markNotificationAsRead = async (id) => {
    const nowIso = new Date().toISOString();
    setNotifications(prev =>
      prev.map(n => n.id === id ? { ...n, read: true, read_at: nowIso } : n)
    );
    if (isSupabaseConfigured && currentUser?.id && typeof id === 'string' && !id.startsWith('notif-')) {
      await supabase
        .from('notifications')
        .update({ read: true, read_at: nowIso })
        .eq('id', id)
        .eq('user_id', currentUser.id);
    }
  };

  const markAllNotificationsRead = async () => {
    const nowIso = new Date().toISOString();
    setNotifications(prev => prev.map(n => ({ ...n, read: true, read_at: nowIso })));
    if (isSupabaseConfigured && currentUser?.id) {
      await supabase
        .from('notifications')
        .update({ read: true, read_at: nowIso })
        .eq('user_id', currentUser.id)
        .eq('read', false);
    }
    showToast('All notifications marked as read', 'info');
  };

  const broadcastAnnouncement = async (title, message) => {
    if (!currentUser?.isAdmin && !userRoles.includes('MASTER_ADMIN')) {
      showToast('Unauthorized: Master Admin privileges required.', 'error');
      return false;
    }
    if (isSupabaseConfigured) {
      const { error } = await supabase.rpc('admin_broadcast_announcement', {
        p_title: title,
        p_message: message
      });
      if (error) {
        showToast(error.message || 'Failed to broadcast announcement.', 'error');
        return false;
      }
      return true;
    }
    addNotification({ title, message, type: 'announcement' });
    return true;
  };

  // Guard Helper
  const requireAuth = (callback) => {
    if (!currentUser) {
      showToast('Please log in to continue.', 'info');
      navigateTo('login');
      return false;
    }
    if (callback) callback();
    return true;
  };

  // Equipment Listing (Enforces Approved SELLER Role + Mandatory Real Image Validation + Admin Moderation)
  const listEquipment = async (itemData, onUploadProgress = null) => {
    if (!currentUser) {
      showToast('Please log in to list equipment.', 'info');
      setIntendedDestination({ modal: 'listEquipment' });
      navigateTo('login');
      return null;
    }

    const canSell = userRoles.includes('SELLER') || userRoles.includes('MASTER_ADMIN') || currentUser.isAdmin;
    if (!canSell) {
      showToast('Only approved sellers can list equipment. Please submit a Seller Application first.', 'error');
      openModal('becomeSeller');
      return null;
    }

    let uploadedImages = [];

    // Upload actual File objects sequentially with orphaned-file cleanup on failure
    if (Array.isArray(itemData.fileObjects) && itemData.fileObjects.length > 0) {
      try {
        const total = itemData.fileObjects.length;
        for (let i = 0; i < total; i += 1) {
          const path = await uploadEquipmentImage(itemData.fileObjects[i], currentUser.id);
          uploadedImages.push(path);
          if (typeof onUploadProgress === 'function') {
            onUploadProgress(Math.round(((i + 1) / total) * 100));
          }
        }
      } catch (uploadErr) {
        if (isSupabaseConfigured && uploadedImages.length > 0) {
          await supabase.storage.from('equipment-images').remove(uploadedImages);
        }
        const msg = uploadErr.message || 'Image upload failed. Please try again.';
        showToast(msg, 'error');
        return { success: false, error: msg };
      }
    } else if (Array.isArray(itemData.images) && itemData.images.length > 0) {
      uploadedImages = itemData.images;
    } else if (itemData.image) {
      uploadedImages = [itemData.image];
    }

    if (uploadedImages.length === 0) {
      const msg = 'Please upload at least one photo of your equipment.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    // Sellers never publish directly; listings enter PENDING moderation
    const isAdminCreator = Boolean(currentUser.isAdmin || userRoles.includes('MASTER_ADMIN'));
    const initialEqStatus = isAdminCreator ? 'Approved' : 'Pending';
    const initialDbStatus = isAdminCreator ? 'APPROVED' : 'PENDING';
    const submittedAt = new Date().toISOString();

    const newItem = {
      id: `eq-${Date.now()}`,
      title: itemData.title,
      name: itemData.title,
      category: itemData.category,
      brand: itemData.brand || '',
      model: itemData.model || '',
      description: itemData.description || '',
      condition: itemData.condition || 'Good',
      purchase_year: itemData.purchaseYear ? Number(itemData.purchaseYear) : null,
      serial_number: itemData.serialNumber || null,
      dailyRate: Number(itemData.dailyRate),
      price_per_day: Number(itemData.dailyRate),
      weeklyRate: itemData.weeklyRate ? Number(itemData.weeklyRate) : null,
      price_per_week: itemData.weeklyRate ? Number(itemData.weeklyRate) : null,
      securityDeposit: Number(itemData.securityDeposit || 0),
      security_deposit: Number(itemData.securityDeposit || 0),
      min_rental_days: Number(itemData.minRentalDays || 1),
      max_rental_days: Number(itemData.maxRentalDays || 30),
      location: itemData.location || itemData.pickupLocation || '',
      city: itemData.city || 'Chennai',
      deliveryAvailable: itemData.deliveryAvailable ?? true,
      pickupAvailable: itemData.pickupAvailable ?? true,
      specs: itemData.specs || {},
      rentalRules: itemData.rentalRules || [],
      rent_to_buy_enabled: Boolean(itemData.rentToBuyEnabled || itemData.rent_to_buy_enabled),
      purchase_price: itemData.purchasePrice || itemData.purchase_price || null,
      rent_to_buy_terms: itemData.rentToBuyTerms || itemData.rent_to_buy_terms || null,
      student_discount_enabled: Boolean(itemData.studentDiscountEnabled || itemData.student_discount_enabled),
      student_discount_percent: itemData.studentDiscountPercent || itemData.student_discount_percent || 10,
      status: initialEqStatus,
      submitted_at: submittedAt,
      rating: 0,
      reviewsCount: 0,
      isAvailable: isAdminCreator,
      image: uploadedImages[0],
      image_url: uploadedImages[0],
      images: uploadedImages,
      ownerId: currentUser.id,
      owner: {
        id: currentUser.id,
        name: currentUser.name,
        avatar: currentUser.avatar || '',
        verified: true,
        memberSince: 'Today',
        responseTime: '< 15 mins',
        completedRentals: 0,
        rating: 0
      }
    };

    if (isSupabaseConfigured) {
      try {
        const { data: dbItem, error: insertError } = await supabase.from('equipment').insert([{
          owner_id: currentUser.id,
          name: newItem.title,
          category: newItem.category,
          brand: newItem.brand,
          model: newItem.model,
          description: newItem.description,
          condition: newItem.condition,
          purchase_year: newItem.purchase_year,
          serial_number: newItem.serial_number,
          price_per_day: newItem.dailyRate,
          price_per_week: newItem.price_per_week,
          security_deposit: newItem.securityDeposit,
          min_rental_days: newItem.min_rental_days,
          max_rental_days: newItem.max_rental_days,
          delivery_available: newItem.deliveryAvailable,
          pickup_available: newItem.pickupAvailable,
          location: newItem.location,
          city: newItem.city,
          images: newItem.images,
          status: initialDbStatus,
          submitted_at: submittedAt,
          is_available: isAdminCreator,
          rent_to_buy_enabled: newItem.rent_to_buy_enabled,
          purchase_price: newItem.purchase_price,
          rent_to_buy_terms: newItem.rent_to_buy_terms,
          student_discount_enabled: newItem.student_discount_enabled,
          student_discount_percent: newItem.student_discount_percent
        }]).select().single();

        if (insertError) {
          throw insertError;
        }

        if (dbItem?.id) {
          newItem.id = dbItem.id;
          const imgRows = uploadedImages.map((path, idx) => ({
            equipment_id: dbItem.id,
            image_url: path,
            storage_path: path,
            display_order: idx,
            is_primary: idx === 0
          }));
          await supabase.from('equipment_images').insert(imgRows);
        }
      } catch (err) {
        console.error('Supabase equipment insert error:', err);
        if (Array.isArray(itemData.fileObjects) && itemData.fileObjects.length > 0 && uploadedImages.length > 0) {
          await supabase.storage.from('equipment-images').remove(uploadedImages);
        }
        const msg = err.message || 'Failed to save listing to database.';
        showToast(msg, 'error');
        return { success: false, error: msg };
      }
    }

    setEquipment(prev => [newItem, ...prev]);

    showToast(
      isAdminCreator
        ? 'Equipment listed successfully!'
        : 'Equipment submitted! Awaiting administrator review.',
      'success'
    );
    return { success: true, data: newItem };
  };

  const deleteEquipment = async (id) => {
    setEquipment(prev => prev.filter(e => e.id !== id));
    if (isSupabaseConfigured) {
      await supabase.from('equipment').delete().eq('id', id);
    }
    showToast('Equipment listing removed.', 'info');
  };

  const updateEquipmentStatus = async (id, newStatus, rejectionReason = null, checklist = {}) => {
    if (!currentUser?.isAdmin && !userRoles.includes('MASTER_ADMIN')) {
      showToast('Unauthorized: Master Admin privileges required.', 'error');
      return false;
    }

    const norm = newStatus.toUpperCase();
    if (norm === 'REJECTED' && (!rejectionReason || !rejectionReason.trim())) {
      showToast('Please provide a rejection reason.', 'error');
      return false;
    }

    if (isSupabaseConfigured) {
      const { error } = await supabase.rpc('admin_review_equipment', {
        p_equipment_id: id,
        p_new_status: norm,
        p_rejection_reason: rejectionReason ? rejectionReason.trim() : null,
        p_checklist: checklist || {}
      });
      if (error) {
        showToast(error.message || 'Failed to review equipment listing.', 'error');
        return false;
      }
      await refreshMarketplaceData();
    } else {
      setEquipment(prev =>
        prev.map(e => e.id === id ? {
          ...e,
          status: norm === 'APPROVED' || norm === 'ACTIVE' ? 'Approved' : norm === 'REJECTED' ? 'Rejected' : newStatus,
          rejection_reason: norm === 'REJECTED' ? rejectionReason : null
        } : e)
      );
    }

    showToast(
      norm === 'APPROVED' || norm === 'ACTIVE'
        ? 'Equipment listing approved and published!'
        : `Equipment listing marked as ${norm}.`,
      'success'
    );
    return true;
  };

  // Technician Onboarding & Moderation
  const onboardTechnician = async (techData) => {
    if (!currentUser) {
      showToast('Please log in before applying as a technician.', 'info');
      setIntendedDestination({ modal: 'becomeTechnician' });
      navigateTo('login');
      return null;
    }

    let avatarUrl = techData.avatar || currentUser.avatar || '';
    if (techData.avatarFile) {
      try {
        avatarUrl = await uploadProfileAvatar(techData.avatarFile, currentUser.id);
      } catch (err) {
        console.warn('Avatar upload fallback:', err);
      }
    }

    let portfolioUrls = techData.portfolio || [];
    if (Array.isArray(techData.portfolioFiles) && techData.portfolioFiles.length > 0) {
      try {
        const uploadPromises = techData.portfolioFiles.map(file =>
          uploadTechnicianPortfolio(file, currentUser.id)
        );
        portfolioUrls = await Promise.all(uploadPromises);
      } catch (err) {
        console.warn('Portfolio upload fallback:', err);
      }
    }

    let verificationDocPath = '';
    if (techData.verificationDocFile) {
      try {
        verificationDocPath = await uploadTechnicianVerificationDoc(techData.verificationDocFile, currentUser.id);
      } catch (err) {
        console.warn('Verification doc upload fallback:', err);
      }
    }

    // Set initial status to Pending / PENDING for admin review
    const newTech = {
      id: `tech-${Date.now()}`,
      userId: currentUser.id,
      name: techData.name || currentUser.name,
      avatar: avatarUrl,
      title: techData.title || techData.specialization || 'Electronics Repair Specialist',
      specialization: techData.specialization || techData.title || 'Electronics Repair Specialist',
      rating: 5.0,
      reviewsCount: 0,
      jobsCompleted: 0,
      status: 'Pending', // PENDING for admin verification
      verification_status: 'PENDING',
      yearsExperience: Number(techData.yearsExperience || 0),
      baseRate: Number(techData.baseRate || 399),
      serviceArea: techData.serviceArea || techData.city || 'Chennai',
      city: techData.city || 'Chennai',
      categories: Array.isArray(techData.categories) && techData.categories.length > 0 ? techData.categories : ['Electronics Repair'],
      verifiedBadges: {
        identityVerified: false,
        skillVerified: false,
        experienceVerified: false
      },
      verificationDocMasked: techData.idNumberMasked ? `${techData.idType || 'Govt ID'}: ${techData.idNumberMasked}` : (techData.verificationDocMasked || 'Govt ID Provided - Pending Review'),
      verificationDocPath: verificationDocPath,
      reviews: [],
      portfolio: portfolioUrls,
      bio: techData.bio || `${techData.specialization || 'Technician'}. ${techData.yearsExperience || 0} years experience.`,
      ...techData
    };

    if (isSupabaseConfigured) {
      try {
        const { data: techRow, error: techError } = await supabase.from('technicians').upsert([{
          user_id: currentUser.id,
          bio: newTech.bio || '',
          experience_years: Number(newTech.yearsExperience || 0),
          service_area: newTech.serviceArea || '',
          city: newTech.city || 'Chennai',
          verification_status: 'PENDING',
          rating: 5.0,
          completed_jobs: 0
        }], { onConflict: 'user_id' }).select().single();

        if (techError) {
          throw techError;
        }

        if (techRow?.id) {
          newTech.id = techRow.id;
          // Insert verification document record
          await supabase.from('technician_verifications').insert([{
            technician_id: techRow.id,
            verification_type: techData.idType || 'GOVT_ID',
            status: 'PENDING',
            document_path: verificationDocPath || 'secure_id',
            document_masked_preview: newTech.verificationDocMasked
          }]);

          // Insert services
          if (Array.isArray(newTech.categories)) {
            const srvRows = newTech.categories.map(c => ({
              technician_id: techRow.id,
              service_name: c,
              category: c,
              price: newTech.baseRate || 399
            }));
            await supabase.from('technician_services').insert(srvRows);
          }
        }
      } catch (err) {
        console.error('Supabase technician insert error:', err);
        showToast(err.message || 'Failed to submit technician application', 'error');
        return null;
      }
    } else {
      supabase.from('technicians').insert([newTech]);
    }

    // Update or add technician in state (avoid duplicates) — does NOT grant TECHNICIAN role until approved
    setTechnicians(prev => {
      const filtered = prev.filter(t => t.userId !== currentUser.id && t.id !== newTech.id);
      return [newTech, ...filtered];
    });

    // Save formal technician_applications record with PENDING status
    const techAppRecord = {
      id: `tapp-${Date.now()}`,
      user_id: currentUser.id,
      full_name: newTech.name,
      phone: techData.phone || currentUser.phone || '',
      email: techData.email || currentUser.email || '',
      city: newTech.city,
      address: techData.address || '',
      professional_title: newTech.title,
      skills: newTech.categories,
      specializations: newTech.categories,
      years_experience: newTech.yearsExperience,
      service_description: newTech.bio,
      service_locations: [newTech.serviceArea || newTech.city],
      service_pricing: newTech.baseRate,
      profile_photo_url: avatarUrl,
      certifications: techData.certificationsList ? techData.certificationsList.split(',').map(s => s.trim()).filter(Boolean) : [],
      portfolio_images: portfolioUrls,
      work_evidence: techData.portfolioSample || '',
      verification_document_path: verificationDocPath,
      policies_accepted: true,
      application_status: 'PENDING',
      created_at: new Date().toISOString()
    };

    if (isSupabaseConfigured) {
      const { data: insertedApp } = await supabase
        .from('technician_applications')
        .insert([techAppRecord])
        .select()
        .single();
      if (insertedApp?.id) techAppRecord.id = insertedApp.id;
    }
    setTechnicianApplications(prev => [techAppRecord, ...prev.filter(a => a.user_id !== currentUser.id)]);

    addNotification({
      title: 'Technician Application Submitted',
      message: 'Your application has been received and is pending Master Admin verification.',
      type: 'verification'
    });

    showToast('Application submitted! Technician access unlocks after Master Admin approval.', 'success');
    return newTech;
  };

  // =========================================================================
  // RBAC SELLER APPLICATION & ADMIN WORKFLOWS
  // =========================================================================
  const recordAuditLog = async (action, targetUserId = null, targetRecordId = null, targetTable = null, metadata = {}) => {
    if (!currentUser?.isAdmin && !userRoles.includes('MASTER_ADMIN')) return;
    const logEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      admin_id: currentUser?.id,
      action,
      target_user_id: targetUserId,
      target_record_id: targetRecordId ? String(targetRecordId) : null,
      target_table: targetTable,
      metadata,
      created_at: new Date().toISOString()
    };
    setAuditLogs(prev => [logEntry, ...prev]);
    if (isSupabaseConfigured) {
      await supabase.from('admin_audit_logs').insert([{
        admin_id: currentUser.id,
        action,
        target_user_id: targetUserId,
        target_record_id: logEntry.target_record_id,
        target_table: targetTable,
        metadata
      }]);
    }
  };

  const submitSellerApplication = async (appData) => {
    if (!currentUser) {
      showToast('Please log in before applying as a seller.', 'info');
      navigateTo('login');
      return { success: false, error: 'Please log in before applying as a seller.' };
    }

    if (!isSupabaseConfigured) {
      const msg = 'Supabase is not configured. Cannot submit seller application.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    const { data: authData, error: authErr } = await supabase.auth.getUser();
    const authUid = authData?.user?.id || currentUser.id;
    if (authErr || !authUid) {
      const msg = 'Your session has expired. Please log in again.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    let docPath = appData.existingDocPath || '';
    if (appData.ownershipDocFile) {
      try {
        if (typeof appData.onProgress === 'function') appData.onProgress(35);
        docPath = await uploadSellerVerificationDoc(appData.ownershipDocFile, authUid);
        if (typeof appData.onProgress === 'function') appData.onProgress(70);
      } catch (err) {
        const msg = err.message || 'Document upload failed.';
        showToast(msg, 'error');
        return { success: false, error: msg };
      }
    }

    const payload = {
      user_id: authUid,
      full_name: appData.fullName.trim(),
      phone: appData.phone.trim(),
      email: appData.email.trim(),
      address: appData.address.trim(),
      city: appData.city.trim(),
      state: appData.state.trim(),
      pin_code: appData.pinCode.trim(),
      seller_type: appData.sellerType || 'Individual',
      equipment_categories: appData.equipmentCategories || [],
      equipment_count: Number(appData.equipmentCount || 1),
      description: appData.description.trim(),
      previous_experience: (appData.previousExperience || '').trim(),
      ownership_confirmed: Boolean(appData.ownershipConfirmed),
      ownership_document_path: docPath,
      policies_accepted: Boolean(appData.policiesAccepted),
      payout_method: appData.payoutMethod || '',
      payout_account_label: (appData.payoutAccountLabel || '').trim(),
      agreement_accepted: Boolean(appData.agreementAccepted),
      application_status: 'PENDING',
      submitted_at: new Date().toISOString()
    };

    const existingEditable = sellerApplications.find(
      a => a.user_id === authUid && ['MORE_INFO_REQUIRED', 'NEEDS_INFORMATION'].includes(a.application_status)
    );

    const query = existingEditable?.id
      ? supabase.from('seller_applications').update(payload).eq('id', existingEditable.id).select().single()
      : supabase.from('seller_applications').insert([payload]).select().single();

    const { data: savedApp, error } = await query;

    if (error) {
      const msg = error.message || 'Failed to submit seller application.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    if (typeof appData.onProgress === 'function') appData.onProgress(100);
    setSellerApplications(prev => [savedApp, ...prev.filter(a => a.id !== savedApp.id)]);
    showToast('Seller application submitted successfully! Status: PENDING review.', 'success');
    return { success: true, data: savedApp };
  };

  const reviewSellerApplication = async (appId, newStatus, notes = '') => {
    if (!currentUser?.isAdmin && !userRoles.includes('MASTER_ADMIN')) {
      showToast('Unauthorized: Master Admin privileges required.', 'error');
      return false;
    }
    const targetApp = sellerApplications.find(a => a.id === appId);
    if (!targetApp) return false;

    if (isSupabaseConfigured) {
      const { error } = await supabase.rpc('admin_review_seller_application', {
        app_id: appId,
        new_status: newStatus,
        notes: notes || null
      });
      if (error) {
        showToast(error.message || 'Failed to update seller application.', 'error');
        return false;
      }

      const [{ data: freshApps }, { data: freshLogs }] = await Promise.all([
        supabase.from('seller_applications').select('*').order('created_at', { ascending: false }),
        supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false })
      ]);
      if (freshApps) setSellerApplications(freshApps);
      if (freshLogs) setAuditLogs(freshLogs);
    } else {
      setSellerApplications(prev =>
        prev.map(a => a.id === appId ? { ...a, application_status: newStatus, admin_notes: notes, reviewed_at: new Date().toISOString() } : a)
      );
    }

    if (targetApp.user_id === currentUser.id && newStatus === 'APPROVED') {
      setUserRoles(prev => prev.includes('SELLER') ? prev : [...prev, 'SELLER']);
      setUserCapabilities(prev => prev.includes('EQUIPMENT_OWNER') ? prev : [...prev, 'EQUIPMENT_OWNER']);
    }

    showToast(`Seller application marked as ${newStatus}.`, 'success');
    return true;
  };

  const reviewTechnicianApplication = async (appId, newStatus, notes = '') => {
    if (!currentUser?.isAdmin && !userRoles.includes('MASTER_ADMIN')) {
      showToast('Unauthorized: Master Admin privileges required.', 'error');
      return false;
    }
    const targetApp = technicianApplications.find(a => a.id === appId);
    if (!targetApp) return false;

    if (isSupabaseConfigured) {
      const { error } = await supabase.rpc('admin_review_technician_application', {
        app_id: appId,
        new_status: newStatus,
        notes: notes || null
      });
      if (error) {
        showToast(error.message || 'Failed to update technician application.', 'error');
        return false;
      }

      const [{ data: freshTechApps }, { data: freshLogs }] = await Promise.all([
        supabase.from('technician_applications').select('*').order('created_at', { ascending: false }),
        supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false })
      ]);
      if (freshTechApps) setTechnicianApplications(freshTechApps);
      if (freshLogs) setAuditLogs(freshLogs);
    } else {
      setTechnicianApplications(prev =>
        prev.map(a => a.id === appId ? { ...a, application_status: newStatus, admin_notes: notes, reviewed_at: new Date().toISOString() } : a)
      );
    }

    setTechnicians(prev =>
      prev.map(t => t.userId === targetApp.user_id
        ? { ...t, status: newStatus === 'APPROVED' ? 'Approved' : newStatus === 'REJECTED' ? 'Rejected' : 'Pending', verification_status: newStatus === 'APPROVED' ? 'VERIFIED' : newStatus }
        : t)
    );

    showToast(`Technician application marked as ${newStatus}.`, 'success');
    return true;
  };

  const suspendOrReactivateUser = async (userId, newStatus, reason = '') => {
    if (!currentUser?.isAdmin && !userRoles.includes('MASTER_ADMIN')) {
      showToast('Unauthorized: Master Admin privileges required.', 'error');
      return;
    }
    if (userId === currentUser.id) {
      showToast('You cannot suspend your own Master Admin account.', 'error');
      return;
    }
    if (isSupabaseConfigured) {
      await supabase.from('profiles').update({
        account_status: newStatus,
        suspended_reason: newStatus === 'SUSPENDED' ? reason : null,
        suspended_at: newStatus === 'SUSPENDED' ? new Date().toISOString() : null
      }).eq('id', userId);
    }
    setAllProfiles(prev => prev.map(p => p.id === userId ? { ...p, account_status: newStatus } : p));
    await recordAuditLog(`USER_${newStatus}`, userId, userId, 'profiles', { reason });
    showToast(`User account ${newStatus === 'SUSPENDED' ? 'suspended' : 'reactivated'}.`, 'info');
  };

  const updatePlatformSetting = async (key, value) => {
    if (!currentUser?.isAdmin && !userRoles.includes('MASTER_ADMIN')) {
      showToast('Unauthorized: Master Admin privileges required.', 'error');
      return;
    }
    setPlatformSettings(prev => ({ ...prev, [key]: value }));
    if (isSupabaseConfigured) {
      await supabase.from('platform_settings').upsert({
        key,
        value,
        updated_by: currentUser.id,
        updated_at: new Date().toISOString()
      });
    }
    await recordAuditLog('PLATFORM_SETTING_UPDATED', null, key, 'platform_settings', { key, value });
    showToast('Platform setting updated.', 'success');
  };

  const resolveDisputeReport = async (reportId, status, notes = '') => {
    if (!currentUser?.isAdmin && !userRoles.includes('MASTER_ADMIN')) {
      showToast('Unauthorized: Master Admin privileges required.', 'error');
      return;
    }
    setDisputes(prev => prev.map(d => d.id === reportId ? { ...d, status, resolution_notes: notes } : d));
    if (isSupabaseConfigured) {
      await supabase.from('reports_disputes').update({
        status,
        resolution_notes: notes,
        resolved_by: currentUser.id,
        updated_at: new Date().toISOString()
      }).eq('id', reportId);
    }
    await recordAuditLog(`DISPUTE_${status}`, null, reportId, 'reports_disputes', { notes });
    showToast(`Dispute ${status.toLowerCase()}.`, 'success');
  };

  const updateEquipmentItem = async (id, updates, onUploadProgress = null) => {
    const target = equipment.find(e => e.id === id);
    if (!target) return null;
    const isOwnerOrAdmin = target.owner?.id === currentUser?.id || target.ownerId === currentUser?.id || currentUser?.isAdmin;
    if (!isOwnerOrAdmin) {
      showToast('Unauthorized: You can only edit your own listings.', 'error');
      return null;
    }

    let nextImages = Array.isArray(updates.existingImagePaths) ? [...updates.existingImagePaths] : (target.images || []);
    if (Array.isArray(updates.fileObjects) && updates.fileObjects.length > 0) {
      try {
        const total = updates.fileObjects.length;
        for (let i = 0; i < total; i += 1) {
          const path = await uploadEquipmentImage(updates.fileObjects[i], currentUser.id);
          nextImages.push(path);
          if (typeof onUploadProgress === 'function') {
            onUploadProgress(Math.round(((i + 1) / total) * 100));
          }
        }
      } catch (err) {
        showToast(err.message || 'Image upload failed.', 'error');
        return null;
      }
    }

    const isMaterialEdit = Boolean(
      updates.resubmit ||
      (updates.title && updates.title !== target.title) ||
      (updates.description !== undefined && updates.description !== target.description) ||
      (updates.category && updates.category !== target.category) ||
      (updates.condition && updates.condition !== target.condition) ||
      (updates.dailyRate !== undefined && Number(updates.dailyRate) !== Number(target.dailyRate)) ||
      (updates.fileObjects && updates.fileObjects.length > 0)
    );

    const dbPayload = {
      name: updates.title ?? target.title,
      category: updates.category ?? target.category,
      brand: updates.brand ?? target.brand ?? '',
      model: updates.model ?? target.model ?? '',
      description: updates.description ?? target.description ?? '',
      condition: updates.condition ?? target.condition ?? 'Good',
      purchase_year: updates.purchaseYear !== undefined ? (updates.purchaseYear ? Number(updates.purchaseYear) : null) : target.purchase_year,
      serial_number: updates.serialNumber !== undefined ? (updates.serialNumber || null) : target.serial_number,
      price_per_day: Number(updates.dailyRate ?? target.dailyRate),
      price_per_week: updates.weeklyRate !== undefined ? (updates.weeklyRate ? Number(updates.weeklyRate) : null) : target.price_per_week,
      security_deposit: Number(updates.securityDeposit ?? target.securityDeposit ?? 0),
      min_rental_days: Number(updates.minRentalDays ?? target.min_rental_days ?? 1),
      max_rental_days: Number(updates.maxRentalDays ?? target.max_rental_days ?? 30),
      location: updates.location ?? target.location,
      city: updates.city ?? target.city,
      images: nextImages,
      is_available: isMaterialEdit ? false : (updates.isAvailable ?? target.isAvailable),
      updated_at: new Date().toISOString()
    };

    if (updates.status) {
      dbPayload.status = updates.status.toUpperCase();
    } else if (isMaterialEdit && !currentUser?.isAdmin) {
      dbPayload.status = 'PENDING';
    }

    if (isSupabaseConfigured) {
      const { error } = await supabase.from('equipment').update(dbPayload).eq('id', id);
      if (error) {
        showToast(error.message || 'Failed to update listing.', 'error');
        return null;
      }

      if (updates.fileObjects?.length > 0 || updates.existingImagePaths) {
        await supabase.from('equipment_images').delete().eq('equipment_id', id);
        if (nextImages.length > 0) {
          await supabase.from('equipment_images').insert(
            nextImages.map((path, idx) => ({
              equipment_id: id,
              image_url: path,
              storage_path: path,
              display_order: idx,
              is_primary: idx === 0
            }))
          );
        }
      }
      await refreshMarketplaceData();
    } else {
      setEquipment(prev => prev.map(e => e.id === id ? { ...e, ...updates, images: nextImages, image: nextImages[0] || e.image } : e));
    }

    showToast(
      isMaterialEdit && !currentUser?.isAdmin
        ? 'Listing updated and resubmitted for administrator review.'
        : 'Listing updated.',
      'success'
    );
    return true;
  };

  const addTechnicianService = async (serviceData) => {
    const canTech = userRoles.includes('TECHNICIAN') || userRoles.includes('MASTER_ADMIN') || currentUser?.isAdmin;
    if (!canTech) {
      showToast('Only approved technicians can publish services.', 'error');
      return null;
    }
    const myTech = technicians.find(t => t.userId === currentUser?.id);
    const newSrv = {
      id: `srv-${Date.now()}`,
      technician_id: myTech?.id || currentUser.id,
      service_name: serviceData.serviceName,
      category: serviceData.category,
      price: Number(serviceData.price || 0),
      created_at: new Date().toISOString()
    };
    if (isSupabaseConfigured && myTech?.id) {
      const { data: inserted } = await supabase.from('technician_services').insert([{
        technician_id: myTech.id,
        service_name: newSrv.service_name,
        category: newSrv.category,
        price: newSrv.price
      }]).select().single();
      if (inserted?.id) newSrv.id = inserted.id;
    }
    setTechnicianServices(prev => [newSrv, ...prev]);
    showToast('Service published!', 'success');
    return newSrv;
  };

  const deleteTechnicianService = async (serviceId) => {
    setTechnicianServices(prev => prev.filter(s => s.id !== serviceId));
    if (isSupabaseConfigured) {
      await supabase.from('technician_services').delete().eq('id', serviceId);
    }
    showToast('Service removed.', 'info');
  };

  const updateTechnicianStatus = async (id, newStatus) => {
    if (!currentUser?.isAdmin && !userRoles.includes('MASTER_ADMIN')) {
      showToast('Unauthorized: Master Admin privileges required.', 'error');
      return;
    }
    setTechnicians(prev =>
      prev.map(t => t.id === id ? { ...t, status: newStatus } : t)
    );
    if (isSupabaseConfigured) {
      await supabase.from('technicians').update({ verification_status: newStatus === 'Approved' ? 'VERIFIED' : 'REJECTED' }).eq('id', id);
    } else {
      supabase.from('technicians').update({ status: newStatus }).eq('id', id);
    }
    await recordAuditLog(`TECHNICIAN_${newStatus.toUpperCase()}`, null, id, 'technicians', { newStatus });
    showToast(`Technician ${newStatus === 'Approved' ? 'Verified' : 'Rejected'}`, 'info');
  };

  // Rental Actions (Real Multi-User Workflow: PENDING -> Owner CONFIRMED/REJECTED -> ACTIVE -> COMPLETED)
  const createRentalOrder = async (orderData) => {
    if (!currentUser) {
      navigateTo('login');
      return null;
    }

    const targetEqId = orderData.equipment?.id || orderData.equipmentId;
    const reqStart = orderData.startDate || new Date().toISOString().split('T')[0];
    const reqEnd = orderData.endDate || new Date(Date.now() + 86400000 * (orderData.durationDays || 3)).toISOString().split('T')[0];

    // Prevent overlapping CONFIRMED or ACTIVE rentals for the same equipment
    const isOverlapping = rentals.some(r => {
      const rEqId = r.equipmentId || r.equipment_id || r.equipment?.id;
      const rStatus = (r.status || '').toUpperCase();
      const rStart = r.startDate || r.start_date;
      const rEnd = r.endDate || r.end_date;
      return (
        rEqId === targetEqId &&
        ['CONFIRMED', 'ACTIVE'].includes(rStatus) &&
        rStart && rEnd &&
        !(reqEnd < rStart || reqStart > rEnd)
      );
    });

    if (isOverlapping) {
      showToast('This equipment is already reserved for overlapping dates. Please select other dates.', 'error');
      return null;
    }

    const newOrder = {
      id: `RNT-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString().split('T')[0],
      renterId: currentUser.id,
      renterName: currentUser.name,
      status: 'PENDING',
      startDate: reqStart,
      endDate: reqEnd,
      equipmentId: targetEqId,
      damageProtectionSelected: Boolean(orderData.damageProtectionSelected),
      damageProtectionFee: orderData.damageProtectionFee || 0,
      isRentToBuy: Boolean(orderData.isRentToBuy),
      studentDiscountApplied: orderData.studentDiscountApplied || 0,
      ...orderData
    };

    if (isSupabaseConfigured) {
      try {
        const { data: insertedRental, error: rentalErr } = await supabase
          .from('rentals')
          .insert([{
            renter_id: currentUser.id,
            equipment_id: targetEqId,
            start_date: reqStart,
            end_date: reqEnd,
            rental_price: orderData.rentalFee || 0,
            deposit: orderData.securityDeposit || 0,
            damage_protection_selected: Boolean(orderData.damageProtectionSelected),
            damage_protection_fee: orderData.damageProtectionFee || 0,
            is_rent_to_buy: Boolean(orderData.isRentToBuy),
            student_discount_applied: orderData.studentDiscountApplied || 0,
            status: 'PENDING'
          }])
          .select()
          .single();

        if (rentalErr) {
          showToast(rentalErr.message || 'Failed to submit rental request.', 'error');
          return null;
        }
        if (insertedRental?.id) {
          newOrder.id = insertedRental.id;
        }
      } catch (err) {
        console.error('Supabase rental insert error:', err);
        showToast(err.message || 'Failed to submit rental request.', 'error');
        return null;
      }
    } else {
      supabase.from('rentals').insert([newOrder]);
      addNotification({
        title: 'Rental Request Submitted',
        message: `Your rental request for "${orderData.equipmentTitle}" has been sent to the owner and is awaiting confirmation.`,
        type: 'rental'
      });
    }

    setRentals(prev => [newOrder, ...prev]);
    showToast(`Rental request #${newOrder.id} submitted! Awaiting owner confirmation.`, 'success');
    return newOrder;
  };

  const updateRentalStatus = async (rentalId, newStatus) => {
    const normalizedDbStatus = newStatus.toUpperCase().replace(/\s+/g, '_');

    if (isSupabaseConfigured) {
      const { error } = await supabase
        .from('rentals')
        .update({ status: normalizedDbStatus, updated_at: new Date().toISOString() })
        .eq('id', rentalId);
      if (error) {
        showToast(error.message || 'Failed to update rental status.', 'error');
        return;
      }
    } else {
      supabase.from('rentals').update({ status: normalizedDbStatus }).eq('id', rentalId);
    }

    setRentals(prev =>
      prev.map(r => r.id === rentalId ? { ...r, status: normalizedDbStatus } : r)
    );

    const rental = rentals.find(r => r.id === rentalId);
    if (rental && ['COMPLETED', 'RETURNED', 'CANCELLED', 'REJECTED'].includes(normalizedDbStatus)) {
      const eqId = rental.equipmentId || rental.equipment_id || rental.equipment?.id;
      setEquipment(prev => prev.map(e => e.id === eqId ? { ...e, isAvailable: true, currentlyRentedUntil: null } : e));

      if (['COMPLETED', 'RETURNED'].includes(normalizedDbStatus)) {
        const activeAlerts = availabilityAlerts.filter(a => a.equipmentId === eqId && a.status === 'ACTIVE');
        if (activeAlerts.length > 0) {
          setAvailabilityAlerts(prev => prev.map(a => a.equipmentId === eqId ? {
            ...a,
            status: 'NOTIFIED',
            notifiedAt: new Date().toISOString()
          } : a));
        }
      }
    } else if (rental && ['CONFIRMED', 'ACTIVE'].includes(normalizedDbStatus)) {
      const eqId = rental.equipmentId || rental.equipment_id || rental.equipment?.id;
      setEquipment(prev => prev.map(e => e.id === eqId ? { ...e, isAvailable: false, currentlyRentedUntil: rental.endDate || rental.end_date } : e));
    }

    showToast(`Rental #${String(rentalId).slice(0, 8)} status: ${normalizedDbStatus}`, 'info');
  };

  // =========================================================================
  // Wishlist Methods
  // =========================================================================
  const toggleWishlist = (equipmentId) => {
    if (!currentUser) {
      requireAuth();
      return;
    }

    setWishlist(prev => {
      const exists = prev.includes(equipmentId);
      if (exists) {
        showToast('Removed from wishlist', 'info');
        return prev.filter(id => id !== equipmentId);
      } else {
        showToast('Saved to wishlist ♡', 'success');
        addNotification({
          title: 'Saved to Wishlist',
          message: 'Equipment saved to your favorites list.',
          type: 'wishlist'
        });
        return [...prev, equipmentId];
      }
    });

    if (isSupabaseConfigured) {
      const exists = wishlist.includes(equipmentId);
      if (exists) {
        supabase.from('wishlists').delete().eq('equipment_id', equipmentId).eq('user_id', currentUser.id);
      } else {
        supabase.from('wishlists').insert([{ user_id: currentUser.id, equipment_id: equipmentId }]);
      }
    }
  };

  const isInWishlist = (equipmentId) => wishlist.includes(equipmentId);

  // =========================================================================
  // Compare Gadgets Methods (Max 4 items)
  // =========================================================================
  const addToCompare = (item) => {
    if (!item) return;
    if (compareList.some(c => c.id === item.id)) {
      showToast('Item is already in your comparison dock.', 'info');
      return;
    }
    if (compareList.length >= 4) {
      showToast('You can compare a maximum of 4 items at once.', 'warning');
      return;
    }
    setCompareList(prev => [...prev, item]);
    showToast(`Added ${item.title} to comparison (+ Compare)`, 'success');
  };

  const removeFromCompare = (itemId) => {
    setCompareList(prev => prev.filter(c => c.id !== itemId));
    showToast('Removed from comparison', 'info');
  };

  const clearCompare = () => {
    setCompareList([]);
    showToast('Comparison cleared', 'info');
  };

  const isInCompare = (itemId) => compareList.some(c => c.id === itemId);

  // =========================================================================
  // Availability Alerts Methods
  // =========================================================================
  const subscribeAvailabilityAlert = (equipmentId) => {
    if (!currentUser) {
      requireAuth();
      return;
    }

    const alreadySubscribed = availabilityAlerts.some(
      a => a.userId === currentUser.id && a.equipmentId === equipmentId && a.status === 'ACTIVE'
    );

    if (alreadySubscribed) {
      showToast('You are already subscribed to alerts for this gear.', 'info');
      return;
    }

    const newAlert = {
      id: `al-${Date.now()}`,
      userId: currentUser.id,
      equipmentId,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    setAvailabilityAlerts(prev => [newAlert, ...prev]);

    if (isSupabaseConfigured) {
      supabase.from('availability_alerts').insert([{
        user_id: currentUser.id,
        equipment_id: equipmentId,
        status: 'ACTIVE'
      }]);
    }

    addNotification({
      title: 'Availability Alert Set 🔔',
      message: 'We will notify you immediately when this equipment is returned and ready.',
      type: 'alert'
    });

    showToast('Alert set! We will notify you when this item is available.', 'success');
  };

  const isAlertSubscribed = (equipmentId) => {
    return Boolean(currentUser && availabilityAlerts.some(
      a => a.userId === currentUser.id && a.equipmentId === equipmentId && a.status === 'ACTIVE'
    ));
  };

  // =========================================================================
  // In-App Chat & Messaging Methods
  // =========================================================================
  const startOrGetConversation = ({ recipientId, recipientName, recipientAvatar = '', equipmentId = null, equipmentTitle = '', repairId = null, title = '' }) => {
    if (!currentUser) {
      requireAuth();
      return null;
    }

    if (recipientId === currentUser.id) {
      showToast('You cannot start a conversation with yourself.', 'info');
      return null;
    }

    // Check if conversation already exists between these users
    const existing = conversations.find(c =>
      c.participantIds?.includes(currentUser.id) &&
      c.participantIds?.includes(recipientId) &&
      (!equipmentId || c.equipmentId === equipmentId) &&
      (!repairId || c.repairId === repairId)
    );

    if (existing) {
      setActiveConversation(existing);
      openModal('chat', existing);
      return existing;
    }

    // Create new conversation
    const newConv = {
      id: `conv-${Date.now()}`,
      createdBy: currentUser.id,
      participantIds: [currentUser.id, recipientId],
      participants: [
        { id: currentUser.id, name: currentUser.name, avatar: currentUser.avatar || '' },
        { id: recipientId, name: recipientName, avatar: recipientAvatar || '' }
      ],
      equipmentId,
      equipmentTitle,
      repairId,
      title: title || `${recipientName} & ${currentUser.name}`,
      lastMessage: '',
      lastMessageAt: new Date().toISOString(),
      unreadCount: 0
    };

    setConversations(prev => [newConv, ...prev]);
    setActiveConversation(newConv);
    openModal('chat', newConv);

    if (isSupabaseConfigured) {
      supabase.from('conversations').insert([{
        id: newConv.id,
        created_by: currentUser.id,
        equipment_id: equipmentId,
        repair_id: repairId,
        title: newConv.title,
        last_message: '',
        last_message_at: newConv.lastMessageAt
      }]);
    }

    return newConv;
  };

  const sendMessage = ({ conversationId, text, recipientId }) => {
    if (!currentUser || !text?.trim()) return;

    const newMsg = {
      id: `msg-${Date.now()}`,
      conversationId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      text: text.trim(),
      createdAt: new Date().toISOString(),
      read: false
    };

    setMessages(prev => [...prev, newMsg]);

    // Update conversation last message
    setConversations(prev => prev.map(c => c.id === conversationId ? {
      ...c,
      lastMessage: text.trim(),
      lastMessageAt: new Date().toISOString()
    } : c));

    // Send in-app notification to recipient
    if (recipientId && recipientId !== currentUser.id) {
      addNotification({
        userId: recipientId,
        title: `Message from ${currentUser.name}`,
        message: text.trim().slice(0, 60),
        type: 'message'
      });
    }

    if (isSupabaseConfigured) {
      supabase.from('messages').insert([{
        id: newMsg.id,
        conversation_id: conversationId,
        sender_id: currentUser.id,
        message: text.trim(),
        created_at: newMsg.createdAt
      }]);
    }
  };

  const markConversationRead = (conversationId) => {
    setMessages(prev => prev.map(m =>
      m.conversationId === conversationId && m.senderId !== currentUser?.id
        ? { ...m, read: true }
        : m
    ));
  };

  // =========================================================================
  // Student Verification Method
  // =========================================================================
  const applyForStudentVerification = ({ institutionName, studentEmail, documentUrl }) => {
    if (!currentUser) return requireAuth();

    const newVerif = {
      id: `sv-${Date.now()}`,
      userId: currentUser.id,
      institutionName,
      studentEmail,
      documentUrl,
      status: 'VERIFIED', // Instant beta approval
      createdAt: new Date().toISOString()
    };

    setStudentVerifications(prev => [newVerif, ...prev.filter(v => v.userId !== currentUser.id)]);

    setCurrentUser(prev => prev ? {
      ...prev,
      isStudentVerified: true,
      studentInstitution: institutionName
    } : prev);

    addNotification({
      title: '🎓 Student Status Verified!',
      message: `Congratulations! Your student identity for ${institutionName} is verified. Student discount prices are now unlocked on eligible gear.`,
      type: 'student'
    });

    if (isSupabaseConfigured) {
      supabase.from('student_verifications').insert([{
        user_id: currentUser.id,
        institution_name: institutionName,
        student_email: studentEmail,
        document_url: documentUrl,
        status: 'VERIFIED'
      }]);
    }

    showToast('Student status verified! Student discounts now active across RentiPair.', 'success');
  };

  // Repair Actions
  const createRepairBooking = async (repairData) => {
    if (!currentUser) {
      navigateTo('login');
      return null;
    }

    const techProfileId =
      repairData.assignedTechnician?.user_id ||
      repairData.assignedTechnician?.userId ||
      repairData.assignedTechnician?.id ||
      null;

    const newRepair = {
      id: `REP-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: currentUser.id,
      customerId: currentUser.id,
      technicianId: techProfileId,
      userName: currentUser.name,
      createdAt: new Date().toISOString().split('T')[0],
      status: 'PENDING',
      ...repairData
    };

    if (isSupabaseConfigured) {
      try {
        const { data: insertedRepair, error: repairErr } = await supabase
          .from('repair_requests')
          .insert([{
            customer_id: currentUser.id,
            technician_id: techProfileId,
            device_type: repairData.deviceType || 'Device',
            device_model: `${repairData.deviceBrand ? `${repairData.deviceBrand} ` : ''}${repairData.deviceModel || 'Model'}`.trim(),
            problem_description: repairData.problemDescription || repairData.issueSummary || 'Repair needed',
            location: repairData.address || currentUser.city || 'Chennai',
            preferred_date: repairData.preferredDate || null,
            status: 'PENDING'
          }])
          .select()
          .single();

        if (repairErr) {
          showToast(repairErr.message || 'Failed to submit repair request.', 'error');
          return null;
        }
        if (insertedRepair?.id) {
          newRepair.id = insertedRepair.id;
        }
      } catch (err) {
        console.error('Supabase repair request error:', err);
        showToast(err.message || 'Failed to submit repair request.', 'error');
        return null;
      }
    } else {
      supabase.from('repair_requests').insert([newRepair]);
      addNotification({
        title: 'Repair Request Submitted',
        message: `Your repair request for ${newRepair.deviceBrand || ''} ${newRepair.deviceModel} is recorded.`,
        type: 'repair'
      });
    }

    setRepairs(prev => [newRepair, ...prev]);
    showToast(`Repair Request #${String(newRepair.id).slice(0, 8)} submitted!`, 'success');
    return newRepair;
  };

  const updateRepairStatus = async (repairId, newStatus) => {
    const normalizedDbStatus = newStatus.toUpperCase().replace(/\s+/g, '_');
    if (isSupabaseConfigured) {
      const { error } = await supabase
        .from('repair_requests')
        .update({ status: normalizedDbStatus, updated_at: new Date().toISOString() })
        .eq('id', repairId);
      if (error) {
        showToast(error.message || 'Failed to update repair status.', 'error');
        return;
      }
    } else {
      supabase.from('repair_requests').update({ status: normalizedDbStatus }).eq('id', repairId);
    }
    setRepairs(prev =>
      prev.map(r => r.id === repairId ? { ...r, status: normalizedDbStatus } : r)
    );
    showToast(`Repair #${String(repairId).slice(0, 8)} updated to ${normalizedDbStatus}`, 'info');
  };

  // Navigation Helper (synced with browser URL pathname)
  const navigateTo = useCallback((page, params = {}) => {
    const protectedPages = ['dashboard', 'admin'];
    if (protectedPages.includes(page) && !currentUser && !authLoading) {
      showToast('Please log in to access your dashboard.', 'info');
      setCurrentPage('login');
      setPageParams({ redirectAfterLogin: page, ...params });
      if (window.location.pathname !== '/login') {
        window.history.pushState({}, '', '/login');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const targetPath = PAGE_TO_PATH[page] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }

    setCurrentPage(page);
    setPageParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [authLoading, currentUser, showToast]);

  // Automatic Master Admin redirect & protected /admin/dashboard guard
  useEffect(() => {
    if (authLoading) return;
    const isAdminUser = userRoles.includes('MASTER_ADMIN') || Boolean(currentUser?.isAdmin);

    if (currentUser && isAdminUser && ['login', 'signup', 'onboarding'].includes(currentPage)) {
      navigateTo('admin');
      return;
    }

    if (currentPage === 'admin' && !currentUser) {
      navigateTo('login');
      return;
    }

    if (currentPage === 'admin' && currentUser && !isAdminUser) {
      showToast('Unauthorized: Master Admin access required.', 'error');
      navigateTo('dashboard');
    }
  }, [authLoading, currentPage, currentUser, navigateTo, showToast, userRoles]);

  const unreadNotifCount = notifications.filter(n => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        currentPage,
        pageParams,
        navigateTo,
        session,
        currentUser,
        setCurrentUser,
        userRoles,
        userCapabilities,
        isMasterAdmin: userRoles.includes('MASTER_ADMIN'),
        isApprovedSeller: userRoles.includes('SELLER') || userRoles.includes('MASTER_ADMIN'),
        isApprovedTechnician: userRoles.includes('TECHNICIAN') || userRoles.includes('MASTER_ADMIN'),
        sellerApplications,
        technicianApplications,
        mySellerApplication: sellerApplications.find(a => a.user_id === currentUser?.id) || null,
        myTechnicianApplication: technicianApplications.find(a => a.user_id === currentUser?.id) || null,
        submitSellerApplication,
        reviewSellerApplication,
        reviewTechnicianApplication,
        suspendOrReactivateUser,
        updatePlatformSetting,
        resolveDisputeReport,
        updateEquipmentItem,
        addTechnicianService,
        deleteTechnicianService,
        technicianServices,
        auditLogs,
        platformSettings,
        allProfiles,
        disputes,
        authLoading,
        login,
        signup,
        logout,
        resetPassword,
        loginWithGoogle,
        updateProfilePhoto,
        completeOnboarding,
        requireAuth,
        currentRole,
        setCurrentRole,
        equipment,
        technicians,
        rentals,
        repairs,
        notifications,
        unreadNotifCount,
        modalState,
        openModal,
        closeModal,
        showToast,
        toasts,
        createRentalOrder,
        updateRentalStatus,
        createRepairBooking,
        updateRepairStatus,
        listEquipment,
        deleteEquipment,
        updateEquipmentStatus,
        onboardTechnician,
        updateTechnicianStatus,
        markNotificationAsRead,
        markAllNotificationsRead,
        addNotification,
        broadcastAnnouncement,
        refreshMarketplaceData,
        // Wishlist
        wishlist,
        toggleWishlist,
        isInWishlist,
        // Compare
        compareList,
        addToCompare,
        removeFromCompare,
        clearCompare,
        isInCompare,
        // Availability Alerts
        availabilityAlerts,
        subscribeAvailabilityAlert,
        isAlertSubscribed,
        // In-App Chat
        conversations,
        messages,
        activeConversation,
        setActiveConversation,
        startOrGetConversation,
        sendMessage,
        markConversationRead,
        unreadMessagesCount: messages.filter(m => !m.read && m.senderId !== currentUser?.id).length,
        // Student Verifications
        studentVerifications,
        applyForStudentVerification,
        isStudentVerified: (userId) => {
          if (!userId && currentUser) return Boolean(currentUser.isStudentVerified);
          return studentVerifications.some(v => v.userId === userId && v.status === 'VERIFIED') || (currentUser?.id === userId && Boolean(currentUser?.isStudentVerified));
        },
        // Referrals
        referrals,
        // Intended destination across auth redirects
        intendedDestination,
        setIntendedDestination
      }}
    >
      {children}

      {/* Global Toast Notification Container */}
      <div
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          pointerEvents: 'none'
        }}
      >
        {toasts.map(toast => (
          <div
            key={toast.id}
            className="animate-fade"
            style={{
              pointerEvents: 'auto',
              background: toast.type === 'success' ? '#0F172A' : toast.type === 'error' ? '#991B1B' : '#1E293B',
              color: '#FFFFFF',
              padding: '12px 18px',
              borderRadius: 12,
              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              fontSize: 14,
              fontWeight: 500,
              border: toast.type === 'success' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(255,255,255,0.1)'
            }}
          >
            <span style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: toast.type === 'success' ? '#171717' : toast.type === 'error' ? '#EF4444' : '#111111'
            }} />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
