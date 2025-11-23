import React, { useEffect, useState } from 'react';
import { GoogleService } from '../services/googleService';
import { GeminiService } from '../services/geminiService';
import { Meeting } from '../types';

const Meetings: React.FC = () => {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Record<string, string>>({});
  const [analyzing, setAnalyzing] = useState<string | null>(null);

  useEffect(() => {
    GoogleService.fetchMeetings().then(setMeetings);
  }, []);

  const handleAnalyze = async (e: React.MouseEvent, meeting: Meeting) => {
    e.stopPropagation();
    setAnalyzing(meeting.id);
    const result = await GeminiService.analyzeMeeting(meeting);
    setAnalysis(prev => ({ ...prev, [meeting.id]: result }));
    setAnalyzing(null);
    setExpandedId(meeting.id);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-10 border-b border-white/10 pb-6">
         <div>
            <h2 className="text-3xl font-semibold text-white tracking-tight">Agenda</h2>
            <p className="text-gray-400 mt-1">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
         </div>
         <button className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white border border-white/5 transition-colors">
            <i className="fa-solid fa-calendar-plus"></i>
         </button>
      </div>
      
      <div className="space-y-8 relative">
        {/* Vertical Timeline Line */}
        <div className="absolute left-[5.5rem] top-4 bottom-4 w-px bg-gradient-to-b from-transparent via-white/10 to-transparent hidden md:block"></div>

        {meetings.map((meeting) => {
            const isExpanded = expandedId === meeting.id;
            const isPast = new Date(meeting.endTime) < new Date();
            
            return (
              <div key={meeting.id} className="relative group">
                <div className="flex flex-col md:flex-row gap-6">
                    {/* Time Column */}
                    <div className="w-24 flex-shrink-0 text-right md:pr-8 pt-4 relative">
                        <div className="text-sm font-medium text-white">
                            {new Date(meeting.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                             {new Date(meeting.endTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                        
                        {/* Timeline Dot */}
                        <div className={`absolute right-[-5px] top-[1.35rem] w-2.5 h-2.5 rounded-full border-2 hidden md:block z-10 ${
                            isPast 
                            ? 'bg-[#09090b] border-gray-700' 
                            : 'bg-white border-[#09090b] shadow-[0_0_10px_rgba(255,255,255,0.5)]'
                        }`}></div>
                    </div>

                    {/* Card */}
                    <div 
                        onClick={() => setExpandedId(isExpanded ? null : meeting.id)}
                        className={`flex-1 rounded-2xl border transition-all duration-300 cursor-pointer overflow-hidden ${
                            isExpanded 
                            ? 'bg-[#18181b] border-white shadow-2xl shadow-white/5' 
                            : 'bg-[#18181b]/40 border-white/5 hover:border-white/20 hover:bg-[#18181b]/80'
                        }`}
                    >
                        <div className="p-5 flex items-start justify-between">
                            <div>
                                <h3 className={`text-lg font-medium transition-colors ${isExpanded ? 'text-white' : 'text-white'}`}>
                                    {meeting.title}
                                </h3>
                                <div className="flex items-center gap-3 mt-2 text-sm text-gray-500">
                                    <span className={`px-2 py-0.5 rounded text-xs border ${
                                        meeting.status === 'completed' 
                                        ? 'bg-white/5 text-gray-400 border-white/10' 
                                        : 'bg-white/10 text-white border-white/20'
                                    }`}>
                                        {meeting.status}
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1"><i className="fa-solid fa-user-group text-xs"></i> {meeting.attendees.length}</span>
                                </div>
                            </div>

                            <button 
                                onClick={(e) => handleAnalyze(e, meeting)}
                                disabled={analyzing === meeting.id}
                                className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${
                                    isExpanded 
                                    ? 'bg-white text-black border-white shadow-lg' 
                                    : 'bg-white/5 text-gray-400 border-white/5 hover:bg-white/10 hover:text-white'
                                }`}
                            >
                                {analyzing === meeting.id ? (
                                    <i className="fa-solid fa-circle-notch fa-spin text-xs"></i>
                                ) : (
                                    <i className="fa-solid fa-wand-magic-sparkles text-xs"></i>
                                )}
                            </button>
                        </div>

                        {/* Expanded Insights Panel */}
                        <div className={`transition-all duration-500 ease-in-out overflow-hidden ${isExpanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
                            <div className="p-5 pt-0 border-t border-white/10">
                                <div className="mt-4 bg-white/5 rounded-xl p-5 border border-white/10 relative overflow-hidden">
                                     
                                     <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <i className="fa-solid fa-sparkles"></i> AI Analysis
                                     </h4>
                                     
                                     {analysis[meeting.id] ? (
                                        <div className="prose prose-invert prose-sm max-w-none text-gray-300">
                                            {analysis[meeting.id].split('\n').map((line, i) => (
                                                <p key={i} className="mb-2 last:mb-0 leading-relaxed">{line}</p>
                                            ))}
                                        </div>
                                     ) : (
                                        <div className="text-center py-6 text-gray-500">
                                            <p className="mb-2">Get an instant executive summary of this meeting.</p>
                                            <button 
                                                onClick={(e) => handleAnalyze(e, meeting)} 
                                                className="text-xs bg-white text-black px-3 py-1.5 rounded-md font-medium hover:bg-gray-200 transition-colors"
                                            >
                                                Generate Analysis
                                            </button>
                                        </div>
                                     )}
                                </div>

                                <div className="mt-4 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                                    {meeting.attendees.map((att, i) => (
                                        <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/5 text-xs text-gray-300 whitespace-nowrap">
                                            <div className="w-4 h-4 rounded-full bg-gray-600 flex items-center justify-center text-[8px] text-white font-bold">
                                                {att.charAt(0).toUpperCase()}
                                            </div>
                                            {att}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
              </div>
            );
        })}
      </div>
    </div>
  );
};

export default Meetings;