package com.circuitsimweb.adapter;

import com.ra4king.circuitsim.gui.file.FileFormat;
import com.ra4king.circuitsim.gui.file.FileFormat.CircuitFile;
import com.ra4king.circuitsim.gui.file.FileFormat.CircuitInfo;
import com.ra4king.circuitsim.gui.file.FileFormat.ComponentInfo;
import com.ra4king.circuitsim.gui.file.FileFormat.WireInfo;
import com.ra4king.circuitsim.simulator.Circuit;
import com.ra4king.circuitsim.simulator.Component;
import com.ra4king.circuitsim.simulator.Port;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.*;

/**
 * Loads circuit files (.sim) and builds the circuit structure in the simulator.
 */
public class CircuitLoader {

    private static final Logger log = LoggerFactory.getLogger(CircuitLoader.class);

    private final SimulatorAdapter simulatorAdapter;

    // Maps component position to component for wire connection
    private final Map<String, Map<PortPosition, PortInfo>> circuitPorts = new HashMap<>();

    public CircuitLoader(SimulatorAdapter simulatorAdapter) {
        this.simulatorAdapter = simulatorAdapter;
    }

    /**
     * Loads a circuit file from JSON string.
     */
    public LoadResult loadFromJson(String json) {
        LoadResult result = new LoadResult();

        try {
            CircuitFile circuitFile = FileFormat.parse(json);
            result.setVersion(circuitFile.version);
            result.setGlobalBitSize(circuitFile.globalBitSize);
            result.setClockSpeed(circuitFile.clockSpeed);

            // First pass: create all circuits
            for (CircuitInfo circuitInfo : circuitFile.circuits) {
                Circuit circuit = simulatorAdapter.createCircuit(circuitInfo.name);
                result.addCircuit(circuitInfo.name);
                circuitPorts.put(circuitInfo.name, new HashMap<>());
            }

            // Second pass: add components
            for (CircuitInfo circuitInfo : circuitFile.circuits) {
                Circuit circuit = simulatorAdapter.getCircuit(circuitInfo.name);
                Map<PortPosition, PortInfo> portMap = circuitPorts.get(circuitInfo.name);

                for (ComponentInfo compInfo : circuitInfo.components) {
                    try {
                        addComponent(circuit, compInfo, portMap, result);
                    } catch (Exception e) {
                        log.warn("Failed to create component {}: {}", compInfo.name, e.getMessage());
                        result.addWarning("Failed to create component " + compInfo.name + ": " + e.getMessage());
                    }
                }
            }

            // Third pass: connect wires and store wire data for frontend
            for (CircuitInfo circuitInfo : circuitFile.circuits) {
                Circuit circuit = simulatorAdapter.getCircuit(circuitInfo.name);
                Map<PortPosition, PortInfo> portMap = circuitPorts.get(circuitInfo.name);

                for (WireInfo wireInfo : circuitInfo.wires) {
                    PortInfo connectedPort = connectWire(circuit, wireInfo, portMap);
                    // Store wire for frontend rendering with port reference for state lookup
                    String compName = connectedPort != null ? connectedPort.component.getName() : null;
                    int portIdx = connectedPort != null ? connectedPort.portIndex : -1;
                    result.addWire(circuitInfo.name, wireInfo.x, wireInfo.y, wireInfo.length, wireInfo.isHorizontal,
                                   compName, portIdx);
                }
            }

            // Initialize simulation
            simulatorAdapter.stepAll();

            result.setSuccess(true);

        } catch (Exception e) {
            log.error("Failed to load circuit file", e);
            result.setSuccess(false);
            result.setError("Failed to load circuit: " + e.getMessage());
        }

        return result;
    }

    private void addComponent(Circuit circuit, ComponentInfo compInfo,
                              Map<PortPosition, PortInfo> portMap, LoadResult result) {
        // Generate a unique name for the component
        String componentName = generateComponentName(compInfo);

        // Create the component
        Component component = ComponentFactory.createComponent(
                compInfo.name,
                componentName,
                compInfo.properties
        );

        // Add to circuit
        circuit.addComponent(component);

        // Register ports for wire connection
        registerComponentPorts(component, compInfo.x, compInfo.y, compInfo.name, compInfo.properties, portMap);

        result.addComponent(circuit.getName(), componentName, compInfo.name, compInfo.x, compInfo.y, compInfo.properties);
    }

    private String generateComponentName(ComponentInfo compInfo) {
        String label = compInfo.properties != null ? compInfo.properties.get("Label") : null;
        if (label != null && !label.isEmpty()) {
            return label;
        }
        // Generate name from class name and position
        String simpleName = compInfo.name.substring(compInfo.name.lastIndexOf('.') + 1)
                .replace("Peer", "");
        return simpleName + "_" + compInfo.x + "_" + compInfo.y;
    }

