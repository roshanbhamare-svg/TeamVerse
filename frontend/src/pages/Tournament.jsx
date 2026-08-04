import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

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
      if (response.data && response.data.data) {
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
      fetchTournamentTeams();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create team');
    } finally {
      setFormLoading(false);
    }
  };

  // Opens the join modal for a specific team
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
    setTimeout(() => setSuccessToast(''), 3000);
  };

  // Sends join request with the selected role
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>

      {/* Success Toast */}
      {successToast && (
        <div style={{
          position: 'fixed', top: '24px', right: '24px', zIndex: 1100,
          background: 'linear-gradient(135deg, rgba(0, 245, 212, 0.15), rgba(0, 187, 249, 0.15))',
          border: '1px solid var(--accent-cyan)',
          borderRadius: '10px',
          padding: '14px 22px',
          color: 'var(--accent-cyan)',
          fontWeight: '600',
          fontSize: '14px',
          boxShadow: '0 0 20px rgba(0, 245, 212, 0.3)',
          backdropFilter: 'blur(12px)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          animation: 'fadeIn 0.3s ease',
        }}>
          <span style={{ fontSize: '18px' }}>✓</span>
          {successToast}
        </div>
      )}
      
      {/* Search Header */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 className="neon-text-purple" style={{ margin: 0 }}>TOURNAMENT ROSTERS</h2>
            <p style={{ color: 'var(--text-muted)', margin: '4px 0 0' }}>Search and build competitive rosters registered in active tournaments.</p>
          </div>
          <button className="btn-cyan" onClick={() => setIsModalOpen(true)}>+ REGISTER TEAM</button>
        </div>

        <form onSubmit={handleSearchSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
          <input type="text" className="glass-input" placeholder="Search team names or tournament..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          <input type="text" className="glass-input" placeholder="Region..." value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} />
          <input type="text" className="glass-input" placeholder="Rank Requirement..." value={rankFilter} onChange={(e) => setRankFilter(e.target.value)} />
          
          <button type="submit" className="btn-cyan">APPLY FILTERS</button>
        </form>
      </div>

      {loading && <p style={{ color: 'var(--text-muted)' }}>Loading tournament rosters...</p>}

      {!loading && teams.length === 0 && (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
          <h4>NO TOURNAMENT TEAMS FOUND</h4>
          <p style={{ color: 'var(--text-muted)' }}>No teams are registered or fit your current filter settings.</p>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
        {teams.map((team) => (
          <div
            key={team._id}
            className="glass-panel"
            style={{
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, color: '#fff', fontSize: '18px' }}>{team.name}</h4>
              <span style={{ fontSize: '10px', background: 'rgba(0, 245, 212, 0.15)', color: 'var(--accent-cyan)', padding: '2px 8px', borderRadius: '4px' }}>
                {team.tournamentName || 'Tournament Roster'}
              </span>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '13px', minHeight: '40px', margin: 0 }}>
              {team.description || 'No description provided.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', borderTop: '1px solid var(--border-glass)', paddingTop: '12px', marginBottom: '12px' }}>
              <span>Minimum Rank: <strong style={{ color: 'var(--accent-cyan)' }}>{team.minimumRank || 'Any'}</strong></span>
              <span>Region: <strong>{team.region || 'Any'}</strong></span>
              <span>Members: <strong>{team.members?.length} / {team.maxMembers}</strong></span>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: 'auto' }}>
              <button className="btn-primary" onClick={() => navigate(`/game/${gameProfileId}/tournament-team/${team._id}`)} style={{ flex: 1, padding: '8px', fontSize: '12px' }}>
                View Team
              </button>
              <button className="btn-cyan" onClick={() => openJoinModal(team)} style={{ flex: 1, padding: '8px', fontSize: '12px' }}>
                Join Team
              </button>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', zIndex: 999,
          display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '550px', padding: '30px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 className="neon-text-purple" style={{ margin: 0 }}>REGISTER TOURNAMENT TEAM</h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer' }}>&times;</button>
            </div>

            {error && <div className="error-banner">{error}</div>}

            <form onSubmit={handleCreateTeam} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Team Name</label>
                  <input type="text" className="glass-input" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Tournament Name</label>
                  <input type="text" className="glass-input" placeholder="e.g. VCT Challengers" value={tournamentName} onChange={(e) => setTournamentName(e.target.value)} required />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label>Description</label>
                <textarea className="glass-input" rows="2" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Region</label>
                  <input type="text" className="glass-input" value={region} onChange={(e) => setRegion(e.target.value)} required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Minimum Rank</label>
                  <input type="text" className="glass-input" value={minimumRank} onChange={(e) => setMinimumRank(e.target.value)} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label>Required Roles (comma separated)</label>
                <input type="text" className="glass-input" placeholder="e.g. Duelist, Controller, Initiator" value={requiredRoles} onChange={(e) => setRequiredRoles(e.target.value)} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Max Members</label>
                  <input type="number" className="glass-input" value={maxMembers} onChange={(e) => setMaxMembers(e.target.value)} min="2" max="20" required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label>Visibility</label>
                  <select className="glass-input" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                    <option value="Public">Public</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <button type="submit" className="btn-cyan" style={{ flex: 1 }} disabled={formLoading}>
                  {formLoading ? 'Registering...' : 'REGISTER TEAM'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)} style={{ flex: 1 }}>CANCEL</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Join Team Modal ── */}
      {joinModalOpen && joinTargetTeam && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', zIndex: 1000,
          display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
        }}>
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '460px',
              padding: '32px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              border: '1px solid rgba(0, 245, 212, 0.25)',
              boxShadow: '0 0 40px rgba(0, 245, 212, 0.1)',
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 className="neon-text-cyan" style={{ margin: '0 0 6px', fontSize: '20px', letterSpacing: '0.5px' }}>
                  Join Tournament Team
                </h3>
                <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '13px' }}>
                  Select the role you want to apply for.
                </p>
              </div>
              <button
                onClick={closeJoinModal}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid var(--border-glass)',
                  color: 'var(--text-muted)',
                  width: '32px', height: '32px',
                  borderRadius: '6px',
                  fontSize: '18px',
                  cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={e => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = 'var(--accent-cyan)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--border-glass)'; }}
              >
                &times;
              </button>
            </div>

            {/* Team Info */}
            <div style={{
              background: 'rgba(0, 245, 212, 0.05)',
              border: '1px solid rgba(0, 245, 212, 0.15)',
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
              <label style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-main)' }}>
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
              {!selectedRole && joinError === '' && (
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Please select a role to enable the Join button.
                </span>
              )}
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
                style={{
                  flex: 1,
                  opacity: (!selectedRole || joinLoading) ? 0.5 : 1,
                  cursor: (!selectedRole || joinLoading) ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                }}
              >
                {joinLoading ? (
                  <>
                    <span style={{
                      width: '14px', height: '14px',
                      border: '2px solid rgba(0,0,0,0.3)',
                      borderTopColor: '#0b0a0f',
                      borderRadius: '50%',
                      display: 'inline-block',
                      animation: 'spin 0.7s linear infinite',
                    }} />
                    Sending...
                  </>
                ) : 'Send Join Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Keyframe styles for spinner and toast */}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default Tournament;
