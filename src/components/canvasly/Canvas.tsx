
"use client";

import { useRef, useState } from 'react';
import type { CanvasElement } from '@/lib/types';
import Image from 'next/image';

interface CanvasProps {
  elements: CanvasElement[];
  selectedElementId: string | null;
  setSelectedElementId: (id: string | null) => void;
  updateElement: (id: string, newProps: Partial<CanvasElement>) => void;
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

export function Canvas({
  elements,
  selectedElementId,
  setSelectedElementId,
  updateElement,
}: CanvasProps) {
  const [dragStart, setDragStart] = useState<{ x: number; y: number; elX: number; elY: number } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>, el: CanvasElement) => {
    e.stopPropagation();
    setSelectedElementId(el.id);
    setDragStart({
      x: e.clientX,
      y: e.clientY,
      elX: el.x,
      elY: el.y,
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragStart && selectedElementId) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      updateElement(selectedElementId, { x: dragStart.elX + dx, y: dragStart.elY + dy });
    }
  };

  const handleMouseUp = () => {
    setDragStart(null);
  };
  
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === canvasRef.current) {
      setSelectedElementId(null);
    }
  };

  return (
    <div
      ref={canvasRef}
      className="w-full h-full"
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
            height: `${el.height}px`,
            transform: `rotate(${el.rotation}deg)`,
            zIndex: el.zIndex,
          }}
        >
          {renderElementContent(el)}
        </div>
      ))}
    </div>
  );
}
