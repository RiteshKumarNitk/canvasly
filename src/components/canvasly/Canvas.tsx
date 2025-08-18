
"use client";

import { useRef, useState, forwardRef, useCallback, useEffect } from 'react';
import type { CanvasElement, LineElement, DrawingElement, VectorElement } from '@/lib/types';
import Image from 'next/image';
import { RotateCw } from 'lucide-react';
import { getSvgPathFromStroke } from '@/lib/utils';
import getStroke from 'perfect-freehand';

interface CanvasProps {
  width: number;
  height: number;
  elements: CanvasElement[];
  selectedElementId: string | null;
  setSelectedElementId: (id: string | null) => void;
  updateElement: (id: string, newProps: Partial<CanvasElement>, commit?: boolean) => void;
  zoom: number;
  isDrawing: boolean;
  penColor: string;
  penWidth: number;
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
  };

  const svgStyle: React.CSSProperties = {
    ...commonStyle,
    border: 'none',
  }

  const SvgBorder = () => (
     <rect
        x={el.borderWidth / 2}
        y={el.borderWidth / 2}
        width={el.width - el.borderWidth}
        height={el.height - el.borderWidth}
        fill="transparent"
        stroke={el.borderColor}
        strokeWidth={el.borderWidth}
      />
  )

  switch (el.type) {
    case 'text':
      return (
        <div style={{ ...commonStyle, border: 'none', backgroundColor: 'transparent', color: el.color, fontSize: `${el.fontSize}px`, fontFamily: el.fontFamily, lineHeight: 1.2, whiteSpace: 'pre-wrap', wordBreak: 'break-word', textAlign: el.textAlign }}>
          {el.text}
        </div>
      );
    case 'rect':
      return <div style={{ ...commonStyle, backgroundColor: el.backgroundColor }} />;
    case 'circle':
      return <div style={{ ...commonStyle, borderRadius: '50%', backgroundColor: el.backgroundColor }} />;
    case 'triangle':
        return (
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={svgStyle}>
                <polygon points="50,0 100,100 0,100" fill={el.backgroundColor} />
                <SvgBorder />
            </svg>
        );
    case 'star':
        return (
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={svgStyle}>
                <polygon points="50,0 61,35 98,35 68,57 79,91 50,70 21,91 32,57 2,35 39,35" fill={el.backgroundColor} />
                 <SvgBorder />
            </svg>
        );
    case 'pentagon':
         return (
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={svgStyle}>
                <polygon points="50,0 100,38 82,100 18,100 0,38" fill={el.backgroundColor} />
                 <SvgBorder />
            </svg>
        );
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
    case 'drawing':
      const drawingEl = el as DrawingElement;
       if (!drawingEl.points || drawingEl.points.length === 0) return null;
      const pathData = getSvgPathFromStroke(
        getStroke(drawingEl.points, {
          size: drawingEl.strokeWidth,
          thinning: 0.5,
          smoothing: 0.5,
          streamline: 0.5,
        })
      );
      return <path d={pathData} style={{ stroke: drawingEl.stroke, fill: drawingEl.stroke, strokeWidth: 0, pointerEvents: 'none' }} />;
    case 'vector':
        const vectorEl = el as VectorElement;
        const processedSvg = vectorEl.svg
            .replace(/width="[^"]*"/, 'width="100%"')
            .replace(/height="[^"]*"/, 'height="100%"')
            .replace(/fill="[^"]*"/g, '')
            .replace(/stroke="[^"]*"/g, '');

        return <div 
            style={{ ...commonStyle, border: 'none', color: vectorEl.color, fill: 'currentColor' }} 
            dangerouslySetInnerHTML={{ __html: processedSvg }} 
        />;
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
  zoom,
  isDrawing,
  penColor,
  penWidth,
}, ref) => {
  const [action, setAction] = useState<{
      type: 'move' | 'resize' | 'rotate' | 'draw';
      startX: number;
      startY: number;
      initialElement: CanvasElement;
      drawingId?: string;
      startAngle?: number;
      centerX?: number;
      centerY?: number;
  } | null>(null);
  const a4SheetRef = useRef<HTMLDivElement>(null);

  const getMousePos = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!a4SheetRef.current) return { x: 0, y: 0 };
    const rect = a4SheetRef.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    };
  }, [zoom]);


  const handleMouseDown = (e: React.MouseEvent, el?: CanvasElement) => {
    e.stopPropagation();
    const mousePos = getMousePos(e);

    if (isDrawing) {
      const newDrawingId = crypto.randomUUID();
      const maxZ = Math.max(-1, ...elements.map(el => el.zIndex)) + 1;
      const newElement: DrawingElement = {
        id: newDrawingId,
        type: 'drawing',
        x: -1000, y: -1000, width: 0, height: 0, // Positioned off-screen initially
        rotation: 0,
        zIndex: maxZ,
        points: [{ x: mousePos.x, y: mousePos.y, pressure: e.pressure }],
        stroke: penColor,
        strokeWidth: penWidth,
        borderWidth: 0,
        borderColor: '#000000',
        shadow: 'none',
        scaleX: 1,
        scaleY: 1,
      }
      updateElement(newDrawingId, newElement, false);
      setAction({ type: 'draw', drawingId: newDrawingId, startX: mousePos.x, startY: mousePos.y, initialElement: newElement });
      return;
    }
    
    if (el) {
      setSelectedElementId(el.id);
      setAction({
        type: 'move',
        startX: mousePos.x,
        startY: mousePos.y,
        initialElement: el,
      });
    } else {
        setSelectedElementId(null);
    }
  };
  
  const handleResizeHandleMouseDown = (e: React.MouseEvent, el: CanvasElement) => {
      e.stopPropagation();
      setSelectedElementId(el.id);
      const mousePos = getMousePos(e);
      setAction({
          type: 'resize',
          startX: mousePos.x,
          startY: mousePos.y,
          initialElement: el,
      });
  }

  const handleRotateHandleMouseDown = (e: React.MouseEvent, el: CanvasElement) => {
    e.stopPropagation();
    setSelectedElementId(el.id);
    const mousePos = getMousePos(e);
    const centerX = el.x + el.width / 2;
    const centerY = el.y + el.height / 2;
    const startAngle = Math.atan2(mousePos.y - centerY, mousePos.x - centerX) * (180 / Math.PI) - el.rotation;

    setAction({
        type: 'rotate',
        startX: mousePos.x,
        startY: mousePos.y,
        initialElement: el,
        centerX,
        centerY,
        startAngle,
    });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!action) return;

    const mousePos = getMousePos(e);
    const dx = mousePos.x - action.startX;
    const dy = mousePos.y - action.startY;
    
    if (action.type === 'draw') {
        if (!action.drawingId) return;
        
        const currentDrawing = (elements.find(el => el.id === action.drawingId) || action.initialElement) as DrawingElement;

        if (currentDrawing) {
            const newPoints = [...currentDrawing.points, { x: mousePos.x, y: mousePos.y, pressure: e.pressure }];
            updateElement(action.drawingId, { ...currentDrawing, points: newPoints }, false);
        }
        return;
    }
    
    const selectedId = selectedElementId;
    if (!selectedId) return;
    
    const { initialElement } = action;

    if (action.type === 'move') {
      let newX = initialElement.x + dx;
      let newY = initialElement.y + dy;
      
      newX = Math.max(0, Math.min(newX, width - initialElement.width));
      newY = Math.max(0, Math.min(newY, height - initialElement.height));

      updateElement(selectedId, { x: newX, y: newY }, false);
    } else if (action.type === 'resize') {
        let newWidth = Math.max(20, initialElement.width + dx);
        let newHeight = Math.max(20, initialElement.height + dy);

        if (initialElement.x + newWidth > width) {
          newWidth = width - initialElement.x;
        }
        if (initialElement.y + newHeight > height) {
          newHeight = height - initialElement.y;
        }

        updateElement(selectedId, { width: newWidth, height: newHeight }, false);
    } else if (action.type === 'rotate') {
        const { centerX, centerY, startAngle } = action;
        if (centerX === undefined || centerY === undefined || startAngle === undefined) return;
        const currentAngle = Math.atan2(mousePos.y - centerY, mousePos.x - centerX) * (180 / Math.PI);
        const newRotation = currentAngle - startAngle;
        updateElement(selectedId, { rotation: newRotation }, false);
    }
  }, [action, elements, getMousePos, height, selectedElementId, updateElement, width]);

  const handleMouseUp = useCallback(() => {
    if (action) {
      if (action.type === 'draw' && action.drawingId) {
        const currentDrawing = elements.find(el => el.id === action.drawingId) as DrawingElement;

        if (currentDrawing && currentDrawing.points.length > 1) {
          const minX = Math.min(...currentDrawing.points.map(p => p.x));
          const minY = Math.min(...currentDrawing.points.map(p => p.y));
          const maxX = Math.max(...currentDrawing.points.map(p => p.x));
          const maxY = Math.max(...currentDrawing.points.map(p => p.y));
          
          updateElement(action.drawingId, {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY,
            points: currentDrawing.points.map(p => ({ x: p.x - minX, y: p.y - minY, pressure: p.pressure }))
          }, true); // Commit history after drawing is finished
        } else if (currentDrawing) {
           // This is a click, not a drag, so remove the temporary drawing element.
           updateElement(action.drawingId, { x: -1000 }, true);
        }
      } else if (selectedElementId) {
        const finalElement = elements.find(el => el.id === selectedElementId);
        if (finalElement) {
            updateElement(selectedElementId, finalElement, true);
        }
      }
    }
    setAction(null);
  }, [action, elements, updateElement, selectedElementId]);

  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => handleMouseMove(e);
    const handleGlobalMouseUp = () => handleMouseUp();
    
    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    
    return () => {
        window.removeEventListener('mousemove', handleGlobalMouseMove);
        window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);
  
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !isDrawing) {
        setSelectedElementId(null);
    }
  };
  
  const selectedElement = elements.find(el => el.id === selectedElementId);
  const canvasCursor = isDrawing ? 'crosshair' : 'default';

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
        onMouseDown={handleMouseDown}
        onClick={handleCanvasClick}
        style={{ cursor: canvasCursor }}
      >
        <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
           <defs />
           {elements.filter(el => el.type === 'drawing').sort((a,b) => a.zIndex - b.zIndex).map(el => {
              if (el.x === -1000) return null; // Don't render dummy elements
              return (
                 <g key={el.id} transform={`translate(${el.x}, ${el.y}) rotate(${el.rotation} ${el.width/2} ${el.height/2})`}>
                  {renderElementContent(el)}
                 </g>
              )
           })}
        </svg>
        {elements.filter(el => el.type !== 'drawing').sort((a,b) => a.zIndex - b.zIndex).map(el => (
          <div
            key={el.id}
            onMouseDown={(e) => handleMouseDown(e, el)}
            className={`absolute transition-shadow duration-200 ${selectedElementId === el.id ? 'ring-2 ring-primary ring-offset-2 shadow-2xl' : 'hover:shadow-md'} ${shadowClasses[el.shadow]}`}
            style={{
              top: `${el.y}px`,
              left: `${el.x}px`,
              width: `${el.width}px`,
              height: el.type === 'line' ? `${(el as LineElement).strokeWidth}px` : `${el.height}px`,
              transform: `rotate(${el.rotation}deg) scale(${el.scaleX}, ${el.scaleY})`,
              transformOrigin: 'center center',
              zIndex: el.zIndex,
              cursor: isDrawing ? 'crosshair' : 'move',
            }}
          >
            {renderElementContent(el)}
             {selectedElementId === el.id && !isDrawing && (
                <>
                   <div 
                    className="absolute -top-8 left-1/2 -translate-x-1/2 p-1 cursor-[grab] bg-white rounded-full shadow-md"
                    onMouseDown={(e) => handleRotateHandleMouseDown(e, el)}
                    title="Rotate"
                    >
                        <RotateCw className="w-4 h-4 text-primary" />
                    </div>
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

    