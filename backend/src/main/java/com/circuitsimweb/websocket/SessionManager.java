package com.circuitsimweb.websocket;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketSession;

import java.util.Collection;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class SessionManager {
    private static final Logger log = LoggerFactory.getLogger(SessionManager.class);

    private final ConcurrentHashMap<String, SimulationSession> sessions = new ConcurrentHashMap<>();

    public SimulationSession createSession(WebSocketSession webSocketSession) {
        String sessionId = webSocketSession.getId();
        SimulationSession session = new SimulationSession(sessionId, webSocketSession);
        sessions.put(sessionId, session);
        log.info("Created simulation session: {}", sessionId);
        return session;
    }

    public SimulationSession getSession(String sessionId) {
        return sessions.get(sessionId);
    }

    public SimulationSession getSessionByWebSocket(WebSocketSession webSocketSession) {
        return sessions.get(webSocketSession.getId());
    }

    public void removeSession(String sessionId) {
        SimulationSession session = sessions.remove(sessionId);
        if (session != null) {
            session.close();
            log.info("Removed simulation session: {}", sessionId);
        }
    }

    public void removeSession(WebSocketSession webSocketSession) {
        removeSession(webSocketSession.getId());
    }

    public Collection<SimulationSession> getAllSessions() {
        return sessions.values();
    }

    public int getSessionCount() {
        return sessions.size();
    }

    public boolean hasSession(String sessionId) {
        return sessions.containsKey(sessionId);
    }
}
