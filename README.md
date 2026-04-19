# HR Workflow Designer

A visual no-code workflow builder that allows users to design, connect, configure, simulate, and export business workflows using an interactive canvas. The application mimics real-world workflow automation tools.

## Features

- **Drag-and-Drop Generation:** Create mapped nodes including Start, Task, Approval, Automated, and End functionality.
- **Logic Mapping:** Connect dynamic nodes to explicitly define standard workflow logic chains.
- **Dynamic Configuration Panel:** Configure context-aware properties fields mapped specifically by the selected node type logic.
- **Real-Time Simulation Engine:** Watch full step-by-step visualizations of execution path interactions mapped in real-time.
- **Topological Workflow Validation:** Ensure correctness natively before any simulation via advanced traversal validations prohibiting cycles or broken node states.
- **Export Automation:** Formally compile mapped schema configurations directly out as raw JSON data templates.
- **Modern UI:** Built explicitly leveraging interactive premium modern SaaS UI visual designs.

## Tech Stack

- **React**
- **TypeScript**
- **Tailwind CSS**
- **React Flow** (`@xyflow/react`)

## Project Structure

```bash
src/
 ├── api/                # Mock API layer
 ├── features/workflow/  # Core workflow logic
 │    ├── components
 │    ├── nodes
 │    ├── hooks
 ├── styles/
```

## Installation

```bash
npm install  
npm run dev  
```

## Usage

1. Drag element nodes strictly from the Sidebar palette.
2. Connect elements sequentially (output → input).
3. Click specifically on any node strictly to edit unique dynamic properties mapping on the right.
4. Click **"Simulate Workflow"**.
5. View step-by-step mathematical execution mapping via the output tracker panel.
6. Export the final evaluated system layout matrix securely as JSON.

## Example Workflow

**Employee Leave Approval:**  
`Start` → `Submit Form` → `Manager Approval` → `Update HR System` → `End`

## Mock API Layer

A strict mock API execution layer is formally implemented to safely handle simulated backend computation mappings, such as fetching execution parameters and actively iterating payloads. This explicitly assures elite separation of concerns enabling straightforward integration transitions dynamically onto real backend automation scripts in the future.

## Future Improvements

- Deep Persistence capabilities allowing saving and loading structural logic models directly.
- Full backend integration to compute raw external functional actions sequentially.
- Conditional mapping path divergence (yes/no complex routing).
- Automated coordinate layout restructuring.
- Active multi-user cooperative collaboration.