    private void registerComponentPorts(Component component, int x, int y,
                                        String peerClassName, Map<String, String> properties,
                                        Map<PortPosition, PortInfo> portMap) {
        // Get port positions based on component type
        List<int[]> portOffsets = getPortOffsets(peerClassName, properties, component);

        for (int i = 0; i < component.getNumPorts() && i < portOffsets.size(); i++) {
            int[] offset = portOffsets.get(i);
            int portX = x + offset[0];
            int portY = y + offset[1];
            PortPosition pos = new PortPosition(portX, portY);
            portMap.put(pos, new PortInfo(component, i));
        }
    }

    /**
     * Gets port offset positions relative to component origin.
     * These are approximations based on typical CircuitSim component layouts.
     */
    private List<int[]> getPortOffsets(String peerClassName, Map<String, String> properties, Component component) {
        List<int[]> offsets = new ArrayList<>();
        int numPorts = component.getNumPorts();

        // Parse based on component type
        if (peerClassName.contains("Gate") && !peerClassName.contains("Controlled")) {
            // Gates: inputs on left, output on right
            int numInputs = numPorts - 1;
            for (int i = 0; i < numInputs; i++) {
                offsets.add(new int[]{0, i + 1});  // Left side inputs
            }
            offsets.add(new int[]{4, numInputs / 2 + 1});  // Right side output
        } else if (peerClassName.contains("NotGate")) {
            offsets.add(new int[]{0, 1});  // Input
            offsets.add(new int[]{3, 1});  // Output
        } else if (peerClassName.contains("Pin")) {
            offsets.add(new int[]{0, 0});  // Single port
        } else if (peerClassName.contains("Clock")) {
            offsets.add(new int[]{1, 1});  // Single output
        } else if (peerClassName.contains("Constant")) {
            offsets.add(new int[]{1, 0});  // Output
        } else if (peerClassName.contains("Register")) {
            // Register: clk, enable, data-in, clear on bottom/sides, data-out
            offsets.add(new int[]{0, 1});  // Data in
            offsets.add(new int[]{0, 2});  // Enable
            offsets.add(new int[]{1, 3});  // Clock
            offsets.add(new int[]{2, 3});  // Clear
            offsets.add(new int[]{3, 1});  // Data out
        } else if (peerClassName.contains("RAM") || peerClassName.contains("ROM")) {
            // Memory components have more complex port layouts
            // Simplified approximation
            for (int i = 0; i < numPorts; i++) {
                offsets.add(new int[]{i % 4, i / 4});
            }
        } else if (peerClassName.contains("Multiplexer") || peerClassName.contains("Mux")) {
            // Mux: selector at bottom, inputs on left, output on right
            int selectorBits = getInt(properties, "Selector bits", 2);
            int numInputs = 1 << selectorBits;
            for (int i = 0; i < numInputs; i++) {
                offsets.add(new int[]{0, i + 1});  // Inputs
            }
            offsets.add(new int[]{1, numInputs + 1});  // Selector
            offsets.add(new int[]{4, numInputs / 2 + 1});  // Output
        } else if (peerClassName.contains("Adder") || peerClassName.contains("Subtractor")) {
            // A, B inputs, Carry in, Sum out, Carry out
            offsets.add(new int[]{0, 1});  // A
            offsets.add(new int[]{0, 2});  // B
            offsets.add(new int[]{1, 3});  // Carry in
            offsets.add(new int[]{3, 1});  // Sum
            offsets.add(new int[]{3, 0});  // Carry out
        } else if (peerClassName.contains("Splitter")) {
            // Splitter: combined port on one side, split ports on other
            offsets.add(new int[]{0, 0});  // Combined
            int fanouts = getInt(properties, "Fanouts", 8);
            for (int i = 0; i < fanouts; i++) {
                offsets.add(new int[]{2, i});
            }
        } else {
            // Default: spread ports vertically
            for (int i = 0; i < numPorts; i++) {
                offsets.add(new int[]{0, i});
            }
        }

        return offsets;
    }

