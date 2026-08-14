import React, { useState, useEffect } from 'react';
import { Pin, PinOff, ChevronUp, ChevronDown, Minus, X, Sparkles } from 'lucide-react';

interface FloatingHeaderProps {
  onClose?: () => void;
  onMinimize?: () => void;
}

export const FloatingHeader: React.FC<FloatingHeaderProps> = ({ onClose, onMinimize }) => {
  const [isPinned, setIsPinned] = useState(true);
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getWindowState().then(state => {
        setIsPinned(state.isPinned);
        setIsExpanded(state.isExpanded);
      });
    }
  }, []);

  const handleTogglePin = async () => {
    if (window.electronAPI) {
      const pinned = await window.electronAPI.togglePin();
      setIsPinned(pinned);
    } else {
      setIsPinned(!isPinned);
    }
  };

  const handleToggleExpand = async () => {
    if (window.electronAPI) {
      const expanded = await window.electronAPI.toggleExpand();
      setIsExpanded(expanded);
    } else {
      setIsExpanded(!isExpanded);
    }
  };

  const handleMinimize = () => {
    if (window.electronAPI) {
      window.electronAPI.minimizeWindow();
    } else if (onMinimize) {
      onMinimize();
    }
  };

  const handleClose = () => {
    if (window.electronAPI) {
      window.electronAPI.closeWindow();
    } else if (onClose) {
      onClose();
    }
  };

  return (
    <header className="drag-header">
      <div className="drag-header-left">
        <div className="tutor-logo">
          <Sparkles size={15} color="#ffffff" />
        </div>
        <div className="tutor-title-group">
          <span className="tutor-title">OpenClaw AI Tutor</span>
          <span className="tutor-subtitle">Visual Desktop Assistant</span>
        </div>
      </div>

      <div className="drag-header-right">
        <button 
          className={`icon-btn ${isPinned ? 'active' : ''}`}
          onClick={handleTogglePin}
          title={isPinned ? "Always on Top (Pinned)" : "Unpinned"}
        >
          {isPinned ? <Pin size={13} /> : <PinOff size={13} />}
        </button>

        <button 
          className="icon-btn"
          onClick={handleToggleExpand}
          title={isExpanded ? "Collapse View" : "Expand View"}
        >
          {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>

        <button 
          className="icon-btn"
          onClick={handleMinimize}
          title="Minimize Window"
        >
          <Minus size={13} />
        </button>

        <button 
          className="icon-btn close-btn"
          onClick={handleClose}
          title="Close Assistant"
        >
          <X size={13} />
        </button>
      </div>
    </header>
  );
};

