import React from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, User, LogOut } from 'lucide-react';
import '../../pages/Dashboard.css';

const Header = ({ onAddProfile, onLogout }) => {
  return (
    <header className="dash-header">
      <Link to="/" className="header-logo">
        <div className="header-logo-icon">T</div>
        TeamVerse
      </Link>

      <div className="search-bar">
        <Search className="search-icon" size={18} />
        <input 
          type="text" 
          placeholder="Search games, players, or tournaments..." 
          className="search-input"
        />
      </div>

      <div className="header-actions">
        <button onClick={onAddProfile} className="btn-icon btn-primary-action">
          <Plus size={16} /> Add Profile
        </button>
        <Link to="/profile" className="btn-icon btn-ghost">
          <User size={16} /> My Profile
        </Link>
        <button onClick={onLogout} className="btn-icon btn-ghost btn-danger">
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
};

export default Header;
