"use client";

import { useState, useCallback } from 'react';
import { Header } from '@/components/canvasly/Header';
import { Toolbar } from '@/components/canvasly/Toolbar';
import { Canvas } from '@/components/canvasly/Canvas';
import { PropertiesPanel } from '@/components/canvasly/PropertiesPanel';
import type { CanvasElement, ElementType } from '@/lib/types';

export default function Home() {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  const addElement = useCallback((type: ElementType) => {
    const newElement: CanvasElement = {
      id: crypto.randomUUID(),
      type,
      x: 150,
      y: 150,
      width: type === 'text' ? 150 : 100,
      height: type === 'text' ? 40 : 100,
      rotation: 0,
      zIndex: elements.length,
      ...(type === 'text' && { text: 'Hello World', fontSize: 24, fontFamily: 'Roboto', color: '#000000' }),
      ...(type === 'rect' && { backgroundColor: '#34A853' }),
      ...(type === 'circle' && { backgroundColor: '#4285F4' }),
      ...(type === 'image' && { src: 'https://placehold.co/100x100.png', 'data-ai-hint': 'abstract' }),
    };
    setElements(prev => [...prev, newElement]);
    setSelectedElementId(newElement.id);
  }, [elements.length]);

  const updateElement = useCallback((id: string, newProps: Partial<CanvasElement>) => {
    setElements(prev => prev.map(el => (el.id === id ? { ...el, ...newProps } : el)));
  }, []);
  
  const deleteElement = useCallback((id: string) => {
    setElements(prev => prev.filter(el => el.id !== id));
    if (selectedElementId === id) {
      setSelectedElementId(null);
    }
  }, [selectedElementId]);

  const selectedElement = elements.find(el => el.id === selectedElementId) || null;

  return (
    <div className="flex flex-col h-screen w-full bg-background font-body text-foreground">
      <Header elements={elements} />
      <div className="flex flex-1 overflow-hidden">
        <Toolbar addElement={addElement} />
        <main className="flex-1 relative bg-background">
          <Canvas
            elements={elements}
            selectedElementId={selectedElementId}
            setSelectedElementId={setSelectedElementId}
            updateElement={updateElement}
          />
        </main>
        {selectedElement && (
          <PropertiesPanel
            element={selectedElement}
            updateElement={updateElement}
            deleteElement={deleteElement}
          />
        )}
      </div>
    </div>
  );
}
