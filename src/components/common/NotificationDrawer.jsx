import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  Bell,
  X,
  CheckCircle,
  Clock,
  ShieldCheck,
  PackageCheck,
  Wrench,
  CheckCheck
} from 'lucide-react';

function formatTime(item) {
  if (item.created_at) {
    return new Date(item.created_at).toLocaleString('en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
  return item.time || 'Just now';
}

export default function NotificationDrawer() {
  const {
    modalState,
    closeModal,
    notifications,
    markNotificationAsRead,
    markAllNotificationsRead,
    navigateTo,
    currentUser
  } = useApp();

  if (!modalState.notificationDrawer?.open) return null;

  const getNotifIcon = (type) => {
    switch (type) {
      case 'rental':
        return <PackageCheck size={18} color="#2563EB" />;
      case 'repair':
        return <Wrench size={18} color="#D97706" />;
      case 'payment':
        return <CheckCircle size={18} color="#16A34A" />;
      case 'verification':
      case 'seller_application':
      case 'technician_application':
        return <ShieldCheck size={18} color="#2563EB" />;
      default:
        return <Bell size={18} color="#64748B" />;
    }
  };

  const handleNotificationClick = (item) => {
    markNotificationAsRead(item.id);
    closeModal('notificationDrawer');
    if (currentUser?.isAdmin && item.target_section) {
      navigateTo('admin', { section: item.target_section });
    } else if (currentUser?.isAdmin) {
      navigateTo('admin', { section: 'notifications' });
    } else {
      navigateTo('dashboard');
    }
  };

  return (
    <div className="modal-overlay" onClick={() => closeModal('notificationDrawer')}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '460px',
          padding: 0,
          position: 'fixed',
          top: '20px',
          right: '20px',
          bottom: 'auto',
          maxHeight: '85vh',
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          boxShadow: '0 20px 50px -12px rgba(15, 23, 42, 0.25)',
          borderRadius: '14px',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#F8FAFC'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={18} color="#2563EB" />
            <span style={{ fontWeight: 700, fontSize: '15.5px', color: '#111827' }}>
              Notifications
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {notifications.some(n => !n.read) && (
              <button
                onClick={markAllNotificationsRead}
                style={{
                  fontSize: '12px',
                  color: '#2563EB',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
            <button
              onClick={() => closeModal('notificationDrawer')}
              aria-label="Close notifications"
              style={{
                color: '#475569',
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                padding: '5px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div style={{ maxHeight: '420px', overflowY: 'auto', padding: '10px' }}>
          {notifications.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748B' }}>
              <Bell size={32} style={{ opacity: 0.35, margin: '0 auto 8px', color: '#2563EB' }} />
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>No notifications yet</div>
              <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>
                Updates regarding applications, rentals, and repairs will appear here.
              </div>
            </div>
          ) : (
            notifications.map(item => (
              <div
                key={item.id}
                onClick={() => handleNotificationClick(item)}
                style={{
                  display: 'flex',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: item.read ? '#FFFFFF' : '#EFF6FF',
                  marginBottom: '6px',
                  cursor: 'pointer',
                  border: item.read ? '1px solid #E2E8F0' : '1px solid #BFDBFE',
                  transition: 'background 0.15s'
                }}
              >
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {getNotifIcon(item.type)}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    marginBottom: '2px'
                  }}>
                    <span style={{ fontWeight: 700, fontSize: '13.5px', color: '#111827' }}>
                      {item.title}
                    </span>
                    <span style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
                      <Clock size={11} /> {formatTime(item)}
                    </span>
                  </div>

                  <p style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.4, margin: 0 }}>
                    {item.message}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '12px 16px',
          background: '#F8FAFC',
          borderTop: '1px solid #E2E8F0',
          textAlign: 'center'
        }}>
          <button
            onClick={() => {
              closeModal('notificationDrawer');
              navigateTo(currentUser?.isAdmin ? 'admin' : 'dashboard', currentUser?.isAdmin ? { section: 'notifications' } : {});
            }}
            style={{
              fontSize: '12.5px',
              color: '#2563EB',
              fontWeight: 600,
              background: 'transparent',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            View All Notifications →
          </button>
        </div>
      </div>
    </div>
  );
}
