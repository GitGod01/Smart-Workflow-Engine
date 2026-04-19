import { Node, Edge } from '@xyflow/react';

export type WorkflowNodeType = 'start' | 'task' | 'approval' | 'automated' | 'end';

export type WorkflowNodeData = {
  label: string;
  description?: string;
  assignee?: string;
  [key: string]: any;
};

export type AppNode = Node<WorkflowNodeData, WorkflowNodeType>;
export type AppEdge = Edge;

export interface WorkflowState {
  nodes: AppNode[];
  edges: AppEdge[];
  onNodesChange: (changes: any[]) => void;
  onEdgesChange: (changes: any[]) => void;
  onConnect: (connection: any) => void;
  addNode: (node: AppNode) => void;
  deleteNode: (id: string) => void;
  deleteEdge: (id: string) => void;
  setNodes: (nodes: AppNode[]) => void;
  setEdges: (edges: AppEdge[]) => void;
}
