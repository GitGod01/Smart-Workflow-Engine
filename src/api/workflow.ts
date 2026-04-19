export async function getAutomations() {
  return Promise.resolve([
    { id: "send_email", label: "Send Email", params: ["to", "subject"] },
    { id: "generate_doc", label: "Generate Document", params: ["template", "recipient"] }
  ]);
}

export async function simulateWorkflow(workflow: any) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        steps: workflow.nodes.map((n: any, i: number) => ({
          step: i + 1,
          label: n.data?.rawLabel || n.type
        }))
      });
    }, 500);
  });
}
