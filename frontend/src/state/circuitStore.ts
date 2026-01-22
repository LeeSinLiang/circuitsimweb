import { create } from 'zustand';
import type { CircuitFile, CircuitState, ComponentEntry, LoadResult, WireEntry, WireStateEntry } from '../types/circuit';
import { wsClient } from '../api/websocket';
import { MessageType } from '../types/messages';
import type { ServerMessage } from '../types/messages';

// Track whether handlers have been registered to avoid duplicates
let handlersRegistered = false;

interface CircuitStore {
  // Connection state
  connected: boolean;
  sessionId: string | null;

  // Circuit data
  circuitFile: CircuitFile | null;
  currentCircuit: string | null;
  circuits: string[];
  components: ComponentEntry[];
  wires: WireEntry[];

  // Simulation state
  circuitStates: Record<string, CircuitState>;
  wireStates: WireStateEntry[];
  clockRunning: boolean;
  clockTickCount: number;

  // UI state
  selectedComponents: string[];
  pressedButtons: Set<string>; // Track locally pressed buttons for immediate visual feedback
  tool: 'select' | 'wire' | 'component';
  componentToPlace: string | null;

  // Actions
  connect: () => Promise<void>;
  disconnect: () => void;
  loadFile: (content: string) => void;
  setCurrentCircuit: (name: string) => void;
  step: () => void;
  stepAll: () => void;
  reset: () => void;
  tickClock: () => void;
  startClock: (hz: number) => void;
  stopClock: () => void;
  setPinValue: (circuitName: string, pinName: string, value: number) => void;
  pressButton: (circuitName: string, buttonName: string, pressed: boolean) => void;
  togglePinValue: (circuitName: string, pinName: string) => void;
  setTool: (tool: 'select' | 'wire' | 'component') => void;
  setComponentToPlace: (component: string | null) => void;
  setDragComponent: (componentType: string | null) => void;
  selectComponent: (componentId: string, addToSelection?: boolean) => void;
  clearSelection: () => void;
  addComponent: (componentType: string, x: number, y: number) => void;
}

