package com.circuitsimweb.websocket;

import com.circuitsimweb.adapter.CircuitLoader;
import com.circuitsimweb.adapter.ComponentFactory;
import com.circuitsimweb.adapter.SimulatorAdapter;
import com.circuitsimweb.websocket.message.ClientMessage;
import com.circuitsimweb.websocket.message.MessageType;
import com.circuitsimweb.websocket.message.ServerMessage;
import com.google.gson.Gson;
import com.ra4king.circuitsim.simulator.Circuit;
import com.ra4king.circuitsim.simulator.WireValue;
import com.ra4king.circuitsim.simulator.components.wiring.Pin;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

@Component
public class SimulationWebSocketHandler extends TextWebSocketHandler {
    private static final Logger log = LoggerFactory.getLogger(SimulationWebSocketHandler.class);
    private static final Gson gson = new Gson();

    private final SessionManager sessionManager;
    private final ScheduledExecutorService clockExecutor = Executors.newScheduledThreadPool(4);
    private final Map<String, ScheduledFuture<?>> clockTasks = new HashMap<>();

    public SimulationWebSocketHandler(SessionManager sessionManager) {
        this.sessionManager = sessionManager;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        SimulationSession simSession = sessionManager.createSession(session);
        log.info("WebSocket connected: {}", simSession.getSessionId());

        // Send connected message
        sendMessage(session, ServerMessage.connected(simSession.getSessionId(), null));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String sessionId = session.getId();
        stopClock(sessionId);
        sessionManager.removeSession(session);
        log.info("WebSocket disconnected: {} - {}", sessionId, status);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        SimulationSession simSession = sessionManager.getSessionByWebSocket(session);
        if (simSession == null) {
            log.warn("No session found for WebSocket: {}", session.getId());
            return;
        }

        try {
            ClientMessage clientMsg = gson.fromJson(message.getPayload(), ClientMessage.class);
            handleClientMessage(simSession, clientMsg);
        } catch (Exception e) {
            log.error("Error handling message: {}", e.getMessage(), e);
            sendMessage(session, ServerMessage.error("PARSE_ERROR", e.getMessage()));
        }
    }

    private void handleClientMessage(SimulationSession session, ClientMessage msg) throws IOException {
        log.debug("Handling message type: {} for session: {}", msg.getType(), session.getSessionId());

        switch (msg.getType()) {
            case LOAD_FILE:
                handleLoadFile(session, msg);
                break;
            case STEP:
                handleStep(session);
                break;
            case STEP_ALL:
                handleStepAll(session);
                break;
            case RESET:
                handleReset(session);
                break;
            case TICK_CLOCK:
                handleTickClock(session);
                break;
            case START_CLOCK:
                handleStartClock(session, msg);
                break;
            case STOP_CLOCK:
                handleStopClock(session);
                break;
            case SET_PIN_VALUE:
                handleSetPinValue(session, msg);
                break;
            case PRESS_BUTTON:
                handlePressButton(session, msg);
                break;
            case ADD_COMPONENT:
                handleAddComponent(session, msg);
                break;
            case REMOVE_COMPONENT:
                handleRemoveComponent(session, msg);
                break;
            case SELECT_CIRCUIT:
                handleSelectCircuit(session, msg);
                break;
            default:
                log.warn("Unhandled message type: {}", msg.getType());
        }
    }

    private void handleLoadFile(SimulationSession session, ClientMessage msg) throws IOException {
        String fileContent = msg.getString("fileContent");
        if (fileContent == null) {
            sendMessage(session, ServerMessage.error("INVALID_REQUEST", "Missing fileContent"));
            return;
        }

        SimulatorAdapter simulator = session.getSimulator();
        simulator.clear();

        CircuitLoader loader = new CircuitLoader(simulator);
        CircuitLoader.LoadResult result = loader.loadFromJson(fileContent);

        if (result.isSuccess()) {
            // Store wire entries for state updates
            session.setWireEntries(result.getWires());
            sendMessage(session, ServerMessage.fileLoaded(true, resultToMap(result)));
            // Send initial state
            broadcastStateUpdate(session);
        } else {
            sendMessage(session, ServerMessage.error("LOAD_ERROR", result.getError()));
        }
    }

