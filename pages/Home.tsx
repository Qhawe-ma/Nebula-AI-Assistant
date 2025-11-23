
import React, { useEffect, useState, useRef } from 'react';
import { GoogleService } from '../services/googleService';
import { GeminiService } from '../services/geminiService';
import { Task, Meeting, ChatMessage, UserProfile, ChatSession } from '../types';
import { GenerateContentResponse } from "@google/genai";

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

interface HomeProps {
  user: UserProfile;
}

const Home: React.FC<HomeProps> = ({ user }) => {
  // Session State
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => Date.now().toString());
  const [showHistory, setShowHistory] = useState(false);

  const [dailySummary, setDailySummary] = useState<string>('');
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  
  // File Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<{ name: string, type: 'image' | 'text', data: string, preview?: string } | null>(null);

  // Voice Input State
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  // Derived state to track if chat interface should be active vs hero mode
  const isChatActive = messages.length > 0;

  // --- History & Persistence Logic ---

  // Load History on Mount
  useEffect(() => {
    const stored = localStorage.getItem('nebula_chat_history');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setSessions(parsed);
      } catch (e) {
        console.error("Failed to parse chat history");
      }
    }
  }, []);

  // Save Current Session on Message Update
  useEffect(() => {
    if (messages.length > 0) {
      setSessions(prev => {
        const existingIndex = prev.findIndex(s => s.id === currentSessionId);
        let updatedSessions = [...prev];
        
        const firstUserMessage = messages.find(m => m.role === 'user');
        const defaultTitle = firstUserMessage ? firstUserMessage.text.slice(0, 30) + (firstUserMessage.text.length > 30 ? '...' : '') : 'New Chat';
        
        const sessionData: ChatSession = {
          id: currentSessionId,
          title: existingIndex >= 0 ? prev[existingIndex].title : defaultTitle,
          timestamp: existingIndex >= 0 ? prev[existingIndex].timestamp : Date.now(),
          messages: messages
        };

        if (existingIndex >= 0) {
          updatedSessions[existingIndex] = sessionData;
        } else {
          updatedSessions.unshift(sessionData);
        }
        
        localStorage.setItem('nebula_chat_history', JSON.stringify(updatedSessions));
        return updatedSessions;
      });
    }
  }, [messages, currentSessionId]);

  const handleNewChat = () => {
    // If current chat is empty, don't create new one, just stay
    if (messages.length === 0) {
        setShowHistory(false);
        return;
    }
    
    setMessages([]);
    setCurrentSessionId(Date.now().toString());
    setShowHistory(false);
    setInputText('');
    setSelectedFile(null);
  };

  const loadSession = (session: ChatSession) => {
    setMessages(session.messages);
    setCurrentSessionId(session.id);
    setShowHistory(false);
  };

  const deleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = sessions.filter(s => s.id !== id);
    setSessions(updated);
    localStorage.setItem('nebula_chat_history', JSON.stringify(updated));
    
    if (currentSessionId === id) {
      handleNewChat();
    }
  };

  const groupSessions = () => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);

    const groups: {[key: string]: ChatSession[]} = {
      'Today': [],
      'Yesterday': [],
      'Previous 7 Days': [],
      'Older': []
    };

    sessions.forEach(s => {
      const date = new Date(s.timestamp);
      if (date >= today) groups['Today'].push(s);
      else if (date >= yesterday) groups['Yesterday'].push(s);
      else if (date >= lastWeek) groups['Previous 7 Days'].push(s);
      else groups['Older'].push(s);
    });

    return groups;
  };

  // --- Voice Logic ---

  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => setIsListening(true);
      
      recognitionRef.current.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0])
          .map((result: any) => result.transcript)
          .join('');
        setInputText(transcript);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  // --- Chat Logic ---

  const scrollToBottom = () => {
    setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  const generateDailyBriefing = async () => {
      setGeneratingSummary(true);
      setShowSummaryModal(true);
      try {
        const [fetchedTasks, fetchedMeetings] = await Promise.all([
          GoogleService.fetchTasks(),
          GoogleService.fetchMeetings(user?.connectedServices)
        ]);
        const summary = await GeminiService.generateDailyUpdate(fetchedTasks, fetchedMeetings);
        setDailySummary(summary);
      } catch (err) {
        console.error(err);
        setDailySummary("Failed to generate briefing. Please try again.");
      } finally {
        setGeneratingSummary(false);
      }
  };

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
        alert("Voice input is not supported in this browser.");
        return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setInputText(''); 
      recognitionRef.current.start();
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      
      if (file.type.startsWith('image/')) {
          reader.onloadend = () => {
            const base64String = reader.result as string;
            setSelectedFile({
                name: file.name,
                type: 'image',
                data: base64String.split(',')[1],
                preview: base64String
            });
          };
          reader.readAsDataURL(file);
      } else {
          reader.onloadend = () => {
             const textContent = reader.result as string;
             setSelectedFile({
                 name: file.name,
                 type: 'text',
                 data: textContent,
                 preview: undefined
             });
          };
          reader.readAsText(file);
      }
    }
  };

  const handleSendMessage = async (text: string = inputText) => {
    if ((!text.trim() && !selectedFile) || isStreaming) return;

    if (isListening && recognitionRef.current) {
        recognitionRef.current.stop();
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: text,
      timestamp: Date.now(),
      attachment: selectedFile?.preview
    };

    const attachmentToSend = selectedFile ? { 
        type: selectedFile.type, 
        data: selectedFile.data,
        mimeType: selectedFile.type === 'image' ? 'image/png' : undefined
    } : undefined;

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setSelectedFile(null);
    setIsStreaming(true);

    const aiMsgId = (Date.now() + 1).toString();
    setMessages(prev => [...prev, { id: aiMsgId, role: 'model', text: '', timestamp: Date.now(), isThinking: true }]);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text && m.text.trim() !== '' ? m.text : "[User uploaded an attachment]" }] 
      }));

      const stream = GeminiService.chatStream(history, userMsg.text, attachmentToSend, user.connectedServices);
      
      let fullText = "";
      for await (const chunk of stream) {
        const content = chunk as GenerateContentResponse;
        const text = content.text || "";
        fullText += text;
        
        setMessages(prev => prev.map(m => 
          m.id === aiMsgId ? { ...m, text: fullText, isThinking: false } : m
        ));
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => prev.map(m => 
        m.id === aiMsgId ? { ...m, text: "Sorry, I ran into an issue processing that request.", isThinking: false } : m
      ));
    } finally {
      setIsStreaming(false);
    }
  };

  const groupedSessions = groupSessions();

  return (
    <div className="flex h-full w-full bg-[#09090b] relative overflow-hidden">
      
      {/* History Sidebar */}
      <div 
        className={`${showHistory ? 'w-72 border-r border-white/5 opacity-100' : 'w-0 opacity-0 overflow-hidden'} flex-shrink-0 transition-all duration-300 bg-[#09090b] flex flex-col z-40`}
      >
         <div className="p-4 flex flex-col h-full">
            <button 
                onClick={handleNewChat}
                className="w-full flex items-center justify-between px-4 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all border border-white/5 mb-6 group"
            >
                <div className="flex items-center gap-2">
                    <i className="fa-solid fa-plus text-sm"></i>
                    <span className="text-sm font-medium">New Chat</span>
                </div>
                <div className="bg-white/10 rounded p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                    <i className="fa-solid fa-pen-to-square"></i>
                </div>
            </button>

            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6">
                {Object.entries(groupedSessions).map(([label, group]) => (
                    group.length > 0 && (
                        <div key={label}>
                            <h4 className="text-xs font-bold text-gray-500 uppercase px-2 mb-2">{label}</h4>
                            <div className="space-y-1">
                                {group.map(session => (
                                    <div 
                                        key={session.id}
                                        onClick={() => loadSession(session)}
                                        className={`group relative flex items-center px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                                            currentSessionId === session.id 
                                            ? 'bg-[#18181b] text-white' 
                                            : 'text-gray-400 hover:bg-white/5 hover:text-white'
                                        }`}
                                    >
                                        <div className="flex-1 min-w-0 pr-6">
                                            <div className="text-sm truncate">{session.title}</div>
                                        </div>
                                        
                                        <button 
                                            onClick={(e) => deleteSession(e, session.id)}
                                            className="absolute right-2 opacity-0 group-hover:opacity-100 p-1.5 text-gray-500 hover:text-red-400 transition-all rounded hover:bg-white/10"
                                        >
                                            <i className="fa-solid fa-trash text-xs"></i>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )
                ))}
                {sessions.length === 0 && (
                    <div className="text-center text-gray-600 text-sm py-10">
                        No history yet.
                    </div>
                )}
            </div>
         </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full relative min-w-0">
          
          {/* Top Bar for History Toggle & Summary Button */}
          <div className="absolute top-4 left-4 z-30 flex items-center gap-2">
              <button 
                onClick={() => setShowHistory(!showHistory)}
                className="w-10 h-10 rounded-xl bg-[#18181b]/50 backdrop-blur border border-white/10 text-gray-400 hover:text-white hover:bg-[#18181b] flex items-center justify-center transition-all shadow-lg"
                title="History"
              >
                  <i className={`fa-solid ${showHistory ? 'fa-book-open' : 'fa-clock-rotate-left'} text-sm`}></i>
              </button>
          </div>
          
          <div className="absolute top-4 left-0 right-0 z-20 flex justify-center pointer-events-none">
            {!generatingSummary && dailySummary && !showSummaryModal && (
              <button 
                onClick={() => setShowSummaryModal(true)}
                className="pointer-events-auto bg-[#18181b] text-white border border-white/10 rounded-full px-5 py-2 flex items-center gap-3 shadow-2xl hover:bg-[#27272a] transition-all group animate-fade-in-down"
              >
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                <span className="text-sm font-medium">Briefing Ready</span>
              </button>
            )}
          </div>

          {/* Summary Modal */}
          {showSummaryModal && (
            <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
              <div className="bg-[#09090b] border border-white/20 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden relative flex flex-col max-h-[80vh]">
                <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                      <i className="fa-solid fa-sun text-white"></i> Daily Briefing
                    </h3>
                    <button onClick={() => setShowSummaryModal(false)} className="text-gray-400 hover:text-white w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors">
                      <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <div className="p-8 overflow-y-auto custom-scrollbar">
                    {generatingSummary ? (
                        <div className="flex flex-col items-center justify-center py-12 space-y-4">
                            <i className="fa-solid fa-circle-notch fa-spin text-3xl text-white"></i>
                            <p className="text-gray-400 animate-pulse">Analyzing schedule & priorities...</p>
                        </div>
                    ) : (
                        <div className="prose prose-invert max-w-none text-gray-300 leading-relaxed">
                            {dailySummary.split('\n').map((line, i) => <p key={i}>{line}</p>)}
                        </div>
                    )}
                </div>
                <div className="p-4 bg-white/5 flex justify-end border-t border-white/10">
                    <button onClick={() => setShowSummaryModal(false)} className="px-4 py-2 bg-white text-black rounded-lg text-sm font-semibold hover:bg-gray-200">
                      Dismiss
                    </button>
                </div>
              </div>
            </div>
          )}

          {/* Main Chat Area */}
          <div className="flex-1 w-full overflow-y-auto custom-scrollbar scroll-smooth">
            <div className={`w-full max-w-3xl mx-auto px-4 pb-32 pt-16 min-h-full flex flex-col justify-end transition-opacity duration-500 ${isChatActive ? 'opacity-100' : 'opacity-0 hidden'}`}>
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex gap-4 mb-6 w-full group animate-fade-in ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    
                    {msg.role === 'model' && (
                        <div className="w-8 h-8 rounded-full bg-white/5 flex-shrink-0 flex items-center justify-center mt-1 border border-white/10">
                            <i className="fa-solid fa-sparkles text-[10px] text-white"></i>
                        </div>
                    )}

                    <div className={`relative max-w-[85%] text-[15px] leading-relaxed px-5 py-3.5 ${
                      msg.role === 'user' 
                        ? 'bg-[#27272a] text-white rounded-2xl rounded-tr-sm' 
                        : 'text-gray-200 rounded-2xl rounded-tl-sm hover:bg-white/5 transition-colors'
                    }`}>
                      {msg.attachment && (
                          <div className="mb-3">
                              <img src={msg.attachment} alt="Upload" className="max-w-xs rounded-lg border border-white/10" />
                          </div>
                      )}
                      
                      {msg.isThinking ? (
                        <div className="flex gap-1.5 items-center h-6">
                            <span className="text-xs text-gray-500 font-medium mr-2">Thinking</span>
                            <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce"></div>
                            <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce delay-100"></div>
                            <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce delay-200"></div>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap">{msg.text}</div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} className="h-1" />
            </div>
          </div>

          {/* Input Area - Transitions from Center to Bottom */}
          <div 
            className={`absolute w-full transition-all duration-700 ease-[cubic-bezier(0.25,0.8,0.25,1)] z-20 flex flex-col items-center justify-center ${
                isChatActive 
                ? 'bottom-0 left-0 bg-[#09090b]/90 backdrop-blur-xl border-t border-white/5 py-4 px-4' 
                : 'top-1/2 left-0 -translate-y-1/2 px-4'
            }`}
          >
            <div className={`w-full max-w-3xl transition-all duration-500 ${isChatActive ? 'mb-0' : 'mb-8 text-center'}`}>
                
                {/* Greeting Section */}
                <div className={`mb-8 transition-all duration-500 ${isChatActive ? 'opacity-0 h-0 overflow-hidden' : 'opacity-100'}`}>
                   <h1 className="text-4xl font-semibold text-white mb-2 tracking-tight">{greeting}, {user.displayName?.split(' ')[0] || 'User'}</h1>
                   <p className="text-gray-400 text-lg">Ready to assist with your tasks, meetings, and ideas.</p>
                </div>
                
                {/* Input Container */}
                <div className={`relative bg-[#18181b] border rounded-3xl shadow-2xl flex items-center p-2 transition-all duration-300 group ${
                    isChatActive ? 'border-white/10' : 'border-white/10 hover:border-white/20 mt-8'
                } ${isListening ? 'border-white ring-1 ring-white' : ''}`}>
                    
                    {selectedFile && (
                        <div className="absolute left-2 top-[-40px] flex items-center gap-2 bg-[#18181b] px-3 py-1.5 rounded-lg border border-white/10 shadow-lg animate-fade-in">
                            {selectedFile.type === 'image' ? (
                              <img src={selectedFile.preview} className="w-5 h-5 rounded object-cover" alt="preview" />
                            ) : (
                              <i className="fa-solid fa-file-lines text-gray-300 text-xs"></i>
                            )}
                            <span className="text-xs text-white max-w-[100px] truncate">{selectedFile.name}</span>
                            <button onClick={() => setSelectedFile(null)} className="text-gray-400 hover:text-white ml-2">
                                <i className="fa-solid fa-xmark text-xs"></i>
                            </button>
                        </div>
                    )}
                    
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-10 h-10 rounded-full transition-all flex items-center justify-center text-gray-400 hover:bg-white/10 hover:text-white flex-shrink-0"
                        title="Attach File"
                    >
                        <i className="fa-solid fa-plus text-sm"></i>
                    </button>

                    <input 
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder={isListening ? "Listening..." : "Ask anything..."} 
                        className="flex-1 bg-transparent text-white placeholder-gray-500 px-2 py-2.5 focus:outline-none text-[15px]"
                        autoFocus
                    />
                    
                    <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileSelect} />
                    
                    <div className="flex items-center gap-1">
                        <button 
                            onClick={toggleVoiceInput}
                            className={`w-10 h-10 rounded-full transition-all flex items-center justify-center ${
                                isListening 
                                ? 'bg-red-500/20 text-red-500 animate-pulse' 
                                : 'text-gray-400 hover:bg-white/10 hover:text-white'
                            }`}
                            title="Voice Input"
                          >
                              <i className={`fa-solid ${isListening ? 'fa-microphone-lines' : 'fa-microphone'} text-sm`}></i>
                          </button>
                          
                        <button 
                            onClick={() => handleSendMessage()}
                            disabled={(!inputText.trim() && !selectedFile) || isStreaming}
                            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                                inputText.trim() || selectedFile 
                                ? 'bg-white text-black hover:scale-105' 
                                : 'bg-white/5 text-gray-600'
                            }`}
                        >
                            {isStreaming ? (
                                <i className="fa-solid fa-square text-xs animate-pulse"></i>
                            ) : (
                                <i className="fa-solid fa-arrow-up text-sm"></i>
                            )}
                        </button>
                    </div>
                </div>

                {/* Quick Prompts (Only in Hero Mode) */}
                <div className={`grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 transition-all duration-500 ${isChatActive ? 'opacity-0 h-0 hidden' : 'opacity-100'}`}>
                      {[
                        { icon: 'fa-regular fa-envelope', label: 'Draft Email', action: "Draft an email to..." },
                        { icon: 'fa-solid fa-video', label: 'Zoom Info', action: "Get the transcript for..." },
                        { icon: 'fa-brands fa-google-drive', label: 'Search Drive', action: "Search Drive for..." },
                        { icon: 'fa-solid fa-calendar-check', label: 'Schedule', action: "Schedule a meeting with..." },
                      ].map((item, idx) => (
                          <button 
                            key={idx}
                            onClick={() => handleSendMessage(item.action)}
                            className="px-4 py-3 rounded-xl bg-[#18181b] border border-white/5 hover:bg-white/5 hover:border-white/10 transition-all text-left group flex items-center gap-3"
                          >
                            <i className={`${item.icon} text-gray-500 group-hover:text-white transition-colors text-sm`}></i>
                            <span className="text-xs font-medium text-gray-400 group-hover:text-gray-200">{item.label}</span>
                          </button>
                      ))}
                </div>

                {/* Footer Text */}
                <div className={`text-center mt-4 transition-opacity duration-300 ${isChatActive ? 'opacity-100' : 'opacity-0'}`}>
                    <p className="text-[10px] text-gray-600">Nebula can make mistakes. Check important info.</p>
                </div>
            </div>
          </div>
      </div>
    </div>
  );
};

export default Home;
