import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const GameContext = createContext(null);

export const GameProvider = ({ children }) => {
  const [gameProfiles, setGameProfiles] = useState([]);
  const [activeProfile, setActiveProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchGameProfiles = async () => {
    setLoading(true);
    try {
      const response = await api.get('/game-profile');
      if (response.data && response.data.data) {
        setGameProfiles(response.data.data);
        // If there's an active profile already selected, update it with fresh data
        if (activeProfile) {
          const freshActive = response.data.data.find(p => p._id === activeProfile._id);
          if (freshActive) {
            setActiveProfile(freshActive);
          }
        }
      }
    } catch (error) {
      console.error("Error fetching game profiles", error);
    } finally {
      setLoading(false);
    }
  };

  const createGameProfile = async (profileData) => {
    try {
      const response = await api.post('/game-profile', profileData);
      await fetchGameProfiles();
      return response.data.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to create game profile';
    }
  };

  const selectActiveProfile = (profile) => {
    setActiveProfile(profile);
  };

  return (
    <GameContext.Provider value={{
      gameProfiles,
      activeProfile,
      loading,
      fetchGameProfiles,
      createGameProfile,
      selectActiveProfile
    }}>
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => useContext(GameContext);
