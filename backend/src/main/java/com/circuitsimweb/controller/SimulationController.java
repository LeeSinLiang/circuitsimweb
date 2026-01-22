package com.circuitsimweb.controller;

import com.circuitsimweb.adapter.CircuitLoader;
import com.circuitsimweb.adapter.SimulatorAdapter;
import com.ra4king.circuitsim.simulator.Circuit;
import com.ra4king.circuitsim.simulator.Component;
import com.ra4king.circuitsim.simulator.WireValue;
import com.ra4king.circuitsim.simulator.components.wiring.Pin;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class SimulationController {

    private static final Logger log = LoggerFactory.getLogger(SimulationController.class);

    private SimulatorAdapter simulatorAdapter;
    private CircuitLoader circuitLoader;

    public SimulationController() {
        this.simulatorAdapter = new SimulatorAdapter();
        this.circuitLoader = new CircuitLoader(simulatorAdapter);
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> response = new HashMap<>();
        response.put("status", "ok");
        response.put("message", "CircuitSim Server is running");
        response.put("circuits", simulatorAdapter.getCircuitNames());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/load")
    public ResponseEntity<Map<String, Object>> loadCircuit(@RequestBody String simJson) {
        log.info("Loading circuit from JSON...");

        // Clear existing circuits
        simulatorAdapter.clear();
        this.circuitLoader = new CircuitLoader(simulatorAdapter);

        CircuitLoader.LoadResult result = circuitLoader.loadFromJson(simJson);

        Map<String, Object> response = new HashMap<>();
        response.put("success", result.isSuccess());
        response.put("circuits", result.getCircuits());
        response.put("components", result.getComponents());
        response.put("warnings", result.getWarnings());

        if (!result.isSuccess()) {
            response.put("error", result.getError());
            return ResponseEntity.badRequest().body(response);
        }

        return ResponseEntity.ok(response);
    }

    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> uploadCircuit(@RequestParam("file") MultipartFile file) {
        try {
            String simJson = new String(file.getBytes(), StandardCharsets.UTF_8);
            return loadCircuit(simJson);
        } catch (Exception e) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("error", "Failed to read file: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @PostMapping("/step")
    public ResponseEntity<Map<String, Object>> step() {
        boolean hasMore = simulatorAdapter.step();
        Map<String, Object> response = new HashMap<>();
        response.put("hasMoreUpdates", hasMore);
        response.put("state", getCircuitStates());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/step-all")
    public ResponseEntity<Map<String, Object>> stepAll() {
        simulatorAdapter.stepAll();
        Map<String, Object> response = new HashMap<>();
        response.put("state", getCircuitStates());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/tick-clock")
    public ResponseEntity<Map<String, Object>> tickClock() {
        simulatorAdapter.tickClock();
        simulatorAdapter.stepAll();
        Map<String, Object> response = new HashMap<>();
        response.put("state", getCircuitStates());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/reset")
    public ResponseEntity<Map<String, Object>> reset() {
        simulatorAdapter.reset();
        Map<String, Object> response = new HashMap<>();
        response.put("state", getCircuitStates());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/set-pin/{circuitName}/{pinName}")
    public ResponseEntity<Map<String, Object>> setPin(
            @PathVariable String circuitName,
            @PathVariable String pinName,
            @RequestBody Map<String, Object> body) {

        Circuit circuit = simulatorAdapter.getCircuit(circuitName);
        if (circuit == null) {
            Map<String, Object> response = new HashMap<>();
            response.put("error", "Circuit not found: " + circuitName);
            return ResponseEntity.badRequest().body(response);
        }

        // Find the pin component
        for (Component component : circuit.getComponents()) {
            if (component instanceof Pin && component.getName().equals(pinName)) {
                Pin pin = (Pin) component;
                if (!pin.isInput()) {
                    int value = ((Number) body.get("value")).intValue();
                    int bitSize = pin.getBitSize();
                    WireValue wireValue = WireValue.of(value, bitSize);
                    pin.setValue(circuit.getTopLevelState(), wireValue);
                    simulatorAdapter.stepAll();

                    Map<String, Object> response = new HashMap<>();
                    response.put("success", true);
                    response.put("state", getCircuitStates());
                    return ResponseEntity.ok(response);
                }
            }
        }

        Map<String, Object> response = new HashMap<>();
        response.put("error", "Pin not found or not an input: " + pinName);
        return ResponseEntity.badRequest().body(response);
    }

    @GetMapping("/state")
    public ResponseEntity<Map<String, Object>> getState() {
        Map<String, Object> response = new HashMap<>();
        response.put("circuits", simulatorAdapter.getCircuitNames());
        response.put("state", getCircuitStates());
        return ResponseEntity.ok(response);
    }

    private Map<String, Object> getCircuitStates() {
        Map<String, Object> states = new HashMap<>();

        for (String circuitName : simulatorAdapter.getCircuitNames()) {
            Circuit circuit = simulatorAdapter.getCircuit(circuitName);
            if (circuit != null) {
                Map<String, Object> circuitState = new HashMap<>();
                List<Map<String, Object>> pins = new ArrayList<>();

                for (Component component : circuit.getComponents()) {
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
                states.put(circuitName, circuitState);
            }
        }

        return states;
    }
}
