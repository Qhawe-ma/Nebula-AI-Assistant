
import React, { useState, useRef, useEffect } from 'react';
import { UserProfile } from '../types';

interface AgentsProps {
  user: UserProfile;
}

interface NodeType {
  id: string;
  category: 'trigger' | 'action' | 'logic';
  service: 'gmail' | 'calendar' | 'drive' | 'zoom' | 'system';
  label: string;
  icon: string;
  description?: string;
}

interface NodeData extends NodeType {
  uniqueId: string;
  x: number;
  y: number;
  status?: 'idle' | 'active' | 'completed' | 'error';
  config?: {
    prompt?: string;
    condition?: string;
    target?: string;
    [key: string]: any;
  };
}

interface Connection {
  from: string;
  to: string;
  handle: 'default' | 'true' | 'false';
}

interface AgentProcess {
  id: string;
  name: string;
  status: 'running' | 'stopped';
  nodes: NodeData[];
  connections: Connection[];
  lastActive: number;
}

const TOOLBOX_ITEMS: NodeType[] = [
  // Gmail
  { id: 'g-new-email', category: 'trigger', service: 'gmail', label: 'New Email Received', icon: 'fa-envelope', description: 'Triggers when a new email arrives matching criteria.' },
  { id: 'g-draft', category: 'action', service: 'gmail', label: 'Draft Reply', icon: 'fa-pen-nib', description: 'Uses AI to write an email draft.' },
  { id: 'g-send', category: 'action', service: 'gmail', label: 'Send Email', icon: 'fa-paper-plane', description: 'Sends an email immediately.' },
  { id: 'g-archive', category: 'action', service: 'gmail', label: 'Archive Thread', icon: 'fa-box-archive', description: 'Moves the email to archive.' },
  
  // Calendar
  { id: 'c-event-start', category: 'trigger', service: 'calendar', label: 'Event Starting', icon: 'fa-calendar-check', description: 'Triggers X minutes before an event.' },
  { id: 'c-schedule', category: 'action', service: 'calendar', label: 'Schedule Meeting', icon: 'fa-plus', description: 'Creates a new calendar event.' },
  { id: 'c-availability', category: 'logic', service: 'calendar', label: 'Check Availability', icon: 'fa-clock', description: 'Checks if time slots are free.' },
  
  // Drive
  { id: 'd-new-file', category: 'trigger', service: 'drive', label: 'File Uploaded', icon: 'fa-file-import', description: 'Triggers when a file is added to a folder.' },
  { id: 'd-create', category: 'action', service: 'drive', label: 'Create Doc', icon: 'fa-file-circle-plus', description: 'Creates a Google Doc/Sheet.' },
  { id: 'd-share', category: 'action', service: 'drive', label: 'Share File', icon: 'fa-share-nodes', description: 'Updates sharing permissions.' },
  
  // Zoom
  { id: 'z-recording', category: 'trigger', service: 'zoom', label: 'Recording Ready', icon: 'fa-video', description: 'Triggers when a recording finishes processing.' },
  { id: 'z-transcript', category: 'action', service: 'zoom', label: 'Get Transcript', icon: 'fa-file-lines', description: 'Fetches text from a meeting.' },
  { id: 'z-summary', category: 'action', service: 'zoom', label: 'Generate Summary', icon: 'fa-list-check', description: 'AI summarizes the content.' },
  
  // System / AI
  { id: 's-analyze', category: 'logic', service: 'system', label: 'AI Analysis', icon: 'fa-wand-magic-sparkles', description: 'Process text or data with complex prompts.' },
  { id: 's-condition', category: 'logic', service: 'system', label: 'If / Else', icon: 'fa-code-branch', description: 'Branch flow based on conditions.' },
  { id: 's-delay', category: 'logic', service: 'system', label: 'Delay', icon: 'fa-hourglass-half', description: 'Wait for a specific amount of time.' },
];

