import type { ClientMessage, ServerMessage, MessageTypeValue } from '../types/messages';
import { MessageType } from '../types/messages';

type MessageHandler = (message: ServerMessage) => void;

class WebSocketClient {
  private socket: WebSocket | null = null;
  private messageHandlers: Map<MessageTypeValue, MessageHandler[]> = new Map();
  private globalHandlers: MessageHandler[] = [];
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(url: string = 'ws://localhost:8080/ws/simulation'): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }

      this.socket = new WebSocket(url);

      this.socket.onopen = () => {
        console.log('WebSocket connected');
        this.reconnectAttempts = 0;
        resolve();
      };

      this.socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        reject(error);
      };

      this.socket.onclose = () => {
        console.log('WebSocket disconnected');
        this.handleDisconnect();
      };

      this.socket.onmessage = (event) => {
        try {
          const message: ServerMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (err) {
          console.error('Failed to parse message:', err);
        }
      };
    });
  }

  private handleDisconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Reconnecting... attempt ${this.reconnectAttempts}`);
      setTimeout(() => this.connect(), this.reconnectDelay * this.reconnectAttempts);
    }
  }

  private handleMessage(message: ServerMessage) {
    // Call global handlers
    this.globalHandlers.forEach(handler => handler(message));

    // Call type-specific handlers
    const handlers = this.messageHandlers.get(message.type);
    if (handlers) {
      handlers.forEach(handler => handler(message));
    }
  }

  disconnect() {
    this.maxReconnectAttempts = 0; // Prevent reconnection
    this.socket?.close();
    this.socket = null;
  }

  send(message: ClientMessage) {
    if (this.socket?.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }
    this.socket.send(JSON.stringify(message));
  }

  on(type: MessageTypeValue, handler: MessageHandler) {
    const handlers = this.messageHandlers.get(type) || [];
    handlers.push(handler);
    this.messageHandlers.set(type, handlers);
    return () => this.off(type, handler);
  }

  off(type: MessageTypeValue, handler: MessageHandler) {
    const handlers = this.messageHandlers.get(type);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index !== -1) handlers.splice(index, 1);
    }
  }

  onMessage(handler: MessageHandler) {
    this.globalHandlers.push(handler);
    return () => {
      const index = this.globalHandlers.indexOf(handler);
      if (index !== -1) this.globalHandlers.splice(index, 1);
    };
  }

  isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  // Convenience methods
  loadFile(fileContent: string) {
    this.send({ type: MessageType.LOAD_FILE, payload: { fileContent } });
  }

  step() {
    this.send({ type: MessageType.STEP });
  }

  stepAll() {
    this.send({ type: MessageType.STEP_ALL });
  }

  reset() {
    this.send({ type: MessageType.RESET });
  }

  tickClock() {
    this.send({ type: MessageType.TICK_CLOCK });
  }

  startClock(frequencyHz: number = 1) {
    this.send({ type: MessageType.START_CLOCK, payload: { frequencyHz } });
  }

  stopClock() {
    this.send({ type: MessageType.STOP_CLOCK });
  }

  setPinValue(circuitName: string, componentId: string, value: number) {
    this.send({
      type: MessageType.SET_PIN_VALUE,
      circuitName,
      payload: { componentId, value },
    });
  }

  pressButton(circuitName: string, componentId: string, pressed: boolean) {
    this.send({
      type: MessageType.PRESS_BUTTON,
      circuitName,
      payload: { componentId, pressed },
    });
  }

  selectCircuit(circuitName: string) {
    this.send({
      type: MessageType.SELECT_CIRCUIT,
      payload: { circuitName },
    });
  }

  addComponent(circuitName: string, componentType: string, x: number, y: number, properties?: Record<string, unknown>) {
    this.send({
      type: MessageType.ADD_COMPONENT,
      circuitName,
      payload: { componentType, x, y, properties },
    });
  }

  removeComponent(circuitName: string, componentId: string) {
    this.send({
      type: MessageType.REMOVE_COMPONENT,
      circuitName,
      payload: { componentId },
    });
  }
}

export const wsClient = new WebSocketClient();