    private void handleStep(SimulationSession session) throws IOException {
        SimulatorAdapter simulator = session.getSimulator();
        boolean hasMore = simulator.step();

        Map<String, Object> response = new HashMap<>();
        response.put("hasMoreUpdates", hasMore);
        response.put("state", getCircuitStates(simulator));

        sendMessage(session, ServerMessage.stateUpdate(response));
    }

    private void handleStepAll(SimulationSession session) throws IOException {
        SimulatorAdapter simulator = session.getSimulator();
        simulator.stepAll();
        broadcastStateUpdate(session);
    }

    private void handleReset(SimulationSession session) throws IOException {
        SimulatorAdapter simulator = session.getSimulator();
        simulator.reset();
        session.resetClockTick();
        broadcastStateUpdate(session);
    }

    private void handleTickClock(SimulationSession session) throws IOException {
        SimulatorAdapter simulator = session.getSimulator();
        simulator.tickClock();
        simulator.stepAll();

        long tickCount = session.incrementClockTick();
        sendMessage(session, ServerMessage.clockTick(tickCount, tickCount % 2 == 1));
        broadcastStateUpdate(session);
    }

    private void handleStartClock(SimulationSession session, ClientMessage msg) throws IOException {
        Integer frequencyHz = msg.getInt("frequencyHz");
        if (frequencyHz == null || frequencyHz <= 0) {
            frequencyHz = 1;
        }

        stopClock(session.getSessionId());

        long periodMs = 1000 / (frequencyHz * 2); // Half period for toggle
        session.setClockRunning(true);

        ScheduledFuture<?> task = clockExecutor.scheduleAtFixedRate(() -> {
            try {
                if (session.isClockRunning() && session.isOpen()) {
                    handleTickClock(session);
                } else {
                    stopClock(session.getSessionId());
                }
            } catch (Exception e) {
                log.error("Clock tick error: {}", e.getMessage());
            }
        }, 0, Math.max(10, periodMs), TimeUnit.MILLISECONDS);

        clockTasks.put(session.getSessionId(), task);
        log.info("Started clock at {}Hz for session {}", frequencyHz, session.getSessionId());
    }

    private void handleStopClock(SimulationSession session) throws IOException {
        stopClock(session.getSessionId());
        session.setClockRunning(false);
        log.info("Stopped clock for session {}", session.getSessionId());
    }

    private void stopClock(String sessionId) {
        ScheduledFuture<?> task = clockTasks.remove(sessionId);
        if (task != null) {
            task.cancel(false);
        }
    }

    private void handleSetPinValue(SimulationSession session, ClientMessage msg) throws IOException {
        String circuitName = msg.getCircuitName();
        String pinName = msg.getString("componentId");
        Integer value = msg.getInt("value");

        if (circuitName == null || pinName == null || value == null) {
            sendMessage(session, ServerMessage.error("INVALID_REQUEST", "Missing required fields"));
            return;
        }

        SimulatorAdapter simulator = session.getSimulator();
        Circuit circuit = simulator.getCircuit(circuitName);

        if (circuit == null) {
            sendMessage(session, ServerMessage.error("NOT_FOUND", "Circuit not found: " + circuitName));
            return;
        }

        for (com.ra4king.circuitsim.simulator.Component component : circuit.getComponents()) {
            if (component instanceof Pin && component.getName().equals(pinName)) {
                Pin pin = (Pin) component;
                if (!pin.isInput()) { // Output pins can be set by user
                    WireValue wireValue = WireValue.of(value, pin.getBitSize());
                    pin.setValue(circuit.getTopLevelState(), wireValue);
                    simulator.stepAll();
                    broadcastStateUpdate(session);
                    return;
                }
            }
        }

        sendMessage(session, ServerMessage.error("NOT_FOUND", "Pin not found: " + pinName));
    }

    private void handlePressButton(SimulationSession session, ClientMessage msg) throws IOException {
        String circuitName = msg.getCircuitName();
        String buttonName = msg.getString("componentId");
        Boolean pressed = msg.getBoolean("pressed");

        if (circuitName == null || buttonName == null || pressed == null) {
            sendMessage(session, ServerMessage.error("INVALID_REQUEST", "Missing required fields"));
            return;
        }

        SimulatorAdapter simulator = session.getSimulator();
        Circuit circuit = simulator.getCircuit(circuitName);

        if (circuit == null) {
            sendMessage(session, ServerMessage.error("NOT_FOUND", "Circuit not found: " + circuitName));
            return;
        }

        // Button components are represented as Pins with isInput=false
        for (com.ra4king.circuitsim.simulator.Component component : circuit.getComponents()) {
            if (component instanceof Pin && component.getName().equals(buttonName)) {
                Pin pin = (Pin) component;
                if (!pin.isInput()) {
                    // Set button pressed state (1-bit output pin)
                    WireValue value = WireValue.of(pressed ? 1 : 0, pin.getBitSize());
                    pin.setValue(circuit.getTopLevelState(), value);
                    simulator.stepAll();
                    broadcastStateUpdate(session);
                    return;
                }
            }
        }

        sendMessage(session, ServerMessage.error("NOT_FOUND", "Button not found: " + buttonName));
    }

