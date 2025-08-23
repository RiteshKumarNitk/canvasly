
"use client";

import { useRef, useState, forwardRef, useCallback, useEffect } from 'react';
import type { CanvasElement, LineElement, DrawingElement, VectorElement, TextElement } from '@/lib/types';
import Image from 'next/image';
import { RotateCw } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';

interface CanvasProps {
  width: number;
  height: number;
  elements: CanvasElement[];
  selectedElementId: string | null;
  setSelectedElementId: (id: string | null) => void;
  updateElement: (id: string, newProps: Partial<CanvasElement>, commit?: boolean) => void;
  zoom: number;
  backgroundColor: string;
  editingElementId: string | null;
  setEditingElementId: (id: string | null) => void;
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
    borderRadius: `${el.borderRadius || 0}px`,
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
        rx={el.borderRadius || 0}
      />
  )

  switch (el.type) {
    case 'text':
      const textEl = el as TextElement;
      const textShadow = textEl.textShadow?.enabled
        ? `${textEl.textShadow.offsetX}px ${textEl.textShadow.offsetY}px ${textEl.textShadow.blur}px ${textEl.textShadow.color}`
        : 'none';
      return (
        <div style={{ ...commonStyle, border: 'none', backgroundColor: 'transparent', color: el.color, fontSize: `${el.fontSize}px`, fontFamily: el.fontFamily, lineHeight: 1.2, whiteSpace: 'pre-wrap', wordBreak: 'break-word', textAlign: el.textAlign, textShadow, fontWeight: el.fontWeight, fontStyle: el.fontStyle }}>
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
            style={{ pointerEvents: 'none', border: `${el.borderWidth}px solid ${el.borderColor}`, borderRadius: `${el.borderRadius || 0}px` }}
          />
      );
    // case 'drawing':
    //   const drawingEl = el as DrawingElement;
    //    if (!drawingEl.points || drawingEl.points.length === 0) return null;
    //   const pathData = getSvgPathFromStroke(
    //     getStroke(drawingEl.points, {
    //       size: drawingEl.strokeWidth,
    //       thinning: 0.5,
    //       smoothing: 0.5,
    //       streamline: 0.5,
    //     })
    //   );
    //   return <path d={pathData} style={{ stroke: drawingEl.stroke, fill: drawingEl.stroke, strokeWidth: 0, pointerEvents: 'none' }} />;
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
  backgroundColor,
  editingElementId,
  setEditingElementId,
}, ref) => {
  const [action, setAction] = useState<{
      type: 'move' | 'resize' | 'rotate';
      startX: number;
      startY: number;
      initialElement: CanvasElement;
      startAngle?: number;
      centerX?: number;
      centerY?: number;
  } | null>(null);
  const a4SheetRef = useRef<HTMLDivElement>(null);
  const editingTextareaRef = useRef<HTMLTextAreaElement>(null);

  const getMousePos = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!a4SheetRef.current) return { x: 0, y: 0 };
    const rect = a4SheetRef.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    };
  }, [zoom]);


  const handleMouseDown = (e: React.MouseEvent, el: CanvasElement) => {
    e.stopPropagation();
    if (el.id === editingElementId) return;
    setSelectedElementId(el.id);
    const mousePos = getMousePos(e);
    setAction({
      type: 'move',
      startX: mousePos.x,
      startY: mousePos.y,
      initialElement: el,
    });
  };

  const handleElementDoubleClick = (e: React.MouseEvent, el: CanvasElement) => {
    e.stopPropagation();
    if (el.type === 'text') {
      setSelectedElementId(el.id);
      setEditingElementId(el.id);
      setAction(null);
    }
  };

  useEffect(() => {
    if (editingElementId && editingTextareaRef.current) {
        editingTextareaRef.current.focus();
        editingTextareaRef.current.select();
    }
  }, [editingElementId]);
  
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
  }, [action, getMousePos, height, selectedElementId, updateElement, width]);

  const handleMouseUp = useCallback(() => {
    if (action && selectedElementId) {
        const finalElement = elements.find(el => el.id === selectedElementId);
        if (finalElement) {
            updateElement(selectedElementId, finalElement, true);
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
  
  const selectedElement = elements.find(el => el.id === selectedElementId);
  const canvasCursor = 'default';

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (editingElementId) {
          updateElement(editingElementId, { text: e.target.value }, false);
      }
  };

  const handleTextareaBlur = () => {
      if (editingElementId) {
          const finalElement = elements.find(el => el.id === editingElementId);
          if (finalElement) {
              updateElement(editingElementId, finalElement, true);
          }
          setEditingElementId(null);
      }
  };

  return (
    <div
      ref={ref}
      className="a4-canvas shadow-lg origin-top"
      style={{ 
          width: `${width}px`, 
          height: `${height}px`,
          transform: `scale(${zoom})`,
          backgroundColor: backgroundColor,
       }}
    >
      <div 
        ref={a4SheetRef} 
        className="w-full h-full relative"
        style={{ cursor: canvasCursor }}
      >
        <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
           <defs />
        </svg>
        {elements.filter(el => el.type !== 'drawing').sort((a,b) => a.zIndex - b.zIndex).map(el => {
          const isEditing = el.id === editingElementId;
          return (
            <div
              key={el.id}
              onMouseDown={(e) => handleMouseDown(e, el)}
              onDoubleClick={(e) => handleElementDoubleClick(e, el)}
              className={`absolute transition-shadow duration-200 ${!isEditing && selectedElementId === el.id ? 'ring-2 ring-primary ring-offset-2 shadow-2xl' : 'hover:shadow-md'} ${shadowClasses[el.shadow]}`}
              style={{
                top: `${el.y}px`,
                left: `${el.x}px`,
                width: `${el.width}px`,
                height: el.type === 'line' ? `${(el as LineElement).strokeWidth}px` : `${el.height}px`,
                transform: `rotate(${el.rotation}deg) scale(${el.scaleX}, ${el.scaleY})`,
                transformOrigin: 'center center',
                zIndex: el.zIndex,
                cursor: 'move',
                opacity: el.opacity,
              }}
            >
              {isEditing && el.type === 'text' ? (
                  <Textarea
                    ref={editingTextareaRef}
                    value={(el as TextElement).text}
                    onChange={handleTextChange}
                    onBlur={handleTextareaBlur}
                    className="absolute inset-0 w-full h-full p-0 m-0 resize-none border-2 border-primary bg-transparent focus:outline-none focus:ring-0"
                    style={{
                      fontSize: `${(el as TextElement).fontSize}px`,
                      fontFamily: (el as TextElement).fontFamily,
                      color: (el as TextElement).color,
                      textAlign: (el as TextElement).textAlign,
                      lineHeight: 1.2,
                      fontWeight: (el as TextElement).fontWeight,
                      fontStyle: (el as TextElement).fontStyle,
                    }}
                   />
              ) : (
                renderElementContent(el)
              )}

               {selectedElementId === el.id && !isEditing && (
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
          )
        })}
      </div>
    </div>
  );
});

Canvas.displayName = "Canvas";
