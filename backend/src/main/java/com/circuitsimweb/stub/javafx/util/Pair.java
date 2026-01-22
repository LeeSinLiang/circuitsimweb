package javafx.util;

import java.io.Serializable;
import java.util.Objects;

/**
 * Stub implementation of javafx.util.Pair to avoid JavaFX dependency.
 * This class provides a simple key-value pair container that matches
 * the JavaFX Pair API used by CircuitSim's Simulator class.
 *
 * @param <K> the type of the key
 * @param <V> the type of the value
 */
public class Pair<K, V> implements Serializable {

    private final K key;
    private final V value;

    public Pair(K key, V value) {
        this.key = key;
        this.value = value;
    }

    public K getKey() {
        return key;
    }

    public V getValue() {
        return value;
    }

    @Override
    public String toString() {
        return key + "=" + value;
    }

    @Override
    public int hashCode() {
        return Objects.hash(key, value);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Pair<?, ?> pair = (Pair<?, ?>) o;
        return Objects.equals(key, pair.key) && Objects.equals(value, pair.value);
    }
}
