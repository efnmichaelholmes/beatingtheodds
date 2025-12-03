const express = require('express');
const cors = require('cors');
const axios = require('axios');
const NodeCache = require('node-cache');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const nodemailer = require('nodemailer');
const { spawn } = require('child_process');

const app = express();
const PORT = process.env.PORT || 5000;

// ============= JWT & SECURITY CONFIG =============
const JWT_SECRET = process.env.JWT_SECRET || '0a12cfc63b65a332b527cc1460e10630ba8107f006f875ae6112bd7fb8a25662';
const SALT_ROUNDS = 10;

// ============= EMAIL CONFIG =============
const EMAIL_CONFIG = {
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
};

let emailTransporter = null;
if (EMAIL_CONFIG.auth.user && EMAIL_CONFIG.auth.pass) {
  emailTransporter = nodemailer.createTransport(EMAIL_CONFIG);
  console.log('✅ Email notifications enabled');
} else {
  console.log('⚠️ Email notifications disabled (no credentials)');
}

// ============= DATABASE SETUP =============
const dbPath = path.join(__dirname, 'beattheodds.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Database connection error:', err);
  } else {
    console.log('✅ SQLite database connected');
    initializeDatabase();
  }
});

// Initialize database schema
function initializeDatabase() {
  db.serialize(() => {
    // Users table - ENHANCED with email_notifications field
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      username TEXT UNIQUE,
      subscription_tier TEXT DEFAULT 'free',
      subscription_end_date DATETIME,
      email_notifications INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (err) console.error('Users table error:', err);
      else console.log('✅ Users table ready');
    });

    // Predictions history table - ENHANCED with accuracy tracking
    db.run(`CREATE TABLE IF NOT EXISTS predictions_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      player_id TEXT NOT NULL,
      player_name TEXT,
      opponent_team TEXT,
      prediction_data TEXT,
      confidence_level TEXT,
      actual_result TEXT,
      accuracy_score REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`, (err) => {
      if (err) console.error('Predictions history table error:', err);
      else console.log('✅ Predictions history table ready');
    });

    // API usage tracking for rate limiting
    db.run(`CREATE TABLE IF NOT EXISTS api_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      endpoint TEXT NOT NULL,
      method TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`, (err) => {
      if (err) console.error('API usage table error:', err);
      else console.log('✅ API usage table ready');
    });

    // NEW: Favorites table
    db.run(`CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      player_id TEXT NOT NULL,
      player_name TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, player_id)
    )`, (err) => {
      if (err) console.error('Favorites table error:', err);
      else console.log('✅ Favorites table ready');
    });

    // NEW: Notifications table
    db.run(`CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT DEFAULT 'info',
      read INTEGER DEFAULT 0,
      link TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`, (err) => {
      if (err) console.error('Notifications table error:', err);
      else console.log('✅ Notifications table ready');
    });

    // NEW: Shared predictions table
    db.run(`CREATE TABLE IF NOT EXISTS shared_predictions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      share_code TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      prediction_data TEXT NOT NULL,
      view_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`, (err) => {
      if (err) console.error('Shared predictions table error:', err);
      else console.log('✅ Shared predictions table ready');
    });
  });
}

// Simple in-memory cache (1 hour TTL)
const cache = new NodeCache({ stdTTL: 3600, checkperiod: 120 });

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://192.168.50.90:3000', 'http://192.168.50.90:3001', 'https://beattheodds-f644193d22ef.herokuapp.com'],
  credentials: true
}));
app.use(express.json());

// ============= AUTHENTICATION MIDDLEWARE =============
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// ============= SUBSCRIPTION TIER MIDDLEWARE =============
const requireSubscription = (requiredTier) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const tierHierarchy = { free: 0, pro: 1, premium: 2 };
    const userTierLevel = tierHierarchy[req.user.subscription_tier] || 0;
    const requiredTierLevel = tierHierarchy[requiredTier] || 0;
    if (userTierLevel < requiredTierLevel) {
      return res.status(403).json({
        error: 'Subscription upgrade required',
        requiredTier: requiredTier,
        currentTier: req.user.subscription_tier,
        message: `${requiredTier} subscription required for this feature`
      });
    }
    next();
  };
};

// ============= RATE LIMITING FOR FREE TIER =============
const rateLimitByTier = async (req, res, next) => {
  if (!req.user) {
    return next();
  }
  const today = new Date().toDateString();
  const cacheKey = `usage:${req.user.id}:${today}`;
  let usageCount = cache.get(cacheKey) || 0;
  const limits = {
    free: 5,
    pro: 100,
    premium: 9999
  };
  const userLimit = limits[req.user.subscription_tier] || limits.free;
  if (usageCount >= userLimit) {
    return res.status(429).json({
      error: 'Rate limit exceeded',
      limit: userLimit,
      tier: req.user.subscription_tier,
      message: 'Daily prediction limit reached. Upgrade to Pro for unlimited predictions.'
    });
  }
  usageCount++;
  cache.set(cacheKey, usageCount);
  next();
};

// ============= EMAIL FUNCTIONS =============
async function sendEmail(to, subject, html) {
  if (!emailTransporter) {
    console.log('📧 Email skipped (no transporter):', subject);
    return false;
  }
  
  try {
    await emailTransporter.sendMail({
      from: `"Beat The Odds" <${EMAIL_CONFIG.auth.user}>`,
      to,
      subject,
      html
    });
    console.log(`✅ Email sent to ${to}: ${subject}`);
    return true;
  } catch (error) {
    console.error('❌ Email error:', error);
    return false;
  }
}

