package com.circuitsimweb.websocket.message;

import java.util.Map;

public class ClientMessage {
    private MessageType type;
    private String circuitName;
    private Map<String, Object> payload;

    public ClientMessage() {}

    public ClientMessage(MessageType type) {
        this.type = type;
    }

    public MessageType getType() {
        return type;
    }

    public void setType(MessageType type) {
        this.type = type;
    }

    public String getCircuitName() {
        return circuitName;
    }

    public void setCircuitName(String circuitName) {
        this.circuitName = circuitName;
    }

    public Map<String, Object> getPayload() {
        return payload;
    }

    public void setPayload(Map<String, Object> payload) {
        this.payload = payload;
    }

    // Helper methods to extract payload values
    public String getString(String key) {
        if (payload == null) return null;
        Object value = payload.get(key);
        return value != null ? value.toString() : null;
    }

    public Integer getInt(String key) {
        if (payload == null) return null;
        Object value = payload.get(key);
        if (value instanceof Number) {
            return ((Number) value).intValue();
        }
        return null;
    }

    public Boolean getBoolean(String key) {
        if (payload == null) return null;
        Object value = payload.get(key);
        if (value instanceof Boolean) {
            return (Boolean) value;
        }
        return null;
    }

    @SuppressWarnings("unchecked")
    public Map<String, String> getStringMap(String key) {
        if (payload == null) return null;
        Object value = payload.get(key);
        if (value instanceof Map) {
            return (Map<String, String>) value;
        }
        return null;
    }
}
