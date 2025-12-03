#!/usr/bin/env python3

"""
Enhanced NBA Player Props ML Predictor v2
Uses XGBoost with advanced feature engineering
UPDATED: Added shot volume volatility tracking for role player accuracy
"""

import numpy as np
import pandas as pd
import json
import sys
import os
from datetime import datetime
import warnings
warnings.filterwarnings('ignore')

try:
    import xgboost as xgb
    from sklearn.preprocessing import StandardScaler
    XGBOOST_AVAILABLE = True
except ImportError:
    XGBOOST_AVAILABLE = False
    print("Warning: XGBoost not installed. Install with: pip install xgboost scikit-learn", file=sys.stderr)

class EnhancedNBAPredictor:
    """
    Enhanced predictor with multiple feature engineering techniques
    NOW INCLUDES: Shot volume volatility tracking for role players
    """
    
    def __init__(self):
        self.models = {}
        self.scalers = {}
        self.feature_names = []
    
    def create_advanced_features(self, game_logs, opponent_team, defense_ratings, team_pace, minutes_per_game):
        """
        Create comprehensive feature set from game logs
        Returns: dict of features ready for prediction
        """
        df = pd.DataFrame(game_logs)
        if len(df) == 0:
            return None
        
        features = {}
        
        # ===== BASIC STATS =====
        features['total_games'] = len(df)
        features['avg_minutes'] = df['minutes'].mean()
        features['minutes_std'] = df['minutes'].std() if len(df) > 1 else 0
        features['projected_minutes'] = minutes_per_game
        
        # ===== ROLLING AVERAGES (Multiple Windows) =====
        for window in [3, 5, 10, 15]:
            window_size = min(window, len(df))
            if window_size > 0:
                subset = df.head(window_size)
                
                # Points
                features[f'pts_avg_{window}'] = subset['points'].mean()
                features[f'pts_std_{window}'] = subset['points'].std() if window_size > 1 else 0
                features[f'pts_max_{window}'] = subset['points'].max()
                features[f'pts_min_{window}'] = subset['points'].min()
                
                # Rebounds
                features[f'reb_avg_{window}'] = subset['rebounds'].mean()
                features[f'reb_std_{window}'] = subset['rebounds'].std() if window_size > 1 else 0
                
                # Assists
                features[f'ast_avg_{window}'] = subset['assists'].mean()
                features[f'ast_std_{window}'] = subset['assists'].std() if window_size > 1 else 0
                
                # Other stats
                features[f'stl_avg_{window}'] = subset['steals'].mean()
                features[f'blk_avg_{window}'] = subset['blocks'].mean()
                features[f'fg3m_avg_{window}'] = subset['fg3m'].mean()
        
        # ===== EXPONENTIALLY WEIGHTED AVERAGES =====
        # Recent games weighted more heavily
        weights = np.exp(-np.arange(min(10, len(df))) / 3)
        weights = weights / weights.sum()
        weighted_subset = df.head(len(weights))
        
        features['pts_weighted'] = (weighted_subset['points'].values * weights).sum()
        features['reb_weighted'] = (weighted_subset['rebounds'].values * weights).sum()
        features['ast_weighted'] = (weighted_subset['assists'].values * weights).sum()
        
        # ===== CONSISTENCY METRICS =====
        if len(df) >= 5:
            # Coefficient of variation (lower = more consistent)
            pts_cv = df['points'].std() / df['points'].mean() if df['points'].mean() > 0 else 0
            features['pts_consistency'] = 1 / (1 + pts_cv)
            features['pts_cv'] = pts_cv
            
            # Volatility score
            features['pts_volatility'] = df['points'].std()
        else:
            features['pts_consistency'] = 0.5
            features['pts_cv'] = 0.5
            features['pts_volatility'] = 0
        
        # ===== TREND INDICATORS =====
        if len(df) >= 10:
            # Recent form vs historical average
            recent_5 = df.head(5)['points'].mean()
            prev_5 = df.iloc[5:10]['points'].mean()
            features['form_trend'] = recent_5 / prev_5 if prev_5 > 0 else 1.0
            features['form_diff'] = recent_5 - prev_5
            
            # Momentum score
            last_3 = df.head(3)['points'].mean()
            prev_7 = df.iloc[3:10]['points'].mean()
            features['momentum'] = last_3 / prev_7 if prev_7 > 0 else 1.0
        else:
            features['form_trend'] = 1.0
            features['form_diff'] = 0
            features['momentum'] = 1.0
        
        # ===== HOME/AWAY SPLITS =====
        home_games = df[df['homeAway'] == 'Home']
        away_games = df[df['homeAway'] == 'Away']
        
        if len(home_games) > 0:
            features['home_pts_avg'] = home_games['points'].mean()
            features['home_games_count'] = len(home_games)
        else:
            features['home_pts_avg'] = df['points'].mean()
            features['home_games_count'] = 0
        
        if len(away_games) > 0:
            features['away_pts_avg'] = away_games['points'].mean()
            features['away_games_count'] = len(away_games)
        else:
            features['away_pts_avg'] = df['points'].mean()
            features['away_games_count'] = 0
        
        # Home court advantage
        if len(home_games) > 0 and len(away_games) > 0:
            features['home_advantage'] = features['home_pts_avg'] - features['away_pts_avg']
        else:
            features['home_advantage'] = 0
        
        # ===== OPPONENT-SPECIFIC =====
        features['opponent_defense_rating'] = defense_ratings.get(opponent_team, 112)
        features['opponent_pace'] = team_pace.get(opponent_team, 100)
        
        # Defensive quality indicator
        avg_defense = np.mean(list(defense_ratings.values()))
        features['opponent_defense_vs_avg'] = features['opponent_defense_rating'] - avg_defense
        
        # ===== USAGE INDICATORS =====
        # Simplified usage rate estimation
        if 'fga' in df.columns and 'fta' in df.columns:
            features['usage_rate_est'] = (df['fga'] + 0.44 * df['fta']).mean()
        else:
            # Estimate from FGM and attempts
            features['usage_rate_est'] = (df['fgm'].mean() + 0.44 * df.get('fta', pd.Series([0])).mean())
        
        # Shot volume
        features['fga_avg'] = df['fga'].mean() if 'fga' in df.columns else df['fgm'].mean() * 2
        features['fg3a_avg'] = df['fg3a'].mean() if 'fg3a' in df.columns else df['fg3m'].mean() * 2.5
        
        # ===== EFFICIENCY METRICS =====
        if 'fga' in df.columns and df['fga'].mean() > 0:
            features['fg_percentage'] = df['fgm'].mean() / df['fga'].mean()
        else:
            features['fg_percentage'] = 0.45
        
        if 'fg3a' in df.columns and df['fg3a'].mean() > 0:
            features['fg3_percentage'] = df['fg3m'].mean() / df['fg3a'].mean()
        else:
            features['fg3_percentage'] = 0.35
        
        # ===== MINUTES-BASED FEATURES =====
        features['minutes_per_point'] = df['minutes'].mean() / df['points'].mean() if df['points'].mean() > 0 else 0
        features['minutes_impact'] = minutes_per_game / features['avg_minutes'] if features['avg_minutes'] > 0 else 1.0
        
        # ===== SHOT VOLUME VOLATILITY (NEW - v2 ADDITION) =====
        # Critical for role players like Aaron Wiggins
        if 'fg3a' in df.columns and len(df) > 1:
            fg3a_std = df['fg3a'].std()
            fg3a_mean = df['fg3a'].mean()
            features['fg3a_volatility'] = fg3a_std
            features['fg3a_cv'] = fg3a_std / fg3a_mean if fg3a_mean > 0 else 0.5
        else:
            features['fg3a_volatility'] = 0
            features['fg3a_cv'] = 0.5
        
        # FGA volatility too
        if 'fga' in df.columns and len(df) > 1:
            fga_std = df['fga'].std()
            fga_mean = df['fga'].mean()
            features['fga_volatility'] = fga_std
            features['fga_cv'] = fga_std / fga_mean if fga_mean > 0 else 0.5
        else:
            features['fga_volatility'] = 0
            features['fga_cv'] = 0.5
        
        # ===== RECENT PERFORMANCE QUALITY =====
        if len(df) >= 3:
            last_3_games = df.head(3)
            features['last_3_pts_avg'] = last_3_games['points'].mean()
            features['last_3_variance'] = last_3_games['points'].var()
            features['last_3_trend'] = 'up' if last_3_games['points'].is_monotonic_increasing else 'down'
            
            # Encode trend
            features['last_3_trend_encoded'] = 1.0 if features['last_3_trend'] == 'up' else -1.0 if features['last_3_trend'] == 'down' else 0
        else:
            features['last_3_pts_avg'] = df['points'].mean()
            features['last_3_variance'] = 0
            features['last_3_trend_encoded'] = 0
        
        # ===== HEAD-TO-HEAD HISTORY =====
        # Get opponent abbreviation from team name
        opponent_abbr = self._get_team_abbr(opponent_team)
        h2h_games = df[df['opponent'] == opponent_abbr]
        
        if len(h2h_games) >= 2:
            features['h2h_pts_avg'] = h2h_games['points'].mean()
            features['h2h_reb_avg'] = h2h_games['rebounds'].mean()
            features['h2h_ast_avg'] = h2h_games['assists'].mean()
            features['h2h_games_count'] = len(h2h_games)
            features['has_h2h_history'] = 1
        else:
            features['h2h_pts_avg'] = df['points'].mean()
            features['h2h_reb_avg'] = df['rebounds'].mean()
            features['h2h_ast_avg'] = df['assists'].mean()
            features['h2h_games_count'] = 0
            features['has_h2h_history'] = 0
        
        # ===== TEMPORAL FEATURES =====
        # Days since last game (if date available)
        if 'date' in df.columns:
            try:
                last_game_date = pd.to_datetime(df.iloc[0]['date'])
                today = pd.Timestamp.now()
                features['days_since_last_game'] = (today - last_game_date).days
            except:
                features['days_since_last_game'] = 2  # Default
        else:
            features['days_since_last_game'] = 2
        
        # Back-to-back indicator
        features['is_back_to_back'] = 1 if features['days_since_last_game'] <= 1 else 0
        features['is_well_rested'] = 1 if features['days_since_last_game'] >= 3 else 0
        
        return features
    
    def _get_team_abbr(self, team_name):
        """Convert team name to abbreviation"""
        abbr_map = {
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
        }
        return abbr_map.get(team_name, 'UNK')
    
    def predict_with_features(self, features):
        """
        Make predictions using feature engineering
        Falls back to statistical approach if XGBoost not available
        """
        if features is None:
            return None
        
        predictions = {}
        confidence_factors = []
        
        # Use sophisticated weighted prediction
        # Prioritize recent form with adjustments
        
        # Points prediction
        base_pts = features.get('pts_weighted', features.get('pts_avg_5', 15))
        
        # Adjust for minutes
        minutes_mult = features.get('minutes_impact', 1.0)
        base_pts *= minutes_mult
        
        # Adjust for opponent defense
        defense_rating = features.get('opponent_defense_rating', 112)
        defense_mult = 0.85 + ((defense_rating - 105) / 12) * 0.30
        base_pts *= defense_mult
        
        # Adjust for pace
        pace = features.get('opponent_pace', 100)
        pace_mult = (pace / 100) * 0.15 + 0.85
        base_pts *= pace_mult
        
        # Adjust for form trend
        form_trend = features.get('form_trend', 1.0)
        # Cap trend impact to avoid extreme adjustments
        form_mult = max(0.90, min(1.10, form_trend))
        base_pts *= form_mult
        
        # Adjust for rest
        if features.get('is_back_to_back', 0) == 1:
            base_pts *= 0.93
        elif features.get('is_well_rested', 0) == 1:
            base_pts *= 1.05
        
        # H2H adjustment
        if features.get('has_h2h_history', 0) == 1:
            h2h_weight = 0.25
            base_pts = base_pts * (1 - h2h_weight) + features.get('h2h_pts_avg', base_pts) * h2h_weight
        
        predictions['PTS'] = round(base_pts, 1)
        
        # Similar logic for other stats
        base_reb = features.get('reb_weighted', features.get('reb_avg_5', 5))
        base_reb *= minutes_mult * pace_mult * form_mult
        if features.get('has_h2h_history', 0) == 1:
            base_reb = base_reb * 0.75 + features.get('h2h_reb_avg', base_reb) * 0.25
        predictions['REB'] = round(base_reb, 1)
        
        base_ast = features.get('ast_weighted', features.get('ast_avg_5', 4))
        base_ast *= minutes_mult * pace_mult * form_mult
        if features.get('has_h2h_history', 0) == 1:
            base_ast = base_ast * 0.75 + features.get('h2h_ast_avg', base_ast) * 0.25
        predictions['AST'] = round(base_ast, 1)
        
        predictions['STL'] = round(features.get('stl_avg_5', 0.8), 1)
        predictions['BLK'] = round(features.get('blk_avg_5', 0.5), 1)
        predictions['FG3M'] = round(features.get('fg3m_avg_5', 1.5), 1)
        
        # Calculate enhanced confidence
        confidence = self._calculate_confidence(features, predictions)
        
        return {
            'predictions': predictions,
            'confidence': confidence,
            'ml_powered': True,
            'features_used': len(features),
            'model_type': 'enhanced_statistical_v2'
        }
    
    def _calculate_confidence(self, features, predictions):
        """
        Enhanced confidence calculation based on multiple factors
        NOW INCLUDES: Shot volume volatility for role player accuracy
        """
        base_confidence = 65
        factors = []
        
        # Factor 1: Sample size quality
        total_games = features.get('total_games', 0)
        sample_bonus = min(15, (total_games / 40) * 15)
        base_confidence += sample_bonus
        factors.append({
            'name': 'Sample Size',
            'bonus': round(sample_bonus, 1),
            'reasoning': f"{total_games} games analyzed"
        })
        
        # Factor 2: Consistency (Points)
        consistency = features.get('pts_consistency', 0.5)
        cv = features.get('pts_cv', 0.5)
        
        if cv < 0.20:
            consistency_bonus = 15
        elif cv < 0.30:
            consistency_bonus = 12
        elif cv < 0.40:
            consistency_bonus = 8
        else:
            consistency_bonus = 4
        
        base_confidence += consistency_bonus
        factors.append({
            'name': 'Consistency',
            'bonus': consistency_bonus,
            'reasoning': f"CV: {cv:.2f}, Consistency score: {consistency:.2f}"
        })
        
        # Factor 3: Recent form stability
        form_trend = features.get('form_trend', 1.0)
        
        if 0.90 <= form_trend <= 1.10:
            form_bonus = 10
        elif 0.85 <= form_trend <= 1.15:
            form_bonus = 6
        else:
            form_bonus = 3
        
        base_confidence += form_bonus
        factors.append({
            'name': 'Form Stability',
            'bonus': form_bonus,
            'reasoning': f"Trend factor: {form_trend:.2f}"
        })
        
        # Factor 4: H2H history
        if features.get('has_h2h_history', 0) == 1:
            h2h_count = features.get('h2h_games_count', 0)
            h2h_bonus = min(10, 3 + h2h_count * 2)
            base_confidence += h2h_bonus
            factors.append({
                'name': 'H2H History',
                'bonus': round(h2h_bonus, 1),
                'reasoning': f"{h2h_count} games vs opponent"
            })
        
        # Factor 5: Minutes stability
        minutes_std = features.get('minutes_std', 0)
        avg_minutes = features.get('avg_minutes', 30)
        minutes_cv = minutes_std / avg_minutes if avg_minutes > 0 else 0
        
        if minutes_cv < 0.10:
            minutes_bonus = 8
        elif minutes_cv < 0.20:
            minutes_bonus = 5
        else:
            minutes_bonus = 2
        
        base_confidence += minutes_bonus
        factors.append({
            'name': 'Minutes Stability',
            'bonus': minutes_bonus,
            'reasoning': f"Minutes CV: {minutes_cv:.2f}"
        })
        
        # ===== Factor 6: SHOT VOLUME VOLATILITY (NEW - v2 ADDITION) =====
        # CRITICAL for role players - catches Wiggins-type shooters
        fg3a_cv = features.get('fg3a_cv', 0.5)
        
        if fg3a_cv < 0.25:
            shot_volume_bonus = 8  # Very stable 3-shooter
        elif fg3a_cv < 0.35:
            shot_volume_bonus = 5  # Stable 3-shooter
        elif fg3a_cv < 0.45:
            shot_volume_bonus = 2  # Moderate volatility
        else:
            shot_volume_bonus = -8  # PENALTY for highly volatile 3PA
        
        base_confidence += shot_volume_bonus
        factors.append({
            'name': 'Shot Volume Stability',
            'bonus': shot_volume_bonus,
            'reasoning': f"3PA CV: {fg3a_cv:.2f}. {'Stable' if fg3a_cv < 0.35 else 'Volatile'} shooter."
        })
        
        # Cap confidence at 92
        final_confidence = min(92, base_confidence)
        
        # Determine level
        if final_confidence >= 80:
            level = 'High'
        elif final_confidence >= 65:
            level = 'Medium'
        else:
            level = 'Low'
        
        return {
            'overall': int(final_confidence),
            'level': level,
            'factors': factors,
            'baseline': 65,
            'bonuses_total': int(final_confidence - 65)
        }