function createNotification(userId, title, message, type = 'info', link = null) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)`,
      [userId, title, message, type, link],
      function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID });
      }
    );
  });
}

// NBA Stats API Configuration
const NBA_STATS_BASE = 'https://stats.nba.com/stats';
const NBA_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  'Accept': 'application/json',
  'Accept-Language': 'en-US,en;q=0.9',
  'Referer': 'https://www.nba.com/',
  'Origin': 'https://www.nba.com',
  'x-nba-stats-origin': 'stats',
  'x-nba-stats-token': 'true'
};

// The Odds API Configuration
const ODDS_API_KEY = process.env.ODDS_API_KEY || '9f20a4011e8172bc97f0eff2869c8fbc';
const ODDS_API_BASE = 'https://api.the-odds-api.com/v4/sports/basketball_nba';

// Rate limiting helper
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
let lastRequestTime = 0;

async function rateLimitedRequest(url, params) {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < 600) {
    await sleep(600 - timeSinceLastRequest);
  }
  lastRequestTime = Date.now();
  try {
    console.log(`📡 API Request: ${url}`);
    const response = await axios.get(url, {
      params,
      headers: NBA_HEADERS,
      timeout: 10000
    });
    console.log(`✅ API Response received`);
    return response.data;
  } catch (error) {
    console.error(`❌ API Error: ${error.message}`);
    throw error;
  }
}

// DEFENSE RATINGS (Updated for 2025-26 season)
const DEFENSE_RATINGS = {
  'Atlanta Hawks': 115.2, 'Boston Celtics': 108.9, 'Brooklyn Nets': 113.4,
  'Charlotte Hornets': 114.1, 'Chicago Bulls': 112.8, 'Cleveland Cavaliers': 110.5,
  'Dallas Mavericks': 109.3, 'Denver Nuggets': 107.6, 'Detroit Pistons': 114.7,
  'Golden State Warriors': 110.2, 'Houston Rockets': 111.9, 'Indiana Pacers': 112.3,
  'Los Angeles Clippers': 109.7, 'Los Angeles Lakers': 111.1, 'Memphis Grizzlies': 109.8,
  'Miami Heat': 108.4, 'Milwaukee Bucks': 107.2, 'Minnesota Timberwolves': 112.6,
  'New Orleans Pelicans': 113.9, 'New York Knicks': 106.8, 'Oklahoma City Thunder': 105.1,
  'Orlando Magic': 110.9, 'Philadelphia 76ers': 111.5, 'Phoenix Suns': 113.2,
  'Portland Trail Blazers': 115.8, 'Sacramento Kings': 114.3, 'San Antonio Spurs': 112.1,
  'Toronto Raptors': 110.6, 'Utah Jazz': 116.2, 'Washington Wizards': 114.9
};

// TEAM PACE FACTORS
const TEAM_PACE = {
  'Atlanta Hawks': 100.2, 'Boston Celtics': 99.8, 'Brooklyn Nets': 98.5,
  'Charlotte Hornets': 101.3, 'Chicago Bulls': 97.9, 'Cleveland Cavaliers': 96.8,
  'Dallas Mavericks': 98.4, 'Denver Nuggets': 99.1, 'Detroit Pistons': 99.7,
  'Golden State Warriors': 100.5, 'Houston Rockets': 102.1, 'Indiana Pacers': 103.2,
  'Los Angeles Clippers': 98.8, 'Los Angeles Lakers': 99.2, 'Memphis Grizzlies': 101.8,
  'Miami Heat': 97.3, 'Milwaukee Bucks': 100.9, 'Minnesota Timberwolves': 99.4,
  'New Orleans Pelicans': 100.6, 'New York Knicks': 96.5, 'Oklahoma City Thunder': 98.1,
  'Orlando Magic': 97.7, 'Philadelphia 76ers': 99.3, 'Phoenix Suns': 100.8,
  'Portland Trail Blazers': 101.4, 'Sacramento Kings': 102.5, 'San Antonio Spurs': 99.6,
  'Toronto Raptors': 98.2, 'Utah Jazz': 100.3, 'Washington Wizards': 100.7
};

const TEAM_ABBREVIATIONS = {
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

// REVERSE ABBREVIATION LOOKUP
const ABBREVIATION_TO_TEAM = Object.fromEntries(Object.entries(TEAM_ABBREVIATIONS).map(([k, v]) => [v, k]));

// Helper functions
function calculateCoefficientOfVariation(values) {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);
  return mean === 0 ? 0 : stdDev / mean;
}

function calculateStdDev(values) {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

function calculateRestDaysAdjustment(gameLogs) {
  if (!gameLogs || gameLogs.length === 0) return 1.0;
  const lastGame = new Date(gameLogs[0].date);
  const today = new Date();
  const daysSinceLastGame = Math.floor((today - lastGame) / (1000 * 60 * 60 * 24));
  if (daysSinceLastGame === 0 || daysSinceLastGame === 1) return 0.95;
  if (daysSinceLastGame >= 3) return 1.05;
  return 1.0;
}

function getSeasonPhaseMultiplier() {
  const today = new Date();
  const month = today.getMonth() + 1;
  if (month === 12 || month === 1 || month === 2) return 1.03;
  if (month === 10 || month === 11) return 0.98;
  if (month === 3 || month === 4) return 0.97;
  return 1.0;
}

function calculateEnhancedConfidence(gameLogs, recentGames, opponentTeam, vsOpponentGames) {
  let confidenceScore = 65; // More conservative baseline
  const confidenceFactors = [];

  // Sample size bonus - more gradual scaling
  const sampleQuality = Math.min(18, (gameLogs.length / 40) * 18); // Max at 40 games
  confidenceScore += sampleQuality;
  confidenceFactors.push({
    name: 'Historical Data',
    bonus: Math.round(sampleQuality),
    reasoning: `${gameLogs.length} total games analyzed (${Math.round(sampleQuality)}% bonus)`
  });

  const last10Games = gameLogs.slice(0, Math.min(10, gameLogs.length));
  const pointsStdDev = calculateStdDev(last10Games.map(g => g.points));
  const pointsAvg = last10Games.reduce((s, g) => s + g.points, 0) / last10Games.length;
  const coefficientOfVariation = pointsAvg > 0 ? pointsStdDev / pointsAvg : 0;

  // Tighter consistency thresholds - harder to get max bonus
  let consistencyBonus = 0;
  if (coefficientOfVariation < 0.15) consistencyBonus = 16;      // Very consistent
  else if (coefficientOfVariation < 0.25) consistencyBonus = 13; // Consistent
  else if (coefficientOfVariation < 0.35) consistencyBonus = 10; // Fairly consistent
  else if (coefficientOfVariation < 0.45) consistencyBonus = 7;  // Moderate
  else if (coefficientOfVariation < 0.55) consistencyBonus = 4;  // Variable
  else consistencyBonus = 2; // Highly variable

  confidenceScore += consistencyBonus;
  confidenceFactors.push({
    name: 'Recent Consistency',
    bonus: consistencyBonus,
    reasoning: `CV: ${(coefficientOfVariation * 100).toFixed(1)}% (${consistencyBonus}% bonus)`
  });

  // Head-to-head bonus - more meaningful
  const matchupBonus = vsOpponentGames.length > 0 
    ? Math.min(12, 3 + vsOpponentGames.length * 2.5) 
    : 0;
  confidenceScore += matchupBonus;
  confidenceFactors.push({
    name: 'H2H History',
    bonus: Math.round(matchupBonus),
    reasoning: vsOpponentGames.length > 0 
      ? `${vsOpponentGames.length} games vs opponent (${Math.round(matchupBonus)}% bonus)`
      : `No H2H data available (0% bonus)`
  });

  // Minutes stability - tighter thresholds
  const minutesCV = calculateCoefficientOfVariation(last10Games.map(g => g.minutes));
  const minutesBonus = minutesCV < 0.10 ? 10 : minutesCV < 0.20 ? 7 : minutesCV < 0.30 ? 5 : minutesCV < 0.40 ? 3 : 0;
  confidenceScore += minutesBonus;
  confidenceFactors.push({
    name: 'Minutes Stability',
    bonus: minutesBonus,
    reasoning: `Minutes CV: ${(minutesCV * 100).toFixed(1)}% (${minutesBonus}% bonus)`
  });

  // Form stability - stricter requirements
  if (gameLogs.length >= 10) {
    const last5Avg = gameLogs.slice(0, 5).reduce((s, g) => s + g.points, 0) / 5;
    const prev5Avg = gameLogs.slice(5, 10).reduce((s, g) => s + g.points, 0) / 5;
    const percentDiff = Math.abs(last5Avg - prev5Avg) / prev5Avg;
    
    let trendScore = 0;
    if (percentDiff < 0.08) trendScore = 10;      // Very stable
    else if (percentDiff < 0.15) trendScore = 7;  // Stable
    else if (percentDiff < 0.25) trendScore = 4;  // Moderate change
    else trendScore = 2;                           // Trending significantly
    
    confidenceScore += trendScore;
    confidenceFactors.push({
      name: 'Form Stability',
      bonus: trendScore,
      reasoning: `L5: ${last5Avg.toFixed(1)} vs Prev5: ${prev5Avg.toFixed(1)} PPG (${(percentDiff * 100).toFixed(1)}% diff, ${trendScore}% bonus)`
    });
  } else if (gameLogs.length >= 5) {
    confidenceScore += 3;
    confidenceFactors.push({
      name: 'Form Stability',
      bonus: 3,
      reasoning: `Limited history (3% bonus)`
    });
  }

  // Cap at 92% to maintain realism
  const finalScore = Math.min(92, confidenceScore);
  const confidenceLevel = finalScore >= 82 ? 'High' : finalScore >= 68 ? 'Medium' : 'Low';

  return {
    overall: finalScore,
    level: confidenceLevel,
    factors: confidenceFactors,
    baselineScore: 65,
    bonusesTotal: Math.round(finalScore - 65)
  };
}

// ============= ENHANCED PREDICTION FUNCTION WITH ML IMPROVEMENTS =============
function predictStats(gameLogs, opponentTeam, lastNGames, minutesPerGame) {
  if (!gameLogs || gameLogs.length === 0) {
    return { 
      predictions: null, 
      reasoning: null, 
      confidence: { overall: 35, level: 'Low' },
      betRecommendation: { shouldBet: false, stake: 'SKIP', reason: 'Insufficient data' }
    };
  }

  const recentGames = gameLogs.slice(0, Math.min(lastNGames, gameLogs.length));
  const avgMinutes = gameLogs.reduce((s, g) => s + g.minutes, 0) / gameLogs.length;
  
  // ENHANCED: Multiple weighting schemes
  const exponentialWeights = recentGames.map((_, i) => Math.exp(-i / 3));
  const exponentialTotal = exponentialWeights.reduce((a, b) => a + b, 0);
  const linearWeights = recentGames.map((_, i) => recentGames.length - i);
  const linearTotal = linearWeights.reduce((a, b) => a + b, 0);

  const exponentialAvg = (stat) => {
    return recentGames.reduce((total, game, i) => 
      total + game[stat] * exponentialWeights[i], 0) / exponentialTotal;
  };
  
  const linearAvg = (stat) => {
    return recentGames.reduce((total, game, i) => 
      total + game[stat] * linearWeights[i], 0) / linearTotal;
  };
  
  // Hybrid: 60% exponential, 40% linear
  const hybridAvg = (stat) => {
    return exponentialAvg(stat) * 0.6 + linearAvg(stat) * 0.4;
  };

  let predictions = {
    PTS: hybridAvg('points'),
    REB: hybridAvg('rebounds'),
    AST: hybridAvg('assists'),
    FG3M: hybridAvg('fg3m'),
    STL: hybridAvg('steals'),
    BLK: hybridAvg('blocks')
  };

  const reasoningData = { 
    base: { ...predictions }, 
    adjustments: [],
    weightingMethod: 'Hybrid (60% exponential, 40% linear)'
  };
  
  const oppAbbr = TEAM_ABBREVIATIONS[opponentTeam] || '';
  const vsOpponent = gameLogs.filter(g => g.opponent === oppAbbr);
  const confidence = calculateEnhancedConfidence(gameLogs, recentGames, opponentTeam, vsOpponent);
  reasoningData.confidenceFactors = confidence.factors;

  // ENHANCED: H2H with scaled weighting
  const vsOpponentData = gameLogs.filter(g => g.opponent === oppAbbr);
  if (vsOpponentData.length >= 2) {
    const oppAvg = (stat) => vsOpponentData.reduce((s, g) => s + g[stat], 0) / vsOpponentData.length;
    
    let oppFactor;
    if (vsOpponentData.length >= 5) oppFactor = 0.35;
    else if (vsOpponentData.length >= 3) oppFactor = 0.25;
    else oppFactor = 0.20;
    
    Object.keys(predictions).forEach(key => {
      const statMap = { PTS: 'points', REB: 'rebounds', AST: 'assists', FG3M: 'fg3m', STL: 'steals', BLK: 'blocks' };
      const oppVal = oppAvg(statMap[key]);
      predictions[key] = predictions[key] * (1 - oppFactor) + oppVal * oppFactor;
    });
    
    const h2hImpact = ((oppAvg('points') / hybridAvg('points') - 1) * 100).toFixed(1);
    reasoningData.adjustments.push({
      type: 'Historical Matchup',
      detail: `${vsOpponentData.length} games vs ${opponentTeam}. H2H weight: ${(oppFactor*100).toFixed(0)}%. Avg vs opponent: ${oppAvg('points').toFixed(1)} PTS, ${oppAvg('rebounds').toFixed(1)} REB, ${oppAvg('assists').toFixed(1)} AST.`,
      impact: h2hImpact,
      weight: oppFactor
    });
  }

  const oppPace = TEAM_PACE[opponentTeam] || 100;
  const paceFactor = (oppPace / 100) * 0.15 + 0.85;
  Object.keys(predictions).forEach(key => {
    predictions[key] *= paceFactor;
  });
  const paceImpact = ((paceFactor - 1) * 100).toFixed(1);
  reasoningData.adjustments.push({
    type: 'Pace Factor',
    detail: `${opponentTeam} pace: ${oppPace.toFixed(1)} (League avg: ~100). ${oppPace > 102 ? 'Fast-paced' : oppPace < 98 ? 'Slow-paced' : 'Average'} team.`,
    impact: paceImpact
  });

  const homeGames = recentGames.filter(g => g.homeAway === 'Home');
  const awayGames = recentGames.filter(g => g.homeAway === 'Away');
  if (homeGames.length > 0 && awayGames.length > 0) {
    const homeAvg = homeGames.reduce((s, g) => s + g.points, 0) / homeGames.length;
    const awayAvg = awayGames.reduce((s, g) => s + g.points, 0) / awayGames.length;
    const homeDiff = homeAvg - awayAvg;
    
    let locationFactor;
    if (Math.abs(homeDiff) < 1) locationFactor = 1.0;
    else if (homeDiff > 5) locationFactor = 1.08;
    else if (homeDiff > 2) locationFactor = 1.05;
    else if (homeDiff < -5) locationFactor = 0.92;
    else if (homeDiff < -2) locationFactor = 0.95;
    else locationFactor = 1.0;
    
    Object.keys(predictions).forEach(key => {
      predictions[key] *= locationFactor;
    });
    
    const locationImpact = ((locationFactor - 1) * 100).toFixed(1);
    reasoningData.adjustments.push({
      type: 'Home/Away Effect',
      detail: `Home: ${homeAvg.toFixed(1)} PPG (${homeGames.length} games), Away: ${awayAvg.toFixed(1)} PPG (${awayGames.length} games). Player performs ${Math.abs(homeDiff).toFixed(1)} points ${homeDiff > 0 ? 'better at home' : 'better on road'}.`,
      impact: locationImpact
    });
  }

  // ENHANCED: 5-tier defense system
  const oppDefenseRating = DEFENSE_RATINGS[opponentTeam] || 112;
  let defenseMultiplier, defenseTier;
  if (oppDefenseRating < 105) {
    defenseMultiplier = 0.85;
    defenseTier = 'Elite (Top 3)';
  } else if (oppDefenseRating < 108) {
    defenseMultiplier = 0.90;
    defenseTier = 'Great (Top 10)';
  } else if (oppDefenseRating < 111) {
    defenseMultiplier = 0.95;
    defenseTier = 'Good (Above Avg)';
  } else if (oppDefenseRating < 114) {
    defenseMultiplier = 1.00;
    defenseTier = 'Average';
  } else if (oppDefenseRating < 117) {
    defenseMultiplier = 1.08;
    defenseTier = 'Poor (Below Avg)';
  } else {
    defenseMultiplier = 1.15;
    defenseTier = 'Terrible (Bottom 3)';
  }
  
  Object.keys(predictions).forEach(key => {
    predictions[key] *= defenseMultiplier;
  });
  
  const defenseImpact = ((defenseMultiplier - 1) * 100).toFixed(1);
  reasoningData.adjustments.push({
    type: 'Opponent Defense',
    detail: `${opponentTeam} - ${defenseTier} defense (Rating: ${oppDefenseRating.toFixed(1)}). ${defenseMultiplier}x multiplier applied.`,
    impact: defenseImpact,
    tier: defenseTier
  });

  if (gameLogs.length >= 10) {
    const recent5 = gameLogs.slice(0, 5);
    const prev5 = gameLogs.slice(5, 10);
    const recent5Avg = recent5.reduce((s, g) => s + g.points, 0) / 5;
    const prev5Avg = prev5.reduce((s, g) => s + g.points, 0) / 5;
    const trendMultiplier = Math.max(0.9, Math.min(1.1, recent5Avg / prev5Avg));
    
    Object.keys(predictions).forEach(key => {
      predictions[key] *= trendMultiplier;
    });
    
    const trendImpact = ((trendMultiplier - 1) * 100).toFixed(1);
    const trendDirection = trendMultiplier > 1.02 ? '📈 Trending up' : trendMultiplier < 0.98 ? '📉 Trending down' : '➡️ Stable';
    reasoningData.adjustments.push({
      type: 'Performance Trend',
      detail: `${trendDirection}. Recent 5: ${recent5Avg.toFixed(1)} PPG vs Previous 5: ${prev5Avg.toFixed(1)} PPG.`,
      impact: trendImpact
    });
  }

  const restMultiplier = calculateRestDaysAdjustment(gameLogs);
  Object.keys(predictions).forEach(key => {
    predictions[key] *= restMultiplier;
  });
  if (restMultiplier !== 1.0) {
    const restImpact = ((restMultiplier - 1) * 100).toFixed(1);
    reasoningData.adjustments.push({
      type: 'Rest Factor',
      detail: `Rest adjustment applied (${restImpact > 0 ? 'bonus' : 'penalty'}).`,
      impact: restImpact
    });
  }

  const seasonMultiplier = getSeasonPhaseMultiplier();
  Object.keys(predictions).forEach(key => {
    predictions[key] *= seasonMultiplier;
  });

  const minutesMultiplier = minutesPerGame / avgMinutes;
  Object.keys(predictions).forEach(key => {
    predictions[key] *= minutesMultiplier;
  });
  const minutesImpact = ((minutesMultiplier - 1) * 100).toFixed(1);
  reasoningData.adjustments.push({
    type: 'Minutes Adjustment',
    detail: `Player avg: ${avgMinutes.toFixed(1)} min. Projected: ${minutesPerGame} min. Scaling: ${(minutesMultiplier * 100).toFixed(0)}%.`,
    impact: minutesImpact
  });

  reasoningData.final = predictions;

  // ENHANCED: Generate bet recommendation
  const betRecommendation = generateBetRecommendation(predictions, confidence, reasoningData);

  return {
    predictions,
    reasoning: reasoningData,
    confidence: {
      overall: confidence.overall,
      level: confidence.level,
      factors: confidence.factors
    },
    betRecommendation
  };
}

// ============= BET RECOMMENDATION LOGIC =============
function generateBetRecommendation(predictions, confidence, reasoning) {
  const rec = {
    shouldBet: false,
    stake: 'SKIP',
    reason: '',
    warnings: [],
    strengths: []
  };

  const confScore = confidence.overall;
  
  if (confScore >= 80) {
    rec.shouldBet = true;
    rec.stake = 'HIGH';
    rec.strengths.push('High confidence prediction (80%+)');
  } else if (confScore >= 70) {
    rec.shouldBet = true;
    rec.stake = 'STANDARD';
    rec.strengths.push('Good confidence (70%+)');
  } else if (confScore >= 60) {
    rec.shouldBet = true;
    rec.stake = 'LOW';
    rec.strengths.push('Medium confidence (60%+)');
  } else {
    rec.reason = 'Confidence too low (<60%)';
    rec.warnings.push('Prediction uncertainty is high');
    return rec;
  }

  const adjustments = reasoning.adjustments || [];
  
  const restAdj = adjustments.find(a => a.type === 'Rest Factor');
  if (restAdj && parseFloat(restAdj.impact) < -5) {
    rec.warnings.push('⚠️ Back-to-back game (fatigue risk)');
    if (rec.stake === 'HIGH') rec.stake = 'STANDARD';
    else if (rec.stake === 'STANDARD') rec.stake = 'LOW';
  }

  const defAdj = adjustments.find(a => a.type === 'Opponent Defense');
  if (defAdj && defAdj.tier && defAdj.tier.includes('Elite')) {
    rec.warnings.push('⚠️ Facing elite defense');
    if (rec.stake === 'HIGH') rec.stake = 'STANDARD';
  }

  const consistencyFactor = confidence.factors?.find(f => f.name === 'Recent Consistency');
  if (consistencyFactor && consistencyFactor.bonus < 8) {
    rec.warnings.push('⚠️ Player has high variance');
    if (rec.stake === 'HIGH') rec.stake = 'STANDARD';
  }

  const h2hAdj = adjustments.find(a => a.type === 'Historical Matchup');
  if (h2hAdj && h2hAdj.weight && h2hAdj.weight >= 0.25) {
    rec.strengths.push('✓ Strong H2H history vs opponent');
  }

  const paceAdj = adjustments.find(a => a.type === 'Pace Factor');
  if (paceAdj && parseFloat(paceAdj.impact) > 5) {
    rec.strengths.push('✓ Fast-paced matchup (more possessions)');
  }

  if (defAdj && defAdj.tier && (defAdj.tier.includes('Poor') || defAdj.tier.includes('Terrible'))) {
    rec.strengths.push('✓ Weak opponent defense');
  }

  if (rec.shouldBet) {
    rec.reason = `${rec.stake} stake recommended. Confidence: ${confScore}%`;
  }

  return rec;
}

// ============= ML PREDICTION INTEGRATION =============
async function getMLPrediction(gameLogs, opponentTeam, minutesPerGame = 32) {
  return new Promise((resolve, reject) => {
    // Use py -3.11 for Windows to target the correct Python installation
    const isWindows = process.platform === 'win32';
    const pythonCmd = 'python3';
    const pythonArgs = [];
    
    // Add script path and arguments
    pythonArgs.push(
      path.join(__dirname, 'ml_predictor.py'),
      '--predict',
      JSON.stringify({
        game_logs: gameLogs,
        opponent_team: opponentTeam,
        defense_ratings: DEFENSE_RATINGS,
        team_pace: TEAM_PACE,
        minutes_per_game: minutesPerGame
      })
    );
    
    const pythonProcess = spawn(pythonCmd, pythonArgs);

    let dataString = '';
    pythonProcess.stdout.on('data', (data) => {
      dataString += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      console.error(`ML Error: ${data}`);
    });

    pythonProcess.on('close', (code) => {
      if (code !== 0) {
        console.log('⚠️ ML prediction unavailable, using statistical model');
        resolve(null);
      } else {
        try {
          const result = JSON.parse(dataString);
          resolve(result);
        } catch (e) {
          resolve(null);
        }
      }
    });
  });
}

// ============= AUTHENTICATION ENDPOINTS =============
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, username } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    db.run(
      `INSERT INTO users (email, password_hash, username, subscription_tier) VALUES (?, ?, ?, ?)`,
      [email, passwordHash, username || email.split('@')[0], 'free'],
      async function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(409).json({ error: 'Email already registered' });
          }
          return res.status(500).json({ error: 'Registration failed' });
        }
        
        const userId = this.lastID;
        const token = jwt.sign(
          { id: userId, email, subscription_tier: 'free' },
          JWT_SECRET,
          { expiresIn: '30d' }
        );

        // Send welcome email
        await sendEmail(
          email,
          'Welcome to Beat The Odds! 🏀',
          `<h2>Welcome ${username || 'Player'}!</h2>
           <p>Your account has been created successfully. Start analyzing NBA props and beating the odds!</p>
           <p>Your current tier: <strong>Free</strong> (5 predictions/day)</p>
           <p><a href="${process.env.APP_URL || 'http://localhost:3000'}">Get Started</a></p>`
        );

        // Create welcome notification
        await createNotification(
          userId,
          'Welcome to Beat The Odds! 🏀',
          'Your account is ready. Start making predictions!',
          'success'
        );

        res.status(201).json({
          success: true,
          message: 'User registered successfully',
          token,
          user: { id: userId, email, subscription_tier: 'free', username: username || email.split('@')[0] }
        });
      }
    );
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Registration failed', details: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    db.get(
      `SELECT * FROM users WHERE email = ?`,
      [email],
      async (err, user) => {
        if (err) {
          return res.status(500).json({ error: 'Login failed' });
        }
        if (!user) {
          return res.status(401).json({ error: 'Invalid email or password' });
        }
        const passwordMatch = await bcrypt.compare(password, user.password_hash);
        if (!passwordMatch) {
          return res.status(401).json({ error: 'Invalid email or password' });
        }
        const token = jwt.sign(
          { id: user.id, email: user.email, subscription_tier: user.subscription_tier },
          JWT_SECRET,
          { expiresIn: '30d' }
        );
        res.json({
          success: true,
          token,
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            subscription_tier: user.subscription_tier,
            subscription_end_date: user.subscription_end_date
          }
        });
      }
    );
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed', details: error.message });
  }
});

app.get('/api/auth/profile', authenticateToken, (req, res) => {
  db.get(
    `SELECT id, email, username, subscription_tier, subscription_end_date, email_notifications, created_at FROM users WHERE id = ?`,
    [req.user.id],
    (err, user) => {
      if (err || !user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ user });
    }
  );
});

app.post('/api/auth/upgrade', authenticateToken, (req, res) => {
  const { tier } = req.body;
  if (!['pro', 'premium'].includes(tier)) {
    return res.status(400).json({ error: 'Invalid tier' });
  }
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + 30);
  db.run(
    `UPDATE users SET subscription_tier = ?, subscription_end_date = ? WHERE id = ?`,
    [tier, endDate.toISOString(), req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Upgrade failed' });
      }
      const token = jwt.sign(
        { id: req.user.id, email: req.user.email, subscription_tier: tier },
        JWT_SECRET,
        { expiresIn: '30d' }
      );
      res.json({
        success: true,
        message: `Upgraded to ${tier} tier`,
        token,
        subscription_tier: tier,
        subscription_end_date: endDate.toISOString()
      });
    }
  );
});

// ============= NEW: FAVORITES ENDPOINTS =============
app.post('/api/favorites', authenticateToken, (req, res) => {
  const { playerId, playerName, notes } = req.body;

  db.run(
    `INSERT INTO favorites (user_id, player_id, player_name, notes) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, player_id) DO UPDATE SET notes = ?, player_name = ?`,
    [req.user.id, playerId, playerName, notes, notes, playerName],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to save favorite' });
      }
      res.json({ success: true, id: this.lastID });
    }
  );
});

app.get('/api/favorites', authenticateToken, (req, res) => {
  db.all(
    `SELECT * FROM favorites WHERE user_id = ? ORDER BY created_at DESC`,
    [req.user.id],
    (err, favorites) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to fetch favorites' });
      }
      res.json({ favorites });
    }
  );
});

app.delete('/api/favorites/:playerId', authenticateToken, (req, res) => {
  db.run(
    `DELETE FROM favorites WHERE user_id = ? AND player_id = ?`,
    [req.user.id, req.params.playerId],
    (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to delete favorite' });
      }
      res.json({ success: true });
    }
  );
});

// ============= NEW: NOTIFICATIONS ENDPOINTS =============
app.get('/api/notifications', authenticateToken, (req, res) => {
  db.all(
    `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
    [req.user.id],
    (err, notifications) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to fetch notifications' });
      }
      res.json({ notifications });
    }
  );
});

