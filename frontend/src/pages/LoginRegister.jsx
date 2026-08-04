import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './LoginRegister.css';

const LoginRegister = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        const msg = await register(username, email, password);
        setSuccess(msg || 'Registration successful! You can now log in.');
        setIsLogin(true);
        // Clear fields
        setUsername('');
        setPassword('');
      }
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="login-reg-container animate-fade-in">
      <div className="login-reg-card glass-panel">
        <h2 className="neon-text-purple form-title">
          {isLogin ? 'WELCOME TO TEAMVERSE' : 'CREATE ACCOUNT'}
        </h2>
        <p className="form-subtitle">
          {isLogin ? 'Enter your credentials to access the lobby' : 'Join the ultimate gaming squad finder'}
        </p>

        {error && <div className="error-banner">{error}</div>}
        {success && <div className="success-banner">{success}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <div className="input-group">
              <label>Username</label>
              <input
                type="text"
                className="glass-input"
                placeholder="e.g. shadowhunter"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          )}

          <div className="input-group">
            <label>Email Address</label>
            <input
              type="email"
              className="glass-input"
              placeholder="e.g. shadow@teamverse.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input
              type="password"
              className="glass-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary auth-submit-btn">
            {isLogin ? 'LOG IN' : 'REGISTER'}
          </button>
        </form>

        <div className="auth-toggle">
          <span>{isLogin ? "Don't have an account?" : "Already have an account?"}</span>
          <button 
            className="toggle-link neon-text-cyan"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
              setSuccess('');
            }}
          >
            {isLogin ? 'Sign Up' : 'Log In'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginRegister;
