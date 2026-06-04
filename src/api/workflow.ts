import { Node, Edge } from '@xyflow/react';

export interface Automation {
  id: string;
  label: string;
  params: string[];
}

export async function getAutomations(): Promise<Automation[]> {
  return Promise.resolve([
    { id: "send_email", label: "Send Email", params: ["to", "subject"] },
    { id: "generate_doc", label: "Generate Document", params: ["template", "recipient"] }
  ]);
}

export interface SimulationStep {
  step: number;
  label: string;
}

export interface SimulationResult {
  steps: SimulationStep[];
}

export async function simulateWorkflow(workflow: { nodes: Node[]; edges: Edge[] }): Promise<SimulationResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        steps: workflow.nodes.map((n, i) => ({
          step: i + 1,
          label: (n.data?.rawLabel as string) || n.type || 'default'
        }))
      });
    }, 500);
  });
}
