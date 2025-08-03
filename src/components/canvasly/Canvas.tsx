
"use client";

import { useRef, useState, forwardRef } from 'react';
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

export const Canvas = forwardRef<HTMLDivElement, CanvasProps>(({
  width,
  height,
  elements,
  selectedElementId,
  setSelectedElementId,
  updateElement,
  zoom
}, ref) => {
  const [dragStart, setDragStart] = useState<{ x: number; y: number; elX: number; elY: number } | null>(null);
  const a4SheetRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>, el: CanvasElement) => {
    e.stopPropagation();
    setSelectedElementId(el.id);
    const canvasRect = a4SheetRef.current?.getBoundingClientRect();
    if (!canvasRect) return;

    setDragStart({
      x: e.clientX / zoom - canvasRect.left / zoom, // Use canvas-relative coords
      y: e.clientY / zoom - canvasRect.top / zoom,  // Use canvas-relative coords
      elX: el.x,
      elY: el.y,
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragStart && selectedElementId) {
      const canvasRect = a4SheetRef.current?.getBoundingClientRect();
      if (!canvasRect) return;
      
      const mouseX = e.clientX / zoom - canvasRect.left / zoom;
      const mouseY = e.clientY / zoom - canvasRect.top / zoom;
      
      const dx = mouseX - dragStart.x;
      const dy = mouseY - dragStart.y;
      updateElement(selectedElementId, { x: dragStart.elX + dx, y: dragStart.elY + dy });
    }
  };

  const handleMouseUp = () => {
    setDragStart(null);
  };
  
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === a4SheetRef.current) {
      setSelectedElementId(null);
    }
  };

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
          </div>
        ))}
      </div>
    </div>
  );
});

Canvas.displayName = "Canvas";

    
