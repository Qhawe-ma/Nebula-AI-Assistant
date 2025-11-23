
import React, { useState } from 'react';
import { UserProfile } from '../types';

interface OnboardingProps {
  user: UserProfile;
  onComplete: () => void;
}

const Onboarding: React.FC<OnboardingProps> = ({ user, onComplete }) => {
  const [services, setServices] = useState(user.connectedServices);

  const connectService = (service: keyof typeof services) => {
    // In real implementation, this triggers OAuth flow
    setServices(prev => ({ ...prev, [service]: true }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden bg-[#09090b]">
       {/* Ambient Background - Monochrome */}
       <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/5 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-2xl bg-[#18181b] p-8 rounded-2xl border border-white/10 shadow-2xl z-10 relative">
        <div className="text-center mb-10">
            <div className="w-16 h-16 rounded-2xl bg-white text-black flex items-center justify-center mx-auto mb-6 shadow-[0_0_20px_rgba(255,255,255,0.2)]">
                <i className="fa-solid fa-sparkles text-2xl"></i>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">Connect Your World</h1>
            <p className="text-gray-400">Nebula works best when connected to your Google Workspace.</p>
        </div>

        <div className="space-y-4 mb-10">
            {/* Gmail */}
            <div className={`flex items-center justify-between p-5 rounded-xl border transition-all ${
                services.gmail 
                ? 'bg-white/5 border-white/20' 
                : 'bg-transparent border-white/5 hover:border-white/10'
            }`}>
                <div className="flex items-center gap-5">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-colors ${
                        services.gmail ? 'bg-white text-black' : 'bg-white/5 text-gray-400'
                    }`}>
                        <i className="fa-solid fa-envelope"></i>
                    </div>
                    <div>
                        <h3 className="font-medium text-white text-lg">Gmail</h3>
                        <p className="text-sm text-gray-500">Analyze emails & draft replies</p>
                    </div>
                </div>
                <button 
                    onClick={() => connectService('gmail')}
                    className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                        services.gmail 
                        ? 'bg-transparent text-white border border-white/20' 
                        : 'bg-white text-black hover:bg-gray-200 shadow-lg shadow-white/5'
                    }`}
                >
                    {services.gmail ? 'Connected' : 'Connect'}
                </button>
            </div>

            {/* Calendar */}
            <div className={`flex items-center justify-between p-5 rounded-xl border transition-all ${
                services.calendar 
                ? 'bg-white/5 border-white/20' 
                : 'bg-transparent border-white/5 hover:border-white/10'
            }`}>
                <div className="flex items-center gap-5">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-colors ${
                        services.calendar ? 'bg-white text-black' : 'bg-white/5 text-gray-400'
                    }`}>
                        <i className="fa-solid fa-calendar"></i>
                    </div>
                    <div>
                        <h3 className="font-medium text-white text-lg">Calendar</h3>
                        <p className="text-sm text-gray-500">Meeting analysis & scheduling</p>
                    </div>
                </div>
                <button 
                     onClick={() => connectService('calendar')}
                    className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                        services.calendar
                        ? 'bg-transparent text-white border border-white/20' 
                        : 'bg-white text-black hover:bg-gray-200 shadow-lg shadow-white/5'
                    }`}
                >
                    {services.calendar ? 'Connected' : 'Connect'}
                </button>
            </div>

            {/* Drive */}
            <div className={`flex items-center justify-between p-5 rounded-xl border transition-all ${
                services.drive 
                ? 'bg-white/5 border-white/20' 
                : 'bg-transparent border-white/5 hover:border-white/10'
            }`}>
                <div className="flex items-center gap-5">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-colors ${
                        services.drive ? 'bg-white text-black' : 'bg-white/5 text-gray-400'
                    }`}>
                        <i className="fa-brands fa-google-drive"></i>
                    </div>
                    <div>
                        <h3 className="font-medium text-white text-lg">Drive</h3>
                        <p className="text-sm text-gray-500">Document context & search</p>
                    </div>
                </div>
                <button 
                    onClick={() => connectService('drive')}
                    className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                        services.drive 
                        ? 'bg-transparent text-white border border-white/20' 
                        : 'bg-white text-black hover:bg-gray-200 shadow-lg shadow-white/5'
                    }`}
                >
                    {services.drive ? 'Connected' : 'Connect'}
                </button>
            </div>
        </div>

        <button 
            onClick={onComplete}
            className="w-full py-4 rounded-xl bg-white text-black font-bold text-lg hover:bg-gray-200 transition-all shadow-xl shadow-white/10 flex items-center justify-center gap-2 group"
        >
            Go to Dashboard
            <i className="fa-solid fa-arrow-right group-hover:translate-x-1 transition-transform"></i>
        </button>
      </div>
    </div>
  );
};

export default Onboarding;
