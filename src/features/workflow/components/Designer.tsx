import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  useReactFlow,
  Node,
  Edge,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Connection,
  NodeChange,
  EdgeChange,
  Handle,
  Position,
  NodeProps,
} from '@xyflow/react';
import { simulateWorkflow, getAutomations, Automation } from '../../../api/workflow';

export interface CustomNodeData extends Record<string, unknown> {
  rawLabel?: string;
  originalType?: string;
  isActive?: boolean;
  isInvalid?: boolean;
  assignee?: string;
  dueDate?: string;
  approverRole?: string;
  threshold?: string;
  actionId?: string;
  actionParams?: Record<string, string>;
  message?: string;
}

export type CustomNode = Node<CustomNodeData>;

const SIDEBAR_ITEMS = [
  { type: 'start', label: 'Start', icon: '▶' },
  { type: 'task', label: 'Task', icon: '✓' },
  { type: 'approval', label: 'Approval', icon: '?' },
  { type: 'automated', label: 'Automated', icon: '⚙' },
  { type: 'end', label: 'End', icon: '■' },
];

const NODE_STYLES: Record<string, { border: string, bg: string, iconBg: string, iconText: string, text: string }> = {
  start: { border: 'border-green-400', bg: 'bg-green-500/10', iconBg: 'bg-green-500/20', iconText: 'text-green-300', text: 'text-green-300' },
  task: { border: 'border-blue-400', bg: 'bg-blue-500/10', iconBg: 'bg-blue-500/20', iconText: 'text-blue-300', text: 'text-blue-300' },
  approval: { border: 'border-yellow-400', bg: 'bg-yellow-500/10', iconBg: 'bg-yellow-500/20', iconText: 'text-yellow-300', text: 'text-yellow-300' },
  automated: { border: 'border-purple-400', bg: 'bg-purple-500/10', iconBg: 'bg-purple-500/20', iconText: 'text-purple-300', text: 'text-purple-300' },
  end: { border: 'border-red-400', bg: 'bg-red-500/10', iconBg: 'bg-red-500/20', iconText: 'text-red-300', text: 'text-red-300' },
};

// 1. MEMOIZE NODE COMPONENTS + REMOVE HEAVY CSS + USE WILL-CHANGE
const GenericCustomNode = React.memo(({ data, selected }: NodeProps<CustomNode>) => {
  const typeStr = data.originalType?.toLowerCase() || 'default';
  const styleDef = NODE_STYLES[typeStr] || { border: 'border-slate-600', bg: 'bg-slate-900', iconBg: 'bg-slate-800', iconText: 'text-white', text: 'text-white' };
  
  const isActive = data.isActive;
  const isInvalid = data.isInvalid; // Hooked up natively
  const currentBorder = isInvalid ? 'border-red-500 ring-4 ring-red-500/50 bg-red-900/20' : `${styleDef.border} ${styleDef.bg}`;

  return (
    <div 
      className={`rounded-xl shadow-md border ${currentBorder} px-6 py-4 text-sm font-medium ${styleDef.text} text-center hover:scale-105 hover:shadow-xl transition ${isActive && !isInvalid ? 'ring-2 ring-indigo-400 shadow-lg scale-105' : ''} ${selected && !isInvalid ? 'ring-2 ring-indigo-500 ring-offset-slate-900 ring-offset-2' : ''}`}
      style={{ willChange: "transform" }}
    >
      <Handle type="target" position={Position.Top} className="w-2 h-2 !bg-slate-500 !border-slate-800" />
      <div className="flex items-center gap-3 justify-center pointer-events-none">
        <div className={`flex items-center justify-center w-6 h-6 rounded-full ${styleDef.iconBg} ${styleDef.iconText} font-bold text-xs shadow-sm`}>
          {SIDEBAR_ITEMS.find(i => i.type === typeStr)?.icon}
        </div>
        {data.rawLabel}
      </div>
      <Handle type="source" position={Position.Bottom} className="w-2 h-2 !bg-slate-500 !border-slate-800" />
    </div>
  );
});

