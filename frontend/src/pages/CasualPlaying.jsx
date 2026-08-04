import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import {
  pageVariants,
  staggerContainer,
  cardVariants,
  cardHover,
  cardTap,
  overlayVariants,
  modalVariants,
} from '../animations';

/* ── Shared modal label style ────────────────────────────────────────── */
const fLabel = { fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' };

const CasualPlaying = () => {
  const { gameProfileId } = useParams();
  const navigate = useNavigate();

  const [teams, setTeams]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName]             = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState('Public');
  const [maxMembers, setMaxMembers] = useState(5);
  const [error, setError]           = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const fetchMyCasualTeams = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/game/${gameProfileId}/casual-team/my-teams`);
      if (response.data?.data) setTeams(response.data.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchMyCasualTeams(); }, [gameProfileId]);

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    setError(''); setFormLoading(true);
    try {
      await api.post(`/game/${gameProfileId}/casual-team`, {
        name, description, visibility, maxMembers: Number(maxMembers)
      });
      setIsModalOpen(false); setName(''); setDescription('');
      fetchMyCasualTeams();
    } catch (err) { setError(err.response?.data?.message || 'Failed to create team'); }
    finally { setFormLoading(false); }
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
    >

      {/* ── Page Header ───────────────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '18px' }}>🎮</span>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', letterSpacing: '-0.01em' }}>Casual Squads</h2>
          </div>
          <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '13px' }}>
            Your teams for casual matches. Click a squad to manage it.
          </p>
        </div>
        <button className="btn-cyan" onClick={() => setIsModalOpen(true)}>
          + Create Squad
        </button>
      </div>

      {/* ── Loading Skeletons ─────────────────────────────────────────── */}
      {loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {[1, 2, 3].map(i => (
            <div key={i} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="skeleton skeleton-text" style={{ width: '55%', height: '16px' }} />
              <div className="skeleton skeleton-text" style={{ width: '85%' }} />
              <div className="skeleton skeleton-text" style={{ width: '40%' }} />
              <div className="skeleton" style={{ height: '4px', borderRadius: '4px' }} />
            </div>
          ))}
        </div>
      )}

      {/* ── Empty State ───────────────────────────────────────────────── */}
      {!loading && teams.length === 0 && (
        <div className="glass-panel empty-state">
          <div className="empty-state-icon">🎮</div>
          <p className="empty-state-title">No Casual Squads</p>
          <p className="empty-state-subtitle">Create your first squad or accept an invitation from the Friends page.</p>
          <button className="btn-cyan" onClick={() => setIsModalOpen(true)} style={{ marginTop: '14px' }}>
            Create Squad
          </button>
        </div>
      )}

      {/* ── Team Grid ─────────────────────────────────────────────────── */}
      {!loading && teams.length > 0 && (
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}
        >
          {teams.map((team) => {
            const memberCount = team.members?.length ?? 0;
            const fillPct = Math.round((memberCount / team.maxMembers) * 100);

            return (
              <motion.div
                key={team._id}
                variants={cardVariants}
                whileHover={cardHover}
                whileTap={cardTap}
                className="glass-panel-interactive"
                onClick={() => navigate(`/game/${gameProfileId}/casual-team/${team._id}`)}
                style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', cursor: 'pointer' }}
              >
                {/* Header row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '-0.01em', flex: 1 }}>
                    {team.name}
                  </h4>
                  <span className={`badge badge-${team.visibility === 'Public' ? 'cyan' : 'muted'}`}>
                    {team.visibility}
                  </span>
                </div>

                {/* Description */}
                <p style={{ color: 'var(--text-secondary)', fontSize: '12px', margin: 0, lineHeight: 1.6, minHeight: '36px' }}>
                  {team.description || 'No description provided.'}
                </p>

                {/* Member progress */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '5px' }}>
                    <span style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Members</span>
                    <span style={{ color: fillPct >= 100 ? 'var(--accent-rose)' : 'var(--text-primary)', fontWeight: '700' }}>
                      {memberCount} / {team.maxMembers}
                    </span>
                  </div>
                  <div style={{ height: '3px', background: 'var(--bg-overlay)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${Math.min(fillPct, 100)}%`,
                      background: fillPct >= 100
                        ? 'var(--accent-rose)'
                        : fillPct >= 70
                        ? 'var(--accent-amber)'
                        : 'var(--accent-emerald)',
                      borderRadius: '3px',
                      transition: 'width 0.4s ease',
                    }} />
                  </div>
                </div>

                {/* Footer: Leader */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Leader:{' '}
                    <strong style={{ color: 'var(--accent-cyan)', fontWeight: '700' }}>
                      {team.leader?.username}
                    </strong>
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                    View →
                  </span>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* ── Create Squad Modal ────────────────────────────────────────── */}
      <AnimatePresence>
      {isModalOpen && (
        <motion.div className="modal-overlay" variants={overlayVariants} initial="initial" animate="animate" exit="exit">
          <motion.div className="glass-panel" variants={modalVariants} initial="initial" animate="animate" exit="exit" style={{ width: '100%', maxWidth: '480px', padding: '28px 32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800' }}>Create Casual Squad</h3>
                <p style={{ margin: '3px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>Set up a team for casual matches</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'var(--bg-raised)', border: '1px solid var(--border-glass)', color: 'var(--text-muted)', width: 32, height: 32, borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.18s ease' }}
                onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'var(--bg-overlay)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'var(--bg-raised)'; }}
              >✕</button>
            </div>

            <div style={{ height: '1px', background: 'var(--border-subtle)', marginBottom: '22px' }} />

            {error && (
              <div style={{ background: 'var(--accent-rose-dim)', border: '1px solid rgba(244,63,94,0.30)', color: '#fca5a5', padding: '10px 14px', borderRadius: 'var(--radius-md)', fontSize: '13px', marginBottom: '16px' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleCreateTeam} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <label style={fLabel}>Team Name</label>
                <input type="text" className="glass-input" placeholder="e.g. Alpha Squad" value={name} onChange={e => setName(e.target.value)} required />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <label style={fLabel}>Description</label>
                <textarea className="glass-input" rows="3" placeholder="Describe your squad..." value={description} onChange={e => setDescription(e.target.value)} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={fLabel}>Max Members</label>
                  <input type="number" className="glass-input" value={maxMembers} onChange={e => setMaxMembers(e.target.value)} min="2" max="20" required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={fLabel}>Visibility</label>
                  <select className="glass-input" value={visibility} onChange={e => setVisibility(e.target.value)}>
                    <option value="Public">Public</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
              </div>

              <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '2px 0' }} />

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-cyan" style={{ flex: 1 }} disabled={formLoading}>
                  {formLoading ? 'Creating...' : 'Create Squad'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)} style={{ flex: 1 }}>
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  );
};

export default CasualPlaying;
