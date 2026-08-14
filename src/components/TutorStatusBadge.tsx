import React from 'react';
import { TutorStatus } from '../types/tutor';
import { Cpu } from 'lucide-react';

interface TutorStatusBadgeProps {
  status: TutorStatus;
}

export const TutorStatusBadge: React.FC<TutorStatusBadgeProps> = ({ status }) => {
  const getStatusLabel = () => {
    switch (status) {
      case 'ready':
        return 'Tutor Ready';
      case 'listening':
        return 'Listening...';
      case 'thinking':
        return 'Nemotron Thinking...';
      case 'drawing':
        return 'Drawing Overlay...';
      case 'explaining':
        return 'Explaining...';
      case 'error':
        return 'Gateway Offline';
      default:
        return 'Ready';
    }
  };

  const getDotClass = () => {
    switch (status) {
      case 'thinking':
        return 'status-dot thinking';
      case 'drawing':
      case 'explaining':
        return 'status-dot drawing';
      default:
        return 'status-dot';
    }
  };

  return (
    <div className="status-badge-container">
      <div className="status-badge">
        <span className={getDotClass()} />
        <span>{getStatusLabel()}</span>
      </div>

      <div className="nemotron-pill" title="Cloud AI Model Brain">
        <Cpu size={10} style={{ display: 'inline', marginRight: 4 }} />
        Nemotron 550B
      </div>
    </div>
  );
};
