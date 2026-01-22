import { useState } from 'react';
import { useCircuitStore } from '../state/circuitStore';

// Map component IDs to image filenames from CircuitSim
const COMPONENT_IMAGES: Record<string, string> = {
  'com.ra4king.circuitsim.gui.peers.wiring.PinPeer': 'InputPin.png',
  'com.ra4king.circuitsim.gui.peers.wiring.ConstantPeer': 'Constant.png',
  'com.ra4king.circuitsim.gui.peers.wiring.ClockPeer': 'Clock.png',
  'com.ra4king.circuitsim.gui.peers.wiring.SplitterPeer': 'Splitter.png',
  'com.ra4king.circuitsim.gui.peers.wiring.Tunnel': 'Tunnel.png',
  'com.ra4king.circuitsim.gui.peers.wiring.Probe': 'Probe.png',
  'com.ra4king.circuitsim.gui.peers.wiring.GroundPeer': 'Ground.png',
  'com.ra4king.circuitsim.gui.peers.wiring.PowerPeer': 'Power.png',
  'com.ra4king.circuitsim.gui.peers.wiring.TransistorPeer': 'Transistor.png',
  'com.ra4king.circuitsim.gui.peers.wiring.SimpleTransistorPeer': 'SimpleTransistor.png',
  'com.ra4king.circuitsim.gui.peers.gates.AndGatePeer': 'AndGate.png',
  'com.ra4king.circuitsim.gui.peers.gates.OrGatePeer': 'OrGate.png',
  'com.ra4king.circuitsim.gui.peers.gates.NotGatePeer': 'NotGate.png',
  'com.ra4king.circuitsim.gui.peers.gates.NandGatePeer': 'NandGate.png',
  'com.ra4king.circuitsim.gui.peers.gates.NorGatePeer': 'NorGate.png',
  'com.ra4king.circuitsim.gui.peers.gates.XorGatePeer': 'XorGate.png',
  'com.ra4king.circuitsim.gui.peers.gates.XnorGatePeer': 'XnorGate.png',
  'com.ra4king.circuitsim.gui.peers.gates.ControlledBufferPeer': 'Buffer.png',
  'com.ra4king.circuitsim.gui.peers.plexers.MultiplexerPeer': 'Mux.png',
  'com.ra4king.circuitsim.gui.peers.plexers.DemultiplexerPeer': 'Demux.png',
  'com.ra4king.circuitsim.gui.peers.plexers.DecoderPeer': 'Decoder.png',
  'com.ra4king.circuitsim.gui.peers.plexers.PriorityEncoderPeer': 'PriorityEncoder.png',
  'com.ra4king.circuitsim.gui.peers.arithmetic.AdderPeer': 'Adder.png',
  'com.ra4king.circuitsim.gui.peers.arithmetic.SubtractorPeer': 'Subtractor.png',
  'com.ra4king.circuitsim.gui.peers.arithmetic.MultiplierPeer': 'Multiplier.png',
  'com.ra4king.circuitsim.gui.peers.arithmetic.DividerPeer': 'Divider.png',
  'com.ra4king.circuitsim.gui.peers.arithmetic.NegatorPeer': 'Negator.png',
  'com.ra4king.circuitsim.gui.peers.arithmetic.ComparatorPeer': 'Comparator.png',
  'com.ra4king.circuitsim.gui.peers.arithmetic.BitExtenderPeer': 'BitExtender.png',
  'com.ra4king.circuitsim.gui.peers.arithmetic.ShifterPeer': 'Shifter.png',
  'com.ra4king.circuitsim.gui.peers.arithmetic.RandomGeneratorPeer': 'RandomGenerator.png',
  'com.ra4king.circuitsim.gui.peers.memory.RegisterPeer': 'Register.png',
  'com.ra4king.circuitsim.gui.peers.memory.RAMPeer': 'RAM.png',
  'com.ra4king.circuitsim.gui.peers.memory.ROMPeer': 'ROM.png',
  'com.ra4king.circuitsim.gui.peers.memory.DFlipFlopPeer': 'DFlipFlop.png',
  'com.ra4king.circuitsim.gui.peers.memory.SRFlipFlopPeer': 'SRFlipFlop.png',
  'com.ra4king.circuitsim.gui.peers.io.Button': 'Button.png',
  'com.ra4king.circuitsim.gui.peers.io.LED': 'LED.png',
  'com.ra4king.circuitsim.gui.peers.io.LEDMatrix': 'LEDMatrix.png',
  'com.ra4king.circuitsim.gui.peers.io.HexDisplay': 'HexDisplay.png',
  'com.ra4king.circuitsim.gui.peers.misc.Text': 'Text.png',
};

