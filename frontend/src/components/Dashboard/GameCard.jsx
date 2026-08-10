import React from 'react';
import { motion } from 'framer-motion';
import { getGameConfig } from '../../utils/gameConfig';
import { MapPin, Target, Shield } from 'lucide-react';
import '../../pages/Dashboard.css';

// Utility to convert diamond2 -> Diamond II
const formatRank = (rank) => {
  if (!rank) return 'Unranked';
  const clean = rank.toLowerCase().replace(/[^a-z0-9]/g, '');
  const romanMap = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };
  
  // Extract trailing numbers
  const match = clean.match(/([a-z]+)(\d+)?/);
  if (!match) return rank;
  
  const [_, word, num] = match;
  const capitalized = word.charAt(0).toUpperCase() + word.slice(1);
  
  if (num && romanMap[num]) {
    return `${capitalized} ${romanMap[num]}`;
  }
  return capitalized;
};

const cardVariants = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.4, ease: 'easeOut' } }
};

const GameCard = ({ profile, onSelect }) => {
  const cfg = getGameConfig(profile.gameName);

  return (
    <motion.div
      variants={cardVariants}
      whileHover={{ y: -6, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="game-card"
      onClick={() => onSelect(profile)}
    >
      <div className="card-banner">
        <div className="card-bg-gradient" />
        {cfg.logo ? (
          <img src={cfg.logo} alt={profile.gameName} className="card-logo" />
        ) : (
          <div style={{ position: 'absolute', inset: 0, background: cfg.gradient, opacity: 0.5 }} />
        )}
        
        {/* Fallback overlay logo if main logo is missing (we will just use the logo over itself for clarity, or keep it simple) */}
        {cfg.logo ? (
          <img src={cfg.logo} alt={profile.gameName} className="card-logo-overlay" />
        ) : (
          <span style={{ fontSize: '48px', position: 'relative', zIndex: 2 }}>{cfg.icon}</span>
        )}
        
        <span className={`card-badge ${profile.visibility === 'Public' ? 'public' : ''}`}>
          {profile.visibility.toUpperCase()}
        </span>
      </div>

      <div className="card-content">
        <div className="card-title-row">
          <h3 className="card-game-title">{profile.gameName}</h3>
          <div className="card-rank" style={{ color: cfg.color || '#fff' }}>
            {formatRank(profile.rank)}
          </div>
        </div>

        <div className="pills-grid">
          <div className="pill">
            <MapPin size={12} /> {profile.region || 'Global'}
          </div>
          <div className="pill">
            <Target size={12} /> {profile.playStyle || 'Casual'}
          </div>
          {profile.preferredRole && (
            <div className="pill">
              <Shield size={12} /> {profile.preferredRole}
            </div>
          )}
        </div>

        <button className="card-action">
          ENTER LOBBY
        </button>
      </div>
    </motion.div>
  );
};

export default GameCard;