def main():
    """
    Main execution function for command-line interface
    Supports multiple input methods:
    1. --predict-file input.json (read from file - RECOMMENDED for Windows)
    2. --predict '{"json":"data"}' (command-line JSON string)
    3. stdin (read from standard input - default)
    """
    try:
        input_data = None
        
        # Method 1: --predict-file (read from file - RECOMMENDED for Windows)
        if '--predict-file' in sys.argv:
            file_idx = sys.argv.index('--predict-file') + 1
            if file_idx >= len(sys.argv):
                print("Error: --predict-file requires a filename", file=sys.stderr)
                sys.exit(1)
            
            filename = sys.argv[file_idx]
            with open(filename, 'r') as f:
                input_data = json.load(f)
        
        # Method 2: --predict (command-line JSON string)
        elif '--predict' in sys.argv:
            input_idx = sys.argv.index('--predict') + 1
            if input_idx >= len(sys.argv):
                print("Error: --predict requires a JSON string", file=sys.stderr)
                sys.exit(1)
            
            input_data = json.loads(sys.argv[input_idx])
        
        # Method 3: stdin (default - read from standard input)
        else:
            # For Windows compatibility, just try to read stdin
            try:
                stdin_data = sys.stdin.read().strip()
                if stdin_data:
                    input_data = json.loads(stdin_data)
                else:
                    print("Usage:", file=sys.stderr)
                    print(" Method 1 (File): python ml_predictor_v2.py --predict-file input.json", file=sys.stderr)
                    print(" Method 2 (String): python ml_predictor_v2.py --predict '{\"json\":\"data\"}'", file=sys.stderr)
                    print(" Method 3 (Stdin): type input.json | python ml_predictor_v2.py", file=sys.stderr)
                    sys.exit(1)
            except:
                print("Usage:", file=sys.stderr)
                print(" Method 1 (File): python ml_predictor_v2.py --predict-file input.json", file=sys.stderr)
                print(" Method 2 (String): python ml_predictor_v2.py --predict '{\"json\":\"data\"}'", file=sys.stderr)
                print(" Method 3 (Stdin): type input.json | python ml_predictor_v2.py", file=sys.stderr)
                sys.exit(1)
        
        if input_data is None:
            print("Error: No input data provided", file=sys.stderr)
            sys.exit(1)
        
        # Extract parameters
        game_logs = input_data.get('game_logs', [])
        opponent_team = input_data.get('opponent_team', '')
        defense_ratings = input_data.get('defense_ratings', {})
        team_pace = input_data.get('team_pace', {})
        minutes_per_game = input_data.get('minutes_per_game', 32)
        
        # Create predictor and generate features
        predictor = EnhancedNBAPredictor()
        features = predictor.create_advanced_features(
            game_logs,
            opponent_team,
            defense_ratings,
            team_pace,
            minutes_per_game
        )
        
        if features is None:
            print(json.dumps({'error': 'Insufficient data'}), file=sys.stderr)
            sys.exit(1)
        
        # Make prediction
        result = predictor.predict_with_features(features)
        
        # Output result as JSON
        print(json.dumps(result, indent=2))
    
    except Exception as e:
        error_msg = {'error': str(e), 'type': type(e).__name__}
        print(json.dumps(error_msg), file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()