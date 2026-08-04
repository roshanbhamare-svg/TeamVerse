import React from 'react';
import { NavLink, Outlet, useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../context/GameContext';
import ChatSidebar from '../components/ChatSidebar';
import { pageVariants, fadeUpVariants } from '../animations';

const NAV_ITEMS = [
  { name: 'FRIENDS',    path: 'friends',        icon: '👥' },
  { name: 'CASUAL',     path: 'casual-playing', icon: '🎮' },
  { name: 'TOURNAMENT', path: 'tournament',     icon: '🏆' },
  { name: 'LFG',        path: 'lfg',            icon: '🔍' },
];

const GameLayout = () => {
  const { gameProfileId } = useParams();
  const { activeProfile } = useGame();
  const navigate = useNavigate();
  const location = useLocation();

  React.useEffect(() => {
    if (!activeProfile) navigate('/dashboard');
  }, [activeProfile]);

  if (!activeProfile) return null;

  // Chat sidebar only on the Friends page (private DM mode)
  const showChat = location.pathname.endsWith('/friends');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

      {/* ── Top Navbar ─────────────────────────────────────────────────── */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        style={{
        background: 'rgba(7, 9, 15, 0.97)',
        borderBottom: '1px solid var(--border-subtle)',
        padding: '0 28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        height: '62px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(24px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(24px) saturate(1.4)',
        boxShadow: '0 1px 0 var(--border-subtle), 0 4px 20px rgba(0,0,0,0.35)',
        gap: '24px',
      }}>

        {/* Left: Back button + divider + game info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexShrink: 0 }}>
          <button
            onClick={() => navigate('/dashboard')}
            style={{
              background: 'transparent',
              border: '1px solid var(--border-glass)',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
              fontWeight: '600',
              fontSize: '11px',
              letterSpacing: '0.08em',
              padding: '5px 12px',
              borderRadius: 'var(--radius-sm)',
              transition: 'all 0.18s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              textTransform: 'uppercase',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'var(--bg-raised)';
              e.currentTarget.style.color = 'var(--text-primary)';
              e.currentTarget.style.borderColor = 'var(--border-glass-hover)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'var(--text-muted)';
              e.currentTarget.style.borderColor = 'var(--border-glass)';
            }}
          >
            ← Back
          </button>

          <div style={{ width: '1px', height: '26px', background: 'var(--border-subtle)' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
            <span style={{
              fontSize: '12px',
              fontWeight: '800',
              letterSpacing: '0.06em',
              background: 'linear-gradient(90deg, #818cf8 0%, var(--accent-cyan) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              {activeProfile.gameName.toUpperCase()}
            </span>
            <span style={{
              fontSize: '10px',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
              letterSpacing: '0.04em',
            }}>
              {activeProfile.gameUID}
            </span>
          </div>
        </div>

        {/* Center: Nav tabs — underline style */}
        <nav style={{
          display: 'flex',
          alignItems: 'stretch',
          gap: '0',
          height: '62px',
          flexGrow: 1,
          justifyContent: 'center',
        }}>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.name}
              to={`/game/${gameProfileId}/${item.path}`}
              style={({ isActive }) => ({
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0 18px',
                fontSize: '11px',
                fontWeight: '700',
                letterSpacing: '0.07em',
                color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)',
                borderBottom: isActive
                  ? '2px solid var(--accent-cyan)'
                  : '2px solid transparent',
                boxShadow: isActive
                  ? 'inset 0 -4px 12px rgba(0,229,255,0.08)'
                  : 'none',
                transition: 'color 0.18s ease, border-color 0.18s ease',
                position: 'relative',
              })}
              onMouseEnter={e => {
                if (!e.currentTarget.style.color.includes('0, 229')) {
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }
              }}
              onMouseLeave={e => {
                // NavLink restores active styles automatically
              }}
            >
              <span style={{ fontSize: '13px' }}>{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>

        {/* Right: Profile button */}
        <div style={{ flexShrink: 0 }}>
          <button
            onClick={() => navigate('/profile')}
            className="btn-cyan"
            style={{ padding: '7px 16px', fontSize: '11px', letterSpacing: '0.07em' }}
          >
            MY PROFILE
          </button>
        </div>
      </motion.header>

      {/* ── Main Content Area ────────────────────────────────────────────── */}
      <div style={{ display: 'flex', flexGrow: 1, minHeight: 'calc(100vh - 62px)' }}>
        <motion.main
          key={location.pathname}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          style={{
            flexGrow: 1,
            padding: '28px 30px',
            boxSizing: 'border-box',
            overflowY: 'auto',
            minWidth: 0,
          }}
        >
          <Outlet />
        </motion.main>

        {showChat && <ChatSidebar mode="private" />}
      </div>
    </div>
  );
};

export default GameLayout;
