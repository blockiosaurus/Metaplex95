'use client';

import { useRef, useCallback, ReactNode } from 'react';
import { useWindowManager, WindowState } from '@/hooks/useWindowManager';
import styles from './Window.module.css';

interface WindowProps {
  window: WindowState;
  children: ReactNode;
}

export function Window({ window: win, children }: WindowProps) {
  const {
    closeWindow,
    focusWindow,
    minimizeWindow,
    maximizeWindow,
    restoreWindow,
    moveWindow,
  } = useWindowManager();

  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (win.maximized) return;
      focusWindow(win.id);
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: win.x,
        origY: win.y,
      };

      const onMouseMove = (e: MouseEvent) => {
        if (!dragRef.current) return;
        moveWindow(
          win.id,
          dragRef.current.origX + e.clientX - dragRef.current.startX,
          dragRef.current.origY + e.clientY - dragRef.current.startY
        );
      };

      const onMouseUp = () => {
        dragRef.current = null;
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
      };

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    },
    [win.id, win.x, win.y, win.maximized, focusWindow, moveWindow]
  );

  if (win.minimized) return null;

  const windowStyle: React.CSSProperties = win.maximized
    ? {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 28,
        zIndex: win.zIndex,
      }
    : {
        position: 'absolute',
        top: win.y,
        left: win.x,
        width: win.width,
        height: win.height,
        zIndex: win.zIndex,
      };

  return (
    <div
      className={`window ${styles.window}`}
      style={windowStyle}
      onMouseDown={() => focusWindow(win.id)}
    >
      <div className="title-bar" onMouseDown={onMouseDown}>
        <div className="title-bar-text">{win.title}</div>
        <div className="title-bar-controls">
          <button
            aria-label="Minimize"
            onClick={() => minimizeWindow(win.id)}
          />
          <button
            aria-label={win.maximized ? 'Restore' : 'Maximize'}
            onClick={() =>
              win.maximized ? restoreWindow(win.id) : maximizeWindow(win.id)
            }
          />
          <button
            aria-label="Close"
            onClick={() => closeWindow(win.id)}
          />
        </div>
      </div>
      <div className={`window-body ${styles.body}`}>{children}</div>
    </div>
  );
}
