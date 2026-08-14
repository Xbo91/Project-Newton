import { useState, useEffect, useRef } from 'react';
import { MinimalClaudePromptBar } from './components/MinimalClaudePromptBar';
import { ChatMessage, TutorStatus } from './types/tutor';
import { openclawService } from './services/openclawClient';
import { Sparkles, X, Layers, Brain, Trash2, Monitor } from 'lucide-react';

export function App() {
  const [status, setStatus] = useState<TutorStatus>('ready');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeZoneIndex, setActiveZoneIndex] = useState(0); // 0 to 3 screen quadrants
  const [userWantsPopover, setUserWantsPopover] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  // Dynamic Electron window height management - Auto-fits content!
  useEffect(() => {
    const updateHeight = () => {
      if (wrapperRef.current && window.electronAPI) {
        const contentHeight = wrapperRef.current.getBoundingClientRect().height;
        const targetHeight = Math.max(72, Math.min(Math.round(contentHeight) + 12, 460));
        window.electronAPI.setWindowHeight(targetHeight);
      }
    };

    updateHeight();

    if (wrapperRef.current && typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(wrapperRef.current);
      return () => observer.disconnect();
    }
  }, [userWantsPopover, messages, status, activeZoneIndex]);

  const handleClearOverlay = () => {
    if (window.electronAPI) {
      window.electronAPI.clearOverlay();
    }
    setActiveZoneIndex(0);
  };

  const handleSendMessage = async (userText: string) => {
    // If all 4 display zones are full, auto-clear to recycle spatial display
    let currentZone = activeZoneIndex;
    if (currentZone >= 4) {
      if (window.electronAPI) {
        window.electronAPI.clearOverlay();
      }
      currentZone = 0;
      setActiveZoneIndex(0);
    }

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setStatus('thinking');

    try {
      // Capture desktop screen for Multimodal AI Vision
      let screenImage: string | undefined = undefined;
      if (window.electronAPI && window.electronAPI.captureScreen) {
        try {
          const captured = await window.electronAPI.captureScreen();
          if (captured) screenImage = captured;
        } catch (err) {
          console.warn('Desktop screen capture error:', err);
        }
      }

      // Query OpenClaw with screen capture & spatial zone
      const response = await openclawService.sendCommand({ 
        command: userText,
        imageBase64: screenImage,
        zoneIndex: currentZone,
      });

      if (response.actions && response.actions.length > 0) {
        setStatus('drawing');

        // Send all actions to the overlay's animation queue
        // The OverlayCanvas handles sequential animated execution internally
        for (const action of response.actions) {
          if (window.electronAPI) {
            window.electronAPI.sendOverlayAction(action);
          }
        }

        // Increment active zone count for next open display area
        setActiveZoneIndex(currentZone + 1);
      }

      setStatus('explaining');

      const tutorMsg: ChatMessage = {
        id: `tutor-${Date.now()}`,
        sender: 'tutor',
        text: response.response,
        reasoningTrace: response.reasoning,
        actions: response.actions,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, tutorMsg]);
      setStatus('ready');
    } catch {
      setStatus('error');
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'tutor',
        text: 'Sorry, I encountered an issue communicating with the local OpenClaw gateway.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
      setTimeout(() => setStatus('ready'), 3000);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setUserWantsPopover(false);
    setStatus('ready');
    handleClearOverlay();
  };

  return (
    <div className="assistant-wrapper" ref={wrapperRef}>
      {/* Floating Response Popover Card */}
      {userWantsPopover && messages.length > 0 && (
        <div className="response-popover">
          <div className="response-header">
            <div className="response-header-left">
              <Sparkles size={14} color="#38bdf8" />
              <span>OpenClaw Tutor Response</span>
              {status === 'thinking' && <span style={{ color: '#f59e0b', fontSize: '0.72rem' }}>(Thinking...)</span>}
              {status === 'drawing' && <span style={{ color: '#10b981', fontSize: '0.72rem' }}>(Drawing overlay...)</span>}
            </div>

            <button 
              className="response-close-btn"
              onClick={() => setUserWantsPopover(false)}
              title="Close Response View"
            >
              <X size={14} />
            </button>
          </div>

          <div className="messages-list">
            {messages.map((msg) => (
              <div key={msg.id} className={`msg-bubble ${msg.sender}`}>
                {msg.text}

                {msg.reasoningTrace && (
                  <div className="reasoning-pill">
                    <Brain size={11} style={{ display: 'inline', marginRight: 4 }} />
                    <strong>Nemotron Reasoning:</strong> {msg.reasoningTrace}
                  </div>
                )}

                {msg.actions && msg.actions.length > 0 && (
                  <div className="overlay-action-pill">
                    <Layers size={11} />
                    <span>Overlay Command: {msg.actions.length} Element(s)</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Full Display Spatial Utilization Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border-glass)', borderRadius: 10, marginTop: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: '#94a3b8' }}>
              <Monitor size={12} color="#38bdf8" />
              <span>Full Display Usage: <strong>{activeZoneIndex}/4 Zones</strong></span>
            </div>

            {activeZoneIndex > 0 && (
              <button 
                onClick={handleClearOverlay}
                style={{ background: '#ea580c', border: 'none', color: '#ffffff', borderRadius: 6, padding: '3px 8px', fontSize: '0.7rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                title="Clear All Screen Overlay Zones"
              >
                <Trash2 size={11} />
                <span>Clear All Zones</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Unified Claude Desktop Widget */}
      <div className="claude-widget-container">
        {/* Minimal Claude Prompt Bar */}
        <MinimalClaudePromptBar
          onSendMessage={handleSendMessage}
          onNewChat={handleNewChat}
          onClearOverlay={handleClearOverlay}
          onTogglePopover={() => setUserWantsPopover(!userWantsPopover)}
          showPopover={userWantsPopover}
          disabled={status === 'thinking' || status === 'drawing'}
        />
      </div>
    </div>
  );
}

export default App;
