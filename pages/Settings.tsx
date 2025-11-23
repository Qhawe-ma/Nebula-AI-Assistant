import React, { useState, useRef, useEffect } from 'react';
import { UserProfile } from '../types';

interface SettingsProps {
  user: UserProfile;
  onUpdateUser: (user: UserProfile) => void;
}

const Settings: React.FC<SettingsProps> = ({ user, onUpdateUser }) => {
  const [connecting, setConnecting] = useState<string | null>(null);
  const [showZoomModal, setShowZoomModal] = useState(false);
  const [zoomTranscript, setZoomTranscript] = useState('');
  const [hasManualZoomData, setHasManualZoomData] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
      // Check for existing manual data on mount
      const data = localStorage.getItem('nebula_zoom_manual_data');
      if (data) {
          setHasManualZoomData(true);
          setZoomTranscript(data);
      }
  }, []);

  const toggleService = (service: keyof typeof user.connectedServices) => {
    const isCurrentlyConnected = user.connectedServices[service];
    
    if (!isCurrentlyConnected) {
        // Simulate Authentic Auth Flow
        setConnecting(service);
        
        // Simulate "Redirecting to provider..." delay
        setTimeout(() => {
            // Simulate "Verifying token..." delay
            const updatedServices = {
                ...user.connectedServices,
                [service]: true
            };
            onUpdateUser({ ...user, connectedServices: updatedServices });
            setConnecting(null);
        }, 2000); 
    } else {
        // Disconnect immediately
        const updatedServices = {
            ...user.connectedServices,
            [service]: false
        };
        onUpdateUser({ ...user, connectedServices: updatedServices });
    }
  };

  const handleSaveZoomData = () => {
      if (!zoomTranscript.trim()) return;
      
      localStorage.setItem('nebula_zoom_manual_data', zoomTranscript);
      setHasManualZoomData(true);
      
      // Auto-connect Zoom if not connected
      if (!user.connectedServices.zoom) {
          const updatedServices = {
             ...user.connectedServices,
             zoom: true
          };
          onUpdateUser({ ...user, connectedServices: updatedServices });
      }
      setShowZoomModal(false);
  };

  const handleClearZoomData = () => {
      localStorage.removeItem('nebula_zoom_manual_data');
      setHasManualZoomData(false);
      setZoomTranscript('');
      setShowZoomModal(false);
  };

  const handleTranscriptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
              setZoomTranscript(event.target?.result as string);
          };
          reader.readAsText(file);
      }
  };

  const services = [
    { 
      id: 'gmail', 
      label: 'Gmail', 
      icon: 'fa-envelope', 
      color: 'text-red-500',
      description: 'Allow Nebula to draft emails and summarize threads.' 
    },
    { 
      id: 'calendar', 
      label: 'Google Calendar', 
      icon: 'fa-calendar', 
      color: 'text-blue-500',
      description: 'Sync meetings, check availability, and schedule events.' 
    },
    { 
      id: 'drive', 
      label: 'Google Drive', 
      icon: 'fa-google-drive', 
      color: 'text-green-500',
      description: 'Access documents for context and knowledge retrieval.' 
    },
    { 
      id: 'zoom', 
      label: 'Zoom', 
      icon: 'fa-video', 
      color: 'text-blue-400',
      description: 'Analyze meeting transcripts and fetch recordings.' 
    }
  ] as const;

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-fade-in relative">
      
      {/* Simulated Auth Overlay */}
      {connecting && (
        <div className="absolute inset-0 z-50 bg-[#09090b]/90 backdrop-blur-sm flex flex-col items-center justify-center rounded-2xl h-full">
            <div className="bg-[#18181b] p-8 rounded-2xl border border-white/10 shadow-2xl flex flex-col items-center animate-bounce-in">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                     <i className={`fa-solid fa-circle-notch fa-spin text-2xl text-blue-500`}></i>
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">Connecting to {services.find(s => s.id === connecting)?.label}...</h3>
                <p className="text-gray-400 text-sm">Verifying credentials and permissions.</p>
            </div>
        </div>
      )}

      {/* Manual Upload Modal */}
      {showZoomModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 h-full">
              <div className="bg-[#18181b] w-full max-w-xl rounded-2xl border border-white/10 p-6 shadow-2xl animate-fade-in">
                  <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold text-white">Manage Zoom Transcript</h3>
                      <button onClick={() => setShowZoomModal(false)} className="text-gray-400 hover:text-white">
                          <i className="fa-solid fa-xmark"></i>
                      </button>
                  </div>
                  <div className="space-y-4">
                      <p className="text-sm text-gray-400">
                          {hasManualZoomData 
                            ? "You have a transcript saved locally. Nebula uses this for 'Zoom Info' queries." 
                            : "Paste your transcript below or upload a .txt/vtt file to let Nebula analyze your meeting."}
                      </p>
                      <textarea 
                        value={zoomTranscript}
                        onChange={(e) => setZoomTranscript(e.target.value)}
                        className="w-full h-40 bg-black/30 border border-white/10 rounded-xl p-3 text-sm text-gray-300 focus:outline-none focus:border-blue-500/50 font-mono"
                        placeholder="[00:00:01] Speaker 1: Hello everyone..."
                      ></textarea>
                      <div className="flex justify-between items-center">
                          <div className="flex gap-2">
                              <input type="file" ref={fileInputRef} className="hidden" onChange={handleTranscriptUpload} accept=".txt,.vtt" />
                              <button onClick={() => fileInputRef.current?.click()} className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors">
                                  <i className="fa-solid fa-paperclip"></i> Upload File
                              </button>
                              {hasManualZoomData && (
                                <button onClick={handleClearZoomData} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-red-500/10 transition-colors">
                                    <i className="fa-solid fa-trash"></i> Clear Data
                                </button>
                              )}
                          </div>
                          <button onClick={handleSaveZoomData} className="bg-white text-black px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-200 shadow-lg shadow-white/10">
                              Save Transcript
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      <div className="border-b border-white/5 pb-6">
        <h2 className="text-3xl font-semibold text-white tracking-tight">Settings</h2>
        <p className="text-gray-400 mt-1">Manage your connected applications and preferences.</p>
      </div>

      <div className="space-y-6">
        <h3 className="text-lg font-medium text-white">Connected Apps</h3>
        <div className="grid grid-cols-1 gap-4">
          {services.map((service) => {
            const isConnected = user.connectedServices[service.id as keyof typeof user.connectedServices];
            const isLoading = connecting === service.id;
            const isZoom = service.id === 'zoom';

            return (
              <div 
                key={service.id} 
                className={`p-6 rounded-2xl border transition-all duration-300 ${
                  isConnected 
                    ? 'bg-[#18181b] border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.1)]' 
                    : 'bg-[#18181b]/40 border-white/5 hover:border-white/10'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-5">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-white/5 border border-white/5 shadow-inner transition-all duration-500 ${isConnected ? '' : 'grayscale opacity-50'}`}>
                      <i className={`fa-solid ${service.icon} text-2xl ${service.color}`}></i>
                    </div>
                    <div>
                      <h4 className="text-lg font-medium text-white flex items-center gap-2">
                        {service.label}
                        {isConnected && (
                          <span className="flex items-center gap-1 text-[10px] bg-green-500/10 text-green-400 px-2 py-0.5 rounded-full border border-green-500/20 uppercase tracking-wide font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                            Connected
                          </span>
                        )}
                      </h4>
                      <p className="text-sm text-gray-400 mt-1">{service.description}</p>
                      {isZoom && hasManualZoomData && (
                          <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs">
                              <i className="fa-solid fa-file-lines"></i> Transcript Loaded
                          </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 self-end md:self-auto">
                      {isZoom && (
                          <button
                            onClick={() => setShowZoomModal(true)}
                            className={`text-xs px-3 py-1.5 rounded-lg transition-colors flex items-center gap-2 border ${
                                hasManualZoomData 
                                ? 'bg-blue-600 text-white border-blue-500 hover:bg-blue-500 shadow-lg shadow-blue-900/20' 
                                : 'bg-white/10 text-white border-white/5 hover:bg-white/20'
                            }`}
                          >
                            <i className={`fa-solid ${hasManualZoomData ? 'fa-pen-to-square' : 'fa-file-import'}`}></i>
                            <span className="hidden md:inline">{hasManualZoomData ? 'Manage Data' : 'Import Data'}</span>
                          </button>
                      )}

                      <button
                        onClick={() => toggleService(service.id as keyof typeof user.connectedServices)}
                        disabled={!!connecting}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-300 focus:outline-none ${
                          isConnected ? 'bg-blue-600' : 'bg-gray-700'
                        } ${connecting ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-300 shadow-md ${
                            isConnected ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-yellow-500/5 border border-yellow-500/10 rounded-xl p-4 flex gap-3">
        <i className="fa-solid fa-triangle-exclamation text-yellow-500 mt-1"></i>
        <div>
           <h4 className="text-sm font-semibold text-yellow-500">Data Privacy Mode</h4>
           <p className="text-sm text-gray-400 mt-1">Nebula only accesses data when explicitly requested. Your API Key and connection tokens are stored locally in your browser session.</p>
        </div>
      </div>

    </div>
  );
};

export default Settings;