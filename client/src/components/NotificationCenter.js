import React, { useState } from 'react';
import { Bell, Check, X, Info, AlertCircle, CheckCircle } from 'lucide-react';

const NotificationCenter = ({ notifications = [], theme, onMarkAsRead, onMarkAllAsRead, onClose, isMobile }) => {
  const [filter, setFilter] = useState('all'); // 'all', 'unread', 'read'

  const filteredNotifications = notifications.filter(notif => {
    if (filter === 'unread') return !notif.read;
    if (filter === 'read') return notif.read;
    return true;
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  const getNotificationIcon = (type) => {
    switch(type) {
      case 'success': return <CheckCircle size={18} color={theme.colors.success} />;
      case 'warning': return <AlertCircle size={18} color={theme.colors.warning} />;
      case 'error': return <AlertCircle size={18} color={theme.colors.danger} />;
      default: return <Info size={18} color={theme.colors.primary} />;
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: isMobile ? 0 : 60,
      right: isMobile ? 0 : 20,
      width: isMobile ? '100%' : 400,
      maxHeight: isMobile ? '100vh' : 'calc(100vh - 80px)',
      backgroundColor: theme.bg.elevated,
      border: isMobile ? 'none' : `1px solid ${theme.border.default}`,
      borderRadius: isMobile ? 0 : 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        padding: 16,
        borderBottom: `1px solid ${theme.border.default}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bell size={20} color={theme.text.primary} />
          <h3 style={{ 
            margin: 0, 
            fontSize: 16, 
            fontWeight: 700,
            color: theme.text.primary 
          }}>
            Notifications
          </h3>
          {unreadCount > 0 && (
            <span style={{
              backgroundColor: theme.colors.danger,
              color: 'white',
              fontSize: 11,
              fontWeight: 700,
              padding: '2px 6px',
              borderRadius: 10,
              minWidth: 18,
              textAlign: 'center'
            }}>
              {unreadCount}
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: theme.text.secondary,
            padding: 4
          }}
        >
          <X size={20} />
        </button>
      </div>

      {/* Filters */}
      <div style={{
        padding: '12px 16px',
        borderBottom: `1px solid ${theme.border.default}`,
        display: 'flex',
        gap: 8
      }}>
        {['all', 'unread', 'read'].map(filterType => (
          <button
            key={filterType}
            onClick={() => setFilter(filterType)}
            style={{
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
              backgroundColor: filter === filterType ? theme.colors.primary : theme.bg.secondary,
              color: filter === filterType ? 'white' : theme.text.secondary,
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              textTransform: 'capitalize'
            }}
          >
            {filterType}
          </button>
        ))}
      </div>

      {/* Mark All as Read */}
      {unreadCount > 0 && (
        <div style={{
          padding: '8px 16px',
          borderBottom: `1px solid ${theme.border.default}`
        }}>
          <button
            onClick={onMarkAllAsRead}
            style={{
              width: '100%',
              padding: '8px 12px',
              fontSize: 12,
              fontWeight: 600,
              backgroundColor: theme.bg.secondary,
              color: theme.colors.primary,
              border: `1px solid ${theme.border.default}`,
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6
            }}
          >
            <Check size={14} />
            Mark All as Read
          </button>
        </div>
      )}

      {/* Notifications List */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: 16
      }}>
        {filteredNotifications.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: 40,
            color: theme.text.secondary
          }}>
            <Bell size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
            <p style={{ margin: 0, fontSize: 14 }}>
              {filter === 'unread' ? 'No unread notifications' : 'No notifications'}
            </p>
          </div>
        ) : (
          filteredNotifications.map((notif, index) => (
            <div
              key={notif.id || index}
              style={{
                backgroundColor: notif.read ? theme.bg.secondary : `${theme.colors.primary}10`,
                border: `1px solid ${notif.read ? theme.border.default : theme.colors.primary}`,
                borderRadius: 8,
                padding: 12,
                marginBottom: 8,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onClick={() => !notif.read && onMarkAsRead(notif.id)}
            >
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flexShrink: 0 }}>
                  {getNotificationIcon(notif.type)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: theme.text.primary,
                    marginBottom: 4
                  }}>
                    {notif.title}
                  </div>
                  <div style={{
                    fontSize: 12,
                    color: theme.text.secondary,
                    marginBottom: 6
                  }}>
                    {notif.message}
                  </div>
                  <div style={{
                    fontSize: 10,
                    color: theme.text.tertiary
                  }}>
                    {new Date(notif.created_at).toLocaleString()}
                  </div>
                </div>
                {!notif.read && (
                  <div style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: theme.colors.primary,
                    flexShrink: 0,
                    marginTop: 4
                  }} />
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationCenter;
