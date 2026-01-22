import { useEffect, useState, useRef } from 'react';
import { useCircuitStore } from './state/circuitStore';
import { MenuBar } from './components/MenuBar';
import { Toolbar } from './components/Toolbar';
import { ComponentPalette } from './components/ComponentPalette';
import { CircuitCanvas } from './components/CircuitCanvas';
import { PropertiesPanel } from './components/PropertiesPanel';
import './App.css';

function App() {
  const { connect, connected, disconnect, circuits, currentCircuit, setCurrentCircuit, clockTickCount } = useCircuitStore();
  const [scale, setScale] = useState(1);
  const [fps, setFps] = useState(0);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  // FPS counter
  useEffect(() => {
    let animationId: number;
    const updateFps = () => {
      frameCountRef.current++;
      const now = performance.now();
      const elapsed = now - lastTimeRef.current;
      if (elapsed >= 1000) {
        setFps(Math.round((frameCountRef.current * 1000) / elapsed));
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }
      animationId = requestAnimationFrame(updateFps);
    };
    animationId = requestAnimationFrame(updateFps);
    return () => cancelAnimationFrame(animationId);
  }, []);

  return (
    <div className="app">
      {/* Menu Bar */}
      <MenuBar />

      {/* Toolbar */}
      <Toolbar scale={scale} onScaleChange={setScale} />

      {/* Main Content */}
      <div className="main-content">
        {/* Left Sidebar - Component Palette + Properties (like desktop) */}
        <div className="sidebar-left">
          <div className="sidebar-split">
            <div className="sidebar-top">
              <ComponentPalette />
            </div>
            <div className="sidebar-bottom">
              <PropertiesPanel />
            </div>
          </div>
        </div>

        {/* Center - Canvas with Circuit Tabs */}
        <div className="canvas-area">
          {/* Circuit Tabs */}
          <div className="circuit-tabs">
            {circuits.length > 0 ? (
              circuits.map((circuit) => (
                <div
                  key={circuit}
                  className={`circuit-tab ${currentCircuit === circuit ? 'active' : ''}`}
                  onClick={() => setCurrentCircuit(circuit)}
                >
                  <span className="tab-name">{circuit}</span>
                  <button className="tab-close" onClick={(e) => { e.stopPropagation(); }}>×</button>
                </div>
              ))
            ) : (
              <div className="circuit-tab active">
                <span className="tab-name">New circuit</span>
                <button className="tab-close">×</button>
              </div>
            )}
          </div>

          {/* Canvas */}
          <div className="canvas-wrapper">
            <CircuitCanvas scale={scale} />
          </div>
        </div>
      </div>

      {/* Status Bar - matches desktop: FPS | Clock | Messages */}
      <div className="status-bar">
        <div className="status-left">
          <span className="status-text status-fps">FPS: {fps}</span>
          <span className="status-text status-clock">Clock: {clockTickCount > 0 ? `${clockTickCount} ticks` : ''}</span>
        </div>
        <div className="status-center">
          {!connected && <span className="status-error">Disconnected from server</span>}
        </div>
        <div className="status-right">
          <span className={`connection-dot ${connected ? 'connected' : 'disconnected'}`} />
        </div>
      </div>
    </div>
  );
}

export default App;
