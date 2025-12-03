import React from 'react';
import { Star, X, User, TrendingUp } from 'lucide-react';

const FavoritesPanel = ({ 
  favorites = [], 
  theme, 
  onRemove, 
  onSelectPlayer,
  onClose,
  isMobile 
}) => {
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
          <Star size={20} color={theme.colors.warning} fill={theme.colors.warning} />
          <h3 style={{ 
            margin: 0, 
            fontSize: 16, 
            fontWeight: 700,
            color: theme.text.primary 
          }}>
            Favorite Players
          </h3>
          <span style={{
            backgroundColor: theme.bg.secondary,
            color: theme.text.secondary,
            fontSize: 11,
            fontWeight: 700,
            padding: '2px 6px',
            borderRadius: 10,
            minWidth: 18,
            textAlign: 'center'
          }}>
            {favorites.length}
          </span>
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

      {/* Favorites List */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: 16
      }}>
        {favorites.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: 40,
            color: theme.text.secondary
          }}>
            <Star size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
            <p style={{ margin: 0, fontSize: 14, marginBottom: 8 }}>
              No favorite players yet
            </p>
            <p style={{ margin: 0, fontSize: 12 }}>
              Add players to favorites for quick access
            </p>
          </div>
        ) : (
          favorites.map((favorite, index) => (
            <div
              key={favorite.player_id || index}
              style={{
                backgroundColor: theme.bg.secondary,
                border: `1px solid ${theme.border.default}`,
                borderRadius: 8,
                padding: 12,
                marginBottom: 8,
                transition: 'all 0.2s',
                cursor: 'pointer'
              }}
              onClick={() => onSelectPlayer && onSelectPlayer(favorite.player_id)}
            >
              <div style={{ display: 'flex', alignItems: 'start', gap: 12 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  backgroundColor: theme.colors.primary + '20',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <User size={20} color={theme.colors.primary} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: theme.text.primary,
                    marginBottom: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}>
                    {favorite.player_name}
                    <Star 
                      size={12} 
                      color={theme.colors.warning} 
                      fill={theme.colors.warning} 
                    />
                  </div>

                  {favorite.notes && (
                    <div style={{
                      fontSize: 11,
                      color: theme.text.secondary,
                      marginBottom: 6,
                      lineHeight: 1.4
                    }}>
                      {favorite.notes}
                    </div>
                  )}

                  <div style={{
                    fontSize: 10,
                    color: theme.text.tertiary,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4
                  }}>
                    <TrendingUp size={10} />
                    Added {new Date(favorite.created_at).toLocaleDateString()}
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(favorite.player_id);
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: theme.colors.danger,
                    padding: 4,
                    flexShrink: 0
                  }}
                  title="Remove from favorites"
                >
                  <X size={16} />
                </button>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPlayer && onSelectPlayer(favorite.player_id);
                }}
                style={{
                  width: '100%',
                  marginTop: 8,
                  padding: '6px 12px',
                  fontSize: 11,
                  fontWeight: 600,
                  backgroundColor: theme.colors.primary,
                  color: 'white',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer'
                }}
              >
                View Predictions
              </button>
            </div>
          ))
        )}
      </div>

      {favorites.length > 0 && (
        <div style={{
          padding: 16,
          borderTop: `1px solid ${theme.border.default}`,
          backgroundColor: theme.bg.secondary
        }}>
          <div style={{
            fontSize: 11,
            color: theme.text.secondary,
            textAlign: 'center'
          }}>
            Click on a player to view their predictions
          </div>
        </div>
      )}
    </div>
  );
};

export default FavoritesPanel;
