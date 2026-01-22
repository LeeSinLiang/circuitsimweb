package com.circuitsimweb.websocket;

import com.circuitsimweb.adapter.CircuitLoader;
import com.circuitsimweb.adapter.SimulatorAdapter;
import org.springframework.web.socket.WebSocketSession;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

public class SimulationSession {
    private final String sessionId;
    private final WebSocketSession webSocketSession;
    private final SimulatorAdapter simulator;
    private final CircuitLoader circuitLoader;
    private final AtomicLong clockTickCount = new AtomicLong(0);
    private volatile boolean clockRunning = false;
    private List<CircuitLoader.LoadResult.WireEntry> wireEntries = new ArrayList<>();

    public SimulationSession(String sessionId, WebSocketSession webSocketSession) {
        this.sessionId = sessionId;
        this.webSocketSession = webSocketSession;
        this.simulator = new SimulatorAdapter();
        this.circuitLoader = new CircuitLoader(simulator);
    }

    public String getSessionId() {
        return sessionId;
    }

    public WebSocketSession getWebSocketSession() {
        return webSocketSession;
    }

    public SimulatorAdapter getSimulator() {
        return simulator;
    }

    public CircuitLoader getCircuitLoader() {
        return circuitLoader;
    }

    public long getClockTickCount() {
        return clockTickCount.get();
    }

    public long incrementClockTick() {
        return clockTickCount.incrementAndGet();
    }

    public void resetClockTick() {
        clockTickCount.set(0);
    }

    public boolean isClockRunning() {
        return clockRunning;
    }

    public void setClockRunning(boolean clockRunning) {
        this.clockRunning = clockRunning;
    }

    public boolean isOpen() {
        return webSocketSession != null && webSocketSession.isOpen();
    }

    public List<CircuitLoader.LoadResult.WireEntry> getWireEntries() {
        return wireEntries;
    }

    public void setWireEntries(List<CircuitLoader.LoadResult.WireEntry> wireEntries) {
        this.wireEntries = wireEntries != null ? wireEntries : new ArrayList<>();
    }

    public void close() {
        simulator.clear();
        clockRunning = false;
        wireEntries.clear();
    }
}
