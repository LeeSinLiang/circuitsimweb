import { useRef, useEffect, useCallback, useState } from 'react';
import { useCircuitStore } from '../state/circuitStore';
import { renderComponent, getComponentDimensions, renderWire } from '../canvas/ComponentRenderer';
import { getComponentImagePath } from './ComponentPalette';

const GRID_SIZE = 10;

interface CircuitCanvasProps {
  scale?: number;
}

// Preload component images for drag preview
const imageCache = new Map<string, HTMLImageElement>();
const imageReadySet = new Set<string>(); // Track which images are fully ready
const imageLoadCallbacks: Set<() => void> = new Set();

function preloadImage(componentId: string, onLoad?: () => void): HTMLImageElement | null {
  if (imageCache.has(componentId)) {
    const img = imageCache.get(componentId)!;
    // If already ready, call callback immediately
    if (imageReadySet.has(componentId) && onLoad) {
      onLoad();
    }
    return img;
  }
  const path = getComponentImagePath(componentId);
  if (!path) return null;

  const img = new Image();
  img.onload = () => {
    // Mark as ready and notify all registered callbacks
    if (!imageReadySet.has(componentId)) {
      imageReadySet.add(componentId);
      imageLoadCallbacks.forEach(cb => cb());
    }
  };
  img.onerror = () => {
    console.error(`Failed to load image for ${componentId}: ${path}`);
  };
  img.src = path;
  imageCache.set(componentId, img);

  // Check if image loaded immediately from cache (onload won't fire)
  if (img.complete && img.naturalWidth > 0) {
    imageReadySet.add(componentId);
  }

  return img;
}

// Register a callback to be called when any image loads
function onImageLoad(callback: () => void): () => void {
  imageLoadCallbacks.add(callback);
  return () => { imageLoadCallbacks.delete(callback); };
}

// Common toolbar component IDs to preload
const TOOLBAR_COMPONENT_IDS = [
  'com.ra4king.circuitsim.gui.peers.wiring.PinPeer',
  'com.ra4king.circuitsim.gui.peers.wiring.PinPeer:output',
  'com.ra4king.circuitsim.gui.peers.gates.AndGatePeer',
  'com.ra4king.circuitsim.gui.peers.gates.OrGatePeer',
  'com.ra4king.circuitsim.gui.peers.gates.NotGatePeer',
  'com.ra4king.circuitsim.gui.peers.gates.XorGatePeer',
  'com.ra4king.circuitsim.gui.peers.wiring.Tunnel',
  'com.ra4king.circuitsim.gui.peers.misc.Text',
];

