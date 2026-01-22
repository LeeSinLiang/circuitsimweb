package com.circuitsimweb.adapter;

import com.ra4king.circuitsim.simulator.Component;
import com.ra4king.circuitsim.simulator.components.arithmetic.*;
import com.ra4king.circuitsim.simulator.components.gates.*;
import com.ra4king.circuitsim.simulator.components.memory.*;
import com.ra4king.circuitsim.simulator.components.plexers.*;
import com.ra4king.circuitsim.simulator.components.wiring.*;

import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;

/**
 * Factory for creating simulator components from peer class names and properties.
 * Maps GUI peer class names (from .sim files) to simulator component constructors.
 */
public class ComponentFactory {

    @FunctionalInterface
    public interface ComponentCreator {
        Component create(String name, Map<String, String> properties);
    }

    private static final Map<String, ComponentCreator> CREATORS = new HashMap<>();

    static {
        // Gates
        registerGates();

        // Wiring
        registerWiring();

        // Memory
        registerMemory();

        // Arithmetic
        registerArithmetic();

        // Plexers
        registerPlexers();

        // I/O (these are typically visual-only but we still register them)
        registerIO();

        // Misc components (Tunnel, Probe, Text, Subcircuit, Breakpoint)
        registerMisc();
    }

    private static void registerGates() {
        CREATORS.put("com.ra4king.circuitsim.gui.peers.gates.AndGatePeer",
                (name, props) -> new AndGate(name, getInt(props, "Bitsize", 1), getInt(props, "Number of Inputs", 2)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.gates.OrGatePeer",
                (name, props) -> new OrGate(name, getInt(props, "Bitsize", 1), getInt(props, "Number of Inputs", 2)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.gates.NandGatePeer",
                (name, props) -> new NandGate(name, getInt(props, "Bitsize", 1), getInt(props, "Number of Inputs", 2)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.gates.NorGatePeer",
                (name, props) -> new NorGate(name, getInt(props, "Bitsize", 1), getInt(props, "Number of Inputs", 2)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.gates.XorGatePeer",
                (name, props) -> new XorGate(name, getInt(props, "Bitsize", 1), getInt(props, "Number of Inputs", 2)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.gates.XnorGatePeer",
                (name, props) -> new XnorGate(name, getInt(props, "Bitsize", 1), getInt(props, "Number of Inputs", 2)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.gates.NotGatePeer",
                (name, props) -> new NotGate(name, getInt(props, "Bitsize", 1)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.gates.ControlledBufferPeer",
                (name, props) -> new ControlledBuffer(name, getInt(props, "Bitsize", 1)));
    }

    private static void registerWiring() {
        CREATORS.put("com.ra4king.circuitsim.gui.peers.wiring.PinPeer",
                (name, props) -> {
                    int bitSize = getInt(props, "Bitsize", 1);
                    boolean isInput = getBoolean(props, "Is Input", true);
                    return new Pin(name, bitSize, isInput);
                });

        CREATORS.put("com.ra4king.circuitsim.gui.peers.wiring.ConstantPeer",
                (name, props) -> {
                    int bitSize = getInt(props, "Bitsize", 1);
                    int value = getInt(props, "Value", 0);
                    return new Constant(name, bitSize, value);
                });

        CREATORS.put("com.ra4king.circuitsim.gui.peers.wiring.ClockPeer",
                (name, props) -> new Clock(name));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.wiring.SplitterPeer",
                (name, props) -> {
                    int bitSize = getInt(props, "Bitsize", 8);
                    int fanouts = getInt(props, "Fanouts", 8);
                    return new Splitter(name, bitSize, fanouts);
                });

        CREATORS.put("com.ra4king.circuitsim.gui.peers.wiring.TransistorPeer",
                (name, props) -> {
                    boolean isPType = props.getOrDefault("Type", "N-Type").equals("P-Type");
                    return new Transistor(name, isPType);
                });

        CREATORS.put("com.ra4king.circuitsim.gui.peers.wiring.SimpleTransistorPeer",
                (name, props) -> {
                    boolean isPType = props.getOrDefault("Type", "N-Type").equals("P-Type");
                    return new SimpleTransistor(name, isPType);
                });

        CREATORS.put("com.ra4king.circuitsim.gui.peers.wiring.GroundPeer",
                (name, props) -> new Ground(name));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.wiring.PowerPeer",
                (name, props) -> new Power(name));

    }

    private static void registerMemory() {
        CREATORS.put("com.ra4king.circuitsim.gui.peers.memory.RegisterPeer",
                (name, props) -> new Register(name, getInt(props, "Bitsize", 8)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.memory.RAMPeer",
                (name, props) -> new RAM(name,
                        getInt(props, "Address bits", 8),
                        getInt(props, "Bitsize", 8),
                        getBoolean(props, "Separate Load/Store", false)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.memory.ROMPeer",
                (name, props) -> {
                    int addressBits = getInt(props, "Address bits", 8);
                    int dataBits = getInt(props, "Bitsize", 8);
                    int[] memory = new int[1 << addressBits]; // Empty memory
                    return new ROM(name, addressBits, dataBits, memory);
                });

        CREATORS.put("com.ra4king.circuitsim.gui.peers.memory.DFlipFlopPeer",
                (name, props) -> new DFlipFlop(name));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.memory.SRFlipFlopPeer",
                (name, props) -> new SRFlipFlop(name));
    }

    private static void registerArithmetic() {
        CREATORS.put("com.ra4king.circuitsim.gui.peers.arithmetic.AdderPeer",
                (name, props) -> new Adder(name, getInt(props, "Bitsize", 8)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.arithmetic.SubtractorPeer",
                (name, props) -> new Subtractor(name, getInt(props, "Bitsize", 8)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.arithmetic.MultiplierPeer",
                (name, props) -> new Multiplier(name, getInt(props, "Bitsize", 8)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.arithmetic.DividerPeer",
                (name, props) -> new Divider(name, getInt(props, "Bitsize", 8)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.arithmetic.NegatorPeer",
                (name, props) -> new Negator(name, getInt(props, "Bitsize", 8)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.arithmetic.ComparatorPeer",
                (name, props) -> new Comparator(name,
                        getInt(props, "Bitsize", 8),
                        getBoolean(props, "Use Signed Compare", false)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.arithmetic.BitExtenderPeer",
                (name, props) -> new BitExtender(name,
                        getInt(props, "Input Bitsize", 8),
                        getInt(props, "Output Bitsize", 16),
                        props.getOrDefault("Extension Type", "Zero").equals("Sign")
                            ? BitExtender.ExtensionType.SIGN
                            : BitExtender.ExtensionType.ZERO));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.arithmetic.ShifterPeer",
                (name, props) -> {
                    String shiftTypeStr = props.getOrDefault("Shift Type", "Logical Left");
                    Shifter.ShiftType shiftType;
                    switch (shiftTypeStr) {
                        case "Logical Right":
                            shiftType = Shifter.ShiftType.LOGICAL_RIGHT;
                            break;
                        case "Arithmetic Right":
                            shiftType = Shifter.ShiftType.ARITHMETIC_RIGHT;
                            break;
                        case "Rotate Left":
                            shiftType = Shifter.ShiftType.ROTATE_LEFT;
                            break;
                        case "Rotate Right":
                            shiftType = Shifter.ShiftType.ROTATE_RIGHT;
                            break;
                        default:
                            shiftType = Shifter.ShiftType.LOGICAL_LEFT;
                    }
                    return new Shifter(name, getInt(props, "Bitsize", 8), shiftType);
                });

        CREATORS.put("com.ra4king.circuitsim.gui.peers.arithmetic.RandomGeneratorPeer",
                (name, props) -> new RandomGenerator(name, getInt(props, "Bitsize", 8)));
    }

    private static void registerPlexers() {
        CREATORS.put("com.ra4king.circuitsim.gui.peers.plexers.MultiplexerPeer",
                (name, props) -> new Multiplexer(name,
                        getInt(props, "Selector bits", 2),
                        getInt(props, "Bitsize", 1)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.plexers.DemultiplexerPeer",
                (name, props) -> new Demultiplexer(name,
                        getInt(props, "Selector bits", 2),
                        getInt(props, "Bitsize", 1)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.plexers.DecoderPeer",
                (name, props) -> new Decoder(name, getInt(props, "Selector bits", 2)));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.plexers.PriorityEncoderPeer",
                (name, props) -> new PriorityEncoder(name, getInt(props, "Selector bits", 2)));
    }

    private static void registerIO() {
        // I/O components are GUI-visual but need simulation placeholders
        // Note: Actual class names don't have "Peer" suffix for I/O components

        CREATORS.put("com.ra4king.circuitsim.gui.peers.io.LED",
                (name, props) -> new Pin(name, 1, true)); // LED is essentially an input pin

        CREATORS.put("com.ra4king.circuitsim.gui.peers.io.Button",
                (name, props) -> new Pin(name, 1, false)); // Button is an output pin

        CREATORS.put("com.ra4king.circuitsim.gui.peers.io.HexDisplay",
                (name, props) -> new Pin(name, getInt(props, "Bitsize", 4), true));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.io.SevenSegmentDisplay",
                (name, props) -> new Pin(name, 7, true));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.io.LEDMatrix",
                (name, props) -> {
                    int rows = getInt(props, "Rows", 8);
                    int cols = getInt(props, "Columns", 8);
                    // Treat as a multi-bit input pin
                    return new Pin(name, rows, true);
                });
    }

    private static void registerMisc() {
        // Tunnel and Probe don't have "Peer" suffix
        CREATORS.put("com.ra4king.circuitsim.gui.peers.wiring.Tunnel",
                (name, props) -> new Pin(name, getInt(props, "Bitsize", 1), true));

        CREATORS.put("com.ra4king.circuitsim.gui.peers.wiring.Probe",
                (name, props) -> new Pin(name, getInt(props, "Bitsize", 1), true));

        // Text is a visual-only component, use dummy Pin
        CREATORS.put("com.ra4king.circuitsim.gui.peers.misc.Text",
                (name, props) -> new Pin(name, 1, true));

        // Subcircuit support (needs special handling - placeholder for now)
        CREATORS.put("com.ra4king.circuitsim.gui.peers.SubcircuitPeer",
                (name, props) -> {
                    // Subcircuits need to reference another circuit
                    // For now, create a placeholder
                    return new Pin(name, 1, true);
                });

        // Breakpoint is debugging-only
        CREATORS.put("com.ra4king.circuitsim.gui.peers.debugging.BreakpointPeer",
                (name, props) -> new Pin(name, 1, true));
    }

    /**
     * Creates a component from its peer class name and properties.
     */
    public static Component createComponent(String peerClassName, String name, Map<String, String> properties) {
        ComponentCreator creator = CREATORS.get(peerClassName);
        if (creator == null) {
            throw new IllegalArgumentException("Unknown component type: " + peerClassName);
        }
        return creator.create(name, properties != null ? properties : new HashMap<>());
    }

    /**
     * Checks if a peer class name is supported.
     */
    public static boolean isSupported(String peerClassName) {
        return CREATORS.containsKey(peerClassName);
    }

    // Helper methods for parsing properties
    private static int getInt(Map<String, String> props, String key, int defaultValue) {
        String value = props.get(key);
        if (value == null || value.isEmpty()) {
            return defaultValue;
        }
        try {
            // Handle hex values
            if (value.startsWith("0x") || value.startsWith("0X")) {
                return Integer.parseInt(value.substring(2), 16);
            }
            return Integer.parseInt(value);
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }

    private static boolean getBoolean(Map<String, String> props, String key, boolean defaultValue) {
        String value = props.get(key);
        if (value == null || value.isEmpty()) {
            return defaultValue;
        }
        return "Yes".equalsIgnoreCase(value) || "true".equalsIgnoreCase(value) || "1".equals(value);
    }
}