type ExportModalProps = {
  isOpen: boolean;
  onClose: () => void;
  workflow: {
    nodes: CustomNode[];
    edges: Edge[];
  };
};

function ExportModal({ isOpen, onClose, workflow }: ExportModalProps) {
  if (!isOpen) return null;

  const jsonString = JSON.stringify(workflow, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonString);
    alert('Copied to clipboard!');
  };

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workflow.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity">
      <div className="bg-slate-900 rounded-2xl shadow-2xl w-[600px] flex flex-col overflow-hidden border border-slate-700 transform transition-all duration-300 scale-100">
        <div className="px-6 py-5 border-b border-slate-700 flex justify-between items-center">
          <h2 className="text-lg font-bold text-white">Export Workflow JSON</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors text-2xl leading-none">&times;</button>
        </div>
        <div className="p-6 flex-1 overflow-auto max-h-[60vh]">
          <pre className="text-xs bg-slate-800 p-5 rounded-xl border border-slate-700 text-slate-300 overflow-auto font-mono shadow-inner">
            {jsonString}
          </pre>
        </div>
        <div className="px-6 py-4 border-t border-slate-700 flex justify-end gap-3 bg-slate-900/50">
          <button onClick={handleCopy} className="px-6 py-2.5 text-sm font-medium text-white bg-slate-800 border border-slate-600 rounded-xl hover:bg-slate-700 hover:scale-[1.02] transition-all duration-200 shadow-sm">
            Copy to Clipboard
          </button>
          <button onClick={handleDownload} className="px-6 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 hover:shadow-lg hover:scale-[1.02] transition-all duration-200 shadow">
            Download JSON
          </button>
        </div>
      </div>
    </div>
  );
}

