# 🚀 OpenClaw AI Tutor (Project Newton)

> An intelligent, desktop-wide AI learning companion built with **Electron**, **React**, **TypeScript**, and **NVIDIA NIM Multimodal Vision AI**. OpenClaw perceives your computer screen in real-time, solves math problems step-by-step, and draws animated visual overlay explanations directly over your applications with a pointer-guided cursor.

---

## ✨ Features

- 👁️ **Multimodal Screen Perception**: Captures desktop screen context to read math equations, calculus limits, code snippets, or UI elements on demand.
- 📐 **Animated Visual Overlay & Geometry Engine**:
  - Draws **Triangles**, **Rectangles**, **Circles**, **Lines**, **Arrows**, and **Highlights** dynamically with custom sizes.
  - Features an animated glowing **Mouse Pointer Cursor** that physically traces each geometric shape and types out text step-by-step.
- ⚡ **Sub-2s Fast Gateway Server**: Local Express daemon (`openclaw-gateway`) optimized with compressed screenshot payloads (~60KB) for lightning-fast sub-2 second response times.
- 🧩 **4-Quadrant Spatial Display System**: Recycles 4 screen quadrants (Top-Left, Top-Right, Mid-Left, Mid-Right) to stack overlay explanations cleanly across your monitor.
- 🎨 **Sleek Minimal Claude-Style Desktop Bar**: Floating, draggable, glassmorphism prompt bar anchored to your desktop.

---

## 🛠️ Tech Stack

- **Desktop Shell**: [Electron](https://www.electronjs.org/) (Dual Transparent Overlay Windows)
- **Frontend Framework**: [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vitejs.dev/)
- **Styling**: Modern Glassmorphism Vanilla CSS
- **AI Brain**: NVIDIA NIM Cloud API (`meta/llama-3.2-11b-vision-instruct`)
- **Local Gateway**: Express.js Node daemon (`openclaw-gateway`)

---

## 🚀 Quick Start

### 1. Prerequisites
Ensure you have **Node.js (v18+)** and **npm** installed.

### 2. Clone the Repository
```bash
git clone https://github.com/Xbo91/Project-Newton.git
cd Project-Newton
```

### 3. Install Dependencies
```bash
# Install frontend & Electron dependencies
npm install

# Install gateway server dependencies
cd openclaw-gateway
npm install
cd ..
```

### 4. Configure Environment Variables
Create an `.env` file inside the `openclaw-gateway` directory:

```bash
cp openclaw-gateway/.env.example openclaw-gateway/.env
```

Open `openclaw-gateway/.env` and add your **NVIDIA API Key** (get one at [build.nvidia.com](https://build.nvidia.com)):

```env
PORT=18790
NVIDIA_API_KEY=nvapi-YOUR_NVIDIA_API_KEY_HERE
NVIDIA_VISION_MODEL=meta/llama-3.2-11b-vision-instruct
```

### 5. Launch OpenClaw AI Tutor
```bash
npm start
```

*This command launches both the local gateway daemon on port `18790` and the Electron desktop application concurrently.*

---

## 🎮 How to Use

1. **Ask Anything**: Type your prompt into the desktop prompt bar at the bottom of your screen (e.g. *"read my screen and solve step by step"* or *"draw a right triangle with base 6m and height 8m"*).
2. **Watch the Pointer**: OpenClaw's animated mouse pointer cursor will trace out the shapes and type out step-by-step text pills over your screen.
3. **Clear Zones**: Use the **"Clear All Zones"** button in the response popover to wipe the canvas at any time.

---

## 📁 Repository Structure

```
Project-Newton/
├── electron/              # Electron main process & IPC preloads
│   ├── main.js            # Dual window manager & screen capture IPC
│   ├── preload.js         # Prompt bar IPC bridge
│   └── overlayPreload.js  # Transparent canvas IPC bridge with cleanup
├── openclaw-gateway/      # Local AI Gateway Daemon
│   ├── server.js          # Express server with NVIDIA NIM Vision integration
│   └── .env.example       # API Key configuration template
├── src/                   # React Frontend App
│   ├── components/        # OverlayCanvas, MinimalClaudePromptBar, etc.
│   ├── services/          # OpenClaw HTTP API Client
│   ├── styles/            # Glassmorphism & UI styles
│   └── types/             # ActionCommand & Tutor TypeScript types
├── overlay.html           # Fullscreen click-through canvas window entry
└── index.html             # Desktop prompt bar window entry
```

---

## 📄 License

Distributed under the MIT License.
