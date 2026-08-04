import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

// ── Toast Banner ─────────────────────────────────────────────────────────────
const Toast = ({ message, type = 'success' }) => {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div style={{
      position: 'fixed', top: '24px', right: '24px', zIndex: 1100,
      background: isError
        ? 'rgba(239, 68, 68, 0.12)'
        : 'linear-gradient(135deg, rgba(0, 229, 255, 0.12), rgba(59, 130, 246, 0.12))',
      border: `1px solid ${isError ? 'rgba(239, 68, 68, 0.5)' : 'var(--accent-cyan)'}`,
      borderRadius: '12px', padding: '14px 22px',
      color: isError ? '#fca5a5' : 'var(--accent-cyan)',
      fontWeight: '700', fontSize: '14px',
      boxShadow: `0 0 24px ${isError ? 'rgba(239,68,68,0.25)' : 'rgba(0,229,255,0.3)'}, 0 8px 24px rgba(0,0,0,0.5)`,
      backdropFilter: 'blur(16px)',
      display: 'flex', alignItems: 'center', gap: '10px',
      animation: 'toastSlideIn 0.35s cubic-bezier(0.34,1.56,0.64,1)',
      maxWidth: '360px',
    }}>
      <span style={{ fontSize: '18px' }}>{isError ? '⚠' : '✓'}</span>
      {message}
    </div>
  );
};