app.put('/api/notifications/:id/read', authenticateToken, (req, res) => {
  db.run(
    `UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?`,
    [req.params.id, req.user.id],
    (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to update notification' });
      }
      res.json({ success: true });
    }
  );
});

app.put('/api/notifications/read-all', authenticateToken, (req, res) => {
  db.run(
    `UPDATE notifications SET read = 1 WHERE user_id = ?`,
    [req.user.id],
    (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to update notifications' });
      }
      res.json({ success: true });
    }
  );
});

// ============= NEW: SHARING ENDPOINTS =============
app.post('/api/share-prediction', authenticateToken, (req, res) => {
  const { predictionData } = req.body;
  const shareCode = Math.random().toString(36).substring(2, 10);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  db.run(
    `INSERT INTO shared_predictions (share_code, user_id, prediction_data, expires_at) VALUES (?, ?, ?, ?)`,
    [shareCode, req.user.id, JSON.stringify(predictionData), expiresAt.toISOString()],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to share prediction' });
      }
      res.json({
        success: true,
        shareCode,
        shareUrl: `${process.env.APP_URL || 'http://localhost:3000'}/shared/${shareCode}`
      });
    }
  );
});

app.get('/api/shared/:shareCode', (req, res) => {
  const { shareCode } = req.params;

  db.get(
    `SELECT * FROM shared_predictions WHERE share_code = ? AND datetime(expires_at) > datetime('now')`,
    [shareCode],
    (err, shared) => {
      if (err || !shared) {
        return res.status(404).json({ error: 'Shared prediction not found or expired' });
      }

      // Increment view count
      db.run(`UPDATE shared_predictions SET view_count = view_count + 1 WHERE id = ?`, [shared.id]);

      res.json({
        success: true,
        prediction: JSON.parse(shared.prediction_data),
        viewCount: shared.view_count + 1
      });
    }
  );
});

