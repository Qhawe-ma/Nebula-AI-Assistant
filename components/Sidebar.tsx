import React, { useState } from 'react';
import { Page, UserProfile } from '../types';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
  user: UserProfile;
}

const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate, onLogout, user }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const navItems = [
    { id: Page.HOME, label: 'Home', icon: 'fa-house' },
    { id: Page.HEALTH, label: 'Health', icon: 'fa-heart-pulse' },
    { id: Page.PROGRESS, label: 'Progress', icon: 'fa-list-check' },
    { id: Page.MEETINGS, label: 'Meetings', icon: 'fa-calendar' },
    { id: Page.AGENTS, label: 'Your Agents', icon: 'fa-robot' },
    { id: Page.SETTINGS, label: 'Settings', icon: 'fa-gear' },
  ];

  return (
    <div 
      className={`h-screen sticky top-0 left-0 flex flex-col border-r border-white/5 bg-[#09090b] transition-all duration-300 ease-in-out z-50 ${
        isCollapsed ? 'w-20' : 'w-72'
      }`}
    >
      {/* Header / Logo */}
      <div className={`p-6 flex items-center ${isCollapsed ? 'justify-center' : 'justify-start'} h-20`}>
        <div className="w-8 h-8 min-w-[2rem] rounded-xl bg-white text-black flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.3)]">
            <i className="fa-solid fa-sparkles text-sm"></i>
        </div>
        <span 
          className={`ml-3 text-lg font-semibold tracking-tight text-white whitespace-nowrap overflow-hidden transition-all duration-300 ${
            isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'
          }`}
        >
          Nebula
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-2 overflow-y-auto scrollbar-hide">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            title={isCollapsed ? item.label : ''}
            className={`w-full flex items-center rounded-xl transition-all duration-200 group relative ${
              isCollapsed ? 'justify-center px-0 py-3' : 'justify-start px-4 py-3'
            } ${
              currentPage === item.id
                ? 'bg-white text-black shadow-lg shadow-white/5'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <i className={`fa-solid ${item.icon} text-lg transition-transform duration-200 ${
                isCollapsed ? '' : 'mr-3'
            } ${currentPage === item.id ? 'text-black' : ''}`}></i>
            
            <span className={`font-medium text-sm whitespace-nowrap overflow-hidden transition-all duration-300 ${
                isCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100 block'
            }`}>
              {item.label}
            </span>

            {/* Tooltip for collapsed state */}
            {isCollapsed && (
                <div className="absolute left-full ml-4 px-2 py-1 bg-white text-black text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-lg">
                    {item.label}
                </div>
            )}
          </button>
        ))}
      </nav>

      {/* User / Footer */}
      <div className="p-3 border-t border-white/5 flex flex-col gap-2 relative">
          
         {/* User Profile Trigger */}
         <button 
            onClick={() => setShowUserMenu(!showUserMenu)}
            className={`flex items-center gap-3 p-2 rounded-xl transition-colors hover:bg-white/5 ${isCollapsed ? 'justify-center' : ''} relative`}
         >
            {user.photoURL ? (
                <img src={user.photoURL} alt="User" className="w-9 h-9 rounded-full bg-white/10 object-cover border border-white/10" />
            ) : (
                <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-gray-400">
                    <i className="fa-solid fa-user"></i>
                </div>
            )}
            
            <div className={`flex flex-col items-start overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100'}`}>
                <span className="text-sm font-medium text-white truncate max-w-[140px]">{user.displayName || 'User'}</span>
                <span className="text-xs text-gray-500 truncate max-w-[140px]">{user.email || 'user@example.com'}</span>
            </div>
            
            {!isCollapsed && (
                <i className={`fa-solid fa-chevron-up text-xs text-gray-600 ml-auto transition-transform ${showUserMenu ? 'rotate-180' : ''}`}></i>
            )}
         </button>

         {/* Popover Menu */}
         {showUserMenu && (
             <div className="absolute bottom-full left-3 right-3 mb-2 bg-[#18181b] border border-white/10 rounded-xl shadow-2xl p-1 z-50 animate-fade-in overflow-hidden">
                 <button
                    onClick={onLogout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-white/5 hover:text-red-300 transition-colors"
                  >
                    <i className="fa-solid fa-arrow-right-from-bracket"></i>
                    Sign Out
                  </button>
             </div>
         )}

          {/* Collapse Toggle */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="w-full flex items-center justify-center py-2 text-gray-600 hover:text-white transition-colors rounded-xl hover:bg-white/5 mt-1"
          >
            <i className={`fa-solid fa-chevron-${isCollapsed ? 'right' : 'left'} text-xs`}></i>
          </button>
      </div>
    </div>
  );
};

export default Sidebar;