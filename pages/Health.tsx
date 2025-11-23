import React, { useEffect, useState } from 'react';
import { GoogleService } from '../services/googleService';
import { Goal } from '../types';

const Health: React.FC = () => {
  const [goals, setGoals] = useState<Goal[]>([]);

  useEffect(() => {
    GoogleService.fetchGoals().then(setGoals);
  }, []);

  return (
    <div className="max-w-5xl mx-auto pb-12 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-white/10 pb-6">
        <div>
            <h2 className="text-3xl font-semibold text-white tracking-tight">System Health</h2>
            <p className="text-gray-400 mt-1">Real-time overview of your strategic initiatives.</p>
        </div>
        <div className="flex gap-3">
             <button className="px-4 py-2 rounded-lg bg-[#18181b] hover:bg-white/10 text-gray-300 text-sm font-medium transition-colors border border-white/10 shadow-sm">
                <i className="fa-solid fa-download mr-2 text-gray-500"></i> Export
             </button>
             <button className="px-4 py-2 rounded-lg bg-white text-black hover:bg-gray-200 text-sm font-semibold shadow-[0_0_15px_rgba(255,255,255,0.1)] transition-all">
                Sync Data
             </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="relative overflow-hidden bg-[#18181b] p-6 rounded-2xl border border-white/10 group hover:border-white/20 transition-colors">
            <div className="absolute top-0 right-0 p-3 opacity-20 group-hover:opacity-40 transition-opacity">
                <i className="fa-solid fa-bullseye text-4xl text-white"></i>
            </div>
            <div className="flex flex-col h-full justify-between">
                <div>
                    <span className="text-sm font-medium text-gray-400 uppercase tracking-wider">Active Goals</span>
                    <div className="text-4xl font-bold text-white mt-2">{goals.length}</div>
                </div>
                <div className="mt-4 flex items-center text-xs font-medium text-white">
                    <i className="fa-solid fa-arrow-trend-up mr-1"></i> +12% vs last month
                </div>
            </div>
        </div>
        
        <div className="relative overflow-hidden bg-[#18181b] p-6 rounded-2xl border border-white/10 group hover:border-white/20 transition-colors">
             <div className="absolute top-0 right-0 p-3 opacity-20 group-hover:opacity-40 transition-opacity">
                <i className="fa-solid fa-percent text-4xl text-white"></i>
            </div>
             <div className="flex flex-col h-full justify-between">
                <div>
                    <span className="text-sm font-medium text-gray-400 uppercase tracking-wider">Avg. Velocity</span>
                    <div className="text-4xl font-bold text-white mt-2">
                        {Math.round(goals.reduce((acc, g) => acc + g.progress, 0) / (goals.length || 1))}%
                    </div>
                </div>
                <div className="mt-4 w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-white h-full rounded-full" style={{ width: '65%' }}></div>
                </div>
            </div>
        </div>

        <div className="relative overflow-hidden bg-[#18181b] p-6 rounded-2xl border border-white/10 group hover:border-white/20 transition-colors">
            <div className="absolute top-0 right-0 p-3 opacity-20 group-hover:opacity-40 transition-opacity">
                <i className="fa-solid fa-triangle-exclamation text-4xl text-white"></i>
            </div>
            <div className="flex flex-col h-full justify-between">
                <div>
                    <span className="text-sm font-medium text-gray-400 uppercase tracking-wider">Risk Factors</span>
                    <div className="text-4xl font-bold text-white mt-2">
                        {goals.filter(g => g.risks.length > 0).length}
                    </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
                    <span className="text-xs text-gray-300 font-medium">Requires attention</span>
                </div>
            </div>
        </div>
      </div>

      <div className="space-y-6">
         <h3 className="text-xl font-semibold text-white">Initiatives</h3>
         
         <div className="grid grid-cols-1 gap-4">
            {goals.map(goal => (
              <div key={goal.id} className="group bg-[#18181b] border border-white/5 p-6 rounded-2xl hover:border-white/20 transition-all shadow-sm">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className={`w-2 h-2 rounded-full ${goal.progress === 100 ? 'bg-white' : 'bg-gray-500'}`}></span>
                        <h4 className="text-lg font-medium text-white group-hover:text-gray-200 transition-colors">{goal.title}</h4>
                      </div>
                      <div className="flex items-center gap-6 text-sm text-gray-500">
                           <span className="flex items-center gap-1.5 bg-white/5 px-2 py-0.5 rounded border border-white/5">
                                <i className="fa-regular fa-calendar-check text-xs"></i> 
                                {new Date(goal.targetDate).toLocaleDateString()}
                           </span>
                           <span>ID: <span className="font-mono text-gray-400">{goal.id}</span></span>
                      </div>
                  </div>
                  
                  <div className="flex items-center gap-6 w-full md:w-auto">
                       <div className="flex-1 md:w-48">
                           <div className="flex justify-between text-xs mb-1.5">
                                <span className="text-gray-400">Progress</span>
                                <span className="text-white font-bold">{goal.progress}%</span>
                           </div>
                           <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                                <div 
                                    className={`h-full rounded-full transition-all duration-1000 ease-out ${goal.progress === 100 ? 'bg-white' : 'bg-gray-500'}`} 
                                    style={{ width: `${goal.progress}%` }}
                                ></div>
                           </div>
                       </div>
                  </div>
                </div>
                
                {/* Insights Section */}
                {(goal.risks.length > 0 || goal.suggestions.length > 0) && (
                    <div className="mt-6 pt-6 border-t border-white/5 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {goal.risks.length > 0 && (
                            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                                <div className="text-xs font-bold text-white uppercase mb-2 flex items-center gap-2">
                                    <i className="fa-solid fa-shield-halved"></i> Identified Risks
                                </div>
                                <ul className="space-y-1">
                                    {goal.risks.map((risk, i) => (
                                        <li key={i} className="text-sm text-gray-300 pl-4 relative before:content-[''] before:absolute before:left-0 before:top-2 before:w-1.5 before:h-1.5 before:bg-white/50 before:rounded-full">
                                            {risk}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        
                         {goal.suggestions.length > 0 && (
                            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                                <div className="text-xs font-bold text-white uppercase mb-2 flex items-center gap-2">
                                    <i className="fa-solid fa-lightbulb"></i> Optimization
                                </div>
                                <ul className="space-y-1">
                                    {goal.suggestions.map((sugg, i) => (
                                        <li key={i} className="text-sm text-gray-300 pl-4 relative before:content-[''] before:absolute before:left-0 before:top-2 before:w-1.5 before:h-1.5 before:bg-white/50 before:rounded-full">
                                            {sugg}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
              </div>
            ))}
         </div>
      </div>
    </div>
  );
};

export default Health;