import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GameProvider } from './context/GameContext';
import { ChatProvider } from './context/ChatContext';

import LoginRegister from './pages/LoginRegister';
import CompleteProfile from './pages/CompleteProfile';
import Dashboard from './pages/Dashboard';
import GameLayout from './pages/GameLayout';

import Friends from './pages/Friends';
import FriendProfile from './pages/FriendProfile';
import CasualPlaying from './pages/CasualPlaying';
import CasualTeamDetails from './pages/CasualPlaying/CasualTeamDetails';
import Tournament from './pages/Tournament';
import TournamentTeamDetails from './pages/Tournament/TournamentTeamDetails';
import LFG from './pages/LFG';
import LFGDetails from './pages/LFGDetails';
import Profile from './pages/Profile';

import './App.css';

const FullPageLoader = ({ text }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
    <div className="spinner" style={{ width: '40px', height: '40px', borderWidth: '3px', marginBottom: '16px' }}></div>
    <div style={{ color: 'var(--text-muted)' }}>{text}</div>
  </div>
);

// Route guards
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader text="Verifying credentials..." />;
  if (user) {
    if (!user.profileCompleted) return <Navigate to="/complete-profile" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader text="Loading TeamVerse..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.profileCompleted) return <Navigate to="/complete-profile" replace />;
  return children;
};

const ProfileCompletionRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader text="Checking session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.profileCompleted) return <Navigate to="/dashboard" replace />;
  return children;
};

/* Ambient floating background orbs — very subtle, GPU-only */
const AmbientOrbs = () => (
  <>
    <div className="ambient-orb ambient-orb-1" />
    <div className="ambient-orb ambient-orb-2" />
  </>
);

/* AnimatePresence wrapper — keyed on pathname for page transitions */
const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={
          <PublicRoute><LoginRegister /></PublicRoute>
        } />

        <Route path="/complete-profile" element={
          <ProfileCompletionRoute><CompleteProfile /></ProfileCompletionRoute>
        } />

        <Route path="/dashboard" element={
          <PrivateRoute><Dashboard /></PrivateRoute>
        } />

        <Route path="/profile" element={
          <PrivateRoute><Profile /></PrivateRoute>
        } />

        <Route path="/friend-profile/:friendId" element={
          <PrivateRoute><FriendProfile /></PrivateRoute>
        } />

        <Route path="/game/:gameProfileId" element={
          <PrivateRoute><GameLayout /></PrivateRoute>
        }>
          <Route path="friends"                 element={<Friends />} />
          <Route path="casual-playing"          element={<CasualPlaying />} />
          <Route path="casual-team/:teamId"     element={<CasualTeamDetails />} />
          <Route path="tournament"              element={<Tournament />} />
          <Route path="tournament-team/:teamId" element={<TournamentTeamDetails />} />
          <Route path="lfg"                     element={<LFG />} />
          <Route path="lfg/:postId"             element={<LFGDetails />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AmbientOrbs />
      <AuthProvider>
        <ChatProvider>
          <GameProvider>
            <AnimatedRoutes />
          </GameProvider>
        </ChatProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