interface ComponentCategory {
  name: string;
  components: { id: string; label: string }[];
}

// Component categories matching CircuitSim desktop GUI exactly
const COMPONENT_CATEGORIES: ComponentCategory[] = [
  {
    name: 'Wiring',
    components: [
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.PinPeer', label: 'Input Pin' },
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.PinPeer:output', label: 'Output Pin' },
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.ClockPeer', label: 'Clock' },
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.PowerPeer', label: 'Power' },
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.GroundPeer', label: 'Ground' },
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.Probe', label: 'Probe' },
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.SplitterPeer', label: 'Splitter' },
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.Tunnel', label: 'Tunnel' },
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.ConstantPeer', label: 'Constant' },
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.SimpleTransistorPeer', label: 'Simple Transistor' },
      { id: 'com.ra4king.circuitsim.gui.peers.wiring.TransistorPeer', label: 'Transistor' },
    ],
  },
  {
    name: 'Gates',
    components: [
      { id: 'com.ra4king.circuitsim.gui.peers.gates.AndGatePeer', label: 'AND' },
      { id: 'com.ra4king.circuitsim.gui.peers.gates.NandGatePeer', label: 'NAND' },
      { id: 'com.ra4king.circuitsim.gui.peers.gates.OrGatePeer', label: 'OR' },
      { id: 'com.ra4king.circuitsim.gui.peers.gates.NorGatePeer', label: 'NOR' },
      { id: 'com.ra4king.circuitsim.gui.peers.gates.XorGatePeer', label: 'XOR' },
      { id: 'com.ra4king.circuitsim.gui.peers.gates.XnorGatePeer', label: 'XNOR' },
      { id: 'com.ra4king.circuitsim.gui.peers.gates.NotGatePeer', label: 'NOT' },
      { id: 'com.ra4king.circuitsim.gui.peers.gates.ControlledBufferPeer', label: 'Controlled Buffer' },
    ],
  },
  {
    name: 'Plexers',
    components: [
      { id: 'com.ra4king.circuitsim.gui.peers.plexers.MultiplexerPeer', label: 'Multiplexer' },
      { id: 'com.ra4king.circuitsim.gui.peers.plexers.DemultiplexerPeer', label: 'Demultiplexer' },
      { id: 'com.ra4king.circuitsim.gui.peers.plexers.DecoderPeer', label: 'Decoder' },
      { id: 'com.ra4king.circuitsim.gui.peers.plexers.PriorityEncoderPeer', label: 'Priority Encoder' },
    ],
  },
  {
    name: 'Memory',
    components: [
      { id: 'com.ra4king.circuitsim.gui.peers.memory.RegisterPeer', label: 'Register' },
      { id: 'com.ra4king.circuitsim.gui.peers.memory.SRFlipFlopPeer', label: 'SR Flip-Flop' },
      { id: 'com.ra4king.circuitsim.gui.peers.memory.DFlipFlopPeer', label: 'D Flip-Flop' },
      { id: 'com.ra4king.circuitsim.gui.peers.memory.RAMPeer', label: 'RAM' },
      { id: 'com.ra4king.circuitsim.gui.peers.memory.ROMPeer', label: 'ROM' },
    ],
  },
  {
    name: 'Arithmetic',
    components: [
      { id: 'com.ra4king.circuitsim.gui.peers.arithmetic.AdderPeer', label: 'Adder' },
      { id: 'com.ra4king.circuitsim.gui.peers.arithmetic.SubtractorPeer', label: 'Subtractor' },
      { id: 'com.ra4king.circuitsim.gui.peers.arithmetic.MultiplierPeer', label: 'Multiplier' },
      { id: 'com.ra4king.circuitsim.gui.peers.arithmetic.DividerPeer', label: 'Divider' },
      { id: 'com.ra4king.circuitsim.gui.peers.arithmetic.NegatorPeer', label: 'Negator' },
      { id: 'com.ra4king.circuitsim.gui.peers.arithmetic.ComparatorPeer', label: 'Comparator' },
      { id: 'com.ra4king.circuitsim.gui.peers.arithmetic.BitExtenderPeer', label: 'Bit Extender' },
      { id: 'com.ra4king.circuitsim.gui.peers.arithmetic.ShifterPeer', label: 'Shifter' },
      { id: 'com.ra4king.circuitsim.gui.peers.arithmetic.RandomGeneratorPeer', label: 'Random Generator' },
    ],
  },
  {
    name: 'I/O',
    components: [
      { id: 'com.ra4king.circuitsim.gui.peers.io.Button', label: 'Button' },
      { id: 'com.ra4king.circuitsim.gui.peers.io.LED', label: 'LED' },
      { id: 'com.ra4king.circuitsim.gui.peers.io.LEDMatrix', label: 'LED Matrix' },
      { id: 'com.ra4king.circuitsim.gui.peers.io.HexDisplay', label: 'Hex Display' },
    ],
  },
  {
    name: 'Misc',
    components: [
      { id: 'com.ra4king.circuitsim.gui.peers.misc.Text', label: 'Text' },
    ],
  },
];