    private PortInfo connectWire(Circuit circuit, WireInfo wireInfo, Map<PortPosition, PortInfo> portMap) {
        // Find ports at wire endpoints
        List<PortInfo> connectedPorts = new ArrayList<>();

        int startX = wireInfo.x;
        int startY = wireInfo.y;
        int endX = wireInfo.isHorizontal ? wireInfo.x + wireInfo.length : wireInfo.x;
        int endY = wireInfo.isHorizontal ? wireInfo.y : wireInfo.y + wireInfo.length;

        // Check all positions along the wire for ports
        if (wireInfo.isHorizontal) {
            for (int x = startX; x <= endX; x++) {
                PortInfo port = portMap.get(new PortPosition(x, startY));
                if (port != null && !connectedPorts.contains(port)) {
                    connectedPorts.add(port);
                }
            }
        } else {
            for (int y = startY; y <= endY; y++) {
                PortInfo port = portMap.get(new PortPosition(startX, y));
                if (port != null && !connectedPorts.contains(port)) {
                    connectedPorts.add(port);
                }
            }
        }

        // Link all ports found along this wire
        if (connectedPorts.size() >= 2) {
            PortInfo first = connectedPorts.get(0);
            Port firstPort = first.component.getPort(first.portIndex);

            for (int i = 1; i < connectedPorts.size(); i++) {
                PortInfo other = connectedPorts.get(i);
                Port otherPort = other.component.getPort(other.portIndex);
                try {
                    firstPort.linkPort(otherPort);
                } catch (Exception e) {
                    log.debug("Failed to link ports: {}", e.getMessage());
                }
            }
        }

        // Return first connected port for wire state lookup
        return connectedPorts.isEmpty() ? null : connectedPorts.get(0);
    }

    private int getInt(Map<String, String> props, String key, int defaultValue) {
        if (props == null) return defaultValue;
        String value = props.get(key);
        if (value == null || value.isEmpty()) return defaultValue;
        try {
            return Integer.parseInt(value);
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }

    // Helper classes
    private static class PortPosition {
        final int x, y;

        PortPosition(int x, int y) {
            this.x = x;
            this.y = y;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (o == null || getClass() != o.getClass()) return false;
            PortPosition that = (PortPosition) o;
            return x == that.x && y == that.y;
        }

        @Override
        public int hashCode() {
            return Objects.hash(x, y);
        }
    }

    private static class PortInfo {
        final Component component;
        final int portIndex;

        PortInfo(Component component, int portIndex) {
            this.component = component;
            this.portIndex = portIndex;
        }
    }

    /**
     * Result of loading a circuit file.
     */
    public static class LoadResult {
        private boolean success;
        private String error;
        private String version;
        private int globalBitSize;
        private int clockSpeed;
        private final List<String> circuits = new ArrayList<>();
        private final List<String> warnings = new ArrayList<>();
        private final List<ComponentEntry> components = new ArrayList<>();
        private final List<WireEntry> wires = new ArrayList<>();

        public boolean isSuccess() { return success; }
        public void setSuccess(boolean success) { this.success = success; }
        public String getError() { return error; }
        public void setError(String error) { this.error = error; }
        public String getVersion() { return version; }
        public void setVersion(String version) { this.version = version; }
        public int getGlobalBitSize() { return globalBitSize; }
        public void setGlobalBitSize(int globalBitSize) { this.globalBitSize = globalBitSize; }
        public int getClockSpeed() { return clockSpeed; }
        public void setClockSpeed(int clockSpeed) { this.clockSpeed = clockSpeed; }
        public List<String> getCircuits() { return circuits; }
        public void addCircuit(String name) { circuits.add(name); }
        public List<String> getWarnings() { return warnings; }
        public void addWarning(String warning) { warnings.add(warning); }
        public List<ComponentEntry> getComponents() { return components; }
        public void addComponent(String circuit, String name, String type, int x, int y, Map<String, String> properties) {
            components.add(new ComponentEntry(circuit, name, type, x, y, properties));
        }
        public List<WireEntry> getWires() { return wires; }
        public void addWire(String circuit, int x, int y, int length, boolean isHorizontal,
                            String componentName, int portIndex) {
            wires.add(new WireEntry(circuit, x, y, length, isHorizontal, componentName, portIndex));
        }

        public static class ComponentEntry {
            public final String circuit;
            public final String name;
            public final String type;
            public final int x;
            public final int y;
            public final Map<String, String> properties;

            public ComponentEntry(String circuit, String name, String type, int x, int y, Map<String, String> properties) {
                this.circuit = circuit;
                this.name = name;
                this.type = type;
                this.x = x;
                this.y = y;
                this.properties = properties != null ? properties : new HashMap<>();
            }
        }

        public static class WireEntry {
            public final String circuit;
            public final int x;
            public final int y;
            public final int length;
            public final boolean isHorizontal;
            // For wire state lookup: reference to a connected component/port
            public final String componentName;
            public final int portIndex;

            public WireEntry(String circuit, int x, int y, int length, boolean isHorizontal,
                             String componentName, int portIndex) {
                this.circuit = circuit;
                this.x = x;
                this.y = y;
                this.length = length;
                this.isHorizontal = isHorizontal;
                this.componentName = componentName;
                this.portIndex = portIndex;
            }
        }
    }
}