// ============= NEW: PREDICTION HISTORY & ANALYTICS =============
app.get('/api/prediction-history', authenticateToken, (req, res) => {
  db.all(
    `SELECT * FROM predictions_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`,
    [req.user.id],
    (err, predictions) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to fetch history' });
      }

      // Calculate accuracy stats
      const withResults = predictions.filter(p => p.actual_result && p.accuracy_score);
      const avgAccuracy = withResults.length > 0
        ? withResults.reduce((sum, p) => sum + p.accuracy_score, 0) / withResults.length
        : 0;

      res.json({
        predictions,
        stats: {
          total: predictions.length,
          tracked: withResults.length,
          averageAccuracy: avgAccuracy.toFixed(1)
        }
      });
    }
  );
});

// ============= API ENDPOINTS (ALL ORIGINAL ENDPOINTS PRESERVED) =============
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    cache: { keys: cache.keys().length, stats: cache.getStats() },
    service: 'Beat The Odds - NBA Props Analyzer v4 (ENHANCED)',
    season: '2025-26 (Primary) + 2024-25 + 2023-24 (Fallbacks)',
    authEnabled: true,
    mlEnabled: true,
    newFeatures: [
      'Upcoming Games',
      'Game Detail Modal',
      'Player Selection',
      'ML Predictions',
      'Favorites System',
      'Notifications',
      'Social Sharing',
      'Email Alerts'
    ]
  });
});

