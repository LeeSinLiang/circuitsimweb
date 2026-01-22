import { useCircuitStore } from '../state/circuitStore';

// Direction icons
const DirectionIcon = ({ direction }: { direction: string }) => {
  const rotations: Record<string, number> = {
    EAST: 0,
    SOUTH: 90,
    WEST: 180,
    NORTH: 270,
  };
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" style={{ transform: `rotate(${rotations[direction] || 0}deg)` }}>
      <polygon points="3,4 13,8 3,12" fill="currentColor"/>
    </svg>
  );
};

export function PropertiesPanel() {
  const { components, selectedComponents, currentCircuit, circuitStates, setPinValue } = useCircuitStore();

  // Use component.name as identifier (backend doesn't send id)
  const selectedComponent = selectedComponents.length === 1
    ? components.find((c) => c.name === selectedComponents[0])
    : null;

  const currentState = currentCircuit ? circuitStates[currentCircuit] : null;

  if (!selectedComponent) {
    return (
      <div className="properties-panel">
        <h3>Properties</h3>
        <p className="no-selection">No component selected</p>

        {/* Show general info when nothing selected */}
        <div className="properties-info">
          <p>Click a component on the canvas to view and edit its properties.</p>
        </div>
      </div>
    );
  }

  const isPinType = selectedComponent.type.toLowerCase().includes('pin');
  // Backend sends pins as array, find by name
  const pinState = currentState?.pins?.find((p) => p.name === selectedComponent.name);
  const componentType = selectedComponent.type.split('.').pop()?.replace('Peer', '') || selectedComponent.type;

  return (
    <div className="properties-panel">
      <h3>Properties</h3>

      {/* Component Name */}
      <div className="property-group">
        <label>Label</label>
        <input
          type="text"
          value={selectedComponent.name}
          readOnly
          className="property-input"
        />
      </div>

      {/* Component Type */}
      <div className="property-group">
        <label>Type</label>
        <span className="property-value">{componentType}</span>
      </div>

      {/* Position */}
      <div className="property-group">
        <label>Position</label>
        <div className="property-row">
          <div className="property-field">
            <span className="field-label">X:</span>
            <input type="number" value={selectedComponent.x} readOnly className="property-input small" />
          </div>
          <div className="property-field">
            <span className="field-label">Y:</span>
            <input type="number" value={selectedComponent.y} readOnly className="property-input small" />
          </div>
        </div>
      </div>

      {/* Direction Control */}
      <div className="property-group">
        <label>Direction</label>
        <div className="direction-grid">
          {['NORTH', 'EAST', 'SOUTH', 'WEST'].map((dir) => (
            <button
              key={dir}
              className={`direction-btn ${dir === 'EAST' ? 'active' : ''}`}
              title={dir}
            >
              <DirectionIcon direction={dir} />
            </button>
          ))}
        </div>
      </div>

      {/* Pin-specific properties */}
      {isPinType && pinState && (
        <>
          <div className="property-group">
            <label>Direction</label>
            <span className="property-value property-tag">
              {pinState.isInput ? 'Input' : 'Output'}
            </span>
          </div>

          <div className="property-group">
            <label>Bitsize</label>
            <div className="bitsize-grid">
              {[1, 2, 4, 8, 16, 32].map((size) => (
                <button
                  key={size}
                  className={`bitsize-btn ${pinState.bitSize === size ? 'active' : ''}`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="property-group">
            <label>Value</label>
            <div className="value-control">
              {!pinState.isInput ? (
                <>
                  <input
                    type="number"
                    value={pinState.numericValue ?? 0}
                    min={0}
                    max={(1 << pinState.bitSize) - 1}
                    onChange={(e) => {
                      if (currentCircuit) {
                        setPinValue(currentCircuit, selectedComponent.name, parseInt(e.target.value) || 0);
                      }
                    }}
                    className="property-input"
                  />
                  <span className="value-info">
                    0x{(pinState.numericValue ?? 0).toString(16).toUpperCase().padStart(Math.ceil(pinState.bitSize / 4), '0')}
                  </span>
                </>
              ) : (
                <span className="property-value">{pinState.value}</span>
              )}
            </div>
            <span className="property-hint">{pinState.bitSize}-bit value (0-{(1 << pinState.bitSize) - 1})</span>
          </div>

          <div className="property-group">
            <label>Binary</label>
            <span className="property-value monospace">
              {(pinState.numericValue ?? 0).toString(2).padStart(pinState.bitSize, '0')}
            </span>
          </div>
        </>
      )}

      {/* Properties from component */}
      {selectedComponent.properties && Object.keys(selectedComponent.properties).length > 0 && (
        <div className="property-group">
          <label>Component Properties</label>
          <div className="property-list">
            {Object.entries(selectedComponent.properties).map(([key, value]) => (
              <div key={key} className="property-list-item">
                <span className="prop-key">{key}:</span>
                <span className="prop-value">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