export function CircuitCanvas({ scale = 1 }: CircuitCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const [, forceUpdate] = useState(0);

  // Re-render when images load
  useEffect(() => {
    return onImageLoad(() => forceUpdate(n => n + 1));
  }, []);

  // Preload toolbar component images on mount
  useEffect(() => {
    TOOLBAR_COMPONENT_IDS.forEach(id => preloadImage(id));
  }, []);

  const {
    components,
    wires,
    currentCircuit,
    circuitStates,
    wireStates,
    tool,
    componentToPlace,
    selectedComponents,
    pressedButtons,
    selectComponent,
    clearSelection,
    togglePinValue,
    pressButton,
    setDragComponent,
    addComponent,
  } = useCircuitStore();

  // Get current circuit's components and wires
  const currentComponents = components.filter((c) => c.circuit === currentCircuit);
  const currentWires = wires.filter((w) => w.circuit === currentCircuit);
  const currentState = currentCircuit ? circuitStates[currentCircuit] : null;

  // Draw grid
  const drawGrid = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 0.5;

    for (let x = 0; x <= width; x += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    for (let y = 0; y <= height; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }, []);

  // Get pin state from circuit state
  const getPinState = useCallback(
    (componentName: string) => {
      if (!currentState?.pins) return undefined;
      return currentState.pins.find((p) => p.name === componentName);
    },
    [currentState]
  );

  // Get wire state for a wire at position (x, y)
  const getWireState = useCallback(
    (circuit: string, x: number, y: number): 'one' | 'zero' | 'z' | 'error' | 'unknown' => {
      const state = wireStates.find((ws) => ws.circuit === circuit && ws.x === x && ws.y === y);
      return state?.state || 'unknown';
    },
    [wireStates]
  );

  // Main render function
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Apply scale
    ctx.save();
    ctx.scale(scale, scale);

    // Draw grid
    drawGrid(ctx, canvas.width / scale, canvas.height / scale);

    // Draw wires first (below components)
    currentWires.forEach((wire) => {
      const wireState = currentCircuit ? getWireState(currentCircuit, wire.x, wire.y) : 'unknown';
      renderWire(ctx, wire.x, wire.y, wire.length, wire.isHorizontal, wireState);
    });

    // Draw components using the new renderer
    currentComponents.forEach((component) => {
      const isSelected = selectedComponents.includes(component.name);
      const pinState = getPinState(component.name);

      // Check if this is a pressed button
      const isButton = component.type.toLowerCase().includes('button');
      const isPressed = isButton && pressedButtons.has(component.name);

      renderComponent(
        ctx,
        component.type,
        component.x,
        component.y,
        component.name,
        isSelected,
        {
          value: pinState?.numericValue,
          isInput: pinState?.isInput,
          isPressed,
        }
      );
    });

    // Draw drag preview when placing a component
    if (componentToPlace && mousePos) {
      ctx.save();

      // Try to draw the component image
      const img = preloadImage(componentToPlace);
      const dims = getComponentDimensions(componentToPlace);
      const imgWidth = dims.width * GRID_SIZE;
      const imgHeight = dims.height * GRID_SIZE;
      const px = mousePos.x * GRID_SIZE;
      const py = mousePos.y * GRID_SIZE;

      // Draw semi-transparent background for visibility
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#f0f8ff'; // Light blue tint for visibility
      ctx.fillRect(px, py, imgWidth, imgHeight);

      // Draw the component image (or fallback shape)
      ctx.globalAlpha = 1.0;
      if (img && img.complete && img.naturalWidth > 0) {
        // Draw the actual component image
        ctx.drawImage(img, px, py, imgWidth, imgHeight);
      } else {
        // Fallback: render the component shape
        renderComponent(ctx, componentToPlace, mousePos.x, mousePos.y, '', false, {});
      }

      // Draw a dashed border around it
      ctx.strokeStyle = '#1976D2';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(px, py, imgWidth, imgHeight);
      ctx.setLineDash([]);

      ctx.restore();
    }

    ctx.restore();
  }, [currentComponents, currentWires, currentCircuit, selectedComponents, pressedButtons, componentToPlace, mousePos, scale, drawGrid, getPinState, getWireState]);

  // Handle canvas resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
        render();
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [render]);

  // Re-render when data changes
  useEffect(() => {
    render();
  }, [render]);

  // Preload image when component is selected for placement
  useEffect(() => {
    if (componentToPlace) {
      preloadImage(componentToPlace);
    }
  }, [componentToPlace]);

  // Find component at position
  const findComponentAt = (x: number, y: number) => {
    return currentComponents.find((c) => {
      const dims = getComponentDimensions(c.type);
      return x >= c.x && x < c.x + dims.width && y >= c.y && y < c.y + dims.height;
    });
  };

  // Convert canvas coordinates to grid coordinates
  const canvasToGrid = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.floor((clientX - rect.left) / (GRID_SIZE * scale)),
      y: Math.floor((clientY - rect.top) / (GRID_SIZE * scale)),
    };
  };

  // Handle mouse move for placement preview
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (componentToPlace) {
      const { x, y } = canvasToGrid(e.clientX, e.clientY);
      setMousePos({ x, y });
    }
  };

  // Handle mouse leave
  const handleMouseLeave = () => {
    setMousePos(null);
  };

  // Handle canvas click
  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = canvasToGrid(e.clientX, e.clientY);

    if (tool === 'select') {
      const clicked = findComponentAt(x, y);

      if (clicked) {
        const t = clicked.type.toLowerCase();

        // Handle interactive components
        if (t.includes('pin') && currentCircuit) {
          // Check if it's an input pin (user can toggle value)
          const pinState = getPinState(clicked.name);
          if (pinState && !pinState.isInput) {
            // Output pin - toggle value
            togglePinValue(currentCircuit, clicked.name);
            return; // Don't select, just toggle
          }
        }

        // Regular selection
        selectComponent(clicked.name, e.shiftKey);
      } else {
        clearSelection();
      }
    } else if (tool === 'component' && componentToPlace) {
      // Place component
      addComponent(componentToPlace, x, y);
      // Clear placement mode after placing (like desktop GUI)
      setDragComponent(null);
    }
  };

  // Handle mouse down for button press
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!currentCircuit) return;
    const { x, y } = canvasToGrid(e.clientX, e.clientY);

    const clicked = findComponentAt(x, y);
    if (clicked && clicked.type.toLowerCase().includes('button')) {
      pressButton(currentCircuit, clicked.name, true);
    }
  };

  // Handle mouse up for button release
  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!currentCircuit) return;
    const { x, y } = canvasToGrid(e.clientX, e.clientY);

    const clicked = findComponentAt(x, y);
    if (clicked && clicked.type.toLowerCase().includes('button')) {
      pressButton(currentCircuit, clicked.name, false);
    }
  };

  // Handle drag over - show preview
  const handleDragOver = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const { x, y } = canvasToGrid(e.clientX, e.clientY);
    setMousePos({ x, y });
  };

  // Handle drag leave - hide preview
  const handleDragLeave = () => {
    setMousePos(null);
  };

  // Handle drag and drop
  const handleDrop = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setMousePos(null);

    const componentId = e.dataTransfer.getData('text/plain');
    if (!componentId) return;

    const { x, y } = canvasToGrid(e.clientX, e.clientY);

    // Place the component
    addComponent(componentId, x, y);
    // Clear the drag state
    setDragComponent(null);
  };

  return (
    <div className="canvas-container">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        style={{ cursor: tool === 'component' || componentToPlace ? 'crosshair' : 'default' }}
      />
      {currentCircuit && (
        <div className="circuit-info">
          Circuit: {currentCircuit} | Components: {currentComponents.length} | Scale: {Math.round(scale * 100)}%
        </div>
      )}
    </div>
  );
}
