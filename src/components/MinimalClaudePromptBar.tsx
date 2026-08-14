import React, { useState, KeyboardEvent } from 'react';
import { ChevronDown, ChevronUp, ArrowUp, RefreshCw, GripVertical, Eraser, MessageSquare } from 'lucide-react';

interface MinimalClaudePromptBarProps {
  onSendMessage: (text: string) => void;
  onNewChat: () => void;
  onClearOverlay?: () => void;
  onTogglePopover?: () => void;
  showPopover?: boolean;
  disabled?: boolean;
}

export const MinimalClaudePromptBar: React.FC<MinimalClaudePromptBarProps> = ({
  onSendMessage,
  onNewChat,
  onClearOverlay,
  onTogglePopover,
  showPopover,
  disabled,
}) => {
  const [text, setText] = useState('');

  const handleSend = () => {
    if (text.trim() && !disabled) {
      onSendMessage(text.trim());
      setText('');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="claude-prompt-bar">
      {/* Drag Move Handle */}
      <div className="drag-grip-handle" title="Click & Drag to move assistant window">
        <GripVertical size={15} />
      </div>

      {/* Center Input Field */}
      <input
        type="text"
        className="prompt-input-field"
        placeholder="What can I help you with today?"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        autoFocus
      />

      {/* Right Controls Group */}
      <div className="bar-controls-right">
        {/* Hide / Show Response Area Toggle Button */}
        {onTogglePopover && (
          <button 
            className={`option-dropdown-btn ${showPopover ? 'active-pill' : ''}`}
            onClick={onTogglePopover}
            title={showPopover ? "Hide Response Area (Minimal Command Bar Only)" : "Show Response Area"}
          >
            <MessageSquare size={12} color={showPopover ? "#38bdf8" : "#94a3b8"} />
            <span>Response</span>
            {showPopover ? <ChevronDown size={11} /> : <ChevronUp size={11} />}
          </button>
        )}

        {onClearOverlay && (
          <button 
            className="option-dropdown-btn eraser-btn" 
            onClick={onClearOverlay}
            title="Clear Drawing Overlay Canvas"
          >
            <Eraser size={13} color="#f97316" />
            <span>Eraser</span>
          </button>
        )}

        <button 
          className="option-dropdown-btn" 
          onClick={onNewChat}
          title="Start New Chat"
        >
          <RefreshCw size={12} />
          <span>New Chat</span>
          <ChevronDown size={11} />
        </button>

        <button
          className="claude-send-btn"
          onClick={handleSend}
          disabled={!text.trim() || disabled}
          title="Send to OpenClaw AI Tutor"
        >
          <ArrowUp size={16} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
};