// Get image path for a component
export function getComponentImagePath(componentId: string): string | null {
  // Handle special output pin case
  const baseId = componentId.replace(':output', '');
  const imageName = COMPONENT_IMAGES[baseId];
  if (componentId.includes(':output')) {
    return '/images/OutputPin.png';
  }
  return imageName ? `/images/${imageName}` : null;
}

export function ComponentPalette() {
  const { componentToPlace, setComponentToPlace, setDragComponent, setTool } = useCircuitStore();
  const [activeTab, setActiveTab] = useState('Wiring');

  const handleComponentClick = (componentId: string) => {
    setTool('component');
    setComponentToPlace(componentId);
  };

  const handleDragStart = (e: React.DragEvent, componentId: string) => {
    setDragComponent(componentId);
    e.dataTransfer.setData('text/plain', componentId);
    e.dataTransfer.effectAllowed = 'copy';

    const imagePath = getComponentImagePath(componentId);
    if (imagePath) {
      const img = new Image();
      img.src = imagePath;
      e.dataTransfer.setDragImage(img, 20, 20);
    }
  };

  const handleDragEnd = () => {
    setDragComponent(null);
  };

  const activeCategory = COMPONENT_CATEGORIES.find(c => c.name === activeTab);

  return (
    <div className="component-palette">
      {/* Tab headers - like desktop TabPane */}
      <div className="palette-tabs">
        {COMPONENT_CATEGORIES.map((category) => (
          <button
            key={category.name}
            className={`palette-tab ${activeTab === category.name ? 'active' : ''}`}
            onClick={() => setActiveTab(category.name)}
          >
            {category.name}
          </button>
        ))}
      </div>

      {/* Tab content - scrollable list of components */}
      <div className="palette-content">
        {activeCategory && (
          <div className="component-grid">
            {activeCategory.components.map((comp) => {
              const imagePath = getComponentImagePath(comp.id);
              return (
                <button
                  key={comp.id}
                  className={`component-button ${componentToPlace === comp.id ? 'selected' : ''}`}
                  onClick={() => handleComponentClick(comp.id)}
                  draggable
                  onDragStart={(e) => handleDragStart(e, comp.id)}
                  onDragEnd={handleDragEnd}
                  title={comp.label}
                >
                  <span className="component-icon">
                    {imagePath ? (
                      <img src={imagePath} alt={comp.label} />
                    ) : (
                      <span className="component-icon-placeholder">{comp.label[0]}</span>
                    )}
                  </span>
                  <span className="component-name">{comp.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
