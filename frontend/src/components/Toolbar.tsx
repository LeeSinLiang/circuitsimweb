import { useState } from 'react';
import { useCircuitStore } from '../state/circuitStore';
import { getComponentImagePath } from './ComponentPalette';

interface ToolbarProps {
  scale: number;
  onScaleChange: (scale: number) => void;
}

// Quick access components for toolbar (matching desktop exactly)
const TOOLBAR_COMPONENTS = [
  { id: 'com.ra4king.circuitsim.gui.peers.wiring.PinPeer', label: 'Input Pin', isOutput: false },
  { id: 'com.ra4king.circuitsim.gui.peers.wiring.PinPeer:output', label: 'Output Pin', isOutput: true },
  { id: 'com.ra4king.circuitsim.gui.peers.gates.AndGatePeer', label: 'AND Gate' },
  { id: 'com.ra4king.circuitsim.gui.peers.gates.OrGatePeer', label: 'OR Gate' },
  { id: 'com.ra4king.circuitsim.gui.peers.gates.NotGatePeer', label: 'NOT Gate' },
  { id: 'com.ra4king.circuitsim.gui.peers.gates.XorGatePeer', label: 'XOR Gate' },
  { id: 'com.ra4king.circuitsim.gui.peers.wiring.Tunnel', label: 'Tunnel' },
  { id: 'com.ra4king.circuitsim.gui.peers.misc.Text', label: 'Text' },
];

// Bit size options (1-32 like desktop)
const BIT_SIZES = [1, 2, 4, 8, 16, 32];

// Scale options matching desktop
const SCALE_OPTIONS = [0.3, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 5];

export function Toolbar({ scale, onScaleChange }: ToolbarProps) {
  const {
    connected,
    clockRunning,
    step,
    stepAll,
    reset,
    tickClock,
    startClock,
    stopClock,
    setDragComponent,
    setTool,
  } = useCircuitStore();

  const [clickMode, setClickMode] = useState(false);
  const [globalBitSize, setGlobalBitSize] = useState(1);

  const handleDragStart = (e: React.DragEvent, componentType: string) => {
    setDragComponent(componentType);
    e.dataTransfer.setData('text/plain', componentType);
    e.dataTransfer.effectAllowed = 'copy';

    // Use component image as drag image
    const imagePath = getComponentImagePath(componentType);
    if (imagePath) {
      const img = new Image();
      img.src = imagePath;
      e.dataTransfer.setDragImage(img, 20, 20);
    }
  };

  const handleDragEnd = () => {
    setDragComponent(null);
  };

  const handleComponentClick = (componentType: string) => {
    setTool('component');
    setDragComponent(componentType);
  };

  return (
    <div className="toolbar">
      {/* Quick Component Access - like desktop GUI */}
      <div className="toolbar-group toolbar-components">
        <button
          className={`toolbar-icon-btn ${clickMode ? 'active' : ''}`}
          onClick={() => {
            setClickMode(!clickMode);
            setTool('select');
          }}
          title="Click Mode (Shift)"
        >
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path d="M5 3 L19 3 L19 21 L5 21 Z" fill="none" stroke="#666" strokeWidth="1.5" strokeDasharray="3,2"/>
            <rect x="8" y="8" width="8" height="8" fill="rgba(33, 150, 243, 0.3)" stroke="#1976D2" strokeWidth="1.5"/>
          </svg>
        </button>

        {TOOLBAR_COMPONENTS.map((comp, idx) => {
          // Special handling for Input/Output pin
          const imagePath = comp.isOutput ? '/images/OutputPin.png' : getComponentImagePath(comp.id);
          return (
            <button
              key={`${comp.id}-${idx}`}
              className="toolbar-icon-btn"
              draggable
              onDragStart={(e) => handleDragStart(e, comp.id)}
              onDragEnd={handleDragEnd}
              onClick={() => handleComponentClick(comp.id)}
              title={comp.label}
            >
              {imagePath ? (
                <img src={imagePath} alt={comp.label} width="20" height="20" />
              ) : (
                <span>{comp.label[0]}</span>
              )}
            </button>
          );
        })}

        <div className="toolbar-vseparator" />

        <button
          className="toolbar-icon-btn"
          title="Wire Tool (W)"
          onClick={() => setTool('wire')}
        >
          <svg viewBox="0 0 24 24" width="20" height="20">
            <line x1="2" y1="12" x2="22" y2="12" stroke="#4CAF50" strokeWidth="2"/>
            <circle cx="12" cy="12" r="3" fill="#4CAF50"/>
          </svg>
        </button>
      </div>

      <div className="toolbar-separator" />

      {/* Simulation Controls */}
      <div className="toolbar-group">
        <button
          className="toolbar-btn"
          onClick={step}
          disabled={!connected}
          title="Step (single propagation)"
        >
          Step
        </button>
        <button
          className="toolbar-btn"
          onClick={stepAll}
          disabled={!connected}
          title="Step All (full propagation)"
        >
          Step All
        </button>
        <button
          className="toolbar-btn"
          onClick={reset}
          disabled={!connected}
          title="Reset Simulation (Ctrl+R)"
        >
          Reset
        </button>
      </div>

      <div className="toolbar-separator" />

      {/* Clock Controls */}
      <div className="toolbar-group">
        <button
          className="toolbar-btn"
          onClick={tickClock}
          disabled={!connected}
          title="Tick Clock (T)"
        >
          Tick
        </button>
        {clockRunning ? (
          <button
            className="toolbar-btn toolbar-btn-active"
            onClick={stopClock}
            title="Stop Clock"
          >
            Stop
          </button>
        ) : (
          <button
            className="toolbar-btn"
            onClick={() => startClock(2)}
            disabled={!connected}
            title="Start Clock"
          >
            Start
          </button>
        )}
      </div>

      <div className="toolbar-separator" />

      {/* Global Bit Size - like desktop */}
      <div className="toolbar-group">
        <label className="toolbar-label">Global bit size:</label>
        <select
          className="toolbar-select"
          value={globalBitSize}
          onChange={(e) => setGlobalBitSize(parseInt(e.target.value))}
        >
          {BIT_SIZES.map(size => (
            <option key={size} value={size}>{size}</option>
          ))}
        </select>
      </div>

      {/* Spacer to push scale to right like desktop */}
      <div className="toolbar-spacer" />

      {/* Scale Control - dropdown like desktop */}
      <div className="toolbar-group">
        <label className="toolbar-label">Scale:</label>
        <select
          className="toolbar-select"
          value={scale}
          onChange={(e) => onScaleChange(parseFloat(e.target.value))}
        >
          {SCALE_OPTIONS.map(s => (
            <option key={s} value={s}>{Math.round(s * 100)}%</option>
          ))}
        </select>
      </div>
    </div>
  );
}