function DesignerContent() {
  const [nodes, setNodes] = useState<CustomNode[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [selectedNode, setSelectedNode] = useState<CustomNode | null>(null);
  const [isExportModalOpen, setExportModalOpen] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
  const [simulationSteps, setSimulationSteps] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  
  // Dynamic API state mappings
  const [automations, setAutomations] = useState<Automation[]>([]);

  // Resize HUD state
  const [panelHeight, setPanelHeight] = useState(240);
  const [isPanelExpanded, setIsPanelExpanded] = useState(true);
  const [isResizing, setIsResizing] = useState(false);
  const resizeRef = useRef<{ startY: number, startHeight: number }>({ startY: 0, startHeight: 0 });

  const { screenToFlowPosition } = useReactFlow();

  useEffect(() => {
    getAutomations().then(data => setAutomations(data));
  }, []);

  const nodeTypes = useMemo(() => ({
    start: GenericCustomNode,
    task: GenericCustomNode,
    approval: GenericCustomNode,
    automated: GenericCustomNode,
    end: GenericCustomNode,
    default: GenericCustomNode,
  }), []);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setNodes((nds) => applyNodeChanges(changes, nds));
      setValidationError(null); // Clear errors on modification
    },
    []
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      setEdges((eds) => applyEdgeChanges(changes, eds));
      setValidationError(null); // Clear errors on modification
    },
    []
  );

  const onConnect = (params: Connection) => {
    setEdges((eds) => addEdge(params, eds));
    setValidationError(null);
  };

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow');
      if (!type) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode: CustomNode = {
        id: `node_${Date.now()}`,
        type: type.toLowerCase(),
        position,
        data: { 
          rawLabel: type, 
          originalType: type,
          isActive: false,
          isInvalid: false
        },
      };

      setNodes((nds) => nds.concat(newNode));
      setValidationError(null);
    },
    [screenToFlowPosition, setNodes]
  );

  const onNodeClick = useCallback((_event: React.MouseEvent, node: CustomNode) => {
    setSelectedNode(node);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  // Structural Mouse Bounds calculations for dragging Resizable Dashboard
  const startResizing = useCallback((e: React.MouseEvent) => {
    setIsResizing(true);
    setIsPanelExpanded(true); // Open upon click drag natively
    resizeRef.current = { startY: e.clientY, startHeight: panelHeight };
    e.preventDefault();
  }, [panelHeight]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      const deltaY = resizeRef.current.startY - e.clientY; 
      let newHeight = resizeRef.current.startHeight + deltaY;
      
      const minHeight = 120;
      const maxHeight = window.innerHeight * 0.5;

      if (newHeight < minHeight) newHeight = minHeight;
      if (newHeight > maxHeight) newHeight = maxHeight;

      setPanelHeight(newHeight);
    };

    const handleMouseUp = () => {
      if (isResizing) setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const validateWorkflow = (): string | null => {
    // Reset validity context securely
    let currentNodes: CustomNode[] = nodes.map(n => ({ ...n, data: { ...n.data, isInvalid: false } }));

    const startNodes = currentNodes.filter(n => n.data.originalType === 'start');
    if (startNodes.length === 0) {
      setNodes(currentNodes);
      return "Workflow must have exactly one Start node.";
    }
    if (startNodes.length > 1) {
      currentNodes = currentNodes.map(n => n.data.originalType === 'start' ? { ...n, data: { ...n.data, isInvalid: true } } : n);
      setNodes(currentNodes);
      return "Workflow multiple Start nodes detected. Please keep only one.";
    }

    const endNodes = currentNodes.filter(n => n.data.originalType === 'end');
    if (endNodes.length === 0) {
      setNodes(currentNodes);
      return "Workflow must have at least one End node logic block.";
    }

    // Depth First Search Traversal logic to flush out graph cycles and fragmentation
    const visited = new Set<string>();
    const recStack = new Set<string>();
    let hasCycle = false;
    let cycleNodes: string[] = [];

    const dfs = (nodeId: string) => {
      visited.add(nodeId);
      recStack.add(nodeId);

      const outEdges = edges.filter(e => e.source === nodeId);
      for (const edge of outEdges) {
        if (!visited.has(edge.target)) {
          dfs(edge.target);
        } else if (recStack.has(edge.target)) {
          hasCycle = true;
          cycleNodes.push(nodeId);
          cycleNodes.push(edge.target);
        }
      }
      recStack.delete(nodeId);
    };

    dfs(startNodes[0].id);

    if (hasCycle) {
      currentNodes = currentNodes.map(n => cycleNodes.includes(n.id) ? { ...n, data: { ...n.data, isInvalid: true } } : n);
      setNodes(currentNodes);
      return "Workflow contains an infinite loop cycle. Connect forwards only.";
    }

    const unvisited = currentNodes.filter(n => !visited.has(n.id));
    if (unvisited.length > 0) {
      currentNodes = currentNodes.map(n => !visited.has(n.id) ? { ...n, data: { ...n.data, isInvalid: true } } : n);
      setNodes(currentNodes);
      return "All nodes must connect downstream to the operational flow path.";
    }

    setNodes(currentNodes);
    return null; // Passes all validation algorithms securely!
  };

  const runSimulation = async () => {
    if (nodes.length === 0) return;
    
    const errorCondition = validateWorkflow();
    if (errorCondition) {
      setValidationError(errorCondition);
      return;
    }

    setValidationError(null);
    setIsSimulating(true);
    setSimulationSteps([]);
    setIsPanelExpanded(true); // Open logic console implicitly

    try {
      // Dispatch payload to backend mock API
      const result = await simulateWorkflow({ nodes, edges });
      const workflowSteps = result.steps;

      // Iteratively traverse the results array to preserve visual HUD parsing
      for (let i = 0; i < workflowSteps.length; i++) {
        const payloadStep = workflowSteps[i];
        
        // Find corresponding visual node using index mapping
        const node = nodes[i];
        if (node) {
          setCurrentNodeId(node.id);
          setSimulationSteps(prev => [...prev, `Step ${payloadStep.step}: ${payloadStep.label}`]);
          setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, isActive: n.id === node.id } })));
        }

        // Suspend event loop deliberately to sync HUD parsing pulse
        await new Promise(r => setTimeout(r, 800));
      }
    } catch (error) {
      // Ignored gracefully to prevent console spam
    } finally {
      // Scrub layout contexts securely
      setCurrentNodeId(null);
      setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, isActive: false } })));
      setIsSimulating(false);
    }
  };

  const animatedEdges = edges.map(e => ({
    ...e,
    animated: true,
    style: {
      stroke: currentNodeId === e.source ? "#6366f1" : "#475569",
      strokeWidth: currentNodeId === e.source ? 3 : 1.5,
      transition: "stroke 0.3s ease, stroke-width 0.3s ease",
    }
  }));

  const updateNodeData = (updatedFields: Partial<CustomNodeData>) => {
    if (!selectedNode) return;
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === selectedNode.id) {
          return {
            ...node,
            data: { ...node.data, ...updatedFields, isInvalid: false }
          };
        }
        return node;
      })
    );
    setSelectedNode((prev) =>
      prev
        ? {
            ...prev,
            data: { ...prev.data, ...updatedFields, isInvalid: false }
          }
        : null
    );
  };

  // Reusable styling class variables
  const inputClass = "px-5 py-4 border border-slate-600 rounded-lg text-sm font-medium text-white bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-md w-full placeholder-slate-500";

  return (
    <div className={`w-screen h-screen flex flex-col font-sans text-white bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 overflow-hidden ${isResizing ? 'cursor-row-resize' : ''}`}>
      <header className="h-[72px] flex items-center justify-between px-8 bg-slate-900/80 backdrop-blur-md border-b border-slate-700 sticky top-0 z-20 shrink-0 shadow-lg" style={{ willChange: "transform" }}>
        <h1 className="text-xl font-bold text-white tracking-tight">
          HR Workflow Designer
        </h1>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setExportModalOpen(true)}
            className="px-6 py-2.5 text-sm font-medium text-white bg-slate-800 border border-slate-600 rounded-xl hover:bg-slate-700 hover:scale-[1.02] transition-all duration-200 shadow-sm"
          >
            Export JSON
          </button>
          <button 
            onClick={runSimulation}
            disabled={isSimulating}
            className="px-6 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {isSimulating ? 'Simulating...' : 'Simulate Workflow'}
          </button>
        </div>
      </header>

      {validationError && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 bg-red-900/90 backdrop-blur-md text-red-200 border border-red-500/50 px-6 py-3 rounded-xl shadow-2xl z-[100] animate-fade-in flex items-center gap-3">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
           </svg>
           <span className="font-semibold text-sm tracking-wide">{validationError}</span>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden p-6 gap-6 relative">
        <aside className="w-[280px] bg-slate-900/80 backdrop-blur-md rounded-2xl shadow-xl border border-slate-700 p-6 flex flex-col gap-6 overflow-y-auto shrink-0 z-10" style={{ willChange: "transform" }}>
          <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-700 pb-3">
            Nodes Palette
          </h2>
          <div className="flex flex-col gap-4">
            {SIDEBAR_ITEMS.map((item) => (
              <div
                key={item.type}
                className="px-5 py-4 border border-slate-600 rounded-lg text-sm font-medium text-white bg-slate-800 cursor-grab hover:bg-slate-700 hover:scale-[1.02] hover:shadow-lg shadow-md transition-all duration-200 flex items-center gap-4"
                onDragStart={(event) => {
                  event.dataTransfer.setData('application/reactflow', item.type);
                  event.dataTransfer.effectAllowed = 'move';
                }}
                draggable
              >
                <div className={`flex items-center justify-center w-8 h-8 rounded-full shadow-sm font-bold border border-slate-600/50 ${NODE_STYLES[item.type]?.iconBg} ${NODE_STYLES[item.type]?.iconText}`}>
                  {item.icon}
                </div>
                {item.label}
              </div>
            ))}
          </div>
        </aside>

        <div className="flex-1 flex flex-col gap-6 overflow-hidden relative">
          <main className="flex-1 bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 overflow-hidden relative min-h-[300px]">
            <div className="w-full h-full rounded-2xl overflow-hidden relative">
              <ReactFlow
                nodes={nodes}
                edges={animatedEdges}
                nodeTypes={nodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onNodeClick={onNodeClick}
                onPaneClick={onPaneClick}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                proOptions={{ hideAttribution: true }}
                nodesDraggable={true}
                nodesConnectable={true}
                elementsSelectable={true}
                panOnDrag={[1,2]}
                onlyRenderVisibleElements={true}
              >
                <Background color="#334155" gap={25} size={1} />
                <Controls className="shadow-xl border-none rounded-xl overflow-hidden bg-slate-800 fill-white text-white" />
              </ReactFlow>
            </div>
          </main>

          {simulationSteps.length > 0 && (
            <section 
              style={{ height: isPanelExpanded ? `${panelHeight}px` : '54px' }}
              className={`bg-slate-900/80 backdrop-blur-xl rounded-2xl shadow-2xl border-x border-b border-slate-700 border-t-2 border-t-indigo-500 flex flex-col shrink-0 relative z-10 ${!isResizing ? 'transition-all duration-300' : 'transition-none select-none'}`}
            >
              {/* Draggable Handle */}
              {isPanelExpanded && (
                <div 
                  className="absolute -top-2 left-0 w-full h-4 cursor-row-resize z-20 flex items-center justify-center group"
                  onMouseDown={startResizing}
                >
                  <div className="w-12 h-1 rounded-full bg-slate-600 group-hover:bg-indigo-400 group-hover:shadow-[0_0_8px_rgba(99,102,241,0.8)] transition-all"></div>
                </div>
              )}

              <div className={`flex items-center justify-between px-5 py-3.5 shrink-0 ${isPanelExpanded ? 'border-b border-slate-700/50' : ''}`}>
                <h2 className="text-sm font-bold text-white flex items-center gap-3 tracking-wide select-none">
                  {isSimulating ? (
                     <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse shadow-[0_0_12px_rgba(99,102,241,0.9)]"></span>
                  ) : (
                     <span className="w-2.5 h-2.5 rounded-full bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.9)]"></span>
                  )}
                  Simulation Output
                </h2>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setIsPanelExpanded(!isPanelExpanded)}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-600 transition-all hover:text-white pointer-events-auto flex items-center justify-center"
                    title={isPanelExpanded ? "Collapse Panel" : "Expand Panel"}
                  >
                    {isPanelExpanded ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                  <button 
                    onClick={() => { setSimulationSteps([]); setCurrentNodeId(null); setIsPanelExpanded(true); }}
                    className="text-xs font-semibold px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-600 transition-all hover:text-white pointer-events-auto select-none"
                  >
                    Clear Log
                  </button>
                </div>
              </div>
              
              {isPanelExpanded && (
                <ul className="flex-1 flex flex-col gap-3 overflow-y-auto px-5 py-4 font-medium h-full">
                  {simulationSteps.map((s, i) => {
                    const isCurrent = i === simulationSteps.length - 1 && isSimulating;
                    const isDone = !isSimulating || i < simulationSteps.length - 1;
                    
                    let containerClass = "bg-slate-800 text-slate-400 border-slate-700 text-opacity-80";
                    if (isCurrent) {
                      containerClass = "bg-indigo-600/20 text-indigo-300 border-indigo-500/50 scale-[1.01] shadow-md ring-1 ring-indigo-500/50";
                    } else if (isDone) {
                      containerClass = "bg-slate-800 border-slate-600 text-slate-200 border-l-4 border-l-green-500/80";
                    }
                    
                    return (
                      <li key={i} className={`p-4 rounded-xl transition-all border ${containerClass} flex items-center justify-between`}>
                        <span className="font-semibold">{s}</span>
                        {isDone && <span className="text-[10px] text-green-400 uppercase tracking-wider font-bold">COMPLETED</span>}
                        {isCurrent && <span className="text-[10px] text-indigo-400 uppercase tracking-wider font-bold animate-pulse">PROCESSING...</span>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>

        {selectedNode && (
          <aside className="w-[320px] bg-slate-900/80 backdrop-blur-md rounded-2xl shadow-xl border border-slate-700 p-8 flex flex-col gap-8 overflow-y-auto shrink-0 transition-all max-h-full z-10" style={{ willChange: "transform" }}>
            <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-700 pb-3">
              Properties Panel
            </h2>
            
            <div className="flex flex-col gap-3">
              <label className="text-[11px] font-bold text-slate-400 tracking-widest">NODE TYPE</label>
              <div className="px-5 py-4 border border-slate-700 rounded-xl text-sm text-slate-300 bg-slate-800 font-semibold capitalize shadow-inner flex items-center gap-3">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-xs shadow-sm border border-slate-600/50 ${NODE_STYLES[selectedNode.data?.originalType as string]?.iconBg} ${NODE_STYLES[selectedNode.data?.originalType as string]?.iconText}`}>
                  {SIDEBAR_ITEMS.find(i => i.type === selectedNode.data?.originalType)?.icon}
                </div>
                {selectedNode.data?.originalType as string || selectedNode.type || 'default'}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <label className="text-[11px] font-bold text-slate-400 tracking-widest">TITLE</label>
              <input
                type="text"
                value={selectedNode.data?.rawLabel as string || ''}
                onChange={(e) => updateNodeData({ rawLabel: e.target.value })}
                className={inputClass}
                placeholder="Enter node title..."
              />
            </div>

            {selectedNode.data?.originalType === 'task' && (
              <>
                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-bold text-slate-400 tracking-widest">ASSIGNEE</label>
                  <input type="text" value={selectedNode.data?.assignee as string || ''} onChange={(e) => updateNodeData({ assignee: e.target.value })} className={inputClass} placeholder="Enter assignee..." />
                </div>
                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-bold text-slate-400 tracking-widest">DUE DATE</label>
                  <input type="date" value={selectedNode.data?.dueDate as string || ''} onChange={(e) => updateNodeData({ dueDate: e.target.value })} className={inputClass} />
                </div>
              </>
            )}

            {selectedNode.data?.originalType === 'approval' && (
              <>
                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-bold text-slate-400 tracking-widest">APPROVER ROLE</label>
                  <input type="text" value={selectedNode.data?.approverRole as string || ''} onChange={(e) => updateNodeData({ approverRole: e.target.value })} className={inputClass} placeholder="Enter approver role..." />
                </div>
                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-bold text-slate-400 tracking-widest">THRESHOLD</label>
                  <input type="number" value={selectedNode.data?.threshold as string || ''} onChange={(e) => updateNodeData({ threshold: e.target.value })} className={inputClass} placeholder="Approval threshold..." />
                </div>
              </>
            )}

            {selectedNode.data?.originalType === 'automated' && (
              <>
                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-bold text-slate-400 tracking-widest">ACTION</label>
                  <select 
                     value={selectedNode.data?.actionId as string || ''} 
                     onChange={(e) => updateNodeData({ actionId: e.target.value })}
                     className={inputClass}
                  >
                    <option value="">Select Action...</option>
                    {automations.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
                  </select>
                </div>
                
                {selectedNode.data?.actionId && automations.find(a => a.id === selectedNode.data?.actionId)?.params.map((param: string) => (
                  <div key={param} className="flex flex-col gap-3">
                    <label className="text-[11px] font-bold text-slate-400 tracking-widest uppercase">{param}</label>
                    <input 
                      type="text" 
                      value={selectedNode.data?.actionParams?.[param] || ''} 
                      onChange={(e) => {
                         const newParams = { ...(selectedNode.data?.actionParams || {}), [param]: e.target.value };
                         updateNodeData({ actionParams: newParams });
                      }} 
                      className={inputClass} 
                      placeholder={`Enter ${param}...`}
                    />
                  </div>
                ))}
              </>
            )}

            {selectedNode.data?.originalType === 'end' && (
              <>
                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-bold text-slate-400 tracking-widest">MESSAGE</label>
                  <textarea 
                     value={selectedNode.data?.message as string || ''} 
                     onChange={(e) => updateNodeData({ message: e.target.value })} 
                     className={inputClass}
                     placeholder="Completion summary..."
                  />
                </div>
              </>
            )}

          </aside>
        )}
      </div>

      <ExportModal 
        isOpen={isExportModalOpen} 
        onClose={() => setExportModalOpen(false)} 
        workflow={{ nodes, edges }} 
      />
    </div>
  );
}

export function Designer() {
  return (
    <ReactFlowProvider>
      <DesignerContent />
    </ReactFlowProvider>
  );
}