export const useCircuitStore = create<CircuitStore>((set, _get) => ({
  // Initial state
  connected: false,
  sessionId: null,
  circuitFile: null,
  currentCircuit: null,
  circuits: [],
  components: [],
  wires: [],
  circuitStates: {},
  wireStates: [],
  clockRunning: false,
  clockTickCount: 0,
  selectedComponents: [],
  pressedButtons: new Set<string>(),
  tool: 'select',
  componentToPlace: null,

  // Actions
  connect: async () => {
    // Set up message handlers BEFORE connecting, but only once
    if (!handlersRegistered) {
      handlersRegistered = true;

      wsClient.on(MessageType.CONNECTED, (msg: ServerMessage) => {
        set({
          connected: true,
          sessionId: msg.sessionId || null,
        });
      });

      wsClient.on(MessageType.FILE_LOADED, (msg: ServerMessage) => {
        const result = msg.payload.result as LoadResult;
        if (result?.success) {
          set({
            circuits: result.circuits,
            components: result.components,
            wires: result.wires || [],
            currentCircuit: result.circuits[0] || null,
          });
        }
      });

      wsClient.on(MessageType.STATE_UPDATE, (msg: ServerMessage) => {
        const state = msg.payload.state as Record<string, CircuitState>;
        const wireStates = msg.payload.wireStates as WireStateEntry[] | undefined;
        if (state) {
          set({
            circuitStates: state,
            wireStates: wireStates || [],
          });
        }
      });

      wsClient.on(MessageType.CLOCK_TICK, (msg: ServerMessage) => {
        set({
          clockTickCount: msg.payload.tickCount as number,
        });
      });

      wsClient.on(MessageType.ERROR, (msg: ServerMessage) => {
        console.error('Server error:', msg.payload.message);
      });

      wsClient.on(MessageType.COMPONENT_ADDED, (msg: ServerMessage) => {
        const { circuit, name, type, x, y, properties } = msg.payload as {
          circuit: string;
          name: string;
          type: string;
          x: number;
          y: number;
          properties: Record<string, string>;
        };
        console.log('Component added:', name, 'at', x, y);
        set((state) => ({
          components: [
            ...state.components,
            { circuit, name, type, x, y, properties: properties || {} },
          ],
        }));
      });

      // Listen for disconnection
      wsClient.onMessage((msg: ServerMessage) => {
        if (msg.type === MessageType.DISCONNECTED) {
          set({ connected: false });
        }
      });
    }

    // Now connect - this may fail initially but handlers are ready for reconnect
    try {
      await wsClient.connect();
      // If connect succeeds, connected state will be set by CONNECTED message handler
    } catch (error) {
      console.log('Initial WebSocket connection failed, will retry automatically');
      // Don't set connected: true here - let the CONNECTED message handler do it
    }
  },

  disconnect: () => {
    wsClient.disconnect();
    set({
      connected: false,
      sessionId: null,
      circuits: [],
      components: [],
      wires: [],
      circuitStates: {},
    });
  },

  loadFile: (content: string) => {
    wsClient.loadFile(content);
  },

  setCurrentCircuit: (name: string) => {
    set({ currentCircuit: name });
    wsClient.selectCircuit(name);
  },

  step: () => wsClient.step(),
  stepAll: () => wsClient.stepAll(),
  reset: () => {
    wsClient.reset();
    set({ clockTickCount: 0 });
  },

  tickClock: () => wsClient.tickClock(),

  startClock: (hz: number) => {
    wsClient.startClock(hz);
    set({ clockRunning: true });
  },

  stopClock: () => {
    wsClient.stopClock();
    set({ clockRunning: false });
  },

  setPinValue: (circuitName: string, pinName: string, value: number) => {
    wsClient.setPinValue(circuitName, pinName, value);
  },

  pressButton: (circuitName: string, buttonName: string, pressed: boolean) => {
    // Track locally for immediate visual feedback
    set((state) => {
      const newPressed = new Set(state.pressedButtons);
      if (pressed) {
        newPressed.add(buttonName);
      } else {
        newPressed.delete(buttonName);
      }
      return { pressedButtons: newPressed };
    });
    wsClient.pressButton(circuitName, buttonName, pressed);
  },

  togglePinValue: (circuitName: string, pinName: string) => {
    const state = _get();
    const circuitState = state.circuitStates[circuitName];
    if (!circuitState?.pins) return;

    const pin = circuitState.pins.find((p) => p.name === pinName);
    if (pin && !pin.isInput) {
      // Toggle between 0 and 1 for 1-bit pins, or increment for multi-bit
      const maxVal = (1 << pin.bitSize) - 1;
      const newVal = pin.bitSize === 1 ? (pin.numericValue ? 0 : 1) : ((pin.numericValue ?? 0) + 1) % (maxVal + 1);
      wsClient.setPinValue(circuitName, pinName, newVal);
    }
  },

  setTool: (tool) => set({ tool }),
  setComponentToPlace: (component) => set({ componentToPlace: component }),
  setDragComponent: (componentType) => set({ componentToPlace: componentType, tool: 'component' }),

  selectComponent: (componentId: string, addToSelection = false) => {
    set((state) => ({
      selectedComponents: addToSelection
        ? [...state.selectedComponents, componentId]
        : [componentId],
    }));
  },

  clearSelection: () => set({ selectedComponents: [] }),

  addComponent: (componentType: string, x: number, y: number) => {
    const state = _get();
    // If no circuit is selected, create a default one
    let circuitName = state.currentCircuit;
    if (!circuitName) {
      circuitName = 'main';
      set((s) => ({
        currentCircuit: circuitName,
        circuits: s.circuits.includes(circuitName!) ? s.circuits : [...s.circuits, circuitName!],
      }));
    }
    wsClient.addComponent(circuitName, componentType, x, y);
  },
}));
