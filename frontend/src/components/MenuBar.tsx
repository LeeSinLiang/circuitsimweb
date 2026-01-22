import { useState } from 'react';
import { useCircuitStore } from '../state/circuitStore';

type MenuItemData =
  | { label: string; shortcut?: string; action?: () => void; divider?: false }
  | { divider: true };

interface MenuItemProps {
  label: string;
  items: MenuItemData[];
}

function MenuItemComponent({ label, items }: MenuItemProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className="menu-item"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <span className="menu-label">{label}</span>
      {isOpen && (
        <div className="menu-dropdown">
          {items.map((item, idx) => {
            if ('divider' in item && item.divider) {
              return <div key={idx} className="menu-divider" />;
            }
            const menuItem = item as { label: string; shortcut?: string; action?: () => void };
            return (
              <div
                key={idx}
                className="menu-dropdown-item"
                onClick={() => {
                  menuItem.action?.();
                  setIsOpen(false);
                }}
              >
                <span>{menuItem.label}</span>
                {menuItem.shortcut && <span className="menu-shortcut">{menuItem.shortcut}</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MenuBar() {
  const { loadFile, reset } = useCircuitStore();

  const handleFileOpen = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.sim';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const content = await file.text();
        loadFile(content);
      }
    };
    input.click();
  };

  const fileMenu: MenuItemData[] = [
    { label: 'New', shortcut: 'Ctrl+N', action: () => {} },
    { label: 'Open...', shortcut: 'Ctrl+O', action: handleFileOpen },
    { divider: true },
    { label: 'Save', shortcut: 'Ctrl+S', action: () => {} },
    { label: 'Save As...', shortcut: 'Ctrl+Shift+S', action: () => {} },
    { divider: true },
    { label: 'Exit', action: () => {} },
  ];

  const editMenu: MenuItemData[] = [
    { label: 'Undo', shortcut: 'Ctrl+Z', action: () => {} },
    { label: 'Redo', shortcut: 'Ctrl+Y', action: () => {} },
    { divider: true },
    { label: 'Cut', shortcut: 'Ctrl+X', action: () => {} },
    { label: 'Copy', shortcut: 'Ctrl+C', action: () => {} },
    { label: 'Paste', shortcut: 'Ctrl+V', action: () => {} },
    { label: 'Delete', shortcut: 'Del', action: () => {} },
    { divider: true },
    { label: 'Select All', shortcut: 'Ctrl+A', action: () => {} },
  ];

  const viewMenu: MenuItemData[] = [
    { label: 'Zoom In', shortcut: 'Ctrl++', action: () => {} },
    { label: 'Zoom Out', shortcut: 'Ctrl+-', action: () => {} },
    { label: 'Reset Zoom', shortcut: 'Ctrl+0', action: () => {} },
  ];

  const circuitsMenu: MenuItemData[] = [
    { label: 'New Circuit', action: () => {} },
    { label: 'Delete Circuit', action: () => {} },
    { divider: true },
    { label: 'Rename Circuit', action: () => {} },
  ];

  const simulationMenu: MenuItemData[] = [
    { label: 'Step', shortcut: 'Space', action: () => {} },
    { label: 'Step All', action: () => {} },
    { divider: true },
    { label: 'Reset Simulation', shortcut: 'Ctrl+R', action: reset },
    { divider: true },
    { label: 'Tick Clock', shortcut: 'T', action: () => {} },
    { label: 'Start Clock', action: () => {} },
    { label: 'Stop Clock', action: () => {} },
  ];

  const helpMenu: MenuItemData[] = [
    { label: 'Help', shortcut: 'F1', action: () => {} },
    { divider: true },
    { label: 'About CircuitSim Web', action: () => {} },
  ];

  return (
    <div className="menu-bar">
      <MenuItemComponent label="File" items={fileMenu} />
      <MenuItemComponent label="Edit" items={editMenu} />
      <MenuItemComponent label="View" items={viewMenu} />
      <MenuItemComponent label="Circuits" items={circuitsMenu} />
      <MenuItemComponent label="Simulation" items={simulationMenu} />
      <MenuItemComponent label="Help" items={helpMenu} />
    </div>
  );
}
