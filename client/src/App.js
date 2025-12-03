// ============================================
// FULLY WORKING ENHANCED APP.JS - PART 1 OF 3
// ============================================
// All fixes applied. Just merge: Part1 + Part2 + Part3

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { 
  Target, AlertCircle, Loader, Sun, Moon, Info, TrendingUp, TrendingDown, 
  DollarSign, CheckCircle, XCircle, AlertTriangle, Download, Settings, 
  HelpCircle, ChevronDown, Zap, Brain, BarChart3, PieChart as PieChartIcon,
  Activity, Award, Calendar, Clock, Filter, Search, Star, Users, 
  ArrowUp, ArrowDown, Percent, TrendingDown as Trending, Eye, BookOpen,
  Grid, List, RefreshCw, Share2, Bookmark, Bell, MessageSquare, ThumbsUp,
  LogIn, UserPlus, LogOut, User, Mail, Lock, X, ChevronRight, Trophy
} from 'lucide-react';


// ===== ENHANCED: New Component Imports =====
import NotificationCenter from './components/NotificationCenter';
import FavoritesPanel from './components/FavoritesPanel';
import PredictionHistory from './components/PredictionHistory';
import SharePrediction from './components/SharePrediction';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// ============================================
// ENHANCED ML COMPONENTS - NEW
// ============================================

// BET RECOMMENDATION COMPONENT
const BetRecommendation = ({ recommendation, predictions, theme, isMobile }) => {
  if (!recommendation) return null;

  const getStakeColor = (stake) => {
    if (stake === 'HIGH') return theme.colors.success;
    if (stake === 'STANDARD') return theme.colors.primary;
    if (stake === 'LOW') return theme.colors.warning;
    return theme.colors.danger;
  };

  const getStakeIcon = (stake) => {
    if (stake === 'HIGH') return '🔥';
    if (stake === 'STANDARD') return '✓';
    if (stake === 'LOW') return '⚠️';
    return '❌';
  };

  return (
    <div style={{
      backgroundColor: recommendation.shouldBet 
        ? `${getStakeColor(recommendation.stake)}10` 
        : `${theme.colors.danger}10`,
      border: `2px solid ${getStakeColor(recommendation.stake)}`,
      borderRadius: 12,
      padding: isMobile ? 16 : 20,
      marginTop: 16
    }}>
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 12,
        marginBottom: 12 
      }}>
        <span style={{ fontSize: 24 }}>{getStakeIcon(recommendation.stake)}</span>
        <div style={{ flex: 1 }}>
          <div style={{ 
            fontSize: isMobile ? 14 : 16, 
            fontWeight: 700,
            color: theme.text.primary,
            marginBottom: 4
          }}>
            {recommendation.shouldBet ? 'BET RECOMMENDED' : 'SKIP THIS BET'}
          </div>
          <div style={{
            fontSize: isMobile ? 12 : 13,
            color: theme.text.secondary
          }}>
            {recommendation.reason}
          </div>
        </div>
        <div style={{
          padding: '8px 16px',
          backgroundColor: getStakeColor(recommendation.stake),
          color: 'white',
          borderRadius: 8,
          fontSize: isMobile ? 12 : 14,
          fontWeight: 700
        }}>
          {recommendation.stake}
        </div>
      </div>

      {recommendation.strengths && recommendation.strengths.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{
            fontSize: 11,
            fontWeight: 600,
            color: theme.text.secondary,
            marginBottom: 6,
            textTransform: 'uppercase'
          }}>
            Strengths
          </div>
          {recommendation.strengths.map((strength, idx) => (
            <div key={idx} style={{
              fontSize: isMobile ? 11 : 12,
              color: theme.colors.success,
              marginBottom: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}>
              <CheckCircle size={14} />
              <span>{strength}</span>
            </div>
          ))}
        </div>
      )}

      {recommendation.warnings && recommendation.warnings.length > 0 && (
        <div>
          <div style={{
            fontSize: 11,
            fontWeight: 600,
            color: theme.text.secondary,
            marginBottom: 6,
            textTransform: 'uppercase'
          }}>
            Risk Factors
          </div>
          {recommendation.warnings.map((warning, idx) => (
            <div key={idx} style={{
              fontSize: isMobile ? 11 : 12,
              color: theme.colors.warning,
              marginBottom: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}>
              <AlertTriangle size={14} />
              <span>{warning}</span>
            </div>
          ))}
        </div>
      )}

      {recommendation.shouldBet && predictions && (
        <div style={{
          marginTop: 12,
          paddingTop: 12,
          borderTop: `1px solid ${theme.border.default}`
        }}>
          <div style={{
            fontSize: 11,
            fontWeight: 600,
            color: theme.text.secondary,
            marginBottom: 8,
            textTransform: 'uppercase'
          }}>
            Recommended Props
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
            gap: 8
          }}>
            {['PTS', 'REB', 'AST'].map(stat => (
              <div key={stat} style={{
                padding: '8px 12px',
                backgroundColor: theme.bg.secondary,
                borderRadius: 6,
                textAlign: 'center'
              }}>
                <div style={{
                  fontSize: 10,
                  color: theme.text.secondary,
                  marginBottom: 2
                }}>
                  {stat}
                </div>
                <div style={{
                  fontSize: isMobile ? 16 : 18,
                  fontWeight: 700,
                  color: theme.text.primary
                }}>
                  {predictions[stat]?.toFixed(1)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ENHANCED CONFIDENCE DISPLAY
const EnhancedConfidenceDisplay = ({ confidence, theme, isMobile }) => {
  if (!confidence) return null;

  const getConfidenceColor = (level) => {
    if (level === 'High') return theme.colors.success;
    if (level === 'Medium') return theme.colors.primary;
    return theme.colors.warning;
  };

  const getConfidenceGradient = (score) => {
    const color = score >= 80 ? theme.colors.success : 
                  score >= 65 ? theme.colors.primary : 
                  theme.colors.warning;
    return `linear-gradient(90deg, ${color}20 0%, ${color}40 100%)`;
  };

  return (
    <div style={{
      backgroundColor: theme.bg.secondary,
      borderRadius: 12,
      padding: isMobile ? 16 : 20,
      marginTop: 16
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16
      }}>
        <div>
          <div style={{
            fontSize: 12,
            color: theme.text.secondary,
            marginBottom: 4,
            textTransform: 'uppercase',
            fontWeight: 600
          }}>
            Prediction Confidence
          </div>
          <div style={{
            fontSize: isMobile ? 24 : 28,
            fontWeight: 700,
            color: getConfidenceColor(confidence.level)
          }}>
            {confidence.overall}%
          </div>
        </div>
        <div style={{
          padding: '6px 12px',
          backgroundColor: `${getConfidenceColor(confidence.level)}20`,
          border: `1px solid ${getConfidenceColor(confidence.level)}`,
          borderRadius: 6,
          color: getConfidenceColor(confidence.level),
          fontSize: isMobile ? 12 : 13,
          fontWeight: 600
        }}>
          {confidence.level}
        </div>
      </div>

      <div style={{
        height: 8,
        backgroundColor: theme.bg.tertiary,
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 16
      }}>
        <div style={{
          width: `${confidence.overall}%`,
          height: '100%',
          background: getConfidenceGradient(confidence.overall),
          transition: 'width 0.5s ease'
        }} />
      </div>

      {confidence.factors && confidence.factors.length > 0 && (
        <div>
          <div style={{
            fontSize: 11,
            fontWeight: 600,
            color: theme.text.secondary,
            marginBottom: 10,
            textTransform: 'uppercase'
          }}>
            Confidence Breakdown
          </div>
          <div style={{
            display: 'grid',
            gap: 8
          }}>
            {confidence.factors.map((factor, idx) => (
              <div key={idx} style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                backgroundColor: theme.bg.tertiary,
                borderRadius: 6
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontSize: isMobile ? 11 : 12,
                    fontWeight: 600,
                    color: theme.text.primary,
                    marginBottom: 2
                  }}>
                    {factor.name}
                  </div>
                  <div style={{
                    fontSize: isMobile ? 10 : 11,
                    color: theme.text.secondary
                  }}>
                    {factor.reasoning}
                  </div>
                </div>
                <div style={{
                  padding: '4px 8px',
                  backgroundColor: factor.bonus > 10 
                    ? `${theme.colors.success}20` 
                    : `${theme.colors.primary}20`,
                  borderRadius: 4,
                  fontSize: isMobile ? 11 : 12,
                  fontWeight: 700,
                  color: factor.bonus > 10 
                    ? theme.colors.success 
                    : theme.colors.primary,
                  minWidth: 40,
                  textAlign: 'center'
                }}>
                  +{factor.bonus}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ML POWERED BADGE
const MLPoweredBadge = ({ mlPowered, featuresUsed, theme, isMobile }) => {
  if (!mlPowered) return null;

  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '6px 12px',
      backgroundColor: `${theme.colors.primary}15`,
      border: `1px solid ${theme.colors.primary}`,
      borderRadius: 6,
      fontSize: isMobile ? 10 : 11,
      fontWeight: 600,
      color: theme.colors.primary
    }}>
      <Brain size={14} />
      <span>ML POWERED</span>
      {featuresUsed && (
        <span style={{
          padding: '2px 6px',
          backgroundColor: theme.colors.primary,
          color: 'white',
          borderRadius: 3,
          fontSize: isMobile ? 9 : 10
        }}>
          {featuresUsed} features
        </span>
      )}
    </div>
  );
};

// ENHANCED PREDICTION CARD
const EnhancedPredictionCard = ({ 
  stat, 
  value, 
  line, 
  confidence, 
  theme, 
  isMobile,
  betRecommendation 
}) => {
  const margin = value - (line || 0);
  const shouldHighlight = betRecommendation?.shouldBet && 
                         betRecommendation.stake !== 'SKIP' &&
                         Math.abs(margin) >= 1.5;

  const bgColor = shouldHighlight 
    ? `${theme.colors.success}10` 
    : theme.bg.secondary;
  
  const borderColor = shouldHighlight 
    ? theme.colors.success 
    : theme.border.default;

  return (
    <div style={{
      backgroundColor: bgColor,
      border: `2px solid ${borderColor}`,
      borderRadius: 12,
      padding: isMobile ? 12 : 16,
      position: 'relative'
    }}>
      <div style={{
        fontSize: 11,
        fontWeight: 600,
        color: theme.text.secondary,
        marginBottom: 8,
        textTransform: 'uppercase'
      }}>
        {stat}
      </div>

      <div style={{
        fontSize: isMobile ? 32 : 36,
        fontWeight: 700,
        color: theme.text.primary,
        marginBottom: 8
      }}>
        {value.toFixed(1)}
      </div>

      {line && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 8
        }}>
          <div style={{
            fontSize: isMobile ? 11 : 12,
            color: theme.text.secondary
          }}>
            Line: {line}
          </div>
          <div style={{
            padding: '2px 8px',
            backgroundColor: margin > 0 
              ? `${theme.colors.success}20` 
              : `${theme.colors.danger}20`,
            color: margin > 0 
              ? theme.colors.success 
              : theme.colors.danger,
            borderRadius: 4,
            fontSize: isMobile ? 10 : 11,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}>
            {margin > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
            {Math.abs(margin).toFixed(1)}
          </div>
        </div>
      )}

      {confidence && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}>
          <div style={{
            flex: 1,
            height: 4,
            backgroundColor: theme.bg.tertiary,
            borderRadius: 2,
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${confidence.overall}%`,
              height: '100%',
              backgroundColor: confidence.overall >= 75 
                ? theme.colors.success 
                : theme.colors.primary,
              transition: 'width 0.3s ease'
            }} />
          </div>
          <span style={{
            fontSize: isMobile ? 10 : 11,
            fontWeight: 600,
            color: theme.text.secondary
          }}>
            {confidence.overall}%
          </span>
        </div>
      )}

      {shouldHighlight && (
        <div style={{
          position: 'absolute',
          top: 8,
          right: 8,
          padding: '4px 8px',
          backgroundColor: theme.colors.success,
          color: 'white',
          borderRadius: 4,
          fontSize: 10,
          fontWeight: 700
        }}>
          STRONG
        </div>
      )}
    </div>
  );
};

// PERFORMANCE WIDGET
const PerformanceWidget = ({ theme, token, isMobile }) => {
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPerformance();
  }, [token]);

  const loadPerformance = async () => {
    if (!token) return;
    
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/model-performance`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.metrics || data.sample_size) {
        setPerformance(data.metrics || data);
      }
    } catch (error) {
      console.error('Failed to load performance:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!performance || !performance.sample_size) return null;

  const StatBox = ({ label, value }) => (
    <div style={{
      padding: isMobile ? 10 : 12,
      backgroundColor: theme.bg.tertiary,
      borderRadius: 8,
      textAlign: 'center'
    }}>
      <div style={{
        fontSize: isMobile ? 10 : 11,
        color: theme.text.secondary,
        marginBottom: 4
      }}>
        {label}
      </div>
      <div style={{
        fontSize: isMobile ? 16 : 18,
        fontWeight: 700,
        color: theme.text.primary
      }}>
        {value}
      </div>
    </div>
  );

  return (
    <div style={{
      backgroundColor: theme.bg.secondary,
      borderRadius: 12,
      padding: isMobile ? 16 : 20,
      marginTop: 16
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16
      }}>
        <div style={{
          fontSize: isMobile ? 14 : 16,
          fontWeight: 700,
          color: theme.text.primary
        }}>
          Your Accuracy Stats
        </div>
        <button
          onClick={loadPerformance}
          style={{
            background: 'none',
            border: 'none',
            color: theme.colors.primary,
            cursor: 'pointer',
            padding: 4
          }}
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3, 1fr)',
        gap: 12
      }}>
        <StatBox label="Predictions" value={performance.sample_size} />
        <StatBox label="Avg Error" value={`±${performance.points_mae}`} />
        <StatBox label="Over/Under" value={performance.over_under_accuracy} />
        <StatBox label="Within 2" value={performance.within_2_points} />
        <StatBox label="Within 5" value={performance.within_5_points} />
        <StatBox label="High Conf" value={performance.high_confidence_accuracy} />
      </div>
    </div>
  );
};

// ============================================
// AUTH CONTEXT & PROVIDERS
// ============================================
const AuthContext = React.createContext();

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('beat_odds_user');
    const token = localStorage.getItem('beat_odds_token');
    return saved && token ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(localStorage.getItem('beat_odds_token'));
  const [loading, setLoading] = useState(false);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      localStorage.setItem('beat_odds_token', data.token);
      localStorage.setItem('beat_odds_user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (email, password, username) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, username })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      localStorage.setItem('beat_odds_token', data.token);
      localStorage.setItem('beat_odds_user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('beat_odds_token');
    localStorage.removeItem('beat_odds_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => React.useContext(AuthContext);

// ============================================
// LOGIN MODAL
// ============================================
const LoginModal = ({ isOpen, onClose, isDark, theme }) => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, password, username);
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000,
      padding: '12px'
    }}>
      <div style={{
        backgroundColor: theme.bg.elevated,
        borderRadius: 16,
        padding: 32,
        maxWidth: 'min(100%, 440px)',
        width: '100%',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
        border: `1px solid ${theme.border.default}`,
        maxHeight: '85vh',
        overflowY: 'auto'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 24
        }}>
          <h2 style={{
            margin: 0,
            fontSize: 24,
            fontWeight: 700,
            color: theme.text.primary
          }}>
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: 28,
              cursor: 'pointer',
              color: theme.text.secondary,
              padding: 0,
              lineHeight: 1
            }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div style={{ marginBottom: 16 }}>
              <label style={{
                display: 'block',
                marginBottom: 8,
                fontSize: 14,
                fontWeight: 600,
                color: theme.text.primary
              }}>
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={{
                  width: '100%',
                  padding: 10,
                  backgroundColor: theme.bg.secondary,
                  border: `1px solid ${theme.border.default}`,
                  borderRadius: 8,
                  color: theme.text.primary,
                  fontSize: 16,
                  outline: 'none',
                  boxSizing: 'border-box',
                  minHeight: 44,
                  WebkitAppearance: 'none',
                  appearance: 'none'
                }}
                required
              />
            </div>
          )}

          <div style={{ marginBottom: 16 }}>
            <label style={{
              display: 'block',
              marginBottom: 8,
              fontSize: 14,
              fontWeight: 600,
              color: theme.text.primary
            }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: 10,
                backgroundColor: theme.bg.secondary,
                border: `1px solid ${theme.border.default}`,
                borderRadius: 8,
                color: theme.text.primary,
                fontSize: 16,
                outline: 'none',
                boxSizing: 'border-box',
                minHeight: 44,
                WebkitAppearance: 'none',
                appearance: 'none'
              }}
              required
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{
              display: 'block',
              marginBottom: 8,
              fontSize: 14,
              fontWeight: 600,
              color: theme.text.primary
            }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: '100%',
                padding: 10,
                backgroundColor: theme.bg.secondary,
                border: `1px solid ${theme.border.default}`,
                borderRadius: 8,
                color: theme.text.primary,
                fontSize: 16,
                outline: 'none',
                boxSizing: 'border-box',
                minHeight: 44,
                WebkitAppearance: 'none',
                appearance: 'none'
              }}
              required
            />
          </div>

          {error && (
            <div style={{
              padding: 10,
              backgroundColor: `${theme.colors.danger}20`,
              border: `1px solid ${theme.colors.danger}`,
              borderRadius: 8,
              marginBottom: 16,
              color: theme.colors.danger,
              fontSize: 13
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: 10,
              backgroundColor: theme.colors.primary,
              color: 'white',
              border: 'none',
              borderRadius: 8,
              fontSize: 15,
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              transition: 'all 0.2s',
              minHeight: 44
            }}
          >
            {loading ? 'Please wait...' : (mode === 'login' ? 'Sign In' : 'Create Account')}
          </button>
        </form>

        <div style={{
          marginTop: 20,
          textAlign: 'center',
          fontSize: 14,
          color: theme.text.secondary
        }}>
          {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: theme.colors.primary,
              cursor: 'pointer',
              fontWeight: 600,
              padding: 0,
              fontSize: 14
            }}
          >
            {mode === 'login' ? 'Sign Up' : 'Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================
// USER NAV COMPONENT
// ============================================
const UserNav = ({ isDark, theme }) => {
  const { user, logout } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  if (!user) {
    return (
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => setShowAuth(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 16px',
            backgroundColor: theme.colors.primary,
            color: 'white',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            minHeight: 44
          }}
        >
          <LogIn size={16} /> <span>Login</span>
        </button>
        <LoginModal isOpen={showAuth} onClose={() => setShowAuth(false)} isDark={isDark} theme={theme} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 12px',
        backgroundColor: theme.bg.secondary,
        borderRadius: 6,
        border: `1px solid ${theme.border.default}`,
        fontSize: 12,
        minHeight: 44,
        justifyContent: 'center'
      }}>
        <User size={14} />
      </div>

      <button
        onClick={logout}
        style={{
          padding: '8px 12px',
          border: `1px solid ${theme.border.default}`,
          backgroundColor: 'transparent',
          color: theme.text.secondary,
          borderRadius: 6,
          cursor: 'pointer',
          fontSize: 12,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          minHeight: 44
        }}
      >
        <LogOut size={14} />
      </button>
    </div>
  );
};

