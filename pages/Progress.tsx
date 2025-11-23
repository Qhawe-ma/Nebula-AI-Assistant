import React, { useEffect, useState } from 'react';
import { GoogleService } from '../services/googleService';
import { Task } from '../types';

const Progress: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<'All' | 'In Progress' | 'Done'>('All');

  useEffect(() => {
    GoogleService.fetchTasks().then(setTasks);
  }, []);

  const getPriorityIcon = (p: string) => {
    switch(p) {
        case 'High': return <i className="fa-solid fa-angles-up text-red-500 mr-2"></i>;
        case 'Medium': return <i className="fa-solid fa-equals text-yellow-500 mr-2"></i>;
        default: return <i className="fa-solid fa-angle-down text-blue-400 mr-2"></i>;
    }
  };

  const toggleStatus = (id: string) => {
      setTasks(tasks.map(t => t.id === id ? {...t, status: t.status === 'Done' ? 'In Progress' : 'Done'} : t));
  };

  const filteredTasks = filter === 'All' ? tasks : tasks.filter(t => t.status === (filter === 'Done' ? 'Done' : 'In Progress'));

  return (
    <div className="max-w-4xl mx-auto space-y-8">
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4 border-b border-white/5 pb-6">
            <div>
                <h2 className="text-3xl font-semibold text-white tracking-tight">Tasks</h2>
                <p className="text-gray-400 mt-1">Manage your priorities and deadlines.</p>
            </div>
            
            <div className="flex items-center gap-3">
                 <div className="bg-[#18181b] border border-white/10 p-1 rounded-lg flex text-sm">
                    {['All', 'In Progress', 'Done'].map((f) => (
                        <button 
                            key={f}
                            onClick={() => setFilter(f as any)}
                            className={`px-4 py-1.5 rounded-md transition-all ${
                                filter === f 
                                ? 'bg-white/10 text-white font-medium shadow-sm' 
                                : 'text-gray-500 hover:text-gray-300'
                            }`}
                        >
                            {f}
                        </button>
                    ))}
                 </div>
                 <button className="bg-white text-black px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors flex items-center shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                    <i className="fa-solid fa-plus mr-2"></i> New
                </button>
            </div>
        </div>

        {/* Task List */}
        <div className="space-y-1">
            {filteredTasks.length === 0 && (
                <div className="text-center py-20 text-gray-500">
                    <i className="fa-regular fa-clipboard text-3xl mb-4 opacity-50"></i>
                    <p>No tasks found in this view.</p>
                </div>
            )}

            {filteredTasks.map(task => (
                <div 
                    key={task.id} 
                    className="group relative flex items-center gap-4 p-4 rounded-xl hover:bg-white/5 transition-all duration-200 border border-transparent hover:border-white/5"
                >
                    {/* Custom Checkbox */}
                    <button 
                        onClick={() => toggleStatus(task.id)}
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all duration-200 flex-shrink-0 ${
                            task.status === 'Done' 
                            ? 'bg-blue-600 border-blue-600 text-white' 
                            : 'border-gray-600 group-hover:border-gray-400 bg-transparent'
                        }`}
                    >
                        {task.status === 'Done' && <i className="fa-solid fa-check text-[10px]"></i>}
                    </button>

                    {/* Content */}
                    <div className="flex-1 min-w-0 flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                        <span className={`text-[15px] font-medium truncate transition-colors ${
                            task.status === 'Done' ? 'text-gray-500 line-through' : 'text-gray-200 group-hover:text-white'
                        }`}>
                            {task.title}
                        </span>
                        
                        <div className="flex items-center gap-3 md:ml-auto">
                            {/* Priority Badge */}
                            <div className="flex items-center text-xs font-medium text-gray-500 bg-white/5 px-2 py-1 rounded border border-white/5">
                                {getPriorityIcon(task.priority)}
                                {task.priority}
                            </div>
                            
                            {/* Date */}
                            <div className={`text-xs flex items-center gap-1.5 ${
                                new Date(task.dueDate) < new Date() && task.status !== 'Done' ? 'text-red-400' : 'text-gray-500'
                            }`}>
                                <i className="fa-regular fa-calendar"></i>
                                {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </div>

                             {/* Status Indicator (Mobile/Tablet visible mainly) */}
                             <span className={`text-[10px] px-2 py-0.5 rounded-full border md:hidden ${
                                task.status === 'Done' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                            }`}>
                                {task.status}
                            </span>
                        </div>
                    </div>

                    {/* Hover Actions */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2">
                        <button className="p-2 text-gray-500 hover:text-white transition-colors rounded-lg hover:bg-white/10">
                            <i className="fa-solid fa-pen text-xs"></i>
                        </button>
                        <button className="p-2 text-gray-500 hover:text-red-400 transition-colors rounded-lg hover:bg-white/10">
                            <i className="fa-solid fa-trash text-xs"></i>
                        </button>
                    </div>
                </div>
            ))}
        </div>
        
        {/* Quick Add Placeholder */}
        <div className="pt-4 border-t border-white/5">
            <div className="flex items-center gap-4 p-4 rounded-xl border border-dashed border-white/10 text-gray-500 hover:text-gray-300 hover:border-white/20 hover:bg-white/5 cursor-pointer transition-all">
                <i className="fa-solid fa-plus"></i>
                <span className="text-sm font-medium">Create new task...</span>
            </div>
        </div>
    </div>
  );
};

export default Progress;