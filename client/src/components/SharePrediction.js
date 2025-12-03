import React, { useState } from 'react';
import { Share2, Copy, Check, Link, X } from 'lucide-react';

const SharePrediction = ({ 
  prediction, 
  theme, 
  onShare,
  onClose,
  isMobile 
}) => {
  const [shareCode, setShareCode] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleShare = async () => {
    setLoading(true);
    try {
      const code = await onShare(prediction);
      setShareCode(code);
    } catch (error) {
      console.error('Share error:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!shareCode) return;
    
    const shareUrl = `${window.location.origin}/shared/${shareCode}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div style={{
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      width: isMobile ? '90%' : 400,
      maxWidth: 500,
      backgroundColor: theme.bg.elevated,
      border: `1px solid ${theme.border.default}`,
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
      zIndex: 1001,
      overflow: 'hidden'
    }}>
      {/* Overlay */}
      <div 
        onClick={onClose}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: 1000
        }} 
      />

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 1001 }}>
        {/* Header */}
        <div style={{
          padding: 16,
          borderBottom: `1px solid ${theme.border.default}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Share2 size={20} color={theme.colors.primary} />
            <h3 style={{ 
              margin: 0, 
              fontSize: 16, 
              fontWeight: 700,
              color: theme.text.primary 
            }}>
              Share Prediction
            </h3>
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

        {/* Body */}
        <div style={{ padding: 20 }}>
          {!shareCode ? (
            <>
              {/* Prediction Preview */}
              <div style={{
                backgroundColor: theme.bg.secondary,
                borderRadius: 8,
                padding: 16,
                marginBottom: 16
              }}>
                <div style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: theme.text.primary,
                  marginBottom: 12
                }}>
                  {prediction?.playerName || 'Player Prediction'}
                </div>

                {prediction?.predictions && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 8
                  }}>
                    {['PTS', 'REB', 'AST'].map(stat => (
                      <div
                        key={stat}
                        style={{
                          backgroundColor: theme.bg.tertiary,
                          padding: '8px 12px',
                          borderRadius: 6,
                          textAlign: 'center'
                        }}
                      >
                        <div style={{
                          fontSize: 10,
                          color: theme.text.secondary,
                          marginBottom: 2
                        }}>
                          {stat}
                        </div>
                        <div style={{
                          fontSize: 18,
                          fontWeight: 700,
                          color: theme.text.primary
                        }}>
                          {prediction.predictions[stat]?.toFixed(1) || '-'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {prediction?.confidence && (
                  <div style={{
                    marginTop: 12,
                    padding: '8px 12px',
                    backgroundColor: `${theme.colors.primary}20`,
                    borderRadius: 6,
                    textAlign: 'center'
                  }}>
                    <span style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: theme.colors.primary
                    }}>
                      {prediction.confidence.level} Confidence • {prediction.confidence.overall}%
                    </span>
                  </div>
                )}
              </div>

              {/* Share Button */}
              <button
                onClick={handleShare}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: 14,
                  fontWeight: 600,
                  backgroundColor: theme.colors.primary,
                  color: 'white',
                  border: 'none',
                  borderRadius: 8,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: loading ? 0.6 : 1
                }}
              >
                <Share2 size={16} />
                {loading ? 'Generating Link...' : 'Generate Share Link'}
              </button>

              <div style={{
                marginTop: 12,
                fontSize: 11,
                color: theme.text.secondary,
                textAlign: 'center'
              }}>
                Create a shareable link for this prediction
              </div>
            </>
          ) : (
            <>
              {/* Share Link Generated */}
              <div style={{
                backgroundColor: `${theme.colors.success}10`,
                border: `1px solid ${theme.colors.success}`,
                borderRadius: 8,
                padding: 16,
                marginBottom: 16,
                textAlign: 'center'
              }}>
                <Check 
                  size={40} 
                  color={theme.colors.success} 
                  style={{ marginBottom: 8 }}
                />
                <div style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: theme.colors.success,
                  marginBottom: 4
                }}>
                  Share Link Created!
                </div>
                <div style={{
                  fontSize: 12,
                  color: theme.text.secondary
                }}>
                  Anyone with this link can view your prediction
                </div>
              </div>

              {/* Share Link */}
              <div style={{
                backgroundColor: theme.bg.secondary,
                border: `1px solid ${theme.border.default}`,
                borderRadius: 8,
                padding: 12,
                marginBottom: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}>
                <Link size={16} color={theme.colors.primary} />
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/shared/${shareCode}`}
                  style={{
                    flex: 1,
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: theme.text.primary,
                    fontSize: 12,
                    outline: 'none'
                  }}
                />
              </div>

              {/* Copy Button */}
              <button
                onClick={copyToClipboard}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: 14,
                  fontWeight: 600,
                  backgroundColor: copied ? theme.colors.success : theme.colors.primary,
                  color: 'white',
                  border: 'none',
                  borderRadius: 8,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  transition: 'all 0.2s'
                }}
              >
                {copied ? (
                  <>
                    <Check size={16} />
                    Copied to Clipboard!
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    Copy Link
                  </>
                )}
              </button>

              <div style={{
                marginTop: 12,
                fontSize: 11,
                color: theme.text.secondary,
                textAlign: 'center'
              }}>
                Share this link via text, email, or social media
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SharePrediction;