// Get player headshot from backend
const getPlayerHeadshot = (playerId) => {
  return `${API_BASE_URL}/api/player-headshot/${playerId}`;
};

// Get team logo from NBA CDN
const getTeamLogo = (teamAbbr) => {
  if (!teamAbbr) return '';
  // NBA CDN team logos
  return `https://cdn.nba.com/logos/nba/${teamAbbr}/primary/L/logo.svg`;
};

// Team abbreviation helper (if needed)
const getTeamAbbrFromName = (teamName) => {
  const abbrevMap = {
    'Atlanta Hawks': '1610612737',
    'Boston Celtics': '1610612738',
    'Brooklyn Nets': '1610612751',
    'Charlotte Hornets': '1610612766',
    'Chicago Bulls': '1610612741',
    'Cleveland Cavaliers': '1610612739',
    'Dallas Mavericks': '1610612742',
    'Denver Nuggets': '1610612743',
    'Detroit Pistons': '1610612765',
    'Golden State Warriors': '1610612744',
    'Houston Rockets': '1610612745',
    'Indiana Pacers': '1610612754',
    'Los Angeles Clippers': '1610612746',
    'Los Angeles Lakers': '1610612747',
    'Memphis Grizzlies': '1610612763',
    'Miami Heat': '1610612748',
    'Milwaukee Bucks': '1610612749',
    'Minnesota Timberwolves': '1610612750',
    'New Orleans Pelicans': '1610612740',
    'New York Knicks': '1610612752',
    'Oklahoma City Thunder': '1610612760',
    'Orlando Magic': '1610612753',
    'Philadelphia 76ers': '1610612755',
    'Phoenix Suns': '1610612756',
    'Portland Trail Blazers': '1610612757',
    'Sacramento Kings': '1610612758',
    'San Antonio Spurs': '1610612759',
    'Toronto Raptors': '1610612761',
    'Utah Jazz': '1610612762',
    'Washington Wizards': '1610612764'
  };
  return abbrevMap[teamName] || '';
};

// Generate player initials for fallback display
const getPlayerInitials = (playerName) => {
  if (!playerName) return '?';
  const names = playerName.trim().split(' ');
  if (names.length >= 2) {
    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
  }
  return playerName.substring(0, 2).toUpperCase();
};

// Simple image error handler
const handlePlayerImageError = (e, playerId, playerName, theme) => {
  const img = e.target;
  const parent = img.parentElement;
  const initials = getPlayerInitials(playerName);
  const size = parent.offsetWidth;
  
  parent.innerHTML = `
    <div style="
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, ${theme.colors.primary} 0%, ${theme.colors.secondary} 100%);
      color: white;
      font-weight: 700;
      font-size: ${size > 80 ? '32px' : '18px'};
      border-radius: 12px;
    ">
      ${initials}
    </div>
  `;
};

// ============================================
// MODERN NBA-INSPIRED COLOR SCHEME
// ============================================
const THEME = {
  dark: {
    bg: {
      primary: '#0D1117',
      secondary: '#161B22',
      tertiary: '#1C2128',
      elevated: '#22272E',
      overlay: 'rgba(13, 17, 23, 0.95)'
    },
    text: {
      primary: '#E6EDF3',
      secondary: '#7D8590',
      tertiary: '#484F58',
      accent: '#58A6FF'
    },
    border: {
      default: '#30363D',
      muted: '#21262D',
      strong: '#484F58'
    },
    colors: {
      primary: '#2EA043',
      secondary: '#1F6FEB',
      warning: '#D29922',
      danger: '#F85149',
      success: '#3FB950',
      info: '#58A6FF',
      purple: '#BC8CFF',
      orange: '#FFA657'
    }
  },
  light: {
    bg: {
      primary: '#FFFFFF',
      secondary: '#F6F8FA',
      tertiary: '#EAEEF2',
      elevated: '#FFFFFF',
      overlay: 'rgba(255, 255, 255, 0.95)'
    },
    text: {
      primary: '#24292F',
      secondary: '#57606A',
      tertiary: '#6E7781',
      accent: '#0969DA'
    },
    border: {
      default: '#D0D7DE',
      muted: '#D8DEE4',
      strong: '#6E7781'
    },
    colors: {
      primary: '#1A7F37',
      secondary: '#0969DA',
      warning: '#BF8700',
      danger: '#CF222E',
      success: '#1A7F37',
      info: '#0969DA',
      purple: '#8250DF',
      orange: '#BC4C00'
    }
  }
};

const TEAM_COLORS = {
  'Atlanta Hawks': '#E03A3E', 'Boston Celtics': '#007A33', 'Brooklyn Nets': '#000000',
  'Charlotte Hornets': '#1D1160', 'Chicago Bulls': '#CE1141', 'Cleveland Cavaliers': '#860038',
  'Dallas Mavericks': '#00538C', 'Denver Nuggets': '#0E2240', 'Detroit Pistons': '#C8102E',
  'Golden State Warriors': '#1D428A', 'Houston Rockets': '#CE1141', 'Indiana Pacers': '#002D62',
  'Los Angeles Clippers': '#C8102E', 'Los Angeles Lakers': '#552583', 'Memphis Grizzlies': '#5D76A9',
  'Miami Heat': '#98002E', 'Milwaukee Bucks': '#00471B', 'Minnesota Timberwolves': '#0C2340',
  'New Orleans Pelicans': '#0C2340', 'New York Knicks': '#006BB6', 'Oklahoma City Thunder': '#007AC1',
  'Orlando Magic': '#0077C0', 'Philadelphia 76ers': '#006BB6', 'Phoenix Suns': '#1D1160',
  'Portland Trail Blazers': '#E03A3E', 'Sacramento Kings': '#5A2D81', 'San Antonio Spurs': '#C4CED4',
  'Toronto Raptors': '#CE1141', 'Utah Jazz': '#002B5C', 'Washington Wizards': '#002B5C'
};

