
"use client";

import { useRef, useState, forwardRef, useCallback } from 'react';
import type { CanvasElement, LineElement } from '@/lib/types';
import Image from 'next/image';

interface CanvasProps {
  width: number;
  height: number;
  elements: CanvasElement[];
  selectedElementId: string | null;
  setSelectedElementId: (id: string | null) => void;
  updateElement: (id: string, newProps: Partial<CanvasElement>) => void;
  zoom: number;
}

const shadowClasses = {
  none: '',
  sm: 'drop-shadow-sm',
  md: 'drop-shadow-md',
  lg: 'drop-shadow-lg',
  xl: 'drop-shadow-xl',
}

function renderElementContent(el: CanvasElement) {
  const commonStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    border: `${el.borderWidth}px solid ${el.borderColor}`,
    backgroundColor: 'backgroundColor' in el ? el.backgroundColor : undefined,
  };

  switch (el.type) {
    case 'text':
      return (
        <div style={{ ...commonStyle, backgroundColor: 'transparent', color: el.color, fontSize: `${el.fontSize}px`, fontFamily: el.fontFamily, lineHeight: 1.2, whiteSpace: 'pre-wrap', wordBreak: 'break-word', textAlign: el.textAlign }}>
          {el.text}
        </div>
      );
    case 'rect':
      return <div style={{ ...commonStyle }} />;
    case 'circle':
      return <div style={{ ...commonStyle, borderRadius: '50%' }} />;
    case 'triangle':
        return <div style={{ ...commonStyle, clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }} />;
    case 'star':
        return <div style={{ ...commonStyle, clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' }} />;
    case 'pentagon':
        return <div style={{ ...commonStyle, clipPath: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)' }} />;
    case 'line':
        const lineEl = el as LineElement;
        return <div style={{ ...commonStyle, backgroundColor: lineEl.stroke, height: `${lineEl.strokeWidth}px` }} />;
    case 'image':
      return (
        <Image
            src={el.src}
            alt="User content"
            layout="fill"
            objectFit="cover"
            data-ai-hint={el['data-ai-hint']}
            style={{ pointerEvents: 'none', border: `${el.borderWidth}px solid ${el.borderColor}` }}
          />
      );
    default:
      return null;
  }
}

const ResizeHandle = ({ onMouseDown }: { onMouseDown: (e: React.MouseEvent) => void }) => (
    <div
      className="absolute bg-white border-2 border-primary rounded-full w-3 h-3 -m-1.5"
      onMouseDown={onMouseDown}
      style={{ cursor: 'nwse-resize' }}
    />
);

export const Canvas = forwardRef<HTMLDivElement, CanvasProps>(({
  width,
  height,
  elements,
  selectedElementId,
  setSelectedElementId,
  updateElement,
  zoom
}, ref) => {
  const [action, setAction] = useState<{
      type: 'move' | 'resize';
      startX: number;
      startY: number;
      elX: number;
      elY: number;
      elW: number;
      elH: number;
  } | null>(null);
  const a4SheetRef = useRef<HTMLDivElement>(null);

  const getMousePos = useCallback((e: React.MouseEvent) => {
    const rect = a4SheetRef.current!.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    };
  }, [zoom]);


  const handleMouseDown = (e: React.MouseEvent, el: CanvasElement) => {
    e.stopPropagation();
    setSelectedElementId(el.id);
    const mousePos = getMousePos(e);
    setAction({
      type: 'move',
      startX: mousePos.x,
      startY: mousePos.y,
      elX: el.x,
      elY: el.y,
      elW: el.width,
      elH: el.height,
    });
  };
  
  const handleResizeHandleMouseDown = (e: React.MouseEvent, el: CanvasElement) => {
      e.stopPropagation();
      setSelectedElementId(el.id);
      const mousePos = getMousePos(e);
      setAction({
          type: 'resize',
          startX: mousePos.x,
          startY: mousePos.y,
          elX: el.x,
          elY: el.y,
          elW: el.width,
          elH: el.height,
      });
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!action || !selectedElementId) return;

    const mousePos = getMousePos(e);
    const dx = mousePos.x - action.startX;
    const dy = mousePos.y - action.startY;

    if (action.type === 'move') {
      updateElement(selectedElementId, { x: action.elX + dx, y: action.elY + dy });
    } else if (action.type === 'resize') {
        const newWidth = Math.max(20, action.elW + dx);
        const newHeight = Math.max(20, action.elH + dy);
        updateElement(selectedElementId, { width: newWidth, height: newHeight });
    }
  };

  const handleMouseUp = () => {
    setAction(null);
  };
  
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
        setSelectedElementId(null);
    }
  };
  
  const selectedElement = elements.find(el => el.id === selectedElementId);

  return (
    <div
      ref={ref}
      className="a4-canvas bg-white shadow-lg origin-top"
      style={{ 
          width: `${width}px`, 
          height: `${height}px`,
          transform: `scale(${zoom})`,
       }}
    >
      <div 
        ref={a4SheetRef} 
        className="w-full h-full relative"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleCanvasClick}
      >
        {elements.sort((a,b) => a.zIndex - b.zIndex).map(el => (
          <div
            key={el.id}
            onMouseDown={(e) => handleMouseDown(e, el)}
            className={`absolute cursor-move transition-shadow duration-200 ${selectedElementId === el.id ? 'ring-2 ring-primary ring-offset-2 shadow-2xl' : 'hover:shadow-md'} ${shadowClasses[el.shadow]}`}
            style={{
              top: `${el.y}px`,
              left: `${el.x}px`,
              width: `${el.width}px`,
              height: el.type === 'line' ? `${(el as LineElement).strokeWidth}px` : `${el.height}px`,
              transform: `rotate(${el.rotation}deg)`,
              transformOrigin: 'center center',
              zIndex: el.zIndex,
            }}
          >
            {renderElementContent(el)}
             {selectedElementId === el.id && (
                <>
                  {/* Top-left */}
                  {/* <ResizeHandle onMouseDown={(e) => handleResizeHandleMouseDown(e, el)} /> */}
                  {/* Top-right */}
                  {/* <ResizeHandle onMouseDown={(e) => handleResizeHandleMouseDown(e, el)} style={{ left: '100%', cursor: 'nesw-resize' }} /> */}
                  {/* Bottom-left */}
                  {/* <ResizeHandle onMouseDown={(e) => handleResizeHandleMouseDown(e, el)} style={{ top: '100%', cursor: 'nesw-resize' }} /> */}
                  {/* Bottom-right */}
                  <div className="absolute w-3 h-3 bg-white border-2 border-primary rounded-full -right-1.5 -bottom-1.5 cursor-se-resize" onMouseDown={(e) => handleResizeHandleMouseDown(e,el)}></div>
                </>
             )}
          </div>
        ))}
      </div>
    </div>
  );
});

Canvas.displayName = "Canvas";
