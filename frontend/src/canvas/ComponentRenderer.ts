/**
 * Component renderer matching CircuitSim desktop GUI visual style
 * Grid unit (GU) = 10 pixels
 */

const GRID_SIZE = 10;

// Wire state colors matching CircuitSim
export const WIRE_COLORS = {
  ONE: '#00FF00', // GREEN.brighter() - bright green for logic 1
  ZERO: '#006400', // GREEN.darker() - dark green for logic 0
  Z_1BIT: '#0000FF', // BLUE - high impedance single bit
  Z_MULTIBIT: '#00008B', // BLUE.darker() - high impedance multi-bit
  SHORT: '#FF0000', // RED - short circuit
  UNCONNECTED: '#FFA500', // ORANGE - unconnected
  DEFAULT: '#000000', // BLACK
};

// Component colors - Enhanced visibility
export const COMPONENT_COLORS = {
  FILL: '#FFFFFF',
  STROKE: '#212529',
  SELECTED_FILL: '#FFF9C4',
  SELECTED_STROKE: '#F57C00',
  PIN: '#FF9800',
  MEMORY: '#9C27B0',
  IO: '#E53935',
  GATE: '#1976D2',
  TEXT: '#212529',
};

interface ComponentDimensions {
  width: number; // in grid units
  height: number;
}

/**
 * Get component dimensions in grid units
 */
export function getComponentDimensions(type: string): ComponentDimensions {
  const t = type.toLowerCase();

  // Gates - 4x4 for most, 3x2 for NOT
  if (t.includes('notgate')) return { width: 3, height: 2 };
  if (t.includes('gate') || t.includes('buffer')) return { width: 4, height: 4 };

  // Wiring
  if (t.includes('pin')) return { width: 2, height: 1 };
  if (t.includes('constant')) return { width: 2, height: 1 };
  if (t.includes('clock')) return { width: 2, height: 2 };
  if (t.includes('splitter')) return { width: 2, height: 4 };
  if (t.includes('tunnel')) return { width: 2, height: 1 };
  if (t.includes('probe')) return { width: 2, height: 1 };
  if (t.includes('ground') || t.includes('power')) return { width: 2, height: 2 };
  if (t.includes('transistor')) return { width: 3, height: 3 };

  // Memory
  if (t.includes('register')) return { width: 4, height: 4 };
  if (t.includes('ram') || t.includes('rom')) return { width: 5, height: 6 };
  if (t.includes('flipflop')) return { width: 3, height: 4 };

  // Plexers
  if (t.includes('mux') || t.includes('demux')) return { width: 3, height: 5 };
  if (t.includes('decoder') || t.includes('encoder')) return { width: 3, height: 4 };

  // Arithmetic
  if (t.includes('adder') || t.includes('subtractor')) return { width: 4, height: 4 };
  if (t.includes('multiplier') || t.includes('divider')) return { width: 4, height: 4 };
  if (t.includes('comparator')) return { width: 4, height: 4 };
  if (t.includes('shifter') || t.includes('negator')) return { width: 4, height: 3 };
  if (t.includes('bitextender')) return { width: 3, height: 3 };
  if (t.includes('random')) return { width: 3, height: 3 };

  // I/O
  if (t.includes('led')) return { width: 2, height: 2 };
  if (t.includes('button')) return { width: 2, height: 2 };
  if (t.includes('hexdisplay')) return { width: 3, height: 4 };
  if (t.includes('sevensegment')) return { width: 3, height: 5 };
  if (t.includes('ledmatrix')) return { width: 4, height: 4 };

  // Misc
  if (t.includes('text')) return { width: 2, height: 1 };
  if (t.includes('subcircuit')) return { width: 4, height: 3 };

  return { width: 3, height: 2 }; // Default
}

/**
 * Draw an AND gate shape
 */
function drawAndGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  ctx.beginPath();

  // Left edge (straight line)
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + height);

  // Bottom edge
  ctx.lineTo(x + width * 0.5, y + height);

  // Right side (curved arc)
  ctx.arc(x + width * 0.5, y + height / 2, height / 2, Math.PI / 2, -Math.PI / 2, false);

  // Top edge
  ctx.lineTo(x, y);

  ctx.closePath();
}

/**
 * Draw an OR gate shape
 */
function drawOrGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  ctx.beginPath();

  // Curved input side
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + width * 0.25, y + height / 2, x, y + height);

  // Bottom curve to output
  ctx.quadraticCurveTo(x + width * 0.66, y + height, x + width, y + height / 2);

  // Top curve back to start
  ctx.quadraticCurveTo(x + width * 0.66, y, x, y);

  ctx.closePath();
}

/**
 * Draw a NOT gate shape (triangle with bubble)
 */
function drawNotGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  const bubbleRadius = width * 0.1;

  ctx.beginPath();

  // Triangle
  ctx.moveTo(x, y);
  ctx.lineTo(x + width - bubbleRadius * 2, y + height / 2);
  ctx.lineTo(x, y + height);
  ctx.closePath();

  ctx.fill();
  ctx.stroke();

  // Output bubble
  ctx.beginPath();
  ctx.arc(x + width - bubbleRadius, y + height / 2, bubbleRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

/**
 * Draw a XOR gate shape (OR gate with extra curved line at input)
 */
function drawXorGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  // Draw the OR gate shape first
  drawOrGate(ctx, x + 3, y, width - 3, height);

  // Add the extra input curve
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + width * 0.2, y + height / 2, x, y + height);
  ctx.stroke();
}

/**
 * Draw input ports on left side
 */
function drawInputPorts(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  numInputs: number,
  portRadius: number = 3
) {
  ctx.fillStyle = '#666666';
  const spacing = height / (numInputs + 1);

  for (let i = 0; i < numInputs; i++) {
    ctx.beginPath();
    ctx.arc(x, y + spacing * (i + 1), portRadius, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw output port on right side
 */
function drawOutputPort(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  portRadius: number = 3
) {
  ctx.fillStyle = '#666666';
  ctx.beginPath();
  ctx.arc(x, y + height / 2, portRadius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw a Pin component
 */
function drawPin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  isInput: boolean,
  isSelected: boolean
) {
  ctx.fillStyle = isSelected ? COMPONENT_COLORS.SELECTED_FILL : '#FFFFCC';
  ctx.strokeStyle = isSelected ? COMPONENT_COLORS.SELECTED_STROKE : COMPONENT_COLORS.PIN;
  ctx.lineWidth = isSelected ? 2 : 1;

  // Draw pin as rounded rectangle
  const radius = 3;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Draw direction indicator
  ctx.fillStyle = COMPONENT_COLORS.STROKE;
  if (isInput) {
    // Arrow pointing into circuit (right)
    ctx.beginPath();
    ctx.moveTo(x + width - 5, y + height / 2 - 3);
    ctx.lineTo(x + width - 2, y + height / 2);
    ctx.lineTo(x + width - 5, y + height / 2 + 3);
    ctx.fill();
  } else {
    // Arrow pointing out of circuit (right)
    ctx.beginPath();
    ctx.moveTo(x + 2, y + height / 2 - 3);
    ctx.lineTo(x + 5, y + height / 2);
    ctx.lineTo(x + 2, y + height / 2 + 3);
    ctx.fill();
  }
}

/**
 * Draw an LED component
 */
function drawLED(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  isOn: boolean,
  isSelected: boolean
) {
  // LED body
  ctx.fillStyle = isOn ? '#FF0000' : '#444444';
  ctx.strokeStyle = isSelected ? COMPONENT_COLORS.SELECTED_STROKE : COMPONENT_COLORS.STROKE;
  ctx.lineWidth = isSelected ? 2 : 1;

  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, Math.min(width, height) / 2 - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // LED highlight when on
  if (isOn) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.arc(x + width / 2 - 2, y + height / 2 - 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw a Button component
 */
function drawButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  isPressed: boolean,
  isSelected: boolean
) {
  ctx.fillStyle = isPressed ? '#FFFFFF' : '#666666';
  ctx.strokeStyle = isSelected ? COMPONENT_COLORS.SELECTED_STROKE : COMPONENT_COLORS.STROKE;
  ctx.lineWidth = isSelected ? 2 : 1;

  // Button body
  ctx.fillRect(x + 3, y + 3, width - 6, height - 6);
  ctx.strokeRect(x + 3, y + 3, width - 6, height - 6);

  // 3D effect when not pressed
  if (!isPressed) {
    ctx.strokeStyle = '#AAAAAA';
    ctx.beginPath();
    ctx.moveTo(x + 3, y + height - 3);
    ctx.lineTo(x + width - 3, y + height - 3);
    ctx.lineTo(x + width - 3, y + 3);
    ctx.stroke();
  }
}

/**
 * Draw a generic rectangular component
 */
function drawRectComponent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  isSelected: boolean
) {
  ctx.fillStyle = isSelected ? COMPONENT_COLORS.SELECTED_FILL : COMPONENT_COLORS.FILL;
  ctx.strokeStyle = isSelected ? COMPONENT_COLORS.SELECTED_STROKE : color;
  ctx.lineWidth = isSelected ? 2 : 1;

  ctx.fillRect(x, y, width, height);
  ctx.strokeRect(x, y, width, height);
}

/**
 * Main component rendering function
 */
export function renderComponent(
  ctx: CanvasRenderingContext2D,
  type: string,
  x: number, // grid units
  y: number,
  name: string,
  isSelected: boolean,
  state?: { value?: number; isInput?: boolean; isPressed?: boolean }
) {
  const dims = getComponentDimensions(type);
  const screenX = x * GRID_SIZE;
  const screenY = y * GRID_SIZE;
  const screenW = dims.width * GRID_SIZE;
  const screenH = dims.height * GRID_SIZE;

  const t = type.toLowerCase();

  // Set default styles
  ctx.fillStyle = isSelected ? COMPONENT_COLORS.SELECTED_FILL : COMPONENT_COLORS.FILL;
  ctx.strokeStyle = isSelected ? COMPONENT_COLORS.SELECTED_STROKE : COMPONENT_COLORS.STROKE;
  ctx.lineWidth = isSelected ? 2 : 1;

  // Render based on component type
  if (t.includes('andgate')) {
    drawAndGate(ctx, screenX, screenY, screenW, screenH);
    ctx.fill();
    ctx.stroke();
    drawInputPorts(ctx, screenX, screenY, screenH, 2);
    drawOutputPort(ctx, screenX + screenW, screenY, screenH);
  } else if (t.includes('orgate') && !t.includes('xor') && !t.includes('nor')) {
    drawOrGate(ctx, screenX, screenY, screenW, screenH);
    ctx.fill();
    ctx.stroke();
    drawInputPorts(ctx, screenX, screenY, screenH, 2);
    drawOutputPort(ctx, screenX + screenW, screenY, screenH);
  } else if (t.includes('xorgate') || t.includes('xnorgate')) {
    ctx.fillStyle = isSelected ? COMPONENT_COLORS.SELECTED_FILL : COMPONENT_COLORS.FILL;
    drawXorGate(ctx, screenX, screenY, screenW, screenH);
    ctx.fill();
    ctx.stroke();
    drawInputPorts(ctx, screenX, screenY, screenH, 2);
    drawOutputPort(ctx, screenX + screenW, screenY, screenH);
  } else if (t.includes('nandgate') || t.includes('norgate')) {
    // NAND/NOR: draw AND/OR with output bubble
    if (t.includes('nand')) {
      drawAndGate(ctx, screenX, screenY, screenW - 6, screenH);
    } else {
      drawOrGate(ctx, screenX, screenY, screenW - 6, screenH);
    }
    ctx.fill();
    ctx.stroke();
    // Output bubble
    ctx.beginPath();
    ctx.arc(screenX + screenW - 3, screenY + screenH / 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawInputPorts(ctx, screenX, screenY, screenH, 2);
    drawOutputPort(ctx, screenX + screenW, screenY, screenH);
  } else if (t.includes('notgate')) {
    drawNotGate(ctx, screenX, screenY, screenW, screenH);
    drawInputPorts(ctx, screenX, screenY, screenH, 1);
    drawOutputPort(ctx, screenX + screenW, screenY, screenH);
  } else if (t.includes('pin')) {
    const isInput = state?.isInput ?? true;
    drawPin(ctx, screenX, screenY, screenW, screenH, isInput, isSelected);
  } else if (t.includes('led')) {
    const isOn = (state?.value ?? 0) > 0;
    drawLED(ctx, screenX, screenY, screenW, screenH, isOn, isSelected);
  } else if (t.includes('button')) {
    const isPressed = state?.isPressed ?? false;
    drawButton(ctx, screenX, screenY, screenW, screenH, isPressed, isSelected);
    drawOutputPort(ctx, screenX + screenW, screenY, screenH);
  } else if (t.includes('tunnel')) {
    // Tunnel - trapezoid shape pointing right
    ctx.fillStyle = isSelected ? COMPONENT_COLORS.SELECTED_FILL : '#CCFFCC';
    ctx.strokeStyle = isSelected ? COMPONENT_COLORS.SELECTED_STROKE : COMPONENT_COLORS.PIN;
    ctx.lineWidth = isSelected ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(screenX, screenY);
    ctx.lineTo(screenX + screenW * 0.7, screenY);
    ctx.lineTo(screenX + screenW, screenY + screenH / 2);
    ctx.lineTo(screenX + screenW * 0.7, screenY + screenH);
    ctx.lineTo(screenX, screenY + screenH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (t.includes('probe')) {
    // Probe - circle with label display
    ctx.fillStyle = isSelected ? COMPONENT_COLORS.SELECTED_FILL : '#FFFFCC';
    ctx.strokeStyle = isSelected ? COMPONENT_COLORS.SELECTED_STROKE : COMPONENT_COLORS.PIN;
    ctx.lineWidth = isSelected ? 2 : 1;
    ctx.beginPath();
    ctx.arc(screenX + screenW / 2, screenY + screenH / 2, Math.min(screenW, screenH) / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Show value if available
    if (state?.value !== undefined) {
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.value.toString(16).toUpperCase(), screenX + screenW / 2, screenY + screenH / 2);
    }
  } else if (t.includes('clock')) {
    // Clock - square with wave symbol
    drawRectComponent(ctx, screenX, screenY, screenW, screenH, COMPONENT_COLORS.PIN, isSelected);
    ctx.strokeStyle = COMPONENT_COLORS.STROKE;
    ctx.beginPath();
    ctx.moveTo(screenX + 4, screenY + screenH / 2 + 3);
    ctx.lineTo(screenX + 4, screenY + screenH / 2 - 3);
    ctx.lineTo(screenX + screenW / 2, screenY + screenH / 2 - 3);
    ctx.lineTo(screenX + screenW / 2, screenY + screenH / 2 + 3);
    ctx.lineTo(screenX + screenW - 4, screenY + screenH / 2 + 3);
    ctx.stroke();
    drawOutputPort(ctx, screenX + screenW, screenY, screenH);
  } else if (t.includes('register')) {
    drawRectComponent(ctx, screenX, screenY, screenW, screenH, COMPONENT_COLORS.MEMORY, isSelected);
    // Clock input indicator
    ctx.strokeStyle = COMPONENT_COLORS.STROKE;
    ctx.beginPath();
    ctx.moveTo(screenX + screenW / 2 - 3, screenY + screenH);
    ctx.lineTo(screenX + screenW / 2, screenY + screenH - 5);
    ctx.lineTo(screenX + screenW / 2 + 3, screenY + screenH);
    ctx.stroke();
  } else if (t.includes('ram') || t.includes('rom')) {
    drawRectComponent(ctx, screenX, screenY, screenW, screenH, COMPONENT_COLORS.MEMORY, isSelected);
  } else if (t.includes('flipflop')) {
    drawRectComponent(ctx, screenX, screenY, screenW, screenH, COMPONENT_COLORS.MEMORY, isSelected);
    // Clock indicator
    ctx.strokeStyle = COMPONENT_COLORS.STROKE;
    ctx.beginPath();
    ctx.moveTo(screenX, screenY + screenH * 0.7 - 3);
    ctx.lineTo(screenX + 5, screenY + screenH * 0.7);
    ctx.lineTo(screenX, screenY + screenH * 0.7 + 3);
    ctx.stroke();
  } else if (t.includes('mux') || t.includes('demux')) {
    // Trapezoid shape for mux/demux
    ctx.beginPath();
    ctx.moveTo(screenX, screenY);
    ctx.lineTo(screenX + screenW, screenY + 5);
    ctx.lineTo(screenX + screenW, screenY + screenH - 5);
    ctx.lineTo(screenX, screenY + screenH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (t.includes('hexdisplay') || t.includes('sevensegment')) {
    drawRectComponent(ctx, screenX, screenY, screenW, screenH, COMPONENT_COLORS.IO, isSelected);
    // Seven segment pattern
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    const segW = screenW * 0.6;
    const segH = screenH * 0.15;
    const cx = screenX + screenW / 2;
    // Top segment
    ctx.strokeRect(cx - segW / 2, screenY + 5, segW, segH);
  } else {
    // Default rectangular component
    let color = COMPONENT_COLORS.GATE;
    if (t.includes('adder') || t.includes('subtractor') || t.includes('mult') || t.includes('div')) {
      color = COMPONENT_COLORS.GATE;
    }
    drawRectComponent(ctx, screenX, screenY, screenW, screenH, color, isSelected);
  }

  // Draw component label with better visibility
  ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Draw text shadow for better contrast
  ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  ctx.fillStyle = '#212529';
  ctx.fillText(name, screenX + screenW / 2, screenY + screenH / 2);

  // Reset shadow
  ctx.shadowBlur = 0;
}

/**
 * Render a wire segment
 */
export function renderWire(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  isHorizontal: boolean,
  wireState: 'one' | 'zero' | 'z' | 'error' | 'unknown' = 'unknown'
) {
  const screenX = x * GRID_SIZE;
  const screenY = y * GRID_SIZE;
  const screenLen = length * GRID_SIZE;

  // Set wire color based on state
  switch (wireState) {
    case 'one':
      ctx.strokeStyle = WIRE_COLORS.ONE;
      break;
    case 'zero':
      ctx.strokeStyle = WIRE_COLORS.ZERO;
      break;
    case 'z':
      ctx.strokeStyle = WIRE_COLORS.Z_1BIT;
      break;
    case 'error':
      ctx.strokeStyle = WIRE_COLORS.SHORT;
      break;
    default:
      ctx.strokeStyle = WIRE_COLORS.DEFAULT;
  }

  ctx.lineWidth = 2;
  ctx.beginPath();

  if (isHorizontal) {
    ctx.moveTo(screenX, screenY);
    ctx.lineTo(screenX + screenLen, screenY);
  } else {
    ctx.moveTo(screenX, screenY);
    ctx.lineTo(screenX, screenY + screenLen);
  }

  ctx.stroke();
}