const Tournament = () => {
  const { gameProfileId } = useParams();
  const navigate = useNavigate();

  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tournamentName, setTournamentName] = useState('');
  const [visibility, setVisibility] = useState('Public');
  const [maxMembers, setMaxMembers] = useState(5);
  const [region, setRegion] = useState('');
  const [minimumRank, setMinimumRank] = useState('');
  const [requiredRoles, setRequiredRoles] = useState('');
  const [error, setError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // Search Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [rankFilter, setRankFilter] = useState('');

  // Join Team Modal state
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [joinTargetTeam, setJoinTargetTeam] = useState(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [successToast, setSuccessToast] = useState('');

  const fetchTournamentTeams = async () => {
    setLoading(true);
    try {
      const params = {
        teamType: 'Tournament'
      };
      if (searchQuery) params.search = searchQuery;
      if (regionFilter) params.region = regionFilter;
      if (rankFilter) params.rankRequirement = rankFilter;

      const response = await api.get(`/game/${gameProfileId}/team`, { params });
      if (response.data?.data) {
        setTeams(response.data.data.teams || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTournamentTeams();
  }, [gameProfileId]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTournamentTeams();
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    setError('');
    setFormLoading(true);

    const rolesArr = requiredRoles
      .split(',')
      .map(r => r.trim())
      .filter(r => r !== '');

    try {
      await api.post(`/game/${gameProfileId}/team`, {
        name,
        description,
        teamType: 'Tournament',
        tournamentName,
        region,
        minimumRank,
        requiredRoles: rolesArr,
        visibility,
        maxMembers: Number(maxMembers)
      });
      setIsModalOpen(false);
      setName('');
      setDescription('');
      setTournamentName('');
      setRequiredRoles('');
      showSuccessToast('Tournament team created successfully!');
      fetchTournamentTeams();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create team');
    } finally {
      setFormLoading(false);
    }
  };

  const openJoinModal = (team) => {
    setJoinTargetTeam(team);
    setSelectedRole('');
    setJoinError('');
    setJoinModalOpen(true);
  };

  const closeJoinModal = () => {
    setJoinModalOpen(false);
    setJoinTargetTeam(null);
    setSelectedRole('');
    setJoinError('');
  };

  const showSuccessToast = (message) => {
    setSuccessToast(message);
    setTimeout(() => setSuccessToast(''), 3500);
  };

  const handleJoinRequest = async () => {
    if (!selectedRole) return;
    setJoinLoading(true);
    setJoinError('');
    try {
      await api.post(`/game/${gameProfileId}/team/${joinTargetTeam._id}/join-request`, {
        role: selectedRole
      });
      closeJoinModal();
      showSuccessToast('Join request sent successfully!');
      fetchTournamentTeams();
    } catch (err) {
      setJoinError(err.response?.data?.message || 'Failed to send join request.');
    } finally {
      setJoinLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', animation: 'fadeInUp 0.35s ease' }}>
      <Toast message={successToast} type="success" />
      
      {/* Search Header */}
      <div className="glass-panel" style={{ padding: '28px 30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 className="neon-text-purple" style={{ margin: 0, fontSize: '22px' }}>TOURNAMENT ROSTERS</h2>
            <p style={{ color: 'var(--text-muted)', margin: '4px 0 0', fontSize: '14px' }}>Search and build competitive rosters registered in active tournaments.</p>
          </div>
          <button className="btn-cyan" onClick={() => setIsModalOpen(true)}>+ REGISTER TEAM</button>
        </div>

        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px', alignItems: 'center' }}>
            <input type="text" className="glass-input" placeholder="Search team names or tournament..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            <input type="text" className="glass-input" placeholder="Region..." value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} />
            <input type="text" className="glass-input" placeholder="Rank Requirement..." value={rankFilter} onChange={(e) => setRankFilter(e.target.value)} />
          </div>
          
          <button type="submit" className="btn-secondary" style={{ alignSelf: 'flex-start', minWidth: '160px' }}>
            🔍 APPLY FILTERS
          </button>
        </form>
      </div>

      {loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
          {[1,2,3].map(i => (
            <div key={i} className="glass-panel" style={{ padding: '24px', height: 210 }}>
              <div className="skeleton skeleton-text" style={{ width: '45%', height: 18, marginBottom: 12 }} />
              <div className="skeleton skeleton-text" style={{ width: '80%', height: 14, marginBottom: 20 }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div className="skeleton skeleton-text" style={{ width: 80, height: 12 }} />
                <div className="skeleton skeleton-text" style={{ width: 100, height: 12 }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && teams.length === 0 && (
        <div className="glass-panel empty-state">
          <div className="empty-state-icon">🏆</div>
          <p className="empty-state-title">No Tournament Teams Found</p>
          <p className="empty-state-subtitle">No teams are registered yet or fit your filter settings. Create your team above!</p>
          <button className="btn-primary" onClick={() => setIsModalOpen(true)} style={{ marginTop: '10px' }}>Register Team</button>
        </div>
      )}

      {!loading && teams.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
          {teams.map((team) => (
            <div
              key={team._id}
              className="glass-panel-interactive"
              style={{
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0, color: '#fff', fontSize: '17px', fontWeight: '700' }}>{team.name}</h4>
                <span className="badge badge-cyan">
                  {team.tournamentName || 'Tournament'}
                </span>
              </div>

              <p style={{ color: 'var(--text-muted)', fontSize: '13px', minHeight: '38px', margin: 0, lineHeight: '1.5' }}>
                {team.description || 'No description provided.'}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', borderTop: '1px solid var(--border-glass)', paddingTop: '12px', color: 'var(--text-muted)' }}>
                <span>Min Rank: <strong style={{ color: 'var(--accent-cyan)' }}>{team.minimumRank || 'Any'}</strong></span>
                <span>Region: <strong style={{ color: '#fff' }}>{team.region || 'Any'}</strong></span>
                <span>Members: <strong>{team.members?.length} / {team.maxMembers}</strong></span>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '4px' }}>
                <button className="btn-secondary" onClick={() => navigate(`/game/${gameProfileId}/tournament-team/${team._id}`)} style={{ flex: 1, padding: '8px', fontSize: '12px' }}>
                  View Team
                </button>
                <button className="btn-cyan" onClick={() => openJoinModal(team)} style={{ flex: 1, padding: '8px', fontSize: '12px' }}>
                  Join Team
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Register Team Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content" style={{ width: '100%', maxWidth: '560px', padding: '30px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '22px', alignItems: 'center' }}>
              <h3 className="neon-text-purple" style={{ margin: 0 }}>REGISTER TOURNAMENT TEAM</h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>✕</button>
            </div>

            {error && (
              <div style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#fca5a5', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '16px' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleCreateTeam} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>Team Name</label>
                  <input type="text" className="glass-input" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>Tournament Name</label>
                  <input type="text" className="glass-input" placeholder="e.g. VCT Challengers" value={tournamentName} onChange={(e) => setTournamentName(e.target.value)} required />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>Description</label>
                <textarea className="glass-input" rows="2" value={description} onChange={(e) => setDescription(e.target.value)} style={{ resize: 'vertical' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>Region</label>
                  <input type="text" className="glass-input" value={region} onChange={(e) => setRegion(e.target.value)} required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>Minimum Rank</label>
                  <input type="text" className="glass-input" value={minimumRank} onChange={(e) => setMinimumRank(e.target.value)} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>Required Roles (comma separated)</label>
                <input type="text" className="glass-input" placeholder="e.g. Duelist, Controller, Initiator" value={requiredRoles} onChange={(e) => setRequiredRoles(e.target.value)} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>Max Members</label>
                  <input type="number" className="glass-input" value={maxMembers} onChange={(e) => setMaxMembers(e.target.value)} min="2" max="20" required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>Visibility</label>
                  <select className="glass-input" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                    <option value="Public">Public</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="submit" className="btn-cyan" style={{ flex: 1 }} disabled={formLoading}>
                  {formLoading ? 'Registering...' : 'REGISTER TEAM'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)} style={{ flex: 1 }}>CANCEL</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Team Modal */}
      {joinModalOpen && joinTargetTeam && (
        <div className="modal-overlay">
          <div
            className="glass-panel modal-content"
            style={{
              width: '100%',
              maxWidth: '460px',
              padding: '30px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
              border: '1px solid rgba(0, 229, 255, 0.25)',
              boxShadow: '0 0 40px rgba(0, 229, 255, 0.1)',
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 className="neon-text-cyan" style={{ margin: '0 0 6px', fontSize: '18px', letterSpacing: '0.5px' }}>
                  Join Tournament Team
                </h3>
                <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '13px' }}>
                  Select the role you want to apply for.
                </p>
              </div>
              <button onClick={closeJoinModal} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>✕</button>
            </div>

            {/* Team Info */}
            <div style={{
              background: 'rgba(0, 229, 255, 0.05)',
              border: '1px solid rgba(0, 229, 255, 0.15)',
              borderRadius: '8px',
              padding: '12px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}>
              <span style={{ fontWeight: '700', color: '#fff', fontSize: '15px' }}>{joinTargetTeam.name}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                {joinTargetTeam.tournamentName || 'Tournament Roster'} · {joinTargetTeam.region || 'Any Region'}
              </span>
            </div>

            {/* Role Dropdown */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>
                Select Role <span style={{ color: 'var(--accent-cyan)' }}>*</span>
              </label>
              <select
                className="glass-input"
                value={selectedRole}
                onChange={(e) => { setSelectedRole(e.target.value); setJoinError(''); }}
                style={{ width: '100%', appearance: 'none', cursor: 'pointer' }}
              >
                <option value="">— Choose a role —</option>
                {(joinTargetTeam.requiredRoles || []).map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>

            {/* Error Banner */}
            {joinError && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                borderRadius: '8px',
                padding: '12px 16px',
                color: '#fca5a5',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                <span style={{ fontSize: '16px' }}>⚠</span>
                {joinError}
              </div>
            )}

            {/* Footer Buttons */}
            <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={closeJoinModal}
                style={{ flex: 1 }}
                disabled={joinLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-cyan"
                onClick={handleJoinRequest}
                disabled={!selectedRole || joinLoading}
                style={{ flex: 1 }}
              >
                {joinLoading ? 'Sending...' : 'Send Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tournament;