// ============================================
// MAIN APP COMPONENT
// ============================================
const BeatTheOdds = () => {
  const { user, token } = useAuth();
  
  const [isDark, setIsDark] = useState(false);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [selectedPlayerName, setSelectedPlayerName] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [selectedPlayerTeam, setSelectedPlayerTeam] = useState('');
  const [opponentTeam, setOpponentTeam] = useState('');
  const [players, setPlayers] = useState([]);
  const [allPlayers, setAllPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [predictions, setPredictions] = useState(null);
  const [reasoning, setReasoning] = useState(null);
  const [confidence, setConfidence] = useState(null);
  const [lastNGames, setLastNGames] = useState(10);
  const [minutesPerGame, setMinutesPerGame] = useState(32);
  const [expandedFactor, setExpandedFactor] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [favorites, setFavorites] = useState([]);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedStats, setSelectedStats] = useState(['PTS', 'REB', 'AST']);
  const [bettingLines, setBettingLines] = useState({
    PTS: null, REB: null, AST: null, FG3M: null, STL: null, BLK: null
  });
  const [pickHistory, setPickHistory] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // NEW: Upcoming Games State
  const [upcomingGames, setUpcomingGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState(null);
  const [gameDetailView, setGameDetailView] = useState(false);
  const [homeRoster, setHomeRoster] = useState([]);
  const [awayRoster, setAwayRoster] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [mainView, setMainView] = useState('search'); // NEW: 'search' or 'upcoming-games'
  const [gameModalPlayer, setGameModalPlayer] = useState(null); // Player selected within game modal
  const [gameModalPredictions, setGameModalPredictions] = useState(null);
  const [gameModalLoading, setGameModalLoading] = useState(false);

  // ===== ENHANCED: New State Variables =====
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);


  // RESPONSIVE HELPER
  const isMobile = windowWidth < 768;

  const theme = isDark ? THEME.dark : THEME.light;

  // Track window resizes
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Load saved preferences
  useEffect(() => {
    const savedDark = localStorage.getItem('beatTheOdds_darkMode');
    const savedFavorites = localStorage.getItem('beatTheOdds_favorites');
    const savedHistory = localStorage.getItem('beatTheOdds_history');
    
    if (savedDark) setIsDark(savedDark === 'true');
    if (savedFavorites) setFavorites(JSON.parse(savedFavorites));
    if (savedHistory) setPickHistory(JSON.parse(savedHistory));
  }, []);

  useEffect(() => {
    localStorage.setItem('beatTheOdds_darkMode', isDark);
    localStorage.setItem('beatTheOdds_favorites', JSON.stringify(favorites));
    localStorage.setItem('beatTheOdds_history', JSON.stringify(pickHistory));
  }, [isDark, favorites, pickHistory]);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setInitialLoading(true);
        await Promise.all([loadTeams(), loadAllPlayers(), loadUpcomingGames()]);
        setError(null);
      } catch (err) {
        setError('Failed to load initial data: ' + err.message);
      } finally {
        setInitialLoading(false);
      }
    };
    loadInitialData();
  }, [token]);

  const loadTeams = async () => {
    try {
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE_URL}/api/teams`, { headers });
      if (!res.ok) throw new Error('Failed to fetch teams');
      const data = await res.json();
      if (data.teams) setTeams(data.teams);
    } catch (err) {
      console.error('Teams error:', err);
      throw err;
    }
  };

  const loadAllPlayers = async () => {
    try {
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE_URL}/api/players`, { headers });
      if (!res.ok) throw new Error('Failed to fetch players');
      const data = await res.json();
      
      // Updated to match the server's response format: { players: [...], count: ... }
      if (data.players && Array.isArray(data.players)) {
        setAllPlayers(data.players);
      }
    } catch (err) {
      console.error('Players error:', err);
      throw err;
    }
  };

  // NEW: Load Upcoming Games
  const loadUpcomingGames = async () => {
    try {
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE_URL}/api/upcoming-games`, { headers });
      if (!res.ok) throw new Error('Failed to fetch games');
      const data = await res.json();
      if (data.games) setUpcomingGames(data.games);
    } catch (err) {
      console.error('Upcoming games error:', err);
    }
  };

  // NEW: Load Team Roster
  const loadTeamRoster = async (teamAbbr, isHome) => {
    try {
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE_URL}/api/team-roster/${teamAbbr}`, { headers });
      if (!res.ok) throw new Error('Failed to fetch roster');
      const data = await res.json();
      if (isHome) {
        setHomeRoster(data.roster || []);
      } else {
        setAwayRoster(data.roster || []);
      }
    } catch (err) {
      console.error('Roster error:', err);
    }
  };

  // NEW: Get team abbreviation lookup
  const getTeamAbbr = (teamName) => {
    const abbrs = {
      'Atlanta Hawks': 'ATL', 'Boston Celtics': 'BOS', 'Brooklyn Nets': 'BKN',
      'Charlotte Hornets': 'CHA', 'Chicago Bulls': 'CHI', 'Cleveland Cavaliers': 'CLE',
      'Dallas Mavericks': 'DAL', 'Denver Nuggets': 'DEN', 'Detroit Pistons': 'DET',
      'Golden State Warriors': 'GSW', 'Houston Rockets': 'HOU', 'Indiana Pacers': 'IND',
      'Los Angeles Clippers': 'LAC', 'Los Angeles Lakers': 'LAL', 'Memphis Grizzlies': 'MEM',
      'Miami Heat': 'MIA', 'Milwaukee Bucks': 'MIL', 'Minnesota Timberwolves': 'MIN',
      'New Orleans Pelicans': 'NOP', 'New York Knicks': 'NYK', 'Oklahoma City Thunder': 'OKC',
      'Orlando Magic': 'ORL', 'Philadelphia 76ers': 'PHI', 'Phoenix Suns': 'PHX',
      'Portland Trail Blazers': 'POR', 'Sacramento Kings': 'SAC', 'San Antonio Spurs': 'SAS',
      'Toronto Raptors': 'TOR', 'Utah Jazz': 'UTA', 'Washington Wizards': 'WAS'
    };
    return abbrs[teamName] || '';
  };

  // NEW: Handle Game Selection
  const handleGameSelect = async (game) => {
    setSelectedGame(game);
    setGameDetailView(true);
    setRosterLoading(true);

    try {
      const homeAbbr = getTeamAbbr(game.homeTeam);
      const awayAbbr = getTeamAbbr(game.awayTeam);

      await Promise.all([
        loadTeamRoster(homeAbbr, true),
        loadTeamRoster(awayAbbr, false)
      ]);
    } catch (err) {
      console.error('Error loading rosters:', err);
    } finally {
      setRosterLoading(false);
    }
  };

  // NEW: Handle Player Selection from Game
  const handlePlayerSelectFromGame = async (player, opponent) => {
    setGameModalPlayer(player);
    setGameModalLoading(true);
    setGameModalPredictions(null);
    
    try {
      // Load player game logs first
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const gameLogRes = await fetch(`${API_BASE_URL}/api/playergamelog?playerId=${player.id}`, { headers });
      if (!gameLogRes.ok) throw new Error('Failed to fetch player data');
      const gameLogData = await gameLogRes.json();
      
      let avgMinutes = 0;
      if (gameLogData.gameLogs && gameLogData.gameLogs.length > 0) {
        const gameLogs = gameLogData.gameLogs;
        avgMinutes = gameLogs.reduce((s, g) => s + (g.minutes || 0), 0) / gameLogs.length;

        // Calculate season averages from game logs
        const seasonStats = {
          avgPoints: gameLogs.reduce((s, g) => s + (g.points || 0), 0) / gameLogs.length,
          avgRebounds: gameLogs.reduce((s, g) => s + (g.rebounds || 0), 0) / gameLogs.length,
          avgAssists: gameLogs.reduce((s, g) => s + (g.assists || 0), 0) / gameLogs.length,
          avgFg3m: gameLogs.reduce((s, g) => s + (g.fg3m || 0), 0) / gameLogs.length,
          avgSteals: gameLogs.reduce((s, g) => s + (g.steals || 0), 0) / gameLogs.length,
          avgBlocks: gameLogs.reduce((s, g) => s + (g.blocks || 0), 0) / gameLogs.length,
        };

        // Update player with calculated stats
        setGameModalPlayer({ ...player, seasonStats, gameLogs });
        
        // Load predictions
        const predRes = await fetch(
          `${API_BASE_URL}/api/predictions?playerId=${player.id}&opponentTeam=${encodeURIComponent(opponent)}&lastNGames=${lastNGames}&minutesPerGame=${Math.round(avgMinutes) || 32}`,
          { headers }
        );
        
        if (!predRes.ok) throw new Error('Failed to fetch predictions');
        const predData = await predRes.json();
        
        // Debug logging
        console.log('=== PREDICTION DATA DEBUG ===');
        console.log('Full response:', predData);
        console.log('Predictions:', predData.predictions);
        console.log('Confidence:', predData.confidence);
        console.log('Confidence.overall:', predData.confidence?.overall);
        console.log('Confidence.score:', predData.confidence?.score);
        console.log('Reasoning:', predData.reasoning);
        console.log('============================');
        
        // Validate predictions data
        if (predData && predData.predictions) {
          setGameModalPredictions({
            predictions: predData.predictions,
            reasoning: predData.reasoning || {},
            confidence: predData.confidence || { overall: 0, level: 'Unknown' },
            gameLogs,
            avgMinutes: Math.round(avgMinutes) || 32
          });
        } else {
          throw new Error('Invalid prediction data received');
        }
      } else {
        throw new Error('No game logs available for this player');
      }
    } catch (err) {
      console.error('Error loading player data:', err);
      setError('Failed to load player data: ' + err.message);
      // Set error state in predictions to show error message
      setGameModalPredictions({
        error: err.message,
        predictions: null
      });
    } finally {
      setGameModalLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.length >= 2) {
        const filtered = allPlayers.filter(p => 
          p.name.toLowerCase().includes(searchQuery.toLowerCase())
        ).slice(0, 15);
        setPlayers(filtered);
      } else {
        setPlayers([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, allPlayers]);

  // ===== ENHANCED: Notification Polling =====
  useEffect(() => {
    if (user && token) {
      const pollNotifications = async () => {
        try {
          const res = await fetch(`${API_BASE_URL}/api/notifications`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await res.json();
          const unread = data.notifications?.filter(n => !n.read).length || 0;
          setUnreadCount(unread);
        } catch (error) {
          console.error('Failed to poll notifications:', error);
        }
      };
      
      pollNotifications();
      const interval = setInterval(pollNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user, token]);

  // ===== ENHANCED: Favorite Management =====
  const checkIfFavorite = useCallback(async () => {
    if (!user || !token || !selectedPlayerId) {
      setIsFavorite(false);
      return;
    }
    
    try {
      const res = await fetch(`${API_BASE_URL}/api/favorites`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      const isFav = data.favorites?.some(f => f.player_id === selectedPlayerId);
      setIsFavorite(isFav);
    } catch (error) {
      console.error('Failed to check favorite:', error);
    }
  }, [user, token, selectedPlayerId]);

  useEffect(() => {
    checkIfFavorite();
  }, [checkIfFavorite]);

  const toggleFavorite = useCallback(async () => {
    if (!user || !token) {
      setError('Please login to save favorites');
      return;
    }

    try {
      if (isFavorite) {
        await fetch(`${API_BASE_URL}/api/favorites/${selectedPlayerId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
        setIsFavorite(false);
      } else {
        await fetch(`${API_BASE_URL}/api/favorites`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            playerId: selectedPlayerId,
            playerName: selectedPlayerName,
            notes: ''
          })
        });
        setIsFavorite(true);
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
      setError('Failed to update favorite');
    }
  }, [user, token, selectedPlayerId, selectedPlayerName, isFavorite]);


  const loadPlayerData = async (playerId, playerName, playerTeam) => {
    setLoading(true);
    setError(null);
    
    try {
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE_URL}/api/playergamelog?playerId=${playerId}`, { headers });
      if (!res.ok) throw new Error('Failed to fetch player data');
      const data = await res.json();

      if (data.gameLogs) {
        const gameLogs = data.gameLogs;
        const avgMinutes = gameLogs.reduce((s, g) => s + g.minutes, 0) / gameLogs.length;

        const stats = {
          avgPoints: gameLogs.reduce((s, g) => s + g.points, 0) / gameLogs.length,
          avgRebounds: gameLogs.reduce((s, g) => s + g.rebounds, 0) / gameLogs.length,
          avgAssists: gameLogs.reduce((s, g) => s + g.assists, 0) / gameLogs.length,
          avgFg3m: gameLogs.reduce((s, g) => s + g.fg3m, 0) / gameLogs.length,
          avgSteals: gameLogs.reduce((s, g) => s + g.steals, 0) / gameLogs.length,
          avgBlocks: gameLogs.reduce((s, g) => s + g.blocks, 0) / gameLogs.length,
          avgMinutes,
          gamesPlayed: gameLogs.length
        };

        setSelectedPlayer({ id: playerId, name: playerName, gameLogs, stats });
        setSelectedPlayerId(playerId);
        setSelectedPlayerName(playerName);
        setSelectedPlayerTeam(playerTeam);
        setMinutesPerGame(Math.round(avgMinutes));
        if (!opponentTeam) setOpponentTeam('');
        setPredictions(null);
        setReasoning(null);
        setBettingLines({ PTS: null, REB: null, AST: null, FG3M: null, STL: null, BLK: null });
        setActiveTab('overview');
      }
    } catch (err) {
      setError('Failed to load player data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadPredictions = useCallback(async () => {
    if (!selectedPlayerId || !opponentTeam) return;

    try {
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      const res = await fetch(
        `${API_BASE_URL}/api/predictions?playerId=${selectedPlayerId}&opponentTeam=${encodeURIComponent(opponentTeam)}&lastNGames=${lastNGames}&minutesPerGame=${minutesPerGame}`,
        { headers }
      );
      
      if (!res.ok) throw new Error('Failed to fetch predictions');
      const data = await res.json();

      if (data.predictions) {
        setPredictions(data.predictions);
        setReasoning(data.reasoning);
        setConfidence(data.confidence);
        setError(null);
      }
    } catch (err) {
      console.error('Predictions error:', err);
      setError('Failed to load predictions: ' + err.message);
    }
  }, [selectedPlayerId, opponentTeam, lastNGames, minutesPerGame, token]);

  useEffect(() => {
    if (selectedPlayerId && opponentTeam) {
      loadPredictions();
    }
  }, [selectedPlayerId, opponentTeam, lastNGames, minutesPerGame, loadPredictions]);

  const handlePlayerSelect = (player) => {
    setSearchQuery('');
    setPlayers([]);
    loadPlayerData(player.id, player.name, player.team);
  };

  const analyzeBet = useCallback((prediction, line, confidence) => {
    if (!line || line === 0) return { 
      recommendation: 'NO LINE', 
      color: theme.text.tertiary, 
      icon: Info,
      reason: 'Set a betting line to analyze',
      edge: '0.0%',
      edgeValue: 0
    };
    
    const difference = ((prediction - line) / line) * 100;
    const confidenceNum = confidence?.overall || 0;
    
    if (Math.abs(difference) < 5 && confidenceNum < 70) {
      return { 
        recommendation: 'AVOID', 
        color: theme.colors.danger,
        icon: XCircle,
        reason: 'Too close to line with low confidence',
        edge: Math.abs(difference).toFixed(1) + '%',
        edgeValue: difference,
        betType: null
      };
    }
    
    if (difference > 15 && confidenceNum >= 75) {
      return { 
        recommendation: 'STRONG OVER', 
        color: theme.colors.success,
        icon: CheckCircle,
        reason: `Prediction ${difference.toFixed(1)}% above line with high confidence`,
        edge: difference.toFixed(1) + '%',
        edgeValue: difference,
        betType: 'OVER'
      };
    }
    
    if (difference < -15 && confidenceNum >= 75) {
      return { 
        recommendation: 'STRONG UNDER', 
        color: theme.colors.success,
        icon: CheckCircle,
        reason: `Prediction ${Math.abs(difference).toFixed(1)}% below line with high confidence`,
        edge: Math.abs(difference).toFixed(1) + '%',
        edgeValue: difference,
        betType: 'UNDER'
      };
    }
    
    if (Math.abs(difference) > 10 && confidenceNum >= 65) {
      const betDirection = difference > 0 ? 'OVER' : 'UNDER';
      return { 
        recommendation: `MODERATE ${betDirection}`, 
        color: theme.colors.warning,
        icon: AlertTriangle,
        reason: `${Math.abs(difference).toFixed(1)}% edge with medium confidence`,
        edge: Math.abs(difference).toFixed(1) + '%',
        edgeValue: difference,
        betType: betDirection
      };
    }
    
    if (Math.abs(difference) > 7) {
      const betDirection = difference > 0 ? 'OVER' : 'UNDER';
      return { 
        recommendation: `RISKY ${betDirection}`, 
        color: theme.colors.warning,
        icon: AlertTriangle,
        reason: 'Edge exists but confidence is limited',
        edge: Math.abs(difference).toFixed(1) + '%',
        edgeValue: difference,
        betType: betDirection
      };
    }
    
    return { 
      recommendation: 'AVOID', 
      color: theme.colors.danger,
      icon: XCircle,
      reason: 'Insufficient edge to justify bet',
      edge: Math.abs(difference).toFixed(1) + '%',
      edgeValue: difference,
      betType: null
    };
  }, [theme]);

  const recentForm = useMemo(() => {
    if (!selectedPlayer || selectedPlayer.gameLogs.length < 5) return null;

    const last5 = selectedPlayer.gameLogs.slice(0, 5);
    const prev5 = selectedPlayer.gameLogs.slice(5, 10);

    const last5Avg = last5.reduce((s, g) => s + g.points, 0) / last5.length;
    const prev5Avg = prev5.length > 0 ? prev5.reduce((s, g) => s + g.points, 0) / prev5.length : last5Avg;

    const trend = last5Avg > prev5Avg ? 'up' : 'down';
    const trendPercent = Math.abs(((last5Avg - prev5Avg) / prev5Avg) * 100);

    return {
      last5Avg: last5Avg.toFixed(1),
      prev5Avg: prev5Avg.toFixed(1),
      trend,
      trendPercent: trendPercent.toFixed(1)
    };
  }, [selectedPlayer]);

  const barChartData = useMemo(() => {
    if (!selectedPlayer || !predictions) return [];

    return [
      { stat: 'Points', predicted: parseFloat(predictions.PTS.toFixed(1)), average: parseFloat(selectedPlayer.stats.avgPoints.toFixed(1)), line: bettingLines.PTS || 0 },
      { stat: 'Rebounds', predicted: parseFloat(predictions.REB.toFixed(1)), average: parseFloat(selectedPlayer.stats.avgRebounds.toFixed(1)), line: bettingLines.REB || 0 },
      { stat: 'Assists', predicted: parseFloat(predictions.AST.toFixed(1)), average: parseFloat(selectedPlayer.stats.avgAssists.toFixed(1)), line: bettingLines.AST || 0 },
      { stat: '3PM', predicted: parseFloat(predictions.FG3M.toFixed(1)), average: parseFloat(selectedPlayer.stats.avgFg3m.toFixed(1)), line: bettingLines.FG3M || 0 },
      { stat: 'Steals', predicted: parseFloat(predictions.STL.toFixed(1)), average: parseFloat(selectedPlayer.stats.avgSteals.toFixed(1)), line: bettingLines.STL || 0 },
      { stat: 'Blocks', predicted: parseFloat(predictions.BLK.toFixed(1)), average: parseFloat(selectedPlayer.stats.avgBlocks.toFixed(1)), line: bettingLines.BLK || 0 }
    ];
  }, [selectedPlayer, predictions, bettingLines]);

  const lineChartData = useMemo(() => {
    if (!selectedPlayer) return [];
    
    return selectedPlayer.gameLogs.slice(0, 15).reverse().map((game, idx) => ({
      game: `G${idx + 1}`,
      points: game.points,
      rebounds: game.rebounds,
      assists: game.assists
    }));
  }, [selectedPlayer]);

  const radarData = useMemo(() => {
    if (!selectedPlayer || !predictions) return [];

    const maxPoints = Math.max(predictions.PTS, selectedPlayer.stats.avgPoints);
    const maxReb = Math.max(predictions.REB, selectedPlayer.stats.avgRebounds);
    const maxAst = Math.max(predictions.AST, selectedPlayer.stats.avgAssists);

    return [
      { category: 'Points', predicted: (predictions.PTS / maxPoints) * 100, average: (selectedPlayer.stats.avgPoints / maxPoints) * 100 },
      { category: 'Rebounds', predicted: (predictions.REB / maxReb) * 100, average: (selectedPlayer.stats.avgRebounds / maxReb) * 100 },
      { category: 'Assists', predicted: (predictions.AST / maxAst) * 100, average: (selectedPlayer.stats.avgAssists / maxAst) * 100 },
      { category: '3PM', predicted: (predictions.FG3M / Math.max(predictions.FG3M, selectedPlayer.stats.avgFg3m)) * 100, average: (selectedPlayer.stats.avgFg3m / Math.max(predictions.FG3M, selectedPlayer.stats.avgFg3m)) * 100 },
      { category: 'Steals', predicted: (predictions.STL / Math.max(predictions.STL, selectedPlayer.stats.avgSteals)) * 100, average: (selectedPlayer.stats.avgSteals / Math.max(predictions.STL, selectedPlayer.stats.avgSteals)) * 100 },
    ];
  }, [selectedPlayer, predictions]);

  const bettingRecommendations = useMemo(() => {
    if (!predictions || !confidence) return [];

// ============================================
// FULLY WORKING ENHANCED APP.JS - PART 2 OF 3
// ============================================


    const statMap = {
      PTS: { name: 'Points', key: 'PTS' },
      REB: { name: 'Rebounds', key: 'REB' },
      AST: { name: 'Assists', key: 'AST' },
      FG3M: { name: '3-Pointers Made', key: 'FG3M' },
      STL: { name: 'Steals', key: 'STL' },
      BLK: { name: 'Blocks', key: 'BLK' }
    };

    return Object.entries(statMap).map(([key, info]) => {
      const prediction = predictions[key];
      const line = bettingLines[key];
      const analysis = analyzeBet(prediction, line, confidence);

      return {
        stat: info.name,
        key: key,
        prediction: prediction.toFixed(1),
        line: line || null,
        analysis
      };
    }).filter(rec => rec.line !== null);
  }, [predictions, bettingLines, confidence, analyzeBet]);

  const exportToCSV = () => {
    if (!predictions || !selectedPlayer) return;

    const csvData = [
      ['Beat The Odds - Prediction Export'],
      ['Generated:', new Date().toLocaleString()],
      [''],
      ['Player:', selectedPlayerName],
      ['Opponent:', opponentTeam],
      ['Confidence:', `${confidence?.level} (${confidence?.overall.toFixed(0)}%)`],
      [''],
      ['Stat', 'Prediction', 'Average', 'Betting Line', 'Recommendation', 'Edge'],
      ...bettingRecommendations.map(rec => [
        rec.stat,
        rec.prediction,
        selectedPlayer.stats[`avg${rec.key === 'FG3M' ? 'Fg3m' : rec.key.charAt(0) + rec.key.slice(1).toLowerCase()}`]?.toFixed(1) || 'N/A',
        rec.line || 'Not Set',
        rec.analysis.recommendation,
        rec.analysis.edge
      ])
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedPlayerName.replace(/ /g, '_')}_props_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const winRate = useMemo(() => {
    if (pickHistory.length === 0) return { percentage: 0, wins: 0, losses: 0 };
    const wins = pickHistory.filter(p => p.result === 'win').length;
    const losses = pickHistory.filter(p => p.result === 'loss').length;
    return {
      percentage: ((wins / pickHistory.length) * 100).toFixed(1),
      wins,
      losses
    };
  }, [pickHistory]);

  const factorExplanations = {
    'Historical Data': {
      title: 'Historical Data',
      why: 'Baseline performance tracking',
      explanation: 'This model uses the player\'s actual game logs to establish average performance levels across all tracked statistics.',
      formula: 'Average = Sum of all games / Total games played',
      impact: '+5-10%'
    },
    'Recent Consistency': {
      title: 'Recent Consistency',
      why: 'Current form matters more than season average',
      explanation: 'Players perform differently at different times in the season. We weight recent games (last 5-10) more heavily to capture current form.',
      formula: 'Recency Score = (Last 5 Avg / Season Avg) × 100%',
      impact: '+8-15%'
    },
    'Home/Away Effect': {
      title: 'Home/Away Effect',
      why: 'Travel and familiarity impact performance',
      explanation: 'Players typically perform better at home. This adjustment accounts for venue-based performance variations.',
      formula: 'Home Boost = +3.2%, Away Penalty = -2.5%',
      impact: '+3-5%'
    },
    'Minutes Projection': {
      title: 'Minutes Projection',
      why: 'Playing time directly correlates with production',
      explanation: 'Player output scales with minutes played. More minutes = more opportunities for stats.',
      formula: 'Adjusted Stats = Base Avg × (Projected Mins / Season Avg Mins)',
      impact: '+10-20%'
    },
    'Opponent Defense': {
      title: 'Opponent Defense Rating',
      why: 'Not all defenses are equal',
      explanation: 'We analyze how the opponent defends the specific stat (points, rebounds, assists). Weaker defenses allow more production.',
      formula: 'Matchup Adjustment = (Opp Def Rating - League Avg) / League Avg × 8%',
      impact: '+5-12%'
    },
    'Pace of Play': {
      title: 'Pace of Play',
      why: 'Game speed affects volume stats',
      explanation: 'Teams with faster pace generate more possessions, leading to higher volume stats like points and rebounds.',
      formula: 'Pace Factor = (Game Pace / Season Pace) × 4%',
      impact: '+3-7%'
    },
    'Rest Days': {
      title: 'Rest & Back-to-Backs',
      why: 'Fatigue significantly impacts performance',
      explanation: 'Players rested and not on back-to-back games perform ~5-8% better. Tired players underperform.',
      formula: 'Rest Bonus = +5% (if 2+ days), Fatigue Penalty = -7% (if b2b)',
      impact: '+5-7% or -7%'
    },
    'Injury Factors': {
      title: 'Injury Status',
      why: 'Even minor injuries reduce performance',
      explanation: 'Returning from injury or playing through pain typically reduces output by 10-15% until fully healthy.',
      formula: 'Injury Penalty = -10% to -15% (depending on severity)',
      impact: '-10-15%'
    }
  };

  if (initialLoading) {
    return (
      <div style={{ 
        backgroundColor: theme.bg.primary, 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        color: theme.text.primary 
      }}>
        <div style={{ textAlign: 'center' }}>
          <Loader size={48} style={{ margin: '0 auto 16px', animation: 'spin 1s linear infinite', color: theme.colors.primary }} />
          <p style={{ fontSize: 20, fontWeight: 'bold' }}>Loading Beat The Odds...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: theme.bg.primary, color: theme.text.primary, minHeight: '100vh', transition: 'all 0.3s' }}>
      {/* ============================================
          HEADER WITH PROPER VISUAL HIERARCHY
          ============================================ */}
      <header style={{ 
        background: theme.bg.elevated,
        borderBottom: `1px solid ${theme.border.default}`, 
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        boxShadow: '0 1px 0 rgba(0, 0, 0, 0.1)',
        padding: isMobile ? '12px 16px' : '20px 32px'
      }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: isMobile ? '12px' : '32px', minHeight: 56, flexWrap: 'wrap', width: '100%' }}>
          {/* Logo and Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '12px' : '20px' }}>
            <div style={{
              width: isMobile ? '40px' : '56px',
              height: isMobile ? '40px' : '56px',
              borderRadius: '8px',
              background: `linear-gradient(135deg, ${theme.colors.primary} 0%, ${theme.colors.secondary} 100%)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Target size={isMobile ? 20 : 28} color="white" />
            </div>
            <div>
              <h1 style={{ 
                margin: 0, 
                fontSize: isMobile ? '18px' : '28px',
                fontWeight: 700,
                color: theme.text.primary
              }}>
                Beat The Odds
              </h1>
              <p style={{ 
                margin: 0, 
                fontSize: isMobile ? '10px' : '12px',
                color: theme.text.secondary,
                fontWeight: 500
              }}>
                NBA Props
              </p>
            </div>
          </div>
          
          {/* Quick Stats - Hidden on mobile */}
          {pickHistory.length > 0 && !isMobile && (
            <div style={{
              display: 'flex',
              gap: '32px',
              paddingLeft: '32px',
              borderLeft: `1px solid ${theme.border.default}`
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: theme.text.secondary, marginBottom: 4 }}>
                  Win Rate
                </div>
                <div style={{
                  fontSize: '20px',
                  fontWeight: 700,
                  color: parseFloat(winRate.percentage) >= 60 ? theme.colors.success : theme.colors.warning
                }}>
                  {winRate.percentage}%
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: theme.text.secondary, marginBottom: 4 }}>
                  Record
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: theme.text.primary }}>
                  {winRate.wins}W-{winRate.losses}L
                </div>
              </div>
            </div>
          )}

          {/* Theme Toggle & Auth */}
          <div style={{ display: 'flex', gap: isMobile ? '8px' : '16px', alignItems: 'center' }}>
            <button
              onClick={() => setIsDark(!isDark)}
              style={{
                background: 'transparent',
                border: `1px solid ${theme.border.default}`,
                padding: '8px 12px',
                borderRadius: 6,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                minHeight: 44,
                minWidth: 44,
                justifyContent: 'center'
              }}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <UserNav isDark={isDark} theme={theme} />
          </div>
        </div>
      </header>

      {/* NEW: MAIN TAB NAVIGATION */}
      <div style={{
        backgroundColor: theme.bg.elevated,
        borderBottom: `1px solid ${theme.border.default}`,
        padding: isMobile ? '8px 16px' : '12px 32px',
        display: 'flex',
        gap: '8px'
      }}>
        <button
          onClick={() => {
            setMainView('upcoming-games');
            setSelectedPlayer(null);
          }}
          style={{
            padding: isMobile ? '6px 12px' : '8px 16px',
            border: 'none',
            borderRadius: '6px',
            backgroundColor: mainView === 'upcoming-games' ? theme.colors.primary : 'transparent',
            color: mainView === 'upcoming-games' ? 'white' : theme.text.secondary,
            cursor: 'pointer',
            fontSize: isMobile ? '12px' : '14px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            minHeight: 40
          }}
        >
          <Calendar size={16} /> {!isMobile && 'Upcoming Games'}
        </button>
        <button
          onClick={() => {
            setMainView('search');
            setGameDetailView(false);
          }}
          style={{
            padding: isMobile ? '6px 12px' : '8px 16px',
            border: 'none',
            borderRadius: '6px',
            backgroundColor: mainView === 'search' ? theme.colors.primary : 'transparent',
            color: mainView === 'search' ? 'white' : theme.text.secondary,
            cursor: 'pointer',
            fontSize: isMobile ? '12px' : '14px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            minHeight: 40
          }}
        >
          <Search size={16} /> {!isMobile && 'Search Player'}
        </button>
      </div>

      {/* MAIN CONTENT */}
      <div style={{ maxWidth: 1400, margin: '0 auto', padding: isMobile ? '12px' : '32px' }}>
        {mainView === 'upcoming-games' ? (
          // UPCOMING GAMES VIEW
          gameDetailView && selectedGame ? (
            // Game Detail View - Split Layout
            <div>
              <button
                onClick={() => {
                  setGameDetailView(false);
                  setGameModalPlayer(null);
                  setGameModalPredictions(null);
                }}
                style={{
                  padding: '8px 16px',
                  backgroundColor: theme.colors.secondary,
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  minHeight: 40
                }}
              >
                <ChevronRight size={16} style={{ transform: 'rotate(180deg)' }} /> Back to Games
              </button>

              {/* Game Header */}
              <div style={{
                backgroundColor: theme.bg.elevated,
                borderRadius: '12px',
                border: `1px solid ${theme.border.default}`,
                padding: isMobile ? '16px' : '24px',
                marginBottom: isMobile ? '16px' : '24px'
              }}>
                <h2 style={{ fontSize: isMobile ? '20px' : '24px', fontWeight: 700, marginTop: 0, marginBottom: '8px' }}>
                  {selectedGame.homeTeam} vs {selectedGame.awayTeam}
                </h2>
                <p style={{ color: theme.text.secondary, margin: 0, fontSize: isMobile ? '12px' : '14px' }}>
                  {new Date(selectedGame.date).toLocaleDateString()} at {selectedGame.gameTime || 'TBA'}
                </p>
              </div>

              {/* Split Layout: Rosters on Left, Player Analysis on Right */}
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: isMobile ? '1fr' : gameModalPlayer ? '350px 1fr' : '1fr',
                gap: isMobile ? '16px' : '24px',
                alignItems: 'start'
              }}>
                {/* Player Selection Panel */}
                <div style={{
                  backgroundColor: theme.bg.elevated,
                  borderRadius: '12px',
                  border: `1px solid ${theme.border.default}`,
                  padding: isMobile ? '16px' : '20px',
                  maxHeight: isMobile ? 'none' : '80vh',
                  overflowY: 'auto',
                  position: isMobile ? 'relative' : 'sticky',
                  top: isMobile ? '0' : '20px'
                }}>
                  <h3 style={{ 
                    fontSize: isMobile ? '16px' : '18px', 
                    fontWeight: 600, 
                    marginTop: 0,
                    marginBottom: '16px',
                    color: theme.text.primary 
                  }}>
                    Select Player
                  </h3>

                  {/* Home Team Roster */}
                  <div style={{ marginBottom: '24px' }}>
                    <h4 style={{ 
                      fontSize: isMobile ? '13px' : '14px', 
                      fontWeight: 600, 
                      marginBottom: '12px', 
                      color: theme.colors.primary,
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      {selectedGame.homeTeam}
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {rosterLoading ? (
                        <div style={{ padding: '20px', textAlign: 'center' }}>
                          <Loader size={20} color={theme.colors.primary} style={{ animation: 'spin 1s linear infinite' }} />
                          <p style={{ color: theme.text.secondary, fontSize: '12px', marginTop: '8px' }}>Loading roster...</p>
                        </div>
                      ) : homeRoster.length > 0 ? (
                        homeRoster.map(player => (
                          <button
                            key={player.id}
                            onClick={() => handlePlayerSelectFromGame(player, selectedGame.awayTeam)}
                            style={{
                              padding: '10px 12px',
                              backgroundColor: gameModalPlayer?.id === player.id ? theme.colors.primary : theme.bg.secondary,
                              border: `1px solid ${gameModalPlayer?.id === player.id ? theme.colors.primary : theme.border.default}`,
                              borderRadius: '8px',
                              color: gameModalPlayer?.id === player.id ? 'white' : theme.text.primary,
                              cursor: 'pointer',
                              fontSize: isMobile ? '13px' : '14px',
                              fontWeight: gameModalPlayer?.id === player.id ? 600 : 500,
                              textAlign: 'left',
                              transition: 'all 0.2s',
                              minHeight: 40,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px'
                            }}
                            onMouseEnter={(e) => {
                              if (gameModalPlayer?.id !== player.id) {
                                e.currentTarget.style.backgroundColor = theme.bg.tertiary;
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (gameModalPlayer?.id !== player.id) {
                                e.currentTarget.style.backgroundColor = theme.bg.secondary;
                              }
                            }}
                          >
                            <div style={{
                              width: '32px',
                              height: '32px',
                              minWidth: '32px',
                              borderRadius: '50%',
                              overflow: 'hidden',
                              backgroundColor: theme.bg.elevated,
                              border: `2px solid ${gameModalPlayer?.id === player.id ? 'white' : theme.border.default}`
                            }}>
                              <img
                                src={getPlayerHeadshot(player.id)}
                                alt={player.name}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover'
                                }}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextSibling.style.display = 'flex';
                                }}
                              />
                              <div style={{
                                display: 'none',
                                width: '100%',
                                height: '100%',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '10px',
                                fontWeight: 600,
                                color: theme.text.tertiary,
                                backgroundColor: theme.bg.secondary
                              }}>
                                {getPlayerInitials(player.name)}
                              </div>
                            </div>
                            <span style={{ flex: 1 }}>{player.name}</span>
                          </button>
                        ))
                      ) : (
                        <p style={{ color: theme.text.secondary, fontSize: '12px', padding: '8px' }}>No players found</p>
                      )}
                    </div>
                  </div>

                  {/* Away Team Roster */}
                  <div>
                    <h4 style={{ 
                      fontSize: isMobile ? '13px' : '14px', 
                      fontWeight: 600, 
                      marginBottom: '12px', 
                      color: theme.colors.secondary,
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      {selectedGame.awayTeam}
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {rosterLoading ? (
                        <div style={{ padding: '20px', textAlign: 'center' }}>
                          <Loader size={20} color={theme.colors.primary} style={{ animation: 'spin 1s linear infinite' }} />
                          <p style={{ color: theme.text.secondary, fontSize: '12px', marginTop: '8px' }}>Loading roster...</p>
                        </div>
                      ) : awayRoster.length > 0 ? (
                        awayRoster.map(player => (
                          <button
                            key={player.id}
                            onClick={() => handlePlayerSelectFromGame(player, selectedGame.homeTeam)}
                            style={{
                              padding: '10px 12px',
                              backgroundColor: gameModalPlayer?.id === player.id ? theme.colors.primary : theme.bg.secondary,
                              border: `1px solid ${gameModalPlayer?.id === player.id ? theme.colors.primary : theme.border.default}`,
                              borderRadius: '8px',
                              color: gameModalPlayer?.id === player.id ? 'white' : theme.text.primary,
                              cursor: 'pointer',
                              fontSize: isMobile ? '13px' : '14px',
                              fontWeight: gameModalPlayer?.id === player.id ? 600 : 500,
                              textAlign: 'left',
                              transition: 'all 0.2s',
                              minHeight: 40,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px'
                            }}
                            onMouseEnter={(e) => {
                              if (gameModalPlayer?.id !== player.id) {
                                e.currentTarget.style.backgroundColor = theme.bg.tertiary;
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (gameModalPlayer?.id !== player.id) {
                                e.currentTarget.style.backgroundColor = theme.bg.secondary;
                              }
                            }}
                          >
                            <div style={{
                              width: '32px',
                              height: '32px',
                              minWidth: '32px',
                              borderRadius: '50%',
                              overflow: 'hidden',
                              backgroundColor: theme.bg.elevated,
                              border: `2px solid ${gameModalPlayer?.id === player.id ? 'white' : theme.border.default}`
                            }}>
                              <img
                                src={getPlayerHeadshot(player.id)}
                                alt={player.name}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover'
                                }}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextSibling.style.display = 'flex';
                                }}
                              />
                              <div style={{
                                display: 'none',
                                width: '100%',
                                height: '100%',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '10px',
                                fontWeight: 600,
                                color: theme.text.tertiary,
                                backgroundColor: theme.bg.secondary
                              }}>
                                {getPlayerInitials(player.name)}
                              </div>
                            </div>
                            <span style={{ flex: 1 }}>{player.name}</span>
                          </button>
                        ))
                      ) : (
                        <p style={{ color: theme.text.secondary, fontSize: '12px', padding: '8px' }}>No players found</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Player Analysis Panel - Only shown when player selected */}
                {gameModalPlayer && (
                  <div style={{
                    backgroundColor: theme.bg.elevated,
                    borderRadius: '12px',
                    border: `1px solid ${theme.border.default}`,
                    padding: isMobile ? '16px' : '24px',
                    minHeight: '400px'
                  }}>
                    {gameModalLoading ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 20px' }}>
                        <Loader size={40} color={theme.colors.primary} style={{ animation: 'spin 1s linear infinite' }} />
                        <p style={{ color: theme.text.secondary, marginTop: '20px', fontSize: '14px' }}>
                          Loading {gameModalPlayer.name}'s analysis...
                        </p>
                      </div>
                    ) : gameModalPredictions && gameModalPredictions.error ? (
                      <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                        <AlertCircle size={32} color={theme.colors.danger} style={{ marginBottom: '12px' }} />
                        <p style={{ color: theme.colors.danger, fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
                          Error Loading Data
                        </p>
                        <p style={{ color: theme.text.secondary, fontSize: '14px' }}>
                          {gameModalPredictions.error}
                        </p>
                      </div>
                    ) : gameModalPredictions && gameModalPredictions.predictions ? (
                      <div>
                        {/* Player Header */}
                        <div style={{ marginBottom: '24px', paddingBottom: '20px', borderBottom: `1px solid ${theme.border.default}`, display: 'flex', gap: '16px', alignItems: 'start' }}>
                          {/* Player Headshot */}
                          <div style={{
                            width: isMobile ? '70px' : '90px',
                            height: isMobile ? '70px' : '90px',
                            minWidth: isMobile ? '70px' : '90px',
                            borderRadius: '12px',
                            overflow: 'hidden',
                            backgroundColor: theme.bg.secondary,
                            border: `2px solid ${theme.colors.primary}`
                          }}>
                            <img
                              src={getPlayerHeadshot(gameModalPlayer.id)}
                              alt={gameModalPlayer.name}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                            <div style={{
                              display: 'none',
                              width: '100%',
                              height: '100%',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: isMobile ? '24px' : '32px',
                              fontWeight: 700,
                              color: theme.text.tertiary,
                              backgroundColor: theme.bg.secondary
                            }}>
                              {getPlayerInitials(gameModalPlayer.name)}
                            </div>
                          </div>
                          
                          {/* Player Info */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <h3 style={{ fontSize: isMobile ? '20px' : '24px', fontWeight: 700, marginTop: 0, marginBottom: '8px' }}>
                              {gameModalPlayer.name}
                            </h3>
                            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '14px', color: theme.text.secondary }}>
                                {gameModalPlayer.team}
                              </span>
                              <span style={{ color: theme.text.tertiary }}>vs</span>
                              <span style={{ fontSize: '14px', fontWeight: 600, color: theme.colors.primary }}>
                                {gameModalPlayer.id === homeRoster.find(p => p.id === gameModalPlayer.id)?.id ? selectedGame.awayTeam : selectedGame.homeTeam}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Predictions Stats */}
                        {gameModalPredictions.predictions && (
                          <div>
                            <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: theme.text.primary }}>
                              Predicted Stats
                            </h4>
                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
                              {Object.entries(gameModalPredictions.predictions)
                                .filter(([stat, value]) => value != null) // Filter out null/undefined values
                                .map(([stat, value]) => (
                                <div key={stat} style={{
                                  backgroundColor: theme.bg.secondary,
                                  border: `1px solid ${theme.border.default}`,
                                  borderRadius: '8px',
                                  padding: '16px',
                                  textAlign: 'center'
                                }}>
                                  <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: theme.text.secondary, marginBottom: '6px' }}>
                                    {stat}
                                  </div>
                                  <div style={{ fontSize: '24px', fontWeight: 700, color: theme.colors.primary }}>
                                    {value != null && typeof value === 'number' ? value.toFixed(1) : (value || 'N/A')}
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Confidence */}
                            {gameModalPredictions.confidence && (
                              <div style={{
                                backgroundColor: `${theme.colors.success}15`,
                                border: `1px solid ${theme.colors.success}`,
                                borderRadius: '8px',
                                padding: '16px',
                                marginBottom: '24px'
                              }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '14px', fontWeight: 600, color: theme.text.primary }}>
                                    Confidence Level
                                  </span>
                                  <span style={{ fontSize: '18px', fontWeight: 700, color: theme.colors.success }}>
                                    {(() => {
                                      // Backend returns 'overall' not 'score'
                                      const score = gameModalPredictions.confidence.overall || gameModalPredictions.confidence.score;
                                      if (typeof score === 'number') {
                                        // If it's already a percentage (>1), show as is
                                        // If it's a decimal (0-1), multiply by 100
                                        return score > 1 ? `${score.toFixed(0)}%` : `${(score * 100).toFixed(0)}%`;
                                      } else if (typeof score === 'string') {
                                        return score.includes('%') ? score : `${parseFloat(score)}%`;
                                      }
                                      return '0%';
                                    })()}
                                  </span>
                                </div>
                                <div style={{ marginTop: '8px', fontSize: '12px', color: theme.text.secondary }}>
                                  {gameModalPredictions.confidence.level || 'Unknown'}
                                </div>
                              </div>
                            )}

                            {/* Reasoning/Adjustments */}
                            {gameModalPredictions.reasoning && gameModalPredictions.reasoning.adjustments && gameModalPredictions.reasoning.adjustments.length > 0 ? (
                              <div>
                                <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', color: theme.text.primary }}>
                                  Key Factors
                                </h4>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                  {gameModalPredictions.reasoning.adjustments.slice(0, 5).map((adj, idx) => {
                                    // Handle different possible data structures
                                    const factor = adj.factor || adj.name || adj.type || 'Unknown Factor';
                                    
                                    // Try to get impact from the adjustment object first
                                    let impact = typeof adj.impact === 'number' ? adj.impact : parseFloat(adj.impact);
                                    
                                    // If impact is missing, NaN, or 0, try to extract from detail string
                                    if (isNaN(impact) || !impact || impact === 0) {
                                      const detail = adj.detail || adj.description || adj.reason || '';
                                      
                                      // Pattern 1: "Adjustment: X%"
                                      const adjustmentMatch = detail.match(/Adjustment:\s*([+-]?\d+\.?\d*)%/);
                                      
                                      // Pattern 2: "Home: X PPG, Away: Y PPG"
                                      const ppgDiffMatch = detail.match(/Home:\s*(\d+\.?\d*)\s*PPG,?\s*Away:\s*(\d+\.?\d*)\s*PPG/);
                                      
                                      // Pattern 3: "L5: X PPG vs Prev5: Y PPG" (Performance Trend)
                                      const trendMatch = detail.match(/L5:\s*(\d+\.?\d*)\s*PPG\s*vs\s*Prev5:\s*(\d+\.?\d*)\s*PPG/);
                                      
                                      // Pattern 4: "Rating: X" (Defense Rating) - calculate impact from rating
                                      const ratingMatch = detail.match(/Rating:\s*(\d+\.?\d*)\)/);
                                      
                                      // Pattern 5: "Scaling by X%" (Minutes adjustment)
                                      const scalingMatch = detail.match(/Scaling by\s*(\d+\.?\d*)%/);
                                      
                                      if (adjustmentMatch) {
                                        impact = parseFloat(adjustmentMatch[1]);
                                      } else if (ppgDiffMatch) {
                                        const home = parseFloat(ppgDiffMatch[1]);
                                        const away = parseFloat(ppgDiffMatch[2]);
                                        impact = home - away; // Keep sign (positive if better at home)
                                      } else if (trendMatch) {
                                        const recent = parseFloat(trendMatch[1]);
                                        const previous = parseFloat(trendMatch[2]);
                                        impact = recent - previous; // Positive if improving
                                      } else if (ratingMatch) {
                                        const rating = parseFloat(ratingMatch[1]);
                                        // Lower defense rating is better (league average ~112)
                                        // Elite defense (<108) should have negative impact on opponent scoring
                                        impact = ((112 - rating) / 10).toFixed(1); // Rough estimate
                                        impact = parseFloat(impact);
                                      } else if (scalingMatch) {
                                        const scaling = parseFloat(scalingMatch[1]);
                                        impact = scaling - 100; // 101% = +1, 95% = -5
                                      } else {
                                        // Pattern 6: Try to find any percentage
                                        const numberMatch = detail.match(/([+-]?\d+\.?\d*)\s*%/);
                                        if (numberMatch) {
                                          impact = parseFloat(numberMatch[1]);
                                        } else {
                                          // Last resort: default to 0 instead of NaN
                                          impact = 0;
                                        }
                                      }
                                    }
                                    
                                    // Ensure impact is a valid number
                                    if (isNaN(impact)) {
                                      impact = 0;
                                    }
                                    
                                    const detail = adj.detail || adj.description || adj.reason || '';
                                    
                                    return (
                                      <div key={idx} style={{
                                        backgroundColor: theme.bg.secondary,
                                        border: `1px solid ${theme.border.default}`,
                                        borderRadius: '8px',
                                        padding: '12px'
                                      }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                          <span style={{ fontSize: '13px', fontWeight: 600, color: theme.text.primary }}>
                                            {factor}
                                          </span>
                                          <span style={{ 
                                            fontSize: '12px', 
                                            fontWeight: 600, 
                                            color: impact >= 0 ? theme.colors.success : theme.colors.danger 
                                          }}>
                                            {impact >= 0 ? '+' : ''}{impact.toFixed(1)}
                                          </span>
                                        </div>
                                        {detail && (
                                          <div style={{ fontSize: '11px', color: theme.text.secondary }}>
                                            {detail}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : gameModalPredictions.reasoning ? (
                              <div style={{ 
                                padding: '16px', 
                                backgroundColor: theme.bg.secondary,
                                borderRadius: '8px',
                                border: `1px solid ${theme.border.default}`
                              }}>
                                <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', color: theme.text.primary }}>
                                  📊 Prediction Analysis vs Season Averages
                                </h4>
                                {gameModalPredictions.predictions && gameModalPlayer?.seasonStats && (
                                  <div style={{ display: 'grid', gap: '8px', marginBottom: '12px' }}>
                                    {[
                                      { stat: 'Points', key: 'PTS', icon: '🏀', avg: 'avgPoints' },
                                      { stat: 'Rebounds', key: 'REB', icon: '♻️', avg: 'avgRebounds' },
                                      { stat: 'Assists', key: 'AST', icon: '🤝', avg: 'avgAssists' },
                                      { stat: '3-Pointers', key: 'FG3M', icon: '🎯', avg: 'avgFg3m' },
                                      { stat: 'Steals', key: 'STL', icon: '🛡️', avg: 'avgSteals' },
                                      { stat: 'Blocks', key: 'BLK', icon: '🚫', avg: 'avgBlocks' }
                                    ].map((item) => {
                                      const pred = gameModalPredictions.predictions[item.key];
                                      const avgValue = gameModalPlayer.seasonStats[item.avg] || 0;
                                      if (!pred) return null;
                                      const variance = avgValue > 0 ? ((pred - avgValue) / avgValue * 100) : 0;
                                      const absVariance = Math.abs(variance);
                                      let varianceColor, varianceIcon, varianceLabel;
                                      if (absVariance > 15) {
                                        varianceColor = variance > 0 ? theme.colors.success : theme.colors.danger;
                                        varianceIcon = variance > 0 ? '✅' : '🚨';
                                        varianceLabel = variance > 0 ? 'OVER' : 'UNDER';
                                      } else if (absVariance > 5) {
                                        varianceColor = theme.colors.warning;
                                        varianceIcon = '⚠️';
                                        varianceLabel = 'CAUTION';
                                      } else {
                                        varianceColor = theme.colors.warning;
                                        varianceIcon = '⚠️';
                                        varianceLabel = 'AVOID';
                                      }
                                      return (
                                        <div key={item.key} style={{padding: '10px', backgroundColor: varianceColor + '20', borderLeft: `3px solid ${varianceColor}`, borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span>{item.icon}</span>
                                            <div>
                                              <span style={{ fontSize: '11px', fontWeight: 600, color: varianceColor }}>{item.stat}</span>
                                              <p style={{ margin: '2px 0 0 0', fontSize: '9px', color: theme.text.secondary }}>Pred: {pred.toFixed(1)} | Avg: {avgValue.toFixed(1)} ({variance > 0 ? '+' : ''}{variance.toFixed(1)}%)</p>
                                            </div>
                                          </div>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span>{varianceIcon}</span>
                                            <span style={{ fontSize: '10px', fontWeight: 600, color: varianceColor }}>{varianceLabel}</span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                        <AlertCircle size={32} color={theme.text.secondary} style={{ marginBottom: '12px' }} />
                        <p style={{ color: theme.text.secondary, fontSize: '14px' }}>
                          Unable to load predictions for this player
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            // Upcoming Games List
            <div>
              <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '24px' }}>
                Upcoming Games
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
                {upcomingGames.map(game => (
                  <div
                    key={game.gameId}
                    onClick={() => handleGameSelect(game)}
                    style={{
                      backgroundColor: theme.bg.elevated,
                      border: `1px solid ${theme.border.default}`,
                      borderRadius: '12px',
                      padding: '20px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      minHeight: '200px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = theme.colors.primary;
                      e.currentTarget.style.transform = 'translateY(-4px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = theme.border.default;
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <div>
                      <p style={{ color: theme.text.secondary, fontSize: '12px', marginBottom: '12px' }}>
                        {new Date(game.date).toLocaleDateString()} at {game.gameTime || 'TBA'}
                      </p>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '12px', alignItems: 'center', marginBottom: '16px' }}>
                        {/* Home Team */}
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ 
                            width: '60px', 
                            height: '60px', 
                            margin: '0 auto 8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: theme.bg.secondary,
                            borderRadius: '50%',
                            padding: '8px'
                          }}>
                            <img 
                              src={getTeamLogo(getTeamAbbrFromName(game.homeTeam))}
                              alt={game.homeTeam}
                              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'block';
                              }}
                            />
                            <div style={{ display: 'none', fontSize: '20px', fontWeight: 700, color: theme.text.secondary }}>
                              {game.homeTeam.split(' ').map(w => w[0]).join('')}
                            </div>
                          </div>
                          <p style={{ margin: 0, fontWeight: 700, fontSize: '16px' }}>{game.homeTeam.split(' ').slice(-1)[0]}</p>
                          <p style={{ margin: 0, color: theme.text.secondary, fontSize: '12px' }}>Home</p>
                        </div>
                        
                        <div style={{ fontSize: '12px', color: theme.text.secondary, fontWeight: 600 }}>vs</div>
                        
                        {/* Away Team */}
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ 
                            width: '60px', 
                            height: '60px', 
                            margin: '0 auto 8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: theme.bg.secondary,
                            borderRadius: '50%',
                            padding: '8px'
                          }}>
                            <img 
                              src={getTeamLogo(getTeamAbbrFromName(game.awayTeam))}
                              alt={game.awayTeam}
                              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'block';
                              }}
                            />
                            <div style={{ display: 'none', fontSize: '20px', fontWeight: 700, color: theme.text.secondary }}>
                              {game.awayTeam.split(' ').map(w => w[0]).join('')}
                            </div>
                          </div>
                          <p style={{ margin: 0, fontWeight: 700, fontSize: '16px' }}>{game.awayTeam.split(' ').slice(-1)[0]}</p>
                          <p style={{ margin: 0, color: theme.text.secondary, fontSize: '12px' }}>Away</p>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleGameSelect(game);
                      }}
                      style={{
                        padding: '10px 16px',
                        backgroundColor: theme.colors.primary,
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: 600,
                        minHeight: 40
                      }}
                    >
                      Select Players
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )
        ) : (
          // SEARCH PLAYER VIEW - ALL EXISTING CODE
          !selectedPlayer ? (
            <div>
              {/* Search Bar */}
              <div style={{ 
                marginBottom: isMobile ? '32px' : '64px',
                position: 'relative'
              }}>
                <div style={{ 
                  position: 'relative',
                  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)'
                }}>
                  <Search 
                    size={20} 
                    style={{ 
                      position: 'absolute', 
                      left: isMobile ? '12px' : '16px', 
                      top: '50%', 
                      transform: 'translateY(-50%)',
                      color: theme.text.secondary,
                      pointerEvents: 'none'
                    }} 
                  />
                  <input
                    type="text"
                    placeholder="Search for any NBA player..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      width: '100%',
                      padding: `12px 12px 12px ${isMobile ? '40px' : '48px'}`,
                      borderRadius: '12px',
                      border: `2px solid ${theme.border.default}`,
                      backgroundColor: theme.bg.elevated,
                      color: theme.text.primary,
                      fontSize: 16,
                      outline: 'none',
                      transition: 'all 0.2s',
                      boxSizing: 'border-box',
                      WebkitAppearance: 'none',
                      appearance: 'none',
                      minHeight: 48
                    }}
                    onFocus={(e) => e.target.style.borderColor = theme.colors.primary}
                    onBlur={(e) => e.target.style.borderColor = theme.border.default}
                  />
                </div>

                {/* Search Results Dropdown */}
                {players.length > 0 && (
                  <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    left: 0,
                    right: 0,
                    backgroundColor: theme.bg.elevated,
                    border: `1px solid ${theme.border.default}`,
                    borderRadius: '12px',
                    maxHeight: 'min(400px, 60vh)',
                    overflowY: 'auto',
                    WebkitOverflowScrolling: 'touch',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
                    zIndex: 100
                  }}>
                    {players.map((player) => (
                      <button
                        key={player.id}
                        onClick={() => handlePlayerSelect(player)}
                        style={{
                          width: '100%',
                          padding: '12px 16px',
                          border: 'none',
                          borderBottom: `1px solid ${theme.border.default}`,
                          backgroundColor: 'transparent',
                          color: theme.text.primary,
                          textAlign: 'left',
                          cursor: 'pointer',
                          fontSize: '14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '12px',
                          minHeight: 48,
                          transition: 'background-color 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = theme.bg.tertiary}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        onTouchStart={(e) => e.currentTarget.style.backgroundColor = theme.bg.tertiary}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                          <div style={{
                            width: isMobile ? '40px' : '50px',
                            height: isMobile ? '40px' : '50px',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            backgroundColor: theme.bg.secondary,
                            flexShrink: 0
                          }}>
                            <img
                              src={getPlayerHeadshot(player.id)}
                              alt={player.name}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                              onError={(e) => handlePlayerImageError(e, player.id, player.name, theme)}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '14px' }}>{player.name}</div>
                            <div style={{ fontSize: '12px', color: theme.text.secondary }}>{player.team}</div>
                          </div>
                        </div>
                        <ChevronDown size={16} style={{ transform: 'rotate(-90deg)', color: theme.text.tertiary }} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Favorites Section */}
              {favorites.length > 0 && (
                <div style={{ marginBottom: isMobile ? '32px' : '64px' }}>
                  <h3 style={{ 
                    fontSize: isMobile ? '12px' : '14px', 
                    fontWeight: 600, 
                    textTransform: 'uppercase', 
                    color: theme.text.secondary,
                    marginBottom: 16,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}>
                    <Star size={16} color={theme.colors.warning} fill={theme.colors.warning} />
                    Favorite Players
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: isMobile ? '12px' : '16px' }}>
                    {favorites.map((fav) => (
                      <button
                        key={fav.id}
                        onClick={() => {
                          const player = allPlayers.find(p => p.id === fav.id);
                          if (player) handlePlayerSelect(player);
                        }}
                        style={{
                          padding: isMobile ? '12px' : '16px',
                          backgroundColor: theme.bg.elevated,
                          border: `1px solid ${theme.border.default}`,
                          borderRadius: '8px',
                          color: theme.text.primary,
                          cursor: 'pointer',
                          textAlign: 'center',
                          fontSize: isMobile ? '12px' : '14px',
                          fontWeight: 500,
                          minHeight: 44,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          wordBreak: 'break-word',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.borderColor = theme.colors.primary}
                        onMouseLeave={(e) => e.currentTarget.style.borderColor = theme.border.default}
                      >
                        {fav.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Feature Cards */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, 1fr)',
                gap: isMobile ? '12px' : '24px'
              }}>
                {[
                  { icon: Brain, title: 'AI-Powered', desc: 'ML predictions' },
                  { icon: Activity, title: 'Live Updates', desc: 'Real-time odds' },
                  { icon: Award, title: 'High Win Rate', desc: 'Proven success' },
                  { icon: BarChart3, title: 'Deep Analytics', desc: 'Full breakdown' }
                ].map((feature, idx) => (
                  <div key={idx} style={{
                    padding: isMobile ? '20px' : '32px',
                    backgroundColor: theme.bg.elevated,
                    border: `1px solid ${theme.border.default}`,
                    borderRadius: isMobile ? '8px' : '12px',
                    textAlign: 'center',
                    transition: 'all 0.2s'
                  }}>
                    <feature.icon 
                      size={isMobile ? 24 : 36}
                      color={theme.colors.primary} 
                      style={{ marginBottom: isMobile ? '12px' : '20px' }} 
                    />
                    <h3 style={{
                      fontSize: isMobile ? '14px' : '18px',
                      fontWeight: 600,
                      margin: '0 0 8px 0',
                      color: theme.text.primary
                    }}>
                      {feature.title}
                    </h3>
                    <p style={{
                      fontSize: isMobile ? '12px' : '14px',
                      color: theme.text.secondary,
                      margin: 0
                    }}>
                      {feature.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            // PLAYER ANALYSIS SCREEN - ALL YOUR EXISTING CODE PRESERVED
            <div>
              {/* Player Header */}
              <div style={{
                backgroundColor: theme.bg.elevated,

// ============================================
// FULLY WORKING ENHANCED APP.JS - PART 3 OF 3
// ============================================

                borderRadius: '12px',
                border: `1px solid ${theme.border.default}`,
                padding: isMobile ? '16px' : '24px',
                marginBottom: isMobile ? '16px' : '24px',
                display: 'grid',
                gridTemplateColumns: 'auto 1fr auto',
                gap: isMobile ? '12px' : '20px',
                alignItems: 'start'
              }}>
                {/* Player Headshot */}
                <div style={{
                  width: isMobile ? '80px' : '120px',
                  height: isMobile ? '80px' : '120px',
                  minWidth: isMobile ? '80px' : '120px',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  backgroundColor: theme.bg.secondary,
                  border: `2px solid ${theme.colors.primary}`
                }}>
                  <img
                    src={getPlayerHeadshot(selectedPlayerId)}
                    alt={selectedPlayerName}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                    onError={(e) => handlePlayerImageError(e, selectedPlayerId, selectedPlayerName, theme)}
                  />
                </div>

                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: 8 }}>
                    <h2 style={{ 
                      margin: 0, 
                      fontSize: isMobile ? '20px' : '32px', 
                      fontWeight: 700,
                      color: theme.text.primary,
                      wordBreak: 'break-word'
                    }}>
                      {selectedPlayerName}
                    </h2>
                    <button
                      onClick={() => toggleFavorite(selectedPlayerId, selectedPlayerName)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 4,
                        minWidth: 44,
                        minHeight: 44,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Star 
                        size={24} 
                        color={theme.colors.warning} 
                        fill={isFavorite ? theme.colors.warning : 'none'}
                      />
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: isMobile ? '8px' : '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ 
                      fontSize: isMobile ? '12px' : '14px', 
                      color: theme.text.secondary,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      <Users size={14} />
                      {selectedPlayerTeam}
                    </span>
                    {opponentTeam && (
                      <>
                        <span style={{ color: theme.text.tertiary }}>vs</span>
                        <span style={{ 
                          fontSize: isMobile ? '12px' : '14px', 
                          fontWeight: 600,
                          color: TEAM_COLORS[opponentTeam] || theme.text.primary
                        }}>
                          {opponentTeam}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexDirection: 'column', minWidth: 44 }}>
                  <button
                    onClick={() => setSelectedPlayer(null)}
                    style={{
                      background: 'transparent',
                      border: `1px solid ${theme.border.default}`,
                      padding: isMobile ? '6px 12px' : '8px 16px',
                      borderRadius: 6,
                      color: theme.text.primary,
                      cursor: 'pointer',
                      fontSize: isMobile ? '11px' : '12px',
                      fontWeight: 500,
                      minWidth: 44,
                      minHeight: 44,
                      whiteSpace: 'nowrap'
                    }}
                  >
                    Change
                  </button>
                  <button
                    onClick={() => loadPredictions()}
                    style={{
                      background: theme.colors.primary,
                      border: 'none',
                      padding: isMobile ? '6px 12px' : '8px 16px',
                      borderRadius: 6,
                      color: 'white',
                      cursor: 'pointer',
                      fontSize: isMobile ? '11px' : '12px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      minWidth: 44,
                      minHeight: 44
                    }}
                  >
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>

              {/* Quick Stats */}
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: isMobile ? 'repeat(3, 1fr)' : 'repeat(6, 1fr)', 
                gap: isMobile ? '8px' : '12px',
                marginBottom: isMobile ? '16px' : '24px'
              }}>
                {[
                  { label: 'PPG', value: selectedPlayer.stats.avgPoints.toFixed(1), icon: Target },
                  { label: 'RPG', value: selectedPlayer.stats.avgRebounds.toFixed(1), icon: Activity },
                  { label: 'APG', value: selectedPlayer.stats.avgAssists.toFixed(1), icon: Users },
                  { label: '3PM', value: selectedPlayer.stats.avgFg3m.toFixed(1), icon: Zap },
                  { label: 'MPG', value: selectedPlayer.stats.avgMinutes.toFixed(1), icon: Clock },
                  { label: 'GP', value: selectedPlayer.stats.gamesPlayed, icon: Calendar }
                ].map((stat, idx) => (
                  <div key={idx} style={{
                    padding: isMobile ? '12px' : '16px',
                    backgroundColor: theme.bg.elevated,
                    borderRadius: '8px',
                    border: `1px solid ${theme.border.default}`,
                    textAlign: 'center'
                  }}>
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'center', 
                      marginBottom: 8 
                    }}>
                      <stat.icon size={16} color={theme.colors.primary} />
                    </div>
                    <div style={{ fontSize: isMobile ? '10px' : '11px', color: theme.text.secondary, marginBottom: 4 }}>
                      {stat.label}
                    </div>
                    <div style={{ fontSize: isMobile ? '16px' : '20px', fontWeight: 700, color: theme.text.primary }}>
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Recent Form Indicator */}
              {recentForm && (
                <div style={{
                  marginBottom: isMobile ? '16px' : '24px',
                  padding: isMobile ? '12px' : '16px',
                  backgroundColor: theme.bg.tertiary,
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: isMobile ? '8px' : '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '8px' : '12px' }}>
                    {recentForm.trend === 'up' ? (
                      <TrendingUp size={20} color={theme.colors.success} />
                    ) : (
                      <TrendingDown size={20} color={theme.colors.danger} />
                    )}
                    <div>
                      <div style={{ fontSize: isMobile ? '12px' : '14px', fontWeight: 600, color: theme.text.primary }}>
                        {recentForm.trend === 'up' ? 'Hot' : 'Cold'} Streak
                      </div>
                      <div style={{ fontSize: isMobile ? '10px' : '12px', color: theme.text.secondary }}>
                        Last 5: {recentForm.last5Avg} PPG
                      </div>
                    </div>
                  </div>
                  <div style={{ 
                    fontSize: isMobile ? '16px' : '20px', 
                    fontWeight: 700,
                    color: recentForm.trend === 'up' ? theme.colors.success : theme.colors.danger
                  }}>
                    {recentForm.trend === 'up' ? '+' : '-'}{recentForm.trendPercent}%
                  </div>
                </div>
              )}

              {/* Navigation Tabs */}
              <div style={{
                backgroundColor: theme.bg.elevated,
                borderRadius: '8px',
                border: `1px solid ${theme.border.default}`,
                padding: isMobile ? '6px' : '8px',
                marginBottom: isMobile ? '16px' : '24px',
                display: 'flex',
                gap: isMobile ? '3px' : '6px',
                overflowX: 'auto',
                WebkitOverflowScrolling: 'touch'
              }}>
                {[
                  { id: 'overview', label: 'Overview', icon: Target },
                  { id: 'predictions', label: 'Predictions', icon: Brain },
                  { id: 'betting', label: 'Betting', icon: DollarSign },
                  { id: 'charts', label: 'Charts', icon: BarChart3 },
                  { id: 'factors', label: 'Factors', icon: BookOpen }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      flex: 1,
                      padding: isMobile ? '8px 12px' : '10px 16px',
                      border: 'none',
                      borderRadius: '6px',
                      backgroundColor: activeTab === tab.id ? theme.bg.tertiary : 'transparent',
                      color: activeTab === tab.id ? theme.text.primary : theme.text.secondary,
                      cursor: 'pointer',
                      fontSize: isMobile ? '11px' : '13px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: isMobile ? '2px' : '6px',
                      transition: 'all 0.2s',
                      whiteSpace: 'nowrap',
                      minHeight: 40
                    }}
                  >
                    <tab.icon size={14} />
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content - OVERVIEW */}
              {activeTab === 'overview' && (
                <div style={{ display: 'grid', gap: isMobile ? '12px' : '20px' }}>
                  {/* Season Stats */}
                  <div style={{
                    backgroundColor: theme.bg.elevated,
                    border: `1px solid ${theme.border.default}`,
                    borderRadius: '12px',
                    padding: isMobile ? '16px' : '24px'
                  }}>
                    <h3 style={{ 
                      fontSize: isMobile ? '14px' : '18px', 
                      fontWeight: 600, 
                      margin: '0 0 16px 0',
                      color: theme.text.primary 
                    }}>
                      Season Averages
                    </h3>
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)', 
                      gap: isMobile ? '12px' : '16px' 
                    }}>
                      {[
                        { label: 'Points', value: selectedPlayer.stats.avgPoints.toFixed(1), color: theme.colors.primary },
                        { label: 'Rebounds', value: selectedPlayer.stats.avgRebounds.toFixed(1), color: theme.colors.secondary },
                        { label: 'Assists', value: selectedPlayer.stats.avgAssists.toFixed(1), color: theme.colors.info },
                        { label: '3-Pointers', value: selectedPlayer.stats.avgFg3m.toFixed(1), color: theme.colors.warning },
                        { label: 'Steals', value: selectedPlayer.stats.avgSteals.toFixed(1), color: theme.colors.success },
                        { label: 'Blocks', value: selectedPlayer.stats.avgBlocks.toFixed(1), color: theme.colors.danger }
                      ].map((stat, idx) => (
                        <div key={idx} style={{
                          padding: isMobile ? '12px' : '16px',
                          backgroundColor: theme.bg.tertiary,
                          borderRadius: '8px',
                          border: `1px solid ${theme.border.default}`
                        }}>
                          <div style={{ fontSize: isMobile ? '11px' : '12px', color: theme.text.secondary, marginBottom: 8 }}>
                            {stat.label}
                          </div>
                          <div style={{ 
                            fontSize: isMobile ? '18px' : '28px', 
                            fontWeight: 700, 
                            color: stat.color 
                          }}>
                            {stat.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recent Games Chart */}
                  {lineChartData.length > 0 && (
                    <div style={{
                      backgroundColor: theme.bg.elevated,
                      border: `1px solid ${theme.border.default}`,
                      borderRadius: '12px',
                      padding: isMobile ? '16px' : '24px'
                    }}>
                      <h3 style={{ 
                        fontSize: isMobile ? '14px' : '18px', 
                        fontWeight: 600, 
                        margin: '0 0 16px 0',
                        color: theme.text.primary 
                      }}>
                        Recent Performance
                      </h3>
                      <ResponsiveContainer width="100%" height={isMobile ? 250 : 350}>
                        <AreaChart data={lineChartData}>
                          <defs>
                            <linearGradient id="colorPoints" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={theme.colors.primary} stopOpacity={0.3}/>
                              <stop offset="95%" stopColor={theme.colors.primary} stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={theme.border.default} />
                          <XAxis dataKey="game" stroke={theme.text.secondary} style={{ fontSize: '12px' }} />
                          <YAxis stroke={theme.text.secondary} style={{ fontSize: '12px' }} />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: theme.bg.elevated, 
                              border: `1px solid ${theme.border.default}`,
                              borderRadius: 8
                            }} 
                          />
                          <Area 
                            type="monotone" 
                            dataKey="points" 
                            stroke={theme.colors.primary} 
                            fillOpacity={1} 
                            fill="url(#colorPoints)" 
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              )}

              {/* Tab Content - PREDICTIONS */}
              {activeTab === 'predictions' && (
                <div style={{ display: 'grid', gap: isMobile ? '12px' : '20px' }}>
                  {/* Opponent Selector */}
                  <div style={{
                    backgroundColor: theme.bg.elevated,
                    border: `1px solid ${theme.border.default}`,
                    borderRadius: '12px',
                    padding: isMobile ? '16px' : '24px'
                  }}>
                    <label style={{ 
                      fontSize: isMobile ? '11px' : '12px', 
                      fontWeight: 600, 
                      color: theme.text.secondary,
                      display: 'block', 
                      marginBottom: isMobile ? '8px' : '12px'
                    }}>
                      SELECT OPPONENT
                    </label>
                    <select
                      value={opponentTeam}
                      onChange={(e) => setOpponentTeam(e.target.value)}
                      style={{
                        width: '100%',
                        padding: isMobile ? '10px' : '12px',
                        borderRadius: '8px',
                        border: `1px solid ${theme.border.default}`,
                        backgroundColor: theme.bg.primary,
                        color: theme.text.primary,
                        fontSize: 16,
                        cursor: 'pointer',
                        boxSizing: 'border-box',
                        minHeight: 44,
                        WebkitAppearance: 'none',
                        appearance: 'none'
                      }}
                    >
                      <option value="">Choose opponent...</option>
                      {teams.map(team => (
                        <option key={team.abbreviation} value={team.fullName}>
                          {team.fullName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Prediction Results */}
                  {predictions && (
                    <div>
                      {/* ML Powered Badge */}
                      <div style={{ marginBottom: 16 }}>
                        <MLPoweredBadge 
                          mlPowered={predictions.ml_powered || false}
                          featuresUsed={predictions.features_used}
                          theme={theme}
                          isMobile={isMobile}
                        />
                      </div>

                      {/* Enhanced Prediction Cards */}
                      <div style={{
                        backgroundColor: theme.bg.elevated,
                        border: `1px solid ${theme.border.default}`,
                        borderRadius: '12px',
                        padding: isMobile ? '16px' : '24px'
                      }}>
                        <div style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          marginBottom: 16,
                          flexWrap: 'wrap',
                          gap: isMobile ? '8px' : '12px'
                        }}>
                          <h3 style={{ 
                            fontSize: isMobile ? '14px' : '18px', 
                            fontWeight: 600, 
                            margin: 0,
                            color: theme.text.primary 
                          }}>
                            AI Predictions
                          </h3>
                          {confidence && (
                            <div style={{
                              padding: isMobile ? '6px 12px' : '8px 16px',
                              borderRadius: 20,
                              backgroundColor: 
                                confidence.level === 'High' ? `${theme.colors.success}20` :
                                confidence.level === 'Medium' ? `${theme.colors.warning}20` :
                                `${theme.colors.danger}20`,
                              color: 
                                confidence.level === 'High' ? theme.colors.success :
                                confidence.level === 'Medium' ? theme.colors.warning :
                                theme.colors.danger,
                              fontSize: isMobile ? '10px' : '11px',
                              fontWeight: 600
                            }}>
                              {confidence.level} ({confidence.overall.toFixed(0)}%)
                            </div>
                          )}
                        </div>

                        <div style={{ 
                          display: 'grid', 
                          gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)', 
                          gap: isMobile ? '12px' : '16px' 
                        }}>
                          {['PTS', 'REB', 'AST', 'STL', 'BLK', 'FG3M'].map(stat => (
                            predictions[stat] !== undefined && (
                              <EnhancedPredictionCard
                                key={stat}
                                stat={stat}
                                value={predictions[stat]}
                                line={bettingLines[stat]}
                                confidence={confidence}
                                betRecommendation={predictions.betRecommendation}
                                theme={theme}
                                isMobile={isMobile}
                              />
                            )
                          ))}
                        </div>
                      </div>

                      {/* Bet Recommendation */}
                      {predictions.betRecommendation && (
                        <BetRecommendation
                          recommendation={predictions.betRecommendation}
                          predictions={predictions}
                          theme={theme}
                          isMobile={isMobile}
                        />
                      )}

                      {/* Enhanced Confidence Display */}
                      {confidence && (
                        <EnhancedConfidenceDisplay
                          confidence={confidence}
                          theme={theme}
                          isMobile={isMobile}
                        />
                      )}

                      {/* Performance Widget */}
                      {user && (
                        <PerformanceWidget
                          theme={theme}
                          token={token}
                          isMobile={isMobile}
                        />
                      )}
                    </div>
                  )}

                  {/* Settings Sliders */}
                  {opponentTeam && (
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: isMobile ? '12px' : '16px' }}>
                      <div style={{
                        backgroundColor: theme.bg.elevated,
                        border: `1px solid ${theme.border.default}`,
                        borderRadius: '12px',
                        padding: isMobile ? '16px' : '24px'
                      }}>
                        <label style={{ 
                          fontSize: isMobile ? '11px' : '12px', 
                          color: theme.text.secondary, 
                          display: 'block', 
                          marginBottom: isMobile ? '8px' : '12px',
                          fontWeight: 600 
                        }}>
                          Last N Games: <span style={{ color: theme.colors.primary }}>{lastNGames}</span>
                        </label>
                        <input
                          type="range"
                          min="3"
                          max="20"
                          value={lastNGames}
                          onChange={(e) => setLastNGames(parseInt(e.target.value))}
                          style={{ width: '100%' }}
                        />
                      </div>

                      <div style={{
                        backgroundColor: theme.bg.elevated,
                        border: `1px solid ${theme.border.default}`,
                        borderRadius: '12px',
                        padding: isMobile ? '16px' : '24px'
                      }}>
                        <label style={{ 
                          fontSize: isMobile ? '11px' : '12px', 
                          color: theme.text.secondary, 
                          display: 'block', 
                          marginBottom: isMobile ? '8px' : '12px',
                          fontWeight: 600 
                        }}>
                          Minutes/Game: <span style={{ color: theme.colors.primary }}>{minutesPerGame}</span>
                        </label>
                        <input
                          type="range"
                          min="15"
                          max="42"
                          value={minutesPerGame}
                          onChange={(e) => setMinutesPerGame(parseInt(e.target.value))}
                          style={{ width: '100%' }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab Content - BETTING */}
              {activeTab === 'betting' && (
                <div style={{ display: 'grid', gap: isMobile ? '12px' : '20px' }}>
                  {/* Betting Lines Input */}
                  <div style={{
                    backgroundColor: theme.bg.elevated,
                    border: `1px solid ${theme.border.default}`,
                    borderRadius: '12px',
                    padding: isMobile ? '16px' : '24px'
                  }}>
                    <label style={{ 
                      fontSize: isMobile ? '11px' : '12px', 
                      fontWeight: 600, 
                      color: theme.text.secondary,
                      display: 'block', 
                      marginBottom: isMobile ? '12px' : '16px' 
                    }}>
                      SET BETTING LINES
                    </label>
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)', 
                      gap: isMobile ? '8px' : '12px' 
                    }}>
                      {[
                        { key: 'PTS', label: 'Points' },
                        { key: 'REB', label: 'Rebounds' },
                        { key: 'AST', label: 'Assists' },
                        { key: 'FG3M', label: '3-Pointers' },
                        { key: 'STL', label: 'Steals' },
                        { key: 'BLK', label: 'Blocks' }
                      ].map(({ key, label }) => (
                        <div key={key}>
                          <label style={{ 
                            fontSize: isMobile ? '10px' : '11px', 
                            color: theme.text.secondary, 
                            display: 'block', 
                            marginBottom: 6,
                            fontWeight: 600 
                          }}>
                            {label}
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            placeholder="0.0"
                            value={bettingLines[key] || ''}
                            onChange={(e) => setBettingLines({
                              ...bettingLines, 
                              [key]: parseFloat(e.target.value) || null
                            })}
                            style={{
                              width: '100%',
                              padding: isMobile ? '8px' : '10px',
                              borderRadius: '6px',
                              border: `1px solid ${theme.border.default}`,
                              backgroundColor: theme.bg.primary,
                              color: theme.text.primary,
                              fontSize: 14,
                              boxSizing: 'border-box',
                              minHeight: 40
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Betting Recommendations */}
                  {bettingRecommendations.length > 0 && bettingRecommendations.map((rec, idx) => {
                    const Icon = rec.analysis.icon;
                    return (
                      <div key={idx} style={{
                        backgroundColor: theme.bg.elevated,
                        border: `2px solid ${rec.analysis.color}20`,
                        borderRadius: '12px',
                        padding: isMobile ? '12px' : '16px',
                        display: 'grid',
                        gridTemplateColumns: isMobile ? '1fr' : 'auto 1fr auto',
                        gap: isMobile ? '12px' : '20px',
                        alignItems: isMobile ? 'start' : 'center'
                      }}>
                        {/* Stat Name */}
                        <div>
                          <div style={{ 
                            fontSize: isMobile ? '10px' : '11px', 
                            color: theme.text.secondary, 
                            marginBottom: 4,
                            fontWeight: 600
                          }}>
                            {rec.stat}
                          </div>
                          <div style={{ 
                            fontSize: isMobile ? '16px' : '20px', 
                            fontWeight: 700, 
                            color: theme.text.primary 
                          }}>
                            {rec.prediction}
                          </div>
                          <div style={{ fontSize: isMobile ? '10px' : '11px', color: theme.text.tertiary }}>
                            vs {rec.line}
                          </div>
                        </div>

                        {/* Analysis */}
                        {!isMobile && (
                          <div>
                            <div style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '6px 12px',
                              backgroundColor: `${rec.analysis.color}20`,
                              borderRadius: 16,
                              marginBottom: 8
                            }}>
                              <Icon size={14} color={rec.analysis.color} />
                              <span style={{ 
                                fontSize: '11px', 
                                fontWeight: 700, 
                                color: rec.analysis.color 
                              }}>
                                {rec.analysis.recommendation}
                              </span>
                            </div>
                            <div style={{ 
                              fontSize: '11px', 
                              color: theme.text.secondary 
                            }}>
                              {rec.analysis.reason}
                            </div>
                          </div>
                        )}

                        {isMobile && (
                          <div style={{ gridColumn: '1 / -1' }}>
                            <div style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '6px 12px',
                              backgroundColor: `${rec.analysis.color}20`,
                              borderRadius: 16,
                              marginBottom: 8
                            }}>
                              <Icon size={14} color={rec.analysis.color} />
                              <span style={{ 
                                fontSize: '11px', 
                                fontWeight: 700, 
                                color: rec.analysis.color 
                              }}>
                                {rec.analysis.recommendation}
                              </span>
                            </div>
                            <div style={{ 
                              fontSize: '10px', 
                              color: theme.text.secondary 
                            }}>
                              {rec.analysis.reason}
                            </div>
                          </div>
                        )}

                        {/* Edge */}
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ 
                            fontSize: isMobile ? '10px' : '11px', 
                            color: theme.text.secondary, 
                            marginBottom: 4,
                            fontWeight: 600
                          }}>
                            EDGE
                          </div>
                          <div style={{ 
                            fontSize: isMobile ? '16px' : '20px', 
                            fontWeight: 700,
                            color: rec.analysis.edgeValue > 0 ? theme.colors.success : theme.colors.danger
                          }}>
                            {rec.analysis.edgeValue > 0 ? '+' : ''}{rec.analysis.edge}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Export Button */}
                  {bettingRecommendations.length > 0 && (
                    <button
                      onClick={exportToCSV}
                      style={{
                        padding: isMobile ? '12px' : '16px',
                        backgroundColor: theme.bg.elevated,
                        border: `1px dashed ${theme.border.default}`,
                        borderRadius: '12px',
                        color: theme.text.primary,
                        cursor: 'pointer',
                        fontSize: isMobile ? '12px' : '14px',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        minHeight: 44
                      }}
                    >
                      <Download size={16} />
                      Export Analysis
                    </button>
                  )}
                </div>
              )}

              {/* Tab Content - CHARTS */}
              {activeTab === 'charts' && predictions && (
                <div style={{ display: 'grid', gap: isMobile ? '12px' : '20px' }}>
                  {/* Predictions vs Averages */}
                  <div style={{
                    backgroundColor: theme.bg.elevated,
                    border: `1px solid ${theme.border.default}`,
                    borderRadius: '12px',
                    padding: isMobile ? '12px' : '20px'
                  }}>
                    <h3 style={{ 
                      fontSize: isMobile ? '14px' : '18px', 
                      fontWeight: 600, 
                      margin: '0 0 16px 0',
                      color: theme.text.primary 
                    }}>
                      Predictions vs Averages
                    </h3>
                    <ResponsiveContainer width="100%" height={isMobile ? 250 : 350}>
                      <BarChart data={barChartData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.border.default} />
                        <XAxis type="number" stroke={theme.text.secondary} style={{ fontSize: '12px' }} />
                        <YAxis dataKey="stat" type="category" stroke={theme.text.secondary} style={{ fontSize: isMobile ? '10px' : '12px' }} />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: theme.bg.elevated, 
                            border: `1px solid ${theme.border.default}`,
                            borderRadius: 8
                          }} 
                        />
                        <Legend />
                        <Bar dataKey="predicted" fill={theme.colors.primary} name="Predicted" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="average" fill={theme.colors.secondary} name="Average" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Performance Radar */}
                  <div style={{
                    backgroundColor: theme.bg.elevated,
                    border: `1px solid ${theme.border.default}`,
                    borderRadius: '12px',
                    padding: isMobile ? '12px' : '20px'
                  }}>
                    <h3 style={{ 
                      fontSize: isMobile ? '14px' : '18px', 
                      fontWeight: 600, 
                      margin: '0 0 16px 0',
                      color: theme.text.primary 
                    }}>
                      Performance Profile
                    </h3>
                    <ResponsiveContainer width="100%" height={isMobile ? 250 : 350}>
                      <RadarChart data={radarData}>
                        <PolarGrid stroke={theme.border.default} />
                        <PolarAngleAxis dataKey="category" stroke={theme.text.secondary} style={{ fontSize: '12px' }} />
                        <PolarRadiusAxis stroke={theme.text.secondary} style={{ fontSize: '12px' }} />
                        <Radar 
                          name="Predicted" 
                          dataKey="predicted" 
                          stroke={theme.colors.primary} 
                          fill={theme.colors.primary} 
                          fillOpacity={0.5} 
                        />
                        <Radar 
                          name="Average" 
                          dataKey="average" 
                          stroke={theme.colors.secondary} 
                          fill={theme.colors.secondary} 
                          fillOpacity={0.3} 
                        />
                        <Legend />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Confidence Breakdown */}
                  {confidence && (
                    <div style={{
                      backgroundColor: theme.bg.elevated,
                      border: `1px solid ${theme.border.default}`,
                      borderRadius: '12px',
                      padding: isMobile ? '16px' : '24px'
                    }}>
                      <h3 style={{ 
                        fontSize: isMobile ? '14px' : '18px', 
                        fontWeight: 600, 
                        margin: '0 0 16px 0',
                        color: theme.text.primary 
                      }}>
                        Confidence Breakdown
                      </h3>
                      <div style={{ textAlign: 'center', marginBottom: 24 }}>
                        <div style={{ 
                          fontSize: isMobile ? '36px' : '48px', 
                          fontWeight: 700, 
                          color: theme.colors.primary 
                        }}>
                          {confidence.overall.toFixed(0)}%
                        </div>
                        <div style={{ fontSize: isMobile ? '12px' : '14px', color: theme.text.secondary, marginTop: 4 }}>
                          {confidence.level} Confidence
                        </div>
                      </div>
                      {confidence.factors && confidence.factors.map((factor, idx) => (
                        <div key={idx} style={{ marginBottom: 16 }}>
                          <div style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            marginBottom: 8 
                          }}>
                            <span style={{ 
                              fontSize: isMobile ? '11px' : '12px', 
                              fontWeight: 600, 
                              color: theme.text.primary 
                            }}>
                              {factor.name}
                            </span>
                            <span style={{ 
                              fontSize: isMobile ? '11px' : '12px', 
                              fontWeight: 700, 
                              color: theme.colors.success 
                            }}>
                              +{factor.bonus}%
                            </span>
                          </div>
                          <div style={{ 
                            width: '100%', 
                            height: 8, 
                            backgroundColor: theme.bg.tertiary, 
                            borderRadius: 4,
                            overflow: 'hidden'
                          }}>
                            <div style={{ 
                              width: `${(factor.bonus / 20) * 100}%`, 
                              height: '100%', 
                              background: `linear-gradient(90deg, ${theme.colors.primary} 0%, ${theme.colors.success} 100%)`,
                              transition: 'width 0.3s'
                            }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab Content - FACTORS */}
              {activeTab === 'factors' && reasoning && (
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: isMobile ? '12px' : '16px' }}>
                  {reasoning.adjustments.map((adj, idx) => {
                    const factorData = factorExplanations[adj.type];
                    const isExpanded = expandedFactor === idx;
                    
                    return (
                      <div key={idx} style={{
                        backgroundColor: theme.bg.elevated,
                        borderRadius: '12px',
                        border: `1px solid ${theme.border.default}`,
                        overflow: 'hidden',
                        transition: 'all 0.3s',
                        position: 'relative'
                      }}>
                        {/* Header */}
                        <button
                          onClick={() => setExpandedFactor(isExpanded ? null : idx)}
                          style={{
                            width: '100%',
                            background: 'transparent',
                            border: 'none',
                            padding: isMobile ? '12px' : '16px',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            transition: 'all 0.2s',
                            borderRadius: '12px 12px 0 0'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = theme.bg.tertiary}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          <div style={{ textAlign: 'left', flex: 1 }}>
                            <div style={{ 
                              fontSize: isMobile ? '13px' : '16px', 
                              fontWeight: 600, 
                              color: theme.text.primary, 
                              marginBottom: 4 
                            }}>
                              {adj.type}
                            </div>
                            <div style={{ fontSize: isMobile ? '11px' : '12px', color: theme.text.secondary }}>
                              {factorData?.why || 'Impact on performance'}
                            </div>
                          </div>
                          <ChevronDown 
                            size={18} 
                            color={theme.text.secondary} 
                            style={{ 
                              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)', 
                              transition: 'transform 0.3s',
                              flexShrink: 0,
                              marginLeft: 8
                            }} 
                          />
                        </button>

                        {/* Expanded Content */}
                        {isExpanded && (
                          <div style={{ 
                            padding: isMobile ? '12px' : '16px',
                            borderTop: `1px solid ${theme.border.default}`,
                            display: 'grid',
                            gap: '12px'
                          }}>
                            {factorData ? (
                              <>
                                <div>
                                  <h4 style={{ 
                                    margin: '0 0 6px 0', 
                                    fontSize: isMobile ? '10px' : '11px', 
                                    color: theme.text.secondary, 
                                    fontWeight: 600, 
                                    textTransform: 'uppercase' 
                                  }}>
                                    Why This Matters
                                  </h4>
                                  <p style={{ 
                                    margin: 0, 
                                    fontSize: isMobile ? '11px' : '12px', 
                                    color: theme.text.primary, 
                                    lineHeight: 1.5 
                                  }}>
                                    {factorData.explanation}
                                  </p>
                                </div>

                                <div style={{ 
                                  padding: isMobile ? '8px' : '10px', 
                                  backgroundColor: theme.bg.tertiary, 
                                  borderRadius: '6px' 
                                }}>
                                  <h4 style={{ 
                                    margin: '0 0 4px 0', 
                                    fontSize: isMobile ? '10px' : '11px', 
                                    color: theme.text.secondary, 
                                    fontWeight: 600, 
                                    textTransform: 'uppercase' 
                                  }}>
                                    How It's Calculated
                                  </h4>
                                  <code style={{ 
                                    fontSize: isMobile ? '9px' : '10px', 
                                    color: theme.colors.primary, 
                                    fontFamily: "'Courier New', monospace",
                                    display: 'block',
                                    whiteSpace: 'pre-wrap',
                                    wordBreak: 'break-word'
                                  }}>
                                    {factorData.formula}
                                  </code>
                                </div>

                                <div>
                                  <h4 style={{ 
                                    margin: '0 0 4px 0', 
                                    fontSize: isMobile ? '10px' : '11px', 
                                    color: theme.text.secondary, 
                                    fontWeight: 600, 
                                    textTransform: 'uppercase' 
                                  }}>
                                    Impact
                                  </h4>
                                  <div style={{ 
                                    fontSize: isMobile ? '11px' : '12px', 
                                    fontWeight: 600, 
                                    color: theme.colors.success,
                                    padding: isMobile ? '6px 8px' : '8px 12px',
                                    backgroundColor: `${theme.colors.success}20`,
                                    borderRadius: 6,
                                    border: `1px solid ${theme.colors.success}`
                                  }}>
                                    {factorData.impact}
                                  </div>
                                </div>
                              </>
                            ) : null}

                            <div style={{ 
                              padding: isMobile ? '8px' : '10px', 
                              backgroundColor: `${theme.colors.info}20`, 
                              borderRadius: '6px',
                              border: `1px solid ${theme.colors.info}`
                            }}>
                              <h4 style={{ 
                                margin: '0 0 4px 0', 
                                fontSize: isMobile ? '10px' : '11px', 
                                color: theme.text.secondary, 
                                fontWeight: 600, 
                                textTransform: 'uppercase' 
                              }}>
                                Current
                              </h4>
                              <p style={{ 
                                margin: 0, 
                                fontSize: isMobile ? '10px' : '11px', 
                                color: theme.text.primary, 
                                lineHeight: 1.5 
                              }}>
                                {adj.detail}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div style={{
          position: 'fixed',
          bottom: isMobile ? '12px' : '20px',
          right: isMobile ? '12px' : '20px',
          backgroundColor: theme.bg.elevated,
          border: `2px solid ${theme.colors.danger}`,
          color: theme.text.primary,
          padding: isMobile ? '12px 16px' : '16px 20px',
          borderRadius: '12px',
          display: 'flex',
          gap: 12,
          alignItems: 'center',
          maxWidth: isMobile ? 'calc(100% - 24px)' : '400px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          zIndex: 1000
        }}>
          <AlertCircle size={20} color={theme.colors.danger} />
          <div style={{ flex: 1, fontSize: isMobile ? '12px' : '13px' }}>
            <div style={{ fontWeight: 700, marginBottom: 2, color: theme.colors.danger }}>Error</div>
            {error}
          </div>
          <button
            onClick={() => setError(null)}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: 18,
              cursor: 'pointer',
              color: theme.colors.danger,
              minWidth: 30
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* CSS */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        input[type="range"] {
          width: 100%;
          height: 6px;
          border-radius: 3px;
          outline: none;
        }

        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: ${theme.colors.primary};
          cursor: pointer;
        }

        input[type="range"]::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: ${theme.colors.primary};
          cursor: pointer;
          border: none;
        }

        ::-webkit-scrollbar {
          width: 8px;
        }

        ::-webkit-scrollbar-track {
          background: ${theme.bg.secondary};
        }

        ::-webkit-scrollbar-thumb {
          background: ${theme.colors.primary};
          border-radius: 4px;
        }

        body {
          margin: 0;
          padding: 0;
          overflow-x: hidden;
          -webkit-font-smoothing: antialiased;
        }

        html {
          font-size: 16px;
          -webkit-text-size-adjust: 100%;
        }

        @media (max-width: 480px) {
          button, input, select {
            min-height: 44px;
            font-size: 16px;
          }
        }
      `}</style>
    </div>
  );
};

export default function AppWrapper() {
  return (
    <AuthProvider>
      <BeatTheOdds />
    </AuthProvider>
  );
}