const Agents: React.FC<AgentsProps> = ({ user }) => {
  // Agent State
  const [currentAgentId, setCurrentAgentId] = useState<string>(() => 'agent-' + Date.now());
  const [agentName, setAgentName] = useState("Untitled Agent");
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [activeAgents, setActiveAgents] = useState<AgentProcess[]>([]);
  
  // Canvas Viewport State
  const [zoom, setZoom] = useState(1);
  const [canvasOffset, setCanvasOffset] = useState({ x: 0, y: 0 });
  
  // Interaction State
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  
  // Connection State
  const [connectingSource, setConnectingSource] = useState<{ uniqueId: string, handle: 'default' | 'true' | 'false' } | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 }); 
  
  // Execution State (Visual Simulation Only)
  const [isSimulating, setIsSimulating] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const mouseOffset = useRef<{ x: number, y: number }>({ x: 0, y: 0 });
  const lastMousePos = useRef<{ x: number, y: number }>({ x: 0, y: 0 });

  // Derived State
  const currentAgentStatus = activeAgents.find(a => a.id === currentAgentId)?.status || 'stopped';

  // --- Math Helpers ---
  const toWorldCoordinates = (screenX: number, screenY: number) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const rect = canvasRef.current.getBoundingClientRect();
      return {
          x: (screenX - rect.left - canvasOffset.x) / zoom,
          y: (screenY - rect.top - canvasOffset.y) / zoom
      };
  };

  // --- Service Colors Helper (MONOCHROME) ---
  const getServiceColor = (service: string) => {
      // All grayscale/white variations for clean look
      switch(service) {
          case 'gmail': return 'text-gray-200 bg-white/10 border-white/20';
          case 'calendar': return 'text-gray-200 bg-white/10 border-white/20';
          case 'drive': return 'text-gray-200 bg-white/10 border-white/20';
          case 'zoom': return 'text-gray-200 bg-white/10 border-white/20';
          case 'system': return 'text-white bg-white/20 border-white/30'; // Slightly brighter for system
          default: return 'text-gray-400 bg-white/5 border-white/10';
      }
  };

  const isServiceConnected = (service: string) => {
      if (service === 'system') return true;
      return user.connectedServices[service as keyof typeof user.connectedServices];
  };

  // --- Agent Management ---

  const handleStartAgent = () => {
      if (nodes.length === 0) return;
      
      const updatedAgent: AgentProcess = {
          id: currentAgentId,
          name: agentName,
          status: 'running',
          nodes: [...nodes],
          connections: [...connections],
          lastActive: Date.now()
      };

      setActiveAgents(prev => {
          const existing = prev.findIndex(a => a.id === currentAgentId);
          if (existing >= 0) {
              const newArr = [...prev];
              newArr[existing] = updatedAgent;
              return newArr;
          }
          return [...prev, updatedAgent];
      });
  };

  const handleStopAgent = () => {
      setActiveAgents(prev => prev.map(a => 
          a.id === currentAgentId ? { ...a, status: 'stopped' } : a
      ));
  };

  const handleCreateNewAgent = () => {
      // Save current state to list if it has nodes
      if (nodes.length > 0) {
          const existingIndex = activeAgents.findIndex(a => a.id === currentAgentId);
          if (existingIndex === -1) {
               // Auto-save as stopped if not already running
               setActiveAgents(prev => [...prev, {
                   id: currentAgentId,
                   name: agentName,
                   status: 'stopped',
                   nodes: [...nodes],
                   connections: [...connections],
                   lastActive: Date.now()
               }]);
          } else {
              // Update existing
               setActiveAgents(prev => prev.map(a => 
                   a.id === currentAgentId ? { ...a, nodes, connections, name: agentName } : a
               ));
          }
      }

      // Reset Canvas
      setCurrentAgentId('agent-' + Date.now());
      setAgentName("Untitled Agent");
      setNodes([]);
      setConnections([]);
      setZoom(1);
      setCanvasOffset({ x: 0, y: 0 });
  };

  const handleLoadAgent = (agent: AgentProcess) => {
      // Save current if needed
      if (nodes.length > 0 && currentAgentId !== agent.id && !activeAgents.find(a => a.id === currentAgentId)) {
           setActiveAgents(prev => [...prev, {
               id: currentAgentId,
               name: agentName,
               status: 'stopped',
               nodes: [...nodes],
               connections: [...connections],
               lastActive: Date.now()
           }]);
      }

      setCurrentAgentId(agent.id);
      setAgentName(agent.name);
      setNodes(agent.nodes);
      setConnections(agent.connections);
      // Center view (simple reset)
      setCanvasOffset({ x: 0, y: 0 });
      setZoom(1);
  };

  // --- Toolbox Drag Start ---
  const handleToolboxDragStart = (e: React.DragEvent, item: NodeType) => {
    if (!isServiceConnected(item.service)) {
        e.preventDefault();
        return;
    }
    e.dataTransfer.setData('application/nebula-node', JSON.stringify(item));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('application/nebula-node');
    if (!data) return;

    try {
        const item = JSON.parse(data) as NodeType;
        const worldPos = toWorldCoordinates(e.clientX, e.clientY);

        const newNode: NodeData = {
          ...item,
          uniqueId: `${item.id}-${Date.now()}`,
          x: worldPos.x - 120, // Center anchor approx
          y: worldPos.y - 40,
          status: 'idle',
          config: {}
        };

        setNodes((prev) => [...prev, newNode]);
    } catch (err) {
        console.error("Failed to parse dropped item", err);
    }
  };

  // --- Canvas Interaction Handlers ---

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (!(e.target as HTMLElement).closest('.node-element') && !(e.target as HTMLElement).closest('.connection-port')) {
        setIsPanning(true);
        lastMousePos.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleNodeMouseDown = (e: React.MouseEvent, uniqueId: string) => {
      e.stopPropagation(); 
      // If connecting, we don't want to drag the node, we want to connect to it. 
      // But wait, connection logic is often on MouseUp (Drop). 
      if (!connectingSource) {
         const node = nodes.find((n) => n.uniqueId === uniqueId);
         if (!node) return;
         const worldPos = toWorldCoordinates(e.clientX, e.clientY);
         mouseOffset.current = {
           x: worldPos.x - node.x,
           y: worldPos.y - node.y,
         };
         setDraggingNodeId(uniqueId);
      }
  };

  const handleNodeMouseUp = (e: React.MouseEvent, uniqueId: string) => {
      e.stopPropagation();
      setDraggingNodeId(null); // Ensure dragging stops when releasing over a node

      if (connectingSource) {
          if (connectingSource.uniqueId === uniqueId) return; // No self connect
          
          // Check duplicates
          const exists = connections.some(c => c.from === connectingSource.uniqueId && c.to === uniqueId && c.handle === connectingSource.handle);
          if (!exists) {
              setConnections(prev => [...prev, { from: connectingSource.uniqueId, to: uniqueId, handle: connectingSource.handle }]);
          }
          setConnectingSource(null);
      }
  };

  const handlePortMouseDown = (e: React.MouseEvent, uniqueId: string, handle: 'default' | 'true' | 'false') => {
      e.stopPropagation();
      // Start connection drag
      setConnectingSource({ uniqueId, handle });
      const worldPos = toWorldCoordinates(e.clientX, e.clientY);
      setMousePos(worldPos);
  };

  const handleConfigureClick = (e: React.MouseEvent, uniqueId: string) => {
      e.stopPropagation();
      setSelectedNodeId(uniqueId === selectedNodeId ? null : uniqueId);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    // 1. Track global mouse for connecting line end
    const worldPos = toWorldCoordinates(e.clientX, e.clientY);

    if (connectingSource) {
        setMousePos(worldPos);
    }

    // 2. Handle Panning
    if (isPanning) {
        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;
        setCanvasOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }));
        lastMousePos.current = { x: e.clientX, y: e.clientY };
        return;
    }
    
    // 3. Handle Node Dragging
    if (draggingNodeId) {
      const newX = worldPos.x - mouseOffset.current.x;
      const newY = worldPos.y - mouseOffset.current.y;
      setNodes((prev) => prev.map((n) => (n.uniqueId === draggingNodeId ? { ...n, x: newX, y: newY } : n)));
    }
  };

  const handleCanvasMouseUp = () => {
    setDraggingNodeId(null);
    setIsPanning(false);
    // If we were connecting and dropped on canvas, cancel
    if (connectingSource) setConnectingSource(null);
  };

  const handleDeleteNode = (e: React.MouseEvent, uniqueId: string) => {
      e.stopPropagation();
      setNodes(prev => prev.filter(n => n.uniqueId !== uniqueId));
      setConnections(prev => prev.filter(c => c.from !== uniqueId && c.to !== uniqueId));
      if (selectedNodeId === uniqueId) setSelectedNodeId(null);
  };

  const handleConfigChange = (key: string, value: any) => {
      if (!selectedNodeId) return;
      setNodes(prev => prev.map(n => 
          n.uniqueId === selectedNodeId 
          ? { ...n, config: { ...n.config, [key]: value } } 
          : n
      ));
  };

  const runSimulation = async () => {
      if (isSimulating || nodes.length === 0) return;
      setIsSimulating(true);
      setNodes(prev => prev.map(n => ({...n, status: 'idle'})));
      const rootNodes = nodes.filter(n => !connections.some(c => c.to === n.uniqueId));
      const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
      let queue = [...rootNodes.map(n => n.uniqueId)];
      const visited = new Set<string>();
      
      while(queue.length > 0) {
          const currentId = queue.shift();
          if (!currentId || visited.has(currentId)) continue;
          visited.add(currentId);
          setNodes(prev => prev.map(n => n.uniqueId === currentId ? {...n, status: 'active'} : n));
          await wait(800); 
          setNodes(prev => prev.map(n => n.uniqueId === currentId ? {...n, status: 'completed'} : n));
          const nextNodes = connections.filter(c => c.from === currentId).map(c => c.to);
          queue = [...queue, ...nextNodes];
          if (nextNodes.length > 0) await wait(300); 
      }
      setIsSimulating(false);
  };

  // --- Zoom Helpers ---
  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 0.4));
  const handleZoomReset = () => { setZoom(1); setCanvasOffset({ x: 0, y: 0 }); };

  // --- Renderers ---

  const renderStaticConnections = () => {
    return connections.map(conn => {
      const fromNode = nodes.find((n) => n.uniqueId === conn.from);
      const toNode = nodes.find((n) => n.uniqueId === conn.to);
      if (!fromNode || !toNode) return null;

      let yOffset = 42;
      // Monochrome lines
      let strokeColor = "#52525b"; // zinc-600

      if (conn.handle === 'true') {
          yOffset = 32;
      } else if (conn.handle === 'false') {
          yOffset = 80;
      }

      const x1 = fromNode.x + 240; 
      const y1 = fromNode.y + yOffset;  
      const x2 = toNode.x;         
      const y2 = toNode.y + 42;

      const c1x = x1 + (x2 - x1) / 2;
      const c2x = x2 - (x2 - x1) / 2;
      // If agent is running, animate connection if connected nodes are completed (simulated)
      const isFlowing = (currentAgentStatus === 'running' || isSimulating) && fromNode.status === 'completed';
      const activeColor = "#ffffff"; // White for active flow

      return (
        <g key={`${conn.from}-${conn.to}-${conn.handle}`}>
             <path d={`M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`} stroke={strokeColor} strokeWidth="4" strokeOpacity="0.2" fill="none" />
             <path d={`M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`} stroke={isFlowing ? activeColor : strokeColor} strokeWidth="2" fill="none" strokeDasharray={isFlowing ? "10,10" : "0"} className={isFlowing ? "animate-dash-flow" : ""} />
        </g>
      );
    });
  };

  const renderActiveConnectionLine = () => {
    if (!connectingSource) return null;
    const fromNode = nodes.find(n => n.uniqueId === connectingSource.uniqueId);
    if (!fromNode) return null;

    let yOffset = 42;
    let activeColor = "#ffffff"; // White dragging line

    if (connectingSource.handle === 'true') {
        yOffset = 32;
    } else if (connectingSource.handle === 'false') {
        yOffset = 80;
    }

    const x1 = fromNode.x + 240;
    const y1 = fromNode.y + yOffset;
    
    const targetX = mousePos.x;
    const targetY = mousePos.y;
    
    const c1x = x1 + (targetX - x1) / 2;
    const c2x = targetX - (targetX - x1) / 2;
    
    return (
        <g style={{ pointerEvents: 'none' }}>
            <path 
                d={`M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${targetY}, ${targetX} ${targetY}`} 
                stroke={activeColor} 
                strokeWidth="3" 
                fill="none" 
                strokeDasharray="5,5"
                className="animate-pulse"
            />
            <circle cx={targetX} cy={targetY} r="4" fill={activeColor} />
        </g>
    );
  };

  const selectedNodeData = nodes.find(n => n.uniqueId === selectedNodeId);

  return (
    <div className="h-[calc(100vh-110px)] flex flex-col max-w-[1800px] mx-auto animate-fade-in pb-4 overflow-hidden relative">
      
      {/* --- Toolbar Header --- */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 px-2 gap-4">
          <div className="flex items-center gap-4">
             {/* Editable Name */}
             <div className="group relative">
                <input 
                    value={agentName}
                    onChange={(e) => setAgentName(e.target.value)}
                    className="bg-transparent text-xl font-semibold text-white outline-none border-b border-transparent focus:border-white/40 transition-all w-48 md:w-64"
                />
                <i className="fa-solid fa-pen text-xs text-gray-600 absolute -right-4 top-2 opacity-0 group-hover:opacity-100 transition-opacity"></i>
             </div>
             
             {/* Status Badge (Monochrome) */}
             {currentAgentStatus === 'running' ? (
                 <span className="bg-white text-black border border-white/20 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2 animate-fade-in">
                     <span className="w-2 h-2 rounded-full bg-black animate-pulse"></span>
                     Running
                 </span>
             ) : (
                 <span className="bg-white/5 text-gray-400 border border-white/10 px-3 py-1 rounded-full text-xs font-medium flex items-center gap-2">
                     <span className="w-2 h-2 rounded-full bg-gray-600"></span>
                     Stopped
                 </span>
             )}
          </div>

          <div className="flex flex-wrap gap-3">
              <button 
                onClick={handleCreateNewAgent}
                className="px-4 py-2 bg-[#18181b] hover:bg-white/10 text-white rounded-lg text-sm font-medium transition-colors border border-white/10"
              >
                  <i className="fa-solid fa-plus mr-2"></i> New Agent
              </button>

              <button 
                onClick={runSimulation}
                disabled={isSimulating || nodes.length === 0}
                className="px-4 py-2 bg-[#18181b] border border-white/10 hover:bg-white/10 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
              >
                  <i className={`fa-solid ${isSimulating ? 'fa-circle-notch fa-spin' : 'fa-vial'} mr-2`}></i>
                  Test
              </button>
              
              {currentAgentStatus === 'running' ? (
                   <button 
                    onClick={handleStopAgent}
                    className="px-6 py-2 rounded-lg text-sm font-bold transition-all shadow-lg flex items-center gap-2 bg-white text-black border border-white hover:bg-gray-200"
                  >
                      <i className="fa-solid fa-stop"></i>
                      Stop Agent
                  </button>
              ) : (
                  <button 
                    onClick={handleStartAgent}
                    className="px-6 py-2 rounded-lg text-sm font-bold transition-all shadow-lg flex items-center gap-2 bg-white text-black hover:bg-gray-200 hover:shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                  >
                      <i className="fa-solid fa-play"></i>
                      Start Agent
                  </button>
              )}
          </div>
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden relative">
        {/* --- Left Sidebar: Toolbox & Agents --- */}
        <div className="w-64 flex-shrink-0 flex flex-col gap-4">
            
            {/* Toolbox */}
            <div className="flex-1 bg-[#18181b] border border-white/10 rounded-2xl shadow-lg overflow-hidden flex flex-col min-h-0">
                <div className="p-4 border-b border-white/10 bg-[#18181b]">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Components</h3>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-6">
                    {['gmail', 'calendar', 'drive', 'zoom', 'system'].map(serviceKey => {
                        const serviceTools = TOOLBOX_ITEMS.filter(t => t.service === serviceKey);
                        if (serviceTools.length === 0) return null;
                        const connected = isServiceConnected(serviceKey);
                        
                        return (
                            <div key={serviceKey}>
                                <div className="flex items-center justify-between mb-2 px-1">
                                    <span className="capitalize text-xs font-semibold text-gray-400">{serviceKey}</span>
                                    {!connected && <i className="fa-solid fa-lock text-[10px] text-gray-600"></i>}
                                </div>
                                <div className={`space-y-2 ${!connected ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
                                    {serviceTools.map(tool => {
                                        const styles = getServiceColor(tool.service);
                                        return (
                                            <div
                                                key={tool.id}
                                                draggable={connected}
                                                onDragStart={(e) => handleToolboxDragStart(e, tool)}
                                                className="group flex items-center gap-3 p-3 rounded-xl border cursor-grab active:cursor-grabbing transition-all hover:translate-x-1 bg-[#09090b]/50 hover:bg-[#27272a] border-white/5 hover:border-white/20"
                                            >
                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${styles.split(' ')[0]} ${styles.split(' ')[1]}`}>
                                                    <i className={`fa-solid ${tool.icon}`}></i>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="text-xs font-medium text-gray-200 truncate">{tool.label}</div>
                                                    <div className="text-[9px] text-gray-500 capitalize">{tool.category}</div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Active Agents List */}
            {activeAgents.length > 0 && (
                <div className="bg-[#18181b] border border-white/10 rounded-2xl shadow-lg overflow-hidden max-h-48 flex flex-col">
                    <div className="p-3 border-b border-white/10 bg-[#18181b] flex justify-between items-center">
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Active Agents</h3>
                        <span className="text-[10px] bg-white/10 px-1.5 rounded text-gray-400">{activeAgents.length}</span>
                    </div>
                    <div className="overflow-y-auto custom-scrollbar p-2 space-y-1">
                        {activeAgents.map(agent => (
                            <button 
                                key={agent.id}
                                onClick={() => handleLoadAgent(agent)}
                                className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-colors ${
                                    currentAgentId === agent.id ? 'bg-white text-black border border-white' : 'hover:bg-white/5 border border-transparent text-gray-400'
                                }`}
                            >
                                <span className="text-xs truncate max-w-[100px] font-medium">{agent.name}</span>
                                {agent.status === 'running' ? (
                                    <div className="w-1.5 h-1.5 rounded-full bg-black shadow-[0_0_5px_rgba(0,0,0,0.5)] animate-pulse"></div>
                                ) : (
                                    <div className="w-1.5 h-1.5 rounded-full bg-gray-600"></div>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>

        {/* --- Center: Canvas --- */}
        <div className="flex-1 relative flex flex-col min-w-0 group/canvas">
            {/* Controls Layer */}
            <div className="absolute top-4 left-4 z-20 flex gap-2 pointer-events-none opacity-50 group-hover/canvas:opacity-100 transition-opacity">
                <div className="bg-[#18181b]/90 backdrop-blur text-gray-400 text-xs px-3 py-1.5 rounded-lg border border-white/10 shadow-sm">
                    <i className="fa-solid fa-hand text-gray-500 mr-1"></i> Pan: Drag BG
                </div>
                <div className="bg-[#18181b]/90 backdrop-blur text-gray-400 text-xs px-3 py-1.5 rounded-lg border border-white/10 shadow-sm">
                     <i className="fa-solid fa-bezier-curve text-gray-500 mr-1"></i> Connect: Drag Port to Node
                </div>
            </div>

            <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2">
                 <button onClick={handleZoomIn} className="w-8 h-8 bg-[#18181b] border border-white/10 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#27272a] transition-colors shadow-lg">
                     <i className="fa-solid fa-plus"></i>
                 </button>
                 <button onClick={handleZoomOut} className="w-8 h-8 bg-[#18181b] border border-white/10 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#27272a] transition-colors shadow-lg">
                     <i className="fa-solid fa-minus"></i>
                 </button>
                 <button onClick={handleZoomReset} className="w-8 h-8 bg-[#18181b] border border-white/10 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#27272a] transition-colors shadow-lg text-xs font-mono">
                     {Math.round(zoom * 100)}%
                 </button>
            </div>

            {connectingSource && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-bounce">
                    <div className="bg-white text-black text-xs px-4 py-2 rounded-full shadow-lg border border-white/10 font-bold">
                        Drop on target node...
                    </div>
                </div>
            )}

            <div 
                ref={canvasRef}
                onMouseDown={handleCanvasMouseDown}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={handleCanvasMouseUp}
                className={`flex-1 bg-[#09090b] rounded-2xl border border-white/10 relative overflow-hidden shadow-inner select-none ${isPanning ? 'cursor-grabbing' : 'cursor-default'}`}
            >
                {/* Scalable Container */}
                <div 
                    style={{ 
                        transform: `translate(${canvasOffset.x}px, ${canvasOffset.y}px) scale(${zoom})`, 
                        transformOrigin: '0 0',
                        width: '100%', 
                        height: '100%',
                        pointerEvents: 'none' // Let events pass through to children or canvas bg
                    }}
                >
                    {/* Grid Background (Monochrome) */}
                    <div className="absolute inset-[-5000px] opacity-10 pointer-events-none" 
                        style={{ 
                            backgroundImage: 'radial-gradient(#52525b 1.5px, transparent 1.5px)', 
                            backgroundSize: '24px 24px' 
                        }} 
                    />

                    {/* Layer 1: Connections */}
                    <svg className="absolute top-[-5000px] left-[-5000px] w-[10000px] h-[10000px] overflow-visible z-0" style={{ pointerEvents: 'none' }}>
                        <g transform="translate(5000, 5000)">
                            {renderStaticConnections()}
                            {renderActiveConnectionLine()}
                        </g>
                    </svg>
                    
                    {/* Layer 2: Nodes */}
                    <div className="w-full h-full pointer-events-auto relative z-10">
                        {nodes.map((node) => {
                            const styles = getServiceColor(node.service);
                            const isSelected = selectedNodeId === node.uniqueId;
                            const isActive = node.status === 'active';
                            const isConfigured = Object.keys(node.config || {}).length > 0;
                            const isConditional = node.id === 's-condition';
                            const isTargetable = connectingSource && node.uniqueId !== connectingSource.uniqueId;

                            // Monochrome selection/active styles
                            return (
                                <div
                                    key={node.uniqueId}
                                    onMouseDown={(e) => handleNodeMouseDown(e, node.uniqueId)}
                                    onMouseUp={(e) => handleNodeMouseUp(e, node.uniqueId)}
                                    className={`absolute w-[240px] bg-[#18181b] border rounded-xl shadow-2xl flex flex-col transition-all duration-200 group/node node-element
                                        ${isActive ? 'ring-2 ring-white border-white shadow-[0_0_30px_rgba(255,255,255,0.2)]' : ''}
                                        ${isSelected ? 'ring-1 ring-white border-white shadow-[0_0_20px_rgba(255,255,255,0.1)]' : 'border-white/10 hover:border-white/30'}
                                        ${isTargetable ? 'ring-2 ring-white/50 cursor-pointer shadow-[0_0_15px_rgba(255,255,255,0.1)] hover:scale-[1.02]' : ''}
                                        ${!isTargetable && connectingSource ? 'opacity-50' : 'opacity-100'}
                                    `}
                                    style={{ left: node.x, top: node.y, pointerEvents: 'all' }}
                                >
                                    {/* Header (Draggable) */}
                                    <div 
                                        className={`px-4 py-3 border-b border-white/10 flex items-center justify-between rounded-t-xl cursor-grab active:cursor-grabbing ${isActive ? 'bg-white/10' : 'bg-white/5'}`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <div className={`w-6 h-6 rounded flex items-center justify-center text-xs ${styles.split(' ')[0]} bg-white/5`}>
                                                <i className={`fa-solid ${node.icon}`}></i>
                                            </div>
                                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{node.service}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {isConfigured && <i className="fa-solid fa-circle-check text-white text-xs" title="Configured"></i>}
                                            <button 
                                                onClick={(e) => handleConfigureClick(e, node.uniqueId)}
                                                className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${isSelected ? 'bg-white text-black' : 'bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white'}`}
                                                title="Configure Node"
                                                onMouseDown={(e) => e.stopPropagation()} // Prevent drag
                                            >
                                                <i className="fa-solid fa-pen text-[10px]"></i>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Body */}
                                    <div className={`p-4 ${isConditional ? 'pb-8' : ''}`}>
                                        <div className="text-sm font-medium text-gray-100 pointer-events-none">{node.label}</div>
                                        <div className="text-[10px] text-gray-500 mt-1 capitalize pointer-events-none">{node.category}</div>
                                        {node.status === 'active' && <div className="mt-2 text-[10px] text-white animate-pulse pointer-events-none">Processing...</div>}
                                    </div>

                                    {/* Input Port (Visual Target) */}
                                    <div 
                                        className={`absolute left-[-6px] top-[50%] -translate-y-1/2 w-3 h-3 rounded-full border shadow-sm transition-all pointer-events-none
                                            ${isTargetable ? 'bg-white border-black animate-pulse scale-125' : 'bg-[#18181b] border-gray-500'}
                                        `}
                                    ></div>
                                    
                                    {/* Output Ports (Monochrome logic) */}
                                    {isConditional ? (
                                        <>
                                            <div
                                                onMouseDown={(e) => handlePortMouseDown(e, node.uniqueId, 'true')}
                                                className={`absolute right-[-6px] top-[32px] w-3 h-3 rounded-full border transition-all cursor-pointer connection-port z-20 flex items-center
                                                    ${connectingSource?.uniqueId === node.uniqueId && connectingSource.handle === 'true' ? 'bg-white border-white ring-4 ring-white/20 scale-125' : 'bg-[#27272a] border-gray-400 hover:bg-white hover:border-white hover:scale-125'}
                                                `}
                                                style={{ pointerEvents: 'all' }}
                                            >
                                                <span className="absolute left-4 text-[9px] text-gray-400 font-semibold pointer-events-none">YES</span>
                                            </div>
                                            <div
                                                onMouseDown={(e) => handlePortMouseDown(e, node.uniqueId, 'false')}
                                                className={`absolute right-[-6px] top-[80px] w-3 h-3 rounded-full border transition-all cursor-pointer connection-port z-20 flex items-center
                                                    ${connectingSource?.uniqueId === node.uniqueId && connectingSource.handle === 'false' ? 'bg-gray-500 border-gray-500 ring-4 ring-gray-500/20 scale-125' : 'bg-[#27272a] border-gray-600 hover:bg-gray-500 hover:border-gray-500 hover:scale-125'}
                                                `}
                                                style={{ pointerEvents: 'all' }}
                                            >
                                                 <span className="absolute left-4 text-[9px] text-gray-500 font-semibold pointer-events-none">NO</span>
                                            </div>
                                        </>
                                    ) : (
                                        <div
                                            onMouseDown={(e) => handlePortMouseDown(e, node.uniqueId, 'default')}
                                            className={`absolute right-[-6px] top-[50%] -translate-y-1/2 w-3 h-3 rounded-full border transition-all cursor-pointer connection-port z-20
                                                ${connectingSource?.uniqueId === node.uniqueId ? 'bg-white border-white ring-4 ring-white/20 scale-125' : 'bg-[#27272a] border-gray-500 hover:bg-white hover:border-white hover:scale-125'}
                                            `}
                                            style={{ pointerEvents: 'all' }}
                                        ></div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
        </div>

        {/* --- Right Sidebar: Configuration --- */}
        {selectedNodeData && (
            <div className="w-80 flex-shrink-0 bg-[#18181b] border border-white/10 rounded-2xl shadow-xl flex flex-col animate-fade-in-right">
                <div className="p-5 border-b border-white/10 flex justify-between items-center">
                    <h3 className="font-semibold text-white">Configure Node</h3>
                    <button onClick={() => setSelectedNodeId(null)} className="text-gray-500 hover:text-white transition-colors">
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>
                
                <div className="p-6 flex-1 overflow-y-auto">
                    <div className="flex items-center gap-3 mb-6">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${getServiceColor(selectedNodeData.service).split(' ')[0]} bg-white/5 border border-white/10`}>
                             <i className={`fa-solid ${selectedNodeData.icon}`}></i>
                        </div>
                        <div>
                            <div className="font-medium text-white">{selectedNodeData.label}</div>
                            <div className="text-xs text-gray-500">{selectedNodeData.description}</div>
                        </div>
                    </div>

                    <div className="space-y-5">
                        {selectedNodeData.category === 'trigger' && (
                             <div className="space-y-2">
                                 <label className="text-xs font-medium text-gray-400 uppercase">Condition</label>
                                 <input 
                                    type="text" 
                                    placeholder="e.g., Subject contains 'Urgent'"
                                    className="w-full bg-[#09090b] border border-white/10 rounded-lg p-3 text-sm text-white focus:border-white/50 outline-none transition-colors"
                                    value={selectedNodeData.config?.condition || ''}
                                    onChange={(e) => handleConfigChange('condition', e.target.value)}
                                 />
                                 <p className="text-[10px] text-gray-500">Define when this workflow should start.</p>
                             </div>
                        )}

                        {(selectedNodeData.category === 'action' || selectedNodeData.category === 'logic') && (
                             <div className="space-y-2">
                                 <label className="text-xs font-medium text-gray-400 uppercase">
                                    {selectedNodeData.id === 's-condition' ? 'Logic Condition' : 'Instructions'}
                                 </label>
                                 <textarea 
                                    placeholder={selectedNodeData.id === 's-condition' ? "e.g., If email sentiment is positive..." : "Describe actions..."}
                                    className="w-full h-32 bg-[#09090b] border border-white/10 rounded-lg p-3 text-sm text-white focus:border-white/50 outline-none transition-colors resize-none"
                                    value={selectedNodeData.config?.prompt || ''}
                                    onChange={(e) => handleConfigChange('prompt', e.target.value)}
                                 ></textarea>
                                 <p className="text-[10px] text-gray-500">Use natural language to guide the AI.</p>
                             </div>
                        )}

                        {selectedNodeData.service === 'gmail' && selectedNodeData.category === 'action' && (
                             <div className="space-y-2">
                                 <label className="text-xs font-medium text-gray-400 uppercase">Recipient (Optional)</label>
                                 <input 
                                    type="text" 
                                    placeholder="e.g., team@nebula.ai"
                                    className="w-full bg-[#09090b] border border-white/10 rounded-lg p-3 text-sm text-white focus:border-white/50 outline-none transition-colors"
                                    value={selectedNodeData.config?.target || ''}
                                    onChange={(e) => handleConfigChange('target', e.target.value)}
                                 />
                             </div>
                        )}
                    </div>
                </div>

                <div className="p-5 border-t border-white/10 flex justify-between items-center bg-[#09090b]/30">
                    <button 
                        onClick={(e) => handleDeleteNode(e, selectedNodeData.uniqueId)}
                        className="text-gray-400 text-sm hover:text-white flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                    >
                        <i className="fa-solid fa-trash"></i> Delete
                    </button>
                    <div className="text-xs text-gray-500">
                        {Object.keys(selectedNodeData.config || {}).length > 0 ? 'Saved' : 'No changes'}
                    </div>
                </div>
            </div>
        )}
      </div>

      <style>{`
        @keyframes dash-flow {
          to { stroke-dashoffset: -20; }
        }
        .animate-dash-flow {
          animation: dash-flow 0.5s linear infinite;
        }
        .animate-fade-in-right {
            animation: fadeInRight 0.3s ease-out forwards;
        }
        @keyframes fadeInRight {
            from { opacity: 0; transform: translateX(20px); }
            to { opacity: 1; transform: translateX(0); }
        }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 4px; }
      `}</style>
    </div>
  );
};

export default Agents;