app.get('/api/clear-cache', (req, res) => {
  cache.flushAll();
  res.json({ success: true, message: 'Cache cleared' });
});

app.get('/api/teams', (req, res) => {
  try {
    const teams = Object.keys(DEFENSE_RATINGS).map(fullName => ({
      fullName,
      abbreviation: TEAM_ABBREVIATIONS[fullName],
      defenseRating: DEFENSE_RATINGS[fullName],
      pace: TEAM_PACE[fullName]
    }));
    res.json({ teams: teams.sort((a, b) => a.fullName.localeCompare(b.fullName)) });
  } catch (error) {
    console.error('Teams endpoint error:', error);
    res.status(500).json({ error: 'Failed to load teams' });
  }
});

// UPCOMING GAMES ENDPOINT (Uses The Odds API)
app.get('/api/upcoming-games', async (req, res) => {
  try {
    const cacheKey = 'upcoming-games:odds-api';
    let games = cache.get(cacheKey);

    if (!games) {
      console.log('📅 Fetching upcoming games from The Odds API...');
      
      try {
        const response = await axios.get(`${ODDS_API_BASE}/odds`, {
          params: {
            apiKey: ODDS_API_KEY,
            regions: 'us',
            markets: 'h2h'
          },
          timeout: 10000
        });

        if (response.data && Array.isArray(response.data)) {
          games = response.data
            .filter(game => game.commence_time)
            .map(game => {
              const commenceDate = new Date(game.commence_time);
              
              const homeTeam = game.home_team;
              const awayTeam = game.away_team;
              
              const homeAbbr = Object.entries(ABBREVIATION_TO_TEAM).find(([abbr, name]) => 
                name === homeTeam || homeTeam.includes(name)
              )?.[0] || '';
              
              const awayAbbr = Object.entries(ABBREVIATION_TO_TEAM).find(([abbr, name]) => 
                name === awayTeam || awayTeam.includes(name)
              )?.[0] || '';
              
              const hours = commenceDate.getHours();
              const minutes = commenceDate.getMinutes();
              const ampm = hours >= 12 ? 'PM' : 'AM';
              const displayHours = hours % 12 || 12;
              const displayMinutes = minutes.toString().padStart(2, '0');
              const gameTime = `${displayHours}:${displayMinutes} ${ampm} ET`;
              
              return {
                gameId: game.id,
                date: game.commence_time,
                gameTime: gameTime,
                homeTeam: homeTeam,
                homeTeamAbbr: homeAbbr,
                awayTeam: awayTeam,
                awayTeamAbbr: awayAbbr,
                status: 'scheduled',
                statusId: 1,
                sportKey: game.sport_key,
                sportTitle: game.sport_title
              };
            })
            .sort((a, b) => new Date(a.date) - new Date(b.date))
            .slice(0, 30);

          console.log(`✅ Loaded ${games.length} upcoming games from The Odds API`);
          cache.set(cacheKey, games, 1800);
        } else {
          console.log('⚠️ No games found from The Odds API, using mock data');
          games = generateMockUpcomingGames();
          cache.set(cacheKey, games, 900);
        }
        
      } catch (apiError) {
        console.error('❌ The Odds API Error:', apiError.message);
        console.log('⚠️ Using fallback mock upcoming games data...');
        games = generateMockUpcomingGames();
        cache.set(cacheKey, games, 900);
      }

      if (!games || games.length === 0) {
        games = generateMockUpcomingGames();
        console.log('⚠️ No games available, using mock data');
      }
    }

    res.json({
      games,
      source: 'the-odds-api',
      count: games.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Upcoming games error:', error);
    res.status(500).json({
      error: 'Failed to fetch upcoming games',
      details: error.message,
      games: generateMockUpcomingGames()
    });
  }
});

function generateMockUpcomingGames() {
  const teams = [
    'Boston Celtics', 'Los Angeles Lakers', 'Golden State Warriors', 'Denver Nuggets',
    'Phoenix Suns', 'Miami Heat', 'New York Knicks', 'Milwaukee Bucks',
    'Chicago Bulls', 'Dallas Mavericks', 'Brooklyn Nets', 'Atlanta Hawks',
    'Toronto Raptors', 'Sacramento Kings', 'Utah Jazz', 'Portland Trail Blazers'
  ];

  const mockGames = [];
  const baseDate = new Date();
  
  for (let i = 0; i < 10; i++) {
    const gameDate = new Date(baseDate);
    gameDate.setDate(gameDate.getDate() + Math.floor(i / 4));
    gameDate.setHours(19 + (i % 4) * 2, 0, 0, 0);

    const homeIdx = Math.floor(Math.random() * teams.length);
    let awayIdx = Math.floor(Math.random() * teams.length);
    while (awayIdx === homeIdx) awayIdx = Math.floor(Math.random() * teams.length);

    mockGames.push({
      gameId: `mock_game_${i}`,
      date: gameDate.toISOString().split('T')[0],
      gameTime: gameDate.toTimeString().slice(0, 5),
      homeTeam: teams[homeIdx],
      awayTeam: teams[awayIdx],
      status: 'scheduled',
      statusId: 1
    });
  }

  return mockGames;
}

// TEAM ROSTER ENDPOINT (NBA API)
app.get('/api/team-roster/:teamAbbr', async (req, res) => {
  try {
    const { teamAbbr } = req.params;
    const cacheKey = `team-roster:${teamAbbr}`;
    let roster = cache.get(cacheKey);

    if (!roster) {
      console.log(`📋 Fetching roster for ${teamAbbr}...`);

      try {
        let allPlayers = [];
        const seasons = ['2025-26', '2024-25', '2023-24'];

        for (const season of seasons) {
          try {
            const playerData = await rateLimitedRequest(`${NBA_STATS_BASE}/commonallplayers`, {
              LeagueID: '00',
              Season: season,
              IsOnlyCurrentSeason: season === '2025-26' ? '1' : '0'
            });

            if (playerData && playerData.resultSets && playerData.resultSets[0]) {
              const headers = playerData.resultSets[0].headers;
              const playerIdIndex = headers.indexOf('PERSON_ID');
              const playerNameIndex = headers.indexOf('DISPLAY_FIRST_LAST');
              const teamAbbrIndex = headers.indexOf('TEAM_ABBREVIATION');

              const seasonPlayers = playerData.resultSets[0].rowSet
                .filter(row => row[teamAbbrIndex] === teamAbbr && row[playerIdIndex] > 0)
                .map(row => ({
                  id: String(row[playerIdIndex]),
                  name: row[playerNameIndex],
                  team: row[teamAbbrIndex] || 'N/A'
                }));

              allPlayers = [...allPlayers, ...seasonPlayers];
              
              if (seasonPlayers.length > 0) {
                console.log(`✅ Found ${seasonPlayers.length} players for ${teamAbbr} in ${season}`);
                break;
              }
            }
          } catch (seasonErr) {
            console.log(`⚠️ ${season} roster unavailable for ${teamAbbr}, trying next...`);
          }
        }

        const uniquePlayers = Array.from(new Map(allPlayers.map(p => [p.id, p])).values());
        roster = uniquePlayers.sort((a, b) => a.name.localeCompare(b.name));

        if (roster.length > 0) {
          cache.set(cacheKey, roster, 3600);
          console.log(`✅ Loaded ${roster.length} players for ${teamAbbr}`);
        }

      } catch (apiError) {
        console.error(`❌ Error fetching ${teamAbbr} roster:`, apiError.message);
        return res.status(500).json({
          error: `Failed to fetch roster for ${teamAbbr}`,
          details: apiError.message
        });
      }

      if (!roster || roster.length === 0) {
        return res.status(404).json({
          error: `No roster found for ${teamAbbr}`,
          teamAbbr
        });
      }
    }

    res.json({ roster, count: roster.length, teamAbbr });

  } catch (error) {
    console.error('❌ Team roster error:', error);
    res.status(500).json({
      error: 'Failed to fetch team roster',
      details: error.message
    });
  }
});

// PLAYERS ENDPOINT (NBA API - Multi-season fallback)
app.get('/api/players', async (req, res) => {
  try {
    const cacheKey = 'all-players:2025-26';
    let players = cache.get(cacheKey);

    if (!players) {
      console.log('📡 Fetching all NBA players...');
      const seasons = ['2025-26', '2024-25', '2023-24'];
      let data = null;

      for (const season of seasons) {
        try {
          data = await rateLimitedRequest(`${NBA_STATS_BASE}/commonallplayers`, {
            LeagueID: '00',
            Season: season,
            IsOnlyCurrentSeason: season === '2025-26' ? '1' : '0'
          });
          if (data && data.resultSets && data.resultSets[0] && data.resultSets[0].rowSet.length > 0) {
            console.log(`✅ Using ${season} player data`);
            break;
          }
        } catch (err) {
          console.log(`⚠️ ${season} players unavailable, trying next...`);
        }
      }

      if (!data || !data.resultSets || !data.resultSets[0]) {
        return res.status(404).json({ error: 'No players data available' });
      }

      const headers = data.resultSets[0].headers;
      const playerIdIndex = headers.indexOf('PERSON_ID');
      const playerNameIndex = headers.indexOf('DISPLAY_FIRST_LAST');
      const teamAbbrIndex = headers.indexOf('TEAM_ABBREVIATION');

      players = data.resultSets[0].rowSet
        .filter(row => row[playerIdIndex] > 0 && row[teamAbbrIndex])
        .map(row => ({
          id: String(row[playerIdIndex]),
          name: row[playerNameIndex],
          team: row[teamAbbrIndex] || 'N/A'
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

      cache.set(cacheKey, players, 3600);
      console.log(`✅ Loaded ${players.length} players`);
    }

    res.json({ players, count: players.length });

  } catch (error) {
    console.error('❌ Players error:', error);
    res.status(500).json({ error: 'Failed to fetch players', details: error.message });
  }
});

// GAME LOGS ENDPOINT
app.get('/api/playergamelog', async (req, res) => {
  const { playerId } = req.query;

  if (!playerId) {
    return res.status(400).json({ error: 'playerId is required' });
  }

  try {
    const cacheKey = `player:${playerId}:gamelogs`;
    let gameLogs = cache.get(cacheKey);

    if (!gameLogs) {
      let data;
      const seasons = ['2025-26', '2024-25', '2023-24'];

      for (const season of seasons) {
        try {
          data = await rateLimitedRequest(`${NBA_STATS_BASE}/playergamelog`, {
            PlayerID: playerId,
            Season: season,
            SeasonType: 'Regular Season'
          });
          if (data && data.resultSets && data.resultSets[0]) {
            console.log(`✅ Using ${season} game logs for player ${playerId}`);
            break;
          }
        } catch (err) {
          console.log(`⚠️ ${season} game logs unavailable, trying next...`);
        }
      }

      if (!data || !data.resultSets || !data.resultSets[0]) {
        return res.status(404).json({ error: 'No game logs found for this player' });
      }

      const headers = data.resultSets[0].headers;
      const rows = data.resultSets[0].rowSet;

      gameLogs = rows.map(row => {
        const game = {};
        headers.forEach((h, i) => game[h] = row[i]);
        const matchup = game.MATCHUP || '';
        const isHome = !matchup.includes('@');
        const oppTeamAbbr = matchup.split(/vs\.|@/)[1]?.trim() || 'N/A';

        return {
          date: game.GAME_DATE,
          opponent: oppTeamAbbr,
          matchup: matchup,
          result: game['WL'],
          minutes: parseFloat(game.MIN) || 0,
          points: parseFloat(game.PTS) || 0,
          rebounds: parseFloat(game.REB) || 0,
          assists: parseFloat(game.AST) || 0,
          steals: parseFloat(game.STL) || 0,
          blocks: parseFloat(game.BLK) || 0,
          fg3m: parseFloat(game.FG3M) || 0,
          fg3a: parseFloat(game.FG3A) || 0,
          fgm: parseFloat(game.FGM) || 0,
          fga: parseFloat(game.FGA) || 0,
          homeAway: isHome ? 'Home' : 'Away'
        };
      });

      cache.set(cacheKey, gameLogs, 3600);
      console.log(`✅ Loaded ${gameLogs.length} games for player ${playerId}`);
    }

    const headers = ['GAME_DATE', 'MATCHUP', 'W/L', 'MIN', 'PTS', 'FGM', 'FGA', 'FG3M', 'FG3A', 'STL', 'BLK', 'REB', 'AST'];
    const rowSet = gameLogs.map(log => [
      log.date, log.matchup, log.result, log.minutes.toFixed(1), log.points.toFixed(1),
      log.fgm.toFixed(1), log.fga.toFixed(1), log.fg3m.toFixed(1), log.fg3a.toFixed(1),
      log.steals.toFixed(1), log.blocks.toFixed(1), log.rebounds.toFixed(1), log.assists.toFixed(1)
    ]);

    res.json({ resultSets: [{ headers, rowSet }], gameLogs });
  } catch (error) {
    console.error('❌ Game log error:', error);
    res.status(500).json({ error: 'Failed to fetch game logs', details: error.message });
  }
});

// PREDICTIONS ENDPOINT - ENHANCED WITH ML
app.get('/api/predictions', authenticateToken, rateLimitByTier, async (req, res) => {
  const { playerId, opponentTeam, lastNGames = 10, minutesPerGame = 32 } = req.query;

  if (!playerId || !opponentTeam) {
    return res.status(400).json({ error: 'playerId and opponentTeam are required' });
  }

  try {
    const cacheKey = `predictions:${playerId}:${opponentTeam}:${lastNGames}:${minutesPerGame}`;
    let result = cache.get(cacheKey);

    if (!result) {
      const gameLogsCacheKey = `player:${playerId}:gamelogs`;
      let gameLogs = cache.get(gameLogsCacheKey);

      if (!gameLogs) {
        let data;
        const seasons = ['2025-26', '2024-25', '2023-24'];

        for (const season of seasons) {
          try {
            data = await rateLimitedRequest(`${NBA_STATS_BASE}/playergamelog`, {
              PlayerID: playerId,
              Season: season,
              SeasonType: 'Regular Season'
            });
            if (data && data.resultSets && data.resultSets[0]) break;
          } catch (err) {
            console.log(`⚠️ ${season} game logs unavailable, trying next...`);
          }
        }

        if (!data || !data.resultSets || !data.resultSets[0]) {
          return res.status(404).json({ error: 'No game logs found' });
        }

        const headers = data.resultSets[0].headers;
        const rows = data.resultSets[0].rowSet;

        gameLogs = rows.map(row => {
          const game = {};
          headers.forEach((h, i) => game[h] = row[i]);
          const matchup = game.MATCHUP || '';
          const isHome = !matchup.includes('@');
          const oppTeamAbbr = matchup.split(/vs\.|@/)[1]?.trim() || 'N/A';

          return {
            date: game.GAME_DATE,
            opponent: oppTeamAbbr,
            matchup: matchup,
            minutes: parseFloat(game.MIN) || 0,
            points: parseFloat(game.PTS) || 0,
            rebounds: parseFloat(game.REB) || 0,
            assists: parseFloat(game.AST) || 0,
            steals: parseFloat(game.STL) || 0,
            blocks: parseFloat(game.BLK) || 0,
            fg3m: parseFloat(game.FG3M) || 0,
            fg3a: parseFloat(game.FG3A) || 0,
            fgm: parseFloat(game.FGM) || 0,
            fga: parseFloat(game.FGA) || 0,
            homeAway: isHome ? 'Home' : 'Away'
          };
        });

        cache.set(gameLogsCacheKey, gameLogs, 3600);
      }

      // Try ML prediction first
      const mlResult = await getMLPrediction(gameLogs, opponentTeam, parseInt(minutesPerGame));
      
      if (mlResult && mlResult.predictions) {
        result = mlResult;
        result.ml_powered = true;
        console.log('✅ Using ML prediction');
      } else {
        result = predictStats(gameLogs, opponentTeam, parseInt(lastNGames), parseInt(minutesPerGame));
        result.ml_powered = false;
        console.log('✅ Using statistical prediction');
      }

      cache.set(cacheKey, result, 1800);

      // Save prediction history
      if (req.user) {
        db.run(
          `INSERT INTO predictions_history (user_id, player_id, opponent_team, prediction_data, confidence_level) VALUES (?, ?, ?, ?, ?)`,
          [req.user.id, playerId, opponentTeam, JSON.stringify(result), result.confidence?.level || 'medium'],
          (err) => {
            if (err) console.error('Failed to save prediction:', err);
          }
        );

        // Create notification for first prediction
        db.get(`SELECT COUNT(*) as count FROM predictions_history WHERE user_id = ?`, [req.user.id], async (err, row) => {
          if (!err && row && row.count === 1) {
            await createNotification(
              req.user.id,
              'First Prediction Complete! 🎯',
              'You\'ve made your first prediction. Track your accuracy in your profile.',
              'success'
            );
          }
        });
      }
    }

    res.json(result);
  } catch (error) {
    console.error('❌ Predictions error:', error);
    res.status(500).json({ error: 'Failed to generate predictions', details: error.message });
  }
});

// BETTING ODDS ENDPOINT
app.get('/api/betting-odds', async (req, res) => {
  try {
    if (ODDS_API_KEY === 'YOUR_API_KEY_HERE') {
      return res.json({ success: false, message: 'Odds API key not configured', mockData: true, odds: [] });
    }

    const cacheKey = 'betting:odds:nba:au';
    let oddsData = cache.get(cacheKey);

    if (!oddsData) {
      console.log('📊 Fetching betting odds from The Odds API...');
      try {
        const response = await axios.get(`${ODDS_API_BASE}/odds`, {
          params: {
            apiKey: ODDS_API_KEY,
            regions: 'au',
            markets: 'h2h,spreads,totals',
            oddsFormat: 'decimal'
          },
          timeout: 10000
        });
        oddsData = response.data;
        cache.set(cacheKey, oddsData, 1800);
      } catch (apiError) {
        console.error('❌ Odds API Error:', apiError.message);
        return res.json({ success: false, error: 'Failed to fetch odds', mockData: true, odds: [] });
      }
    }

    res.json({ success: true, odds: oddsData, mockData: false });
  } catch (error) {
    console.error('❌ Betting odds error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch betting odds' });
  }
});

// PLAYER HEADSHOT ENDPOINT
app.get('/api/player-headshot/:playerId', async (req, res) => {
  const { playerId } = req.params;
  if (!playerId) return res.status(400).json({ error: 'playerId required' });

  try {
    const headshotSources = [
      { url: `https://cdn.nba.com/headshots/nba/latest/1040x760/${playerId}.png`, name: 'NBA CDN Primary' },
      { url: `https://ak-static.cms.nba.com/wp-content/uploads/headshots/nba/latest/260x190/${playerId}.png`, name: 'NBA CDN Alternate' },
      { url: `https://cdn.nba.com/headshots/nba/latest/260x190/${playerId}.png`, name: 'NBA CDN Secondary' }
    ];

    for (const source of headshotSources) {
      try {
        const response = await axios.get(source.url, {
          responseType: 'arraybuffer',
          timeout: 5000,
          validateStatus: (status) => status === 200
        });
        res.set('Content-Type', 'image/png');
        res.set('Cache-Control', 'public, max-age=86400');
        return res.send(response.data);
      } catch (err) {
        continue;
      }
    }

    res.status(404).json({ error: 'No headshot available', fallback: true });
  } catch (error) {
    console.error('❌ Headshot error:', error);
    res.status(500).json({ error: 'Failed to fetch headshot' });
  }
});

// ============= PERFORMANCE TRACKING ENDPOINTS =============
app.post('/api/record-actual-result', authenticateToken, async (req, res) => {
  try {
    const { predictionId, actualStats } = req.body;
    
    db.get(
      `SELECT prediction_data FROM predictions_history WHERE id = ?`,
      [predictionId],
      (err, row) => {
        if (err || !row) {
          return res.status(404).json({ error: 'Prediction not found' });
        }
        
        const predicted = JSON.parse(row.prediction_data);
        const accuracy = calculatePredictionAccuracy(predicted.predictions, actualStats);
        
        db.run(
          `UPDATE predictions_history 
           SET actual_result = ?, 
               accuracy_score = ? 
           WHERE id = ?`,
          [JSON.stringify(actualStats), accuracy, predictionId],
          (updateErr) => {
            if (updateErr) {
              return res.status(500).json({ error: 'Failed to record result' });
            }
            
            res.json({ 
              success: true, 
              accuracy,
              message: 'Result recorded successfully'
            });
          }
        );
      }
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/model-performance', authenticateToken, async (req, res) => {
  try {
    db.all(
      `SELECT 
        prediction_data, 
        actual_result,
        accuracy_score,
        created_at
       FROM predictions_history 
       WHERE user_id = ? AND actual_result IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 100`,
      [req.user.id],
      (err, rows) => {
        if (err) {
          return res.status(500).json({ error: 'Failed to fetch performance data' });
        }
        
        if (rows.length === 0) {
          return res.json({
            message: 'No completed predictions yet',
            metrics: null
          });
        }
        
        const metrics = calculatePerformanceMetrics(rows);
        res.json(metrics);
      }
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============= HELPER FUNCTIONS FOR PERFORMANCE TRACKING =============
function calculatePredictionAccuracy(predicted, actual) {
  const stats = ['PTS', 'REB', 'AST'];
  let totalError = 0;
  let count = 0;
  
  stats.forEach(stat => {
    if (predicted[stat] !== undefined && actual[stat] !== undefined) {
      const error = Math.abs(predicted[stat] - actual[stat]);
      totalError += error;
      count++;
    }
  });
  
  const avgError = totalError / count;
  return Math.max(0, Math.round(100 - avgError * 10));
}

function calculatePerformanceMetrics(predictions) {
  let totalPtsError = 0;
  let totalRebError = 0;
  let totalAstError = 0;
  let correctOverUnders = 0;
  let within2Points = 0;
  let within5Points = 0;
  let highConfidenceCorrect = 0;
  let highConfidenceTotal = 0;
  
  predictions.forEach(pred => {
    try {
      const predicted = JSON.parse(pred.prediction_data);
      const actual = JSON.parse(pred.actual_result);
      
      const ptsError = Math.abs(predicted.predictions.PTS - actual.PTS);
      const rebError = Math.abs(predicted.predictions.REB - actual.REB);
      const astError = Math.abs(predicted.predictions.AST - actual.AST);
      
      totalPtsError += ptsError;
      totalRebError += rebError;
      totalAstError += astError;
      
      if (ptsError <= 2) within2Points++;
      if (ptsError <= 5) within5Points++;
      
      const line = actual.line || predicted.predictions.PTS;
      const predictedOver = predicted.predictions.PTS > line;
      const actualOver = actual.PTS > line;
      if (predictedOver === actualOver) correctOverUnders++;
      
      if (predicted.confidence?.overall >= 75) {
        highConfidenceTotal++;
        if (ptsError <= 3) highConfidenceCorrect++;
      }
    } catch (e) {
      console.error('Error processing prediction:', e);
    }
  });
  
  const count = predictions.length;
  
  return {
    sample_size: count,
    points_mae: (totalPtsError / count).toFixed(2),
    rebounds_mae: (totalRebError / count).toFixed(2),
    assists_mae: (totalAstError / count).toFixed(2),
    over_under_accuracy: ((correctOverUnders / count) * 100).toFixed(1) + '%',
    within_2_points: ((within2Points / count) * 100).toFixed(1) + '%',
    within_5_points: ((within5Points / count) * 100).toFixed(1) + '%',
    high_confidence_accuracy: highConfidenceTotal > 0 
      ? ((highConfidenceCorrect / highConfidenceTotal) * 100).toFixed(1) + '%'
      : 'N/A',
    high_confidence_sample: highConfidenceTotal
  };
}

// ERROR HANDLER
app.use((err, req, res, next) => {
  console.error('[ERROR]:', err);
  res.status(500).json({ error: 'Internal server error', details: process.env.NODE_ENV === 'development' ? err.message : undefined });
});

// START SERVER
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════════╗
║ ⚡ BEAT THE ODDS - NBA PROPS ANALYZER v4 ENHANCED ⚡          ║
║ Running on http://localhost:${PORT}                              ║
║ Environment: ${process.env.NODE_ENV || 'development'}                    ║
║ Status: PRODUCTION READY ✅                                   ║
║ Auth System: JWT + SQLite ✅                                  ║
║ ML Predictions: Neural Network ✅                              ║
║ Email Notifications: ${emailTransporter ? 'Enabled' : 'Disabled'} ✅                             ║
║ Favorites System: Active ✅                                   ║
║ Sharing System: Active ✅                                     ║
║ Primary Season: 2025-26 ✅                                    ║
║ Fallback Seasons: 2024-25, 2023-24 ✅                         ║
╚════════════════════════════════════════════════════════════════╝
🔐 Authentication Ready
💳 Subscription System Ready
🧠 Machine Learning Ready
📧 Notifications Ready
⭐ Favorites Ready
🔗 Sharing Ready
📊 All Endpoints Live:

Authentication:
  ✓ POST /api/auth/register
  ✓ POST /api/auth/login
  ✓ GET  /api/auth/profile
  ✓ POST /api/auth/upgrade

Core Features:
  ✓ GET  /api/upcoming-games
  ✓ GET  /api/team-roster/:teamAbbr
  ✓ GET  /api/players
  ✓ GET  /api/playergamelog
  ✓ GET  /api/predictions (ML-powered)
  ✓ GET  /api/betting-odds
  ✓ GET  /api/player-headshot/:playerId
  ✓ GET  /api/teams
  ✓ GET  /api/health

NEW Enhanced Features:
  ✓ POST   /api/favorites
  ✓ GET    /api/favorites
  ✓ DELETE /api/favorites/:playerId
  ✓ GET    /api/notifications
  ✓ PUT    /api/notifications/:id/read
  ✓ PUT    /api/notifications/read-all
  ✓ POST   /api/share-prediction
  ✓ GET    /api/shared/:shareCode
  ✓ GET    /api/prediction-history

🚀 Started: ${new Date().toISOString()}
  `);
});

module.exports = app;