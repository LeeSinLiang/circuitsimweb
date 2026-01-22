package com.circuitsimweb.adapter;

import com.ra4king.circuitsim.simulator.Circuit;
import com.ra4king.circuitsim.simulator.CircuitState;
import com.ra4king.circuitsim.simulator.Port;
import com.ra4king.circuitsim.simulator.Simulator;
import com.ra4king.circuitsim.simulator.WireValue;
import com.ra4king.circuitsim.simulator.components.wiring.Clock;
import javafx.util.Pair;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Wraps CircuitSim's Simulator class, providing a clean interface
 * for headless server operation.
 */
public class SimulatorAdapter {

    private final Simulator simulator;
    private final Map<String, Circuit> circuits = new ConcurrentHashMap<>();
    private volatile boolean clockRunning = false;
    private Thread clockThread;

    public SimulatorAdapter() {
        this.simulator = new Simulator();
    }

    public Simulator getSimulator() {
        return simulator;
    }

    /**
     * Creates a new circuit with the given name.
     */
    public Circuit createCircuit(String name) {
        simulator.getLock().lock();
        try {
            Circuit circuit = new Circuit(name, simulator);
            circuits.put(name, circuit);
            return circuit;
        } finally {
            simulator.getLock().unlock();
        }
    }

    /**
     * Gets a circuit by name.
     */
    public Circuit getCircuit(String name) {
        return circuits.get(name);
    }

    /**
     * Gets all circuit names.
     */
    public Set<String> getCircuitNames() {
        return new HashSet<>(circuits.keySet());
    }

    /**
     * Removes a circuit by name.
     */
    public void removeCircuit(String name) {
        simulator.getLock().lock();
        try {
            Circuit circuit = circuits.remove(name);
            if (circuit != null) {
                simulator.removeCircuit(circuit);
            }
        } finally {
            simulator.getLock().unlock();
        }
    }

    /**
     * Performs a single simulation step.
     * @return true if there are more updates pending
     */
    public boolean step() {
        simulator.getLock().lock();
        try {
            simulator.step();
            return simulator.hasLinksToUpdate();
        } finally {
            simulator.getLock().unlock();
        }
    }

    /**
     * Steps the simulation until stable (no more pending updates).
     */
    public void stepAll() {
        simulator.getLock().lock();
        try {
            simulator.stepAll();
        } finally {
            simulator.getLock().unlock();
        }
    }

    /**
     * Resets all circuit states.
     */
    public void reset() {
        simulator.getLock().lock();
        try {
            for (Circuit circuit : circuits.values()) {
                circuit.getTopLevelState().reset();
            }
        } finally {
            simulator.getLock().unlock();
        }
    }

    /**
     * Manually ticks the clock (toggles all clock components).
     */
    public void tickClock() {
        simulator.getLock().lock();
        try {
            Clock.tick(simulator);
        } finally {
            simulator.getLock().unlock();
        }
    }

    /**
     * Starts the auto-clock at the specified frequency.
     */
    public void startClock(int frequencyHz) {
        if (clockRunning) {
            stopClock();
        }

        clockRunning = true;
        long delayMs = 1000 / (frequencyHz * 2); // Half period for toggle

        clockThread = new Thread(() -> {
            while (clockRunning) {
                try {
                    tickClock();
                    stepAll();
                    Thread.sleep(Math.max(1, delayMs));
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        });
        clockThread.setDaemon(true);
        clockThread.start();
    }

    /**
     * Stops the auto-clock.
     */
    public void stopClock() {
        clockRunning = false;
        if (clockThread != null) {
            clockThread.interrupt();
            try {
                clockThread.join(1000);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            clockThread = null;
        }
    }

    /**
     * Gets the pending link updates (state changes).
     */
    public List<LinkUpdate> getLinksToUpdate() {
        simulator.getLock().lock();
        try {
            Collection<Pair<CircuitState, Port.Link>> updates = simulator.getLinksToUpdate();
            return updates.stream()
                    .map(pair -> new LinkUpdate(pair.getKey(), pair.getValue()))
                    .collect(Collectors.toList());
        } finally {
            simulator.getLock().unlock();
        }
    }

    /**
     * Clears all circuits.
     */
    public void clear() {
        simulator.getLock().lock();
        try {
            stopClock();
            for (Circuit circuit : new ArrayList<>(circuits.values())) {
                simulator.removeCircuit(circuit);
            }
            circuits.clear();
        } finally {
            simulator.getLock().unlock();
        }
    }

    /**
     * Represents a pending link update.
     */
    public static class LinkUpdate {
        private final CircuitState state;
        private final Port.Link link;

        public LinkUpdate(CircuitState state, Port.Link link) {
            this.state = state;
            this.link = link;
        }

        public CircuitState getState() {
            return state;
        }

        public Port.Link getLink() {
            return link;
        }

        public WireValue getValue() {
            return state.getMergedValue(link);
        }
    }
}