    private void handleAddComponent(SimulationSession session, ClientMessage msg) throws IOException {
        String circuitName = msg.getCircuitName();
        String componentType = msg.getString("componentType");
        Integer x = msg.getInt("x");
        Integer y = msg.getInt("y");

        if (circuitName == null || componentType == null || x == null || y == null) {
            sendMessage(session, ServerMessage.error("INVALID_REQUEST", "Missing required fields: circuitName, componentType, x, y"));
            return;
        }

        SimulatorAdapter simulator = session.getSimulator();
        Circuit circuit = simulator.getCircuit(circuitName);

        // If circuit doesn't exist, create it
        if (circuit == null) {
            circuit = simulator.createCircuit(circuitName);
            log.info("Created new circuit: {}", circuitName);
        }

        // Check if component type is supported
        if (!ComponentFactory.isSupported(componentType)) {
            sendMessage(session, ServerMessage.error("UNSUPPORTED_COMPONENT", "Component type not supported: " + componentType));
            return;
        }

        // Get optional properties
        Map<String, String> properties = msg.getStringMap("properties");
        if (properties == null) {
            properties = new HashMap<>();
        }

        // Generate unique component name
        String baseName = componentType.substring(componentType.lastIndexOf('.') + 1).replace("Peer", "");
        String componentName = baseName + "_" + x + "_" + y + "_" + System.currentTimeMillis();

        try {
            // Create and add component
            com.ra4king.circuitsim.simulator.Component component =
                ComponentFactory.createComponent(componentType, componentName, properties);
            circuit.addComponent(component);

            // Step simulation to initialize
            simulator.stepAll();

            log.info("Added component {} of type {} to circuit {} at ({}, {})",
                     componentName, componentType, circuitName, x, y);

            // Send component added message
            sendMessage(session, ServerMessage.componentAdded(circuitName, componentName, componentType, x, y, properties));

            // Broadcast state update
            broadcastStateUpdate(session);
        } catch (Exception e) {
            log.error("Failed to add component: {}", e.getMessage(), e);
            sendMessage(session, ServerMessage.error("ADD_COMPONENT_ERROR", "Failed to add component: " + e.getMessage()));
        }
    }

    private void handleRemoveComponent(SimulationSession session, ClientMessage msg) throws IOException {
        // TODO: Implement component removal
        sendMessage(session, ServerMessage.error("NOT_IMPLEMENTED", "Component removal not yet implemented"));
    }

    private void handleSelectCircuit(SimulationSession session, ClientMessage msg) throws IOException {
        String circuitName = msg.getString("circuitName");
        SimulatorAdapter simulator = session.getSimulator();

        if (simulator.getCircuit(circuitName) != null) {
            broadcastCircuitSync(session, circuitName);
        } else {
            sendMessage(session, ServerMessage.error("NOT_FOUND", "Circuit not found: " + circuitName));
        }
    }

    private void broadcastStateUpdate(SimulationSession session) throws IOException {
        Map<String, Object> state = new HashMap<>();
        state.put("state", getCircuitStates(session.getSimulator()));
        state.put("wireStates", getWireStates(session));
        sendMessage(session, ServerMessage.stateUpdate(state));
    }

