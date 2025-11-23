import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Home from './pages/Home';
import Health from './pages/Health';
import Progress from './pages/Progress';
import Meetings from './pages/Meetings';
import Agents from './pages/Agents';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import { Page, UserProfile } from './types';
import { subscribeToAuth, signInWithGoogle, logout } from './services/firebase';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>(Page.LOGIN);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((firebaseUser) => {
      if (firebaseUser) {
        const userProfile: UserProfile = {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName,
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL,
          connectedServices: { gmail: false, calendar: false, drive: false, zoom: false }
        };
        const storedServices = localStorage.getItem('nebula_services');
        if (storedServices) {
           userProfile.connectedServices = JSON.parse(storedServices);
        }
        setUser(userProfile);
        if (currentPage === Page.LOGIN) {
            setCurrentPage(Page.ONBOARDING); 
        }
      } else {
        setUser(null);
        setCurrentPage(Page.LOGIN);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentPage]);

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = async () => {
    await logout();
    setCurrentPage(Page.LOGIN);
  };

  const handleUpdateUser = (updatedUser: UserProfile) => {
      setUser(updatedUser);
      localStorage.setItem('nebula_services', JSON.stringify(updatedUser.connectedServices));
  };

  if (loading) return (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
            <div className="text-sm text-gray-400 font-medium tracking-wide uppercase">Initializing Nebula...</div>
        </div>
    </div>
  );

  if (!user || currentPage === Page.LOGIN) {
    return <Login onLogin={handleLogin} />;
  }

  if (currentPage === Page.ONBOARDING) {
    return <Onboarding user={user} onComplete={() => setCurrentPage(Page.HOME)} />;
  }

  return (
    <div className="flex h-screen w-screen bg-[#09090b] text-white overflow-hidden selection:bg-white/20">
      <Sidebar 
        currentPage={currentPage} 
        onNavigate={setCurrentPage} 
        onLogout={handleLogout}
        user={user} 
      />
      
      <main className="flex-1 h-full relative flex flex-col overflow-hidden bg-[#09090b]">
         {/* Page Content Container */}
         <div className="flex-1 w-full h-full relative overflow-hidden">
            {currentPage === Page.HOME && <Home user={user} />}
            
            {currentPage !== Page.HOME && (
                <div className="h-full w-full overflow-y-auto custom-scrollbar">
                     <div className="max-w-7xl mx-auto px-6 md:px-8 py-8 animate-fade-in">
                        {currentPage === Page.HEALTH && <Health />}
                        {currentPage === Page.PROGRESS && <Progress />}
                        {currentPage === Page.MEETINGS && <Meetings />}
                        {currentPage === Page.AGENTS && <Agents user={user} />}
                        {currentPage === Page.SETTINGS && <Settings user={user} onUpdateUser={handleUpdateUser} />}
                     </div>
                </div>
            )}
         </div>
      </main>
    </div>
  );
};

export default App;