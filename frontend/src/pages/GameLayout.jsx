import React from 'react';
import { NavLink, Outlet, useParams, useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import ChatSidebar from '../components/ChatSidebar';

const GameLayout = () => {
  const { gameProfileId } = useParams();
  const { activeProfile } = useGame();
  const navigate = useNavigate();

  // If activeProfile isn't set, navigate back to dashboard
  React.useEffect(() => {
    if (!activeProfile) {
      navigate('/dashboard');
    }
  }, [activeProfile]);

  if (!activeProfile) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Top Navbar */}
      <header style={{
        background: 'rgba(15, 15, 21, 0.9)',
        borderBottom: '1px solid var(--border-glass)',
        padding: '0 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        height: '60px',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button 
            onClick={() => navigate('/dashboard')}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'var(--text-muted)', 
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            &larr; BACK
          </button>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '14px', fontWeight: '800', color: 'var(--accent-purple-glow)' }}>
              {activeProfile.gameName.toUpperCase()}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--accent-cyan)' }}>
              {activeProfile.gameUID}
            </span>
          </div>
        </div>

        <nav style={{ display: 'flex', gap: '24px' }}>
          {[
            { name: 'FRIENDS', path: 'friends' },
            { name: 'CASUAL PLAYING', path: 'casual-playing' },
            { name: 'TOURNAMENT', path: 'tournament' },
            { name: 'LFG', path: 'lfg' },
          ].map((item) => (
            <NavLink
              key={item.name}
              to={`/game/${gameProfileId}/${item.path}`}
              style={({ isActive }) => ({
                textDecoration: 'none',
                color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)',
                fontWeight: '700',
                fontSize: '13px',
                letterSpacing: '1px',
                borderBottom: isActive ? '2px solid var(--accent-cyan)' : '2px solid transparent',
                padding: '20px 0'
              })}
            >
              {item.name}
            </NavLink>
          ))}
        </nav>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button 
            onClick={() => navigate('/profile')} 
            className="btn-cyan" 
            style={{ padding: '6px 12px', fontSize: '11px' }}
          >
            PROFILE
          </button>
        </div>
      </header>

      {/* Main Content Area + Chat Sidebar */}
      <div style={{ display: 'flex', flexGrow: 1, minHeight: 'calc(100vh - 60px)' }}>
        <main style={{ flexGrow: 1, padding: '30px', boxSizing: 'border-box', overflowY: 'auto' }}>
          <Outlet />
        </main>
        
        <ChatSidebar />
      </div>
    </div>
  );
};

export default GameLayout;