    private List<Map<String, Object>> getWireStates(SimulationSession session) {
        List<Map<String, Object>> wireStates = new ArrayList<>();
        SimulatorAdapter simulator = session.getSimulator();

        for (CircuitLoader.LoadResult.WireEntry wire : session.getWireEntries()) {
            Map<String, Object> wireState = new HashMap<>();
            wireState.put("circuit", wire.circuit);
            wireState.put("x", wire.x);
            wireState.put("y", wire.y);

            // Get wire state from connected port
            String state = "unknown";
            if (wire.componentName != null && wire.portIndex >= 0) {
                Circuit circuit = simulator.getCircuit(wire.circuit);
                if (circuit != null) {
                    for (com.ra4king.circuitsim.simulator.Component comp : circuit.getComponents()) {
                        if (comp.getName().equals(wire.componentName)) {
                            try {
                                com.ra4king.circuitsim.simulator.Port port = comp.getPort(wire.portIndex);
                                com.ra4king.circuitsim.simulator.Port.Link link = port.getLink();
                                if (link != null) {
                                    if (circuit.getTopLevelState().isShortCircuited(link)) {
                                        state = "error";
                                    } else {
                                        WireValue value = circuit.getTopLevelState().getMergedValue(link);
                                        if (value != null) {
                                            if (!value.isValidValue()) {
                                                state = "z";
                                            } else if (value.getValue() == 0) {
                                                state = "zero";
                                            } else {
                                                state = "one";
                                            }
                                        }
                                    }
                                }
                            } catch (Exception e) {
                                state = "error";
                            }
                            break;
                        }
                    }
                }
            }

            wireState.put("state", state);
            wireStates.add(wireState);
        }

        return wireStates;
    }

    private void broadcastCircuitSync(SimulationSession session, String circuitName) throws IOException {
        SimulatorAdapter simulator = session.getSimulator();
        Circuit circuit = simulator.getCircuit(circuitName);

        if (circuit != null) {
            List<Map<String, Object>> components = new ArrayList<>();
            for (com.ra4king.circuitsim.simulator.Component comp : circuit.getComponents()) {
                Map<String, Object> compInfo = new HashMap<>();
                compInfo.put("name", comp.getName());
                compInfo.put("type", comp.getClass().getSimpleName());
                compInfo.put("numPorts", comp.getNumPorts());
                components.add(compInfo);
            }

            sendMessage(session, ServerMessage.circuitSync(circuitName, components, new ArrayList<>(),
                    getCircuitState(simulator, circuitName)));
        }
    }

    private Map<String, Object> getCircuitStates(SimulatorAdapter simulator) {
        Map<String, Object> states = new HashMap<>();

        for (String circuitName : simulator.getCircuitNames()) {
            states.put(circuitName, getCircuitState(simulator, circuitName));
        }

        return states;
    }

    private Map<String, Object> getCircuitState(SimulatorAdapter simulator, String circuitName) {
        Map<String, Object> circuitState = new HashMap<>();
        Circuit circuit = simulator.getCircuit(circuitName);

        if (circuit != null) {
            List<Map<String, Object>> pins = new ArrayList<>();

            for (com.ra4king.circuitsim.simulator.Component component : circuit.getComponents()) {
                if (component instanceof Pin) {
                    Pin pin = (Pin) component;
                    Map<String, Object> pinInfo = new HashMap<>();
                    pinInfo.put("name", pin.getName());
                    pinInfo.put("isInput", pin.isInput());
                    pinInfo.put("bitSize", pin.getBitSize());

                    try {
                        WireValue value = circuit.getTopLevelState().getLastReceived(pin.getPort());
                        if (value != null) {
                            pinInfo.put("value", value.toString());
                            if (value.isValidValue()) {
                                pinInfo.put("numericValue", value.getValue());
                            }
                        }
                    } catch (Exception e) {
                        pinInfo.put("value", "error");
                    }

                    pins.add(pinInfo);
                }
            }

            circuitState.put("pins", pins);
        }

        return circuitState;
    }

    private Map<String, Object> resultToMap(CircuitLoader.LoadResult result) {
        Map<String, Object> map = new HashMap<>();
        map.put("success", result.isSuccess());
        map.put("circuits", result.getCircuits());
        map.put("components", result.getComponents());
        map.put("wires", result.getWires());
        map.put("warnings", result.getWarnings());
        map.put("version", result.getVersion());
        return map;
    }

    private void sendMessage(SimulationSession session, ServerMessage message) throws IOException {
        sendMessage(session.getWebSocketSession(), message);
    }

    private void sendMessage(WebSocketSession session, ServerMessage message) throws IOException {
        if (session.isOpen()) {
            String json = gson.toJson(message);
            session.sendMessage(new TextMessage(json));
        }
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        log.error("WebSocket transport error for session {}: {}", session.getId(), exception.getMessage());
        sessionManager.removeSession(session);
    }
}
