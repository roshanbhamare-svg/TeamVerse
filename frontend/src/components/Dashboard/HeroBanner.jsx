import React from 'react';
import { motion } from 'framer-motion';
import { Zap, Flame, Gamepad2 } from 'lucide-react';
import '../../pages/Dashboard.css';

const fadeUpVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } }
};

const HeroBanner = ({ username }) => {
  return (
    <div className="hero-banner">
      <div className="hero-glow" />
      <motion.div 
        className="hero-content"
        variants={fadeUpVariants}
        initial="initial"
        animate="animate"
      >
        <h1 className="hero-title">
          Welcome back, <span>{username || 'Player'}</span>
        </h1>
        <p className="hero-subtitle">
          Select a game profile below to connect to servers and start matchmaking.
        </p>

        <div className="live-ticker">
          <motion.div 
            className="ticker-item"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Zap className="ticker-icon-online" size={16} fill="currentColor" />
            142 Gamers Online
          </motion.div>
          
          <motion.div 
            className="ticker-item"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
          >
            <Flame className="ticker-icon-matches" size={16} />
            18 Active Matches
          </motion.div>
          
          <motion.div 
            className="ticker-item"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
          >
            <Gamepad2 className="ticker-icon-games" size={16} />
            4 Connected Games
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default HeroBanner;
