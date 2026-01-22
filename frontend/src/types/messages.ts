export const MessageType = {
  // Client -> Server
  CONNECT: 'CONNECT',
  DISCONNECT: 'DISCONNECT',
  LOAD_FILE: 'LOAD_FILE',
  SAVE_FILE: 'SAVE_FILE',
  STEP: 'STEP',
  STEP_ALL: 'STEP_ALL',
  RESET: 'RESET',
  TICK_CLOCK: 'TICK_CLOCK',
  START_CLOCK: 'START_CLOCK',
  STOP_CLOCK: 'STOP_CLOCK',
  SET_PIN_VALUE: 'SET_PIN_VALUE',
  PRESS_BUTTON: 'PRESS_BUTTON',
  ADD_COMPONENT: 'ADD_COMPONENT',
  REMOVE_COMPONENT: 'REMOVE_COMPONENT',
  MOVE_COMPONENT: 'MOVE_COMPONENT',
  UPDATE_COMPONENT: 'UPDATE_COMPONENT',
  ADD_WIRE: 'ADD_WIRE',
  REMOVE_WIRE: 'REMOVE_WIRE',
  CREATE_CIRCUIT: 'CREATE_CIRCUIT',
  DELETE_CIRCUIT: 'DELETE_CIRCUIT',
  SELECT_CIRCUIT: 'SELECT_CIRCUIT',

  // Server -> Client
  CONNECTED: 'CONNECTED',
  DISCONNECTED: 'DISCONNECTED',
  STATE_UPDATE: 'STATE_UPDATE',
  CIRCUIT_SYNC: 'CIRCUIT_SYNC',
  COMPONENT_ADDED: 'COMPONENT_ADDED',
  COMPONENT_REMOVED: 'COMPONENT_REMOVED',
  WIRE_ADDED: 'WIRE_ADDED',
  WIRE_REMOVED: 'WIRE_REMOVED',
  FILE_LOADED: 'FILE_LOADED',
  FILE_SAVED: 'FILE_SAVED',
  CLOCK_TICK: 'CLOCK_TICK',
  ERROR: 'ERROR',
} as const;

export type MessageTypeValue = (typeof MessageType)[keyof typeof MessageType];

export interface ClientMessage {
  type: MessageTypeValue;
  circuitName?: string;
  payload?: Record<string, unknown>;
}

export interface ServerMessage {
  type: MessageTypeValue;
  sessionId?: string;
  timestamp: number;
  payload: Record<string, unknown>;
}
