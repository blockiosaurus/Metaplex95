'use client';

import styles from './StartMenu.module.css';

interface MenuItem {
  label: string;
  icon: string;
  onClick: () => void;
  divider?: boolean;
}

interface StartMenuProps {
  items: MenuItem[];
  onClose: () => void;
}

export function StartMenu({ items, onClose }: StartMenuProps) {
  return (
    <>
      <div className={styles.backdrop} onClick={onClose} />
      <div className={styles.menu}>
        <div className={styles.sidebar}>
          <span className={styles.sidebarText}>YeetPlex95</span>
        </div>
        <div className={styles.items}>
          {items.map((item, i) => (
            <div key={i}>
              {item.divider && <hr className={styles.divider} />}
              <button
                className={styles.item}
                onClick={() => {
                  item.onClick();
                  onClose();
                }}
              >
                <span className={styles.itemIcon}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
