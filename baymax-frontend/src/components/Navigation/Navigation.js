import React, { useState } from 'react';
import './Navigation.css';

const Navigation = ({ currentPage, setCurrentPage, notifications = [] }) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const handleNavigation = (page) => {
    if (setCurrentPage) {
      setCurrentPage(page);
    }
  };

  return (
    <nav className="navigation">
      <div className="nav-container">
        <div className="nav-logo">
          <h2>Baymax</h2>
        </div>
        <div className="nav-links">
          <button 
            onClick={() => handleNavigation('home')} 
            className={`nav-link ${currentPage === 'home' ? 'active' : ''}`}
          >
            <span className="nav-icon">🏠</span>
            Home
          </button>
          <button 
            onClick={() => handleNavigation('add')} 
            className={`nav-link ${currentPage === 'add' ? 'active' : ''}`}
          >
            <span className="nav-icon">➕</span>
            Add
          </button>
          <button 
            onClick={() => handleNavigation('track')} 
            className={`nav-link ${currentPage === 'track' ? 'active' : ''}`}
          >
            <span className="nav-icon">📊</span>
            Track
          </button>
          <button 
            onClick={() => handleNavigation('profile')} 
            className={`nav-link ${currentPage === 'profile' ? 'active' : ''}`}
          >
            <span className="nav-icon">👤</span>
            Profile
          </button>
        </div>
        {currentPage === 'home' && (
          <div className="nav-notification">
            <button className="notification-btn" onClick={() => setShowDropdown(!showDropdown)}>
              <span className="notification-icon">🔔</span>
              {notifications.length > 0 && (
                <span className="notification-badge">{notifications.length}</span>
              )}
            </button>
            {showDropdown && (
              <div className="notification-dropdown">
                {notifications.length === 0 ? (
                  <div className="notification-empty">No notifications</div>
                ) : (
                  <ul>
                    {notifications.map((notif, idx) => (
                      <li key={idx} className={`notification-item ${notif.type}`}>{notif.message}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
