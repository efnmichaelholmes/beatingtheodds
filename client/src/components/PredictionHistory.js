import React, { useState } from 'react';
import { Clock, TrendingUp, CheckCircle, XCircle, Calendar, Filter } from 'lucide-react';

const PredictionHistory = ({ 
  history = [], 
  theme, 
  isMobile 
}) => {
  const [filter, setFilter] = useState('all'); // 'all', 'accurate', 'inaccurate'

  const filteredHistory = history.filter(pred => {
    if (filter === 'accurate') return pred.accuracy_score >= 70;
    if (filter === 'inaccurate') return pred.accuracy_score < 70;
    return true;
  });

  const getAccuracyColor = (score) => {
    if (score >= 80) return theme.colors.success;
    if (score >= 60) return theme.colors.warning;
    return theme.colors.danger;
  };

  const averageAccuracy = history.length > 0
    ? (history.reduce((sum, pred) => sum + (pred.accuracy_score || 0), 0) / history.length).toFixed(1)
    : 0;

  return (
    <div style={{
      backgroundColor: theme.bg.secondary,
      borderRadius: 12,
      padding: isMobile ? 16 : 20,
      marginTop: 20
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Clock size={20} color={theme.colors.primary} />
          <h3 style={{ 
            margin: 0, 
            fontSize: isMobile ? 16 : 18, 
            fontWeight: 700,
            color: theme.text.primary 
          }}>
            Prediction History
          </h3>
        </div>
        <div style={{
          fontSize: 12,
          color: theme.text.secondary,
          backgroundColor: theme.bg.tertiary,
          padding: '4px 8px',
          borderRadius: 6
        }}>
          {history.length} predictions
        </div>
      </div>

      {/* Stats Summary */}
      {history.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: 12,
          marginBottom: 16
        }}>
          <div style={{
            backgroundColor: theme.bg.tertiary,
            padding: 12,
            borderRadius: 8,
            textAlign: 'center'
          }}>
            <div style={{
              fontSize: 24,
              fontWeight: 700,
              color: theme.colors.primary,
              marginBottom: 4
            }}>
              {averageAccuracy}%
            </div>
            <div style={{
              fontSize: 11,
              color: theme.text.secondary
            }}>
              Avg Accuracy
            </div>
          </div>

          <div style={{
            backgroundColor: theme.bg.tertiary,
            padding: 12,
            borderRadius: 8,
            textAlign: 'center'
          }}>
            <div style={{
              fontSize: 24,
              fontWeight: 700,
              color: theme.colors.success,
              marginBottom: 4
            }}>
              {history.filter(p => p.accuracy_score >= 70).length}
            </div>
            <div style={{
              fontSize: 11,
              color: theme.text.secondary
            }}>
              Accurate
            </div>
          </div>

          <div style={{
            backgroundColor: theme.bg.tertiary,
            padding: 12,
            borderRadius: 8,
            textAlign: 'center'
          }}>
            <div style={{
              fontSize: 24,
              fontWeight: 700,
              color: theme.colors.danger,
              marginBottom: 4
            }}>
              {history.filter(p => p.accuracy_score < 70).length}
            </div>
            <div style={{
              fontSize: 11,
              color: theme.text.secondary
            }}>
              Inaccurate
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{
        display: 'flex',
        gap: 8,
        marginBottom: 16
      }}>
        {['all', 'accurate', 'inaccurate'].map(filterType => (
          <button
            key={filterType}
            onClick={() => setFilter(filterType)}
            style={{
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
              backgroundColor: filter === filterType ? theme.colors.primary : theme.bg.tertiary,
              color: filter === filterType ? 'white' : theme.text.secondary,
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              textTransform: 'capitalize',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <Filter size={12} />
            {filterType}
          </button>
        ))}
      </div>

      {/* History List */}
      <div style={{
        maxHeight: 400,
        overflowY: 'auto'
      }}>
        {filteredHistory.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: 40,
            color: theme.text.secondary
          }}>
            <Clock size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
            <p style={{ margin: 0, fontSize: 14 }}>
              No prediction history yet
            </p>
            <p style={{ margin: 0, fontSize: 12, marginTop: 4 }}>
              Make some predictions to track your accuracy
            </p>
          </div>
        ) : (
          filteredHistory.map((pred, index) => {
            const predictionData = typeof pred.prediction_data === 'string' 
              ? JSON.parse(pred.prediction_data) 
              : pred.prediction_data;

            return (
              <div
                key={pred.id || index}
                style={{
                  backgroundColor: theme.bg.tertiary,
                  border: `1px solid ${theme.border.default}`,
                  borderRadius: 8,
                  padding: 12,
                  marginBottom: 8
                }}
              >
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'start',
                  marginBottom: 8
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: 14,
                      fontWeight: 700,
                      color: theme.text.primary,
                      marginBottom: 4
                    }}>
                      {pred.player_name}
                    </div>
                    <div style={{
                      fontSize: 11,
                      color: theme.text.secondary,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}>
                      <Calendar size={10} />
                      {new Date(pred.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  {pred.accuracy_score !== null && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 8px',
                      backgroundColor: `${getAccuracyColor(pred.accuracy_score)}20`,
                      borderRadius: 6
                    }}>
                      {pred.accuracy_score >= 70 ? (
                        <CheckCircle size={14} color={theme.colors.success} />
                      ) : (
                        <XCircle size={14} color={theme.colors.danger} />
                      )}
                      <span style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: getAccuracyColor(pred.accuracy_score)
                      }}>
                        {pred.accuracy_score}%
                      </span>
                    </div>
                  )}
                </div>

                {predictionData && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 8,
                    marginTop: 8
                  }}>
                    {['PTS', 'REB', 'AST'].map(stat => (
                      <div
                        key={stat}
                        style={{
                          backgroundColor: theme.bg.secondary,
                          padding: '6px 8px',
                          borderRadius: 6,
                          textAlign: 'center'
                        }}
                      >
                        <div style={{
                          fontSize: 9,
                          color: theme.text.secondary,
                          marginBottom: 2
                        }}>
                          {stat}
                        </div>
                        <div style={{
                          fontSize: 14,
                          fontWeight: 700,
                          color: theme.text.primary
                        }}>
                          {predictionData.predictions?.[stat]?.toFixed(1) || '-'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {pred.confidence_level && (
                  <div style={{
                    marginTop: 8,
                    fontSize: 11,
                    color: theme.text.secondary,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4
                  }}>
                    <TrendingUp size={10} />
                    Confidence: {pred.confidence_level}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default PredictionHistory;
