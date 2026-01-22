package com.circuitsimweb.websocket.message;

import java.util.HashMap;
import java.util.Map;

public class ServerMessage {
    private MessageType type;
    private String sessionId;
    private long timestamp;
    private Map<String, Object> payload;

    public ServerMessage() {
        this.timestamp = System.currentTimeMillis();
    }

    public ServerMessage(MessageType type) {
        this();
        this.type = type;
        this.payload = new HashMap<>();
    }

    public ServerMessage(MessageType type, Map<String, Object> payload) {
        this();
        this.type = type;
        this.payload = payload;
    }

    public static ServerMessage connected(String sessionId, Object circuitData) {
        ServerMessage msg = new ServerMessage(MessageType.CONNECTED);
        msg.setSessionId(sessionId);
        msg.getPayload().put("circuitData", circuitData);
        return msg;
    }

    public static ServerMessage stateUpdate(Map<String, Object> state) {
        ServerMessage msg = new ServerMessage(MessageType.STATE_UPDATE);
        msg.setPayload(state);
        return msg;
    }

    public static ServerMessage circuitSync(String circuitName, Object components, Object wires, Object state) {
        ServerMessage msg = new ServerMessage(MessageType.CIRCUIT_SYNC);
        msg.getPayload().put("circuitName", circuitName);
        msg.getPayload().put("components", components);
        msg.getPayload().put("wires", wires);
        msg.getPayload().put("state", state);
        return msg;
    }

    public static ServerMessage error(String errorType, String message) {
        ServerMessage msg = new ServerMessage(MessageType.ERROR);
        msg.getPayload().put("errorType", errorType);
        msg.getPayload().put("message", message);
        return msg;
    }

    public static ServerMessage fileLoaded(boolean success, Object result) {
        ServerMessage msg = new ServerMessage(MessageType.FILE_LOADED);
        msg.getPayload().put("success", success);
        msg.getPayload().put("result", result);
        return msg;
    }

    public static ServerMessage clockTick(long tickCount, boolean clockState) {
        ServerMessage msg = new ServerMessage(MessageType.CLOCK_TICK);
        msg.getPayload().put("tickCount", tickCount);
        msg.getPayload().put("clockState", clockState);
        return msg;
    }

    public static ServerMessage componentAdded(String circuitName, String componentName, String componentType,
                                               int x, int y, Map<String, String> properties) {
        ServerMessage msg = new ServerMessage(MessageType.COMPONENT_ADDED);
        msg.getPayload().put("circuit", circuitName);
        msg.getPayload().put("name", componentName);
        msg.getPayload().put("type", componentType);
        msg.getPayload().put("x", x);
        msg.getPayload().put("y", y);
        msg.getPayload().put("properties", properties);
        return msg;
    }

    public static ServerMessage componentRemoved(String circuitName, String componentName) {
        ServerMessage msg = new ServerMessage(MessageType.COMPONENT_REMOVED);
        msg.getPayload().put("circuit", circuitName);
        msg.getPayload().put("name", componentName);
        return msg;
    }

    // Getters and Setters
    public MessageType getType() {
        return type;
    }

    public void setType(MessageType type) {
        this.type = type;
    }

    public String getSessionId() {
        return sessionId;
    }

    public void setSessionId(String sessionId) {
        this.sessionId = sessionId;
    }

    public long getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(long timestamp) {
        this.timestamp = timestamp;
    }

    public Map<String, Object> getPayload() {
        return payload;
    }

    public void setPayload(Map<String, Object> payload) {
        this.payload = payload;
    }
}
