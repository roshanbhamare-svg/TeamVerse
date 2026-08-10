export const GAME_CONFIG = {
  valorant:      { color: '#ff4655', icon: '⚡', logo: '/game_logos/valorant.jpg', gradient: 'linear-gradient(135deg, #1a0a0c 0%, #3d0d15 50%, #1a0a0c 100%)' },
  league:        { color: '#c89b3c', icon: '⚔️', logo: '/game_logos/league.jpg', gradient: 'linear-gradient(135deg, #0a0f1a 0%, #1a2d0a 50%, #0a0f1a 100%)' },
  'counter-strike': { color: '#f0a500', icon: '🔫', logo: '/game_logos/cs2.png', gradient: 'linear-gradient(135deg, #0a0f1a 0%, #1a1a0a 50%, #0a0f1a 100%)' },
  apex:          { color: '#cd3333', icon: '🎯', logo: '/game_logos/apex.png', gradient: 'linear-gradient(135deg, #1a0808 0%, #2d0f0f 50%, #1a0808 100%)' },
  dota:          { color: '#a30000', icon: '🗡️', logo: '/game_logos/dota2.jpg', gradient: 'linear-gradient(135deg, #0a0008 0%, #1a0010 50%, #0a0008 100%)' },
  pubg:          { color: '#f2a900', icon: '🪂', logo: '/game_logos/pubg.png', gradient: 'linear-gradient(135deg, #1a1a0a 0%, #2d2d0a 50%, #1a1a0a 100%)' },
  freefire:      { color: '#ff9900', icon: '🔥', logo: '/game_logos/freefire.jpg', gradient: 'linear-gradient(135deg, #1a0f00 0%, #3d2300 50%, #1a0f00 100%)' },
  cod:           { color: '#4a4a4a', icon: '🎖️', logo: '/game_logos/cod.jpg', gradient: 'linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 50%, #0f0f0f 100%)' },
  gta:           { color: '#5dba2f', icon: '🚗', logo: '/game_logos/gtav.png', gradient: 'linear-gradient(135deg, #0a1a0a 0%, #1a2d1a 50%, #0a1a0a 100%)' },
  minecraft:     { color: '#5e9d34', icon: '⛏️', logo: '/game_logos/minecraft.jpg', gradient: 'linear-gradient(135deg, #0a1a0a 0%, #1a2d1a 50%, #0a1a0a 100%)' },
  elden:         { color: '#d4af37', icon: '💍', logo: '/game_logos/eldenring.jpg', gradient: 'linear-gradient(135deg, #1a1a0a 0%, #2d2d0a 50%, #1a1a0a 100%)' },
  rdr:           { color: '#cc0000', icon: '🤠', logo: '/game_logos/rdr2.jpg', gradient: 'linear-gradient(135deg, #1a0000 0%, #2d0000 50%, #1a0000 100%)' },
  default:       { color: '#00e5ff', icon: '🎮', logo: null, gradient: 'linear-gradient(135deg, #080b12 0%, #0d1527 50%, #080b12 100%)' },
};

export const getGameConfig = (name) => {
  const lower = (name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  // Map simplified keys to match the stripped name
  if (lower.includes('valorant')) return GAME_CONFIG.valorant;
  if (lower.includes('league')) return GAME_CONFIG.league;
  if (lower.includes('counterstrike')) return GAME_CONFIG['counter-strike'];
  if (lower.includes('apex')) return GAME_CONFIG.apex;
  if (lower.includes('dota')) return GAME_CONFIG.dota;
  if (lower.includes('pubg')) return GAME_CONFIG.pubg;
  if (lower.includes('freefire')) return GAME_CONFIG.freefire;
  if (lower.includes('cod') || lower.includes('callofduty')) return GAME_CONFIG.cod;
  if (lower.includes('gta')) return GAME_CONFIG.gta;
  if (lower.includes('minecraft')) return GAME_CONFIG.minecraft;
  if (lower.includes('elden')) return GAME_CONFIG.elden;
  if (lower.includes('rdr') || lower.includes('reddead')) return GAME_CONFIG.rdr;

  return GAME_CONFIG.default;
};
