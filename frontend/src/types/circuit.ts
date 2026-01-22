export interface CircuitFile {
  version: string;
  globalBitSize: number;
  clockSpeed: number;
  circuits: CircuitInfo[];
}

export interface CircuitInfo {
  name: string;
  components: ComponentInfo[];
  wires: WireInfo[];
}

export interface ComponentInfo {
  name: string; // Peer class name
  x: number;
  y: number;
  properties: Record<string, string>;
}

export interface WireInfo {
  x: number;
  y: number;
  length: number;
  isHorizontal: boolean;
}

export interface PinState {
  name: string;
  isInput: boolean;
  bitSize: number;
  value: string;
  numericValue?: number;
}

// Backend sends pins as an array, not a Record
export interface CircuitState {
  pins: PinState[];
}

export interface WireEntry {
  circuit: string;
  x: number;
  y: number;
  length: number;
  isHorizontal: boolean;
}

// Wire state from backend state updates
export interface WireStateEntry {
  circuit: string;
  x: number;
  y: number;
  state: 'one' | 'zero' | 'z' | 'error' | 'unknown';
}

export interface LoadResult {
  success: boolean;
  circuits: string[];
  components: ComponentEntry[];
  wires: WireEntry[];
  warnings: string[];
  version: string;
}

// Backend sends ComponentEntry with 'circuit' field, not 'circuitName'
export interface ComponentEntry {
  circuit: string; // circuit name from backend
  name: string; // component instance name (label or generated)
  type: string; // peer class name
  x: number;
  y: number;
  properties?: Record<string, string>;
}

// Extended entry for frontend use with additional fields
export interface ComponentEntryExtended extends ComponentEntry {
  id: string; // generated on frontend
}

export type WireValueState = '0' | '1' | 'x' | 'z';

export interface WireValue {
  bits: WireValueState[];
  numericValue?: number;
}
