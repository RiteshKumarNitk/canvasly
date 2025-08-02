
"use client";

import { useState, useCallback, useMemo } from 'react';
import { Header } from '@/components/canvasly/Header';
import { Toolbar } from '@/components/canvasly/Toolbar';
import { Canvas } from '@/components/canvasly/Canvas';
import { PropertiesPanel } from '@/components/canvasly/PropertiesPanel';
import { LayerPanel } from '@/components/canvasly/LayerPanel';
import type { CanvasElement, ElementType } from '@/lib/types';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { useToast } from '@/hooks/use-toast';
import { AiImageDialog } from '@/components/canvasly/AiImageDialog';
import { generateImageFlow } from '@/ai/flows/generate-image-flow';


export default function Home() {
  const [history, setHistory] = useState<CanvasElement[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const { toast } = useToast();
  
  const elements = useMemo(() => history[historyIndex] || [], [history, historyIndex]);

  const updateHistory = useCallback((newElements: CanvasElement[]) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newElements);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);
  
  const setElements = (updater: (prev: CanvasElement[]) => CanvasElement[]) => {
    const newElements = updater(elements);
    updateHistory(newElements);
  };

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setSelectedElementId(null);
    }
  }, [historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setSelectedElementId(null);
    }
  }, [historyIndex, history.length]);
  
  useHotkeys([
    ['mod+z', undo],
    ['mod+shift+z', redo],
  ]);

  const addElement = useCallback((type: ElementType, props: Partial<CanvasElement> = {}) => {
    const newElement: CanvasElement = {
      id: crypto.randomUUID(),
      type,
      x: 150,
      y: 150,
      width: 100,
      height: 100,
      rotation: 0,
      zIndex: elements.length,
      ...props,
      ...(type === 'text' && {
        text: 'Hello World',
        fontSize: 24,
        fontFamily: 'Roboto',
        color: '#000000',
        width: 150,
        height: 40,
        borderWidth: 0,
        borderColor: '#000000',
        shadow: 'none'
      }),
      ...(type === 'rect' && { backgroundColor: '#34A853', borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
      ...(type === 'circle' && { backgroundColor: '#4285F4', borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
      ...(type === 'image' && { src: 'https://placehold.co/100x100.png', 'data-ai-hint': 'abstract', borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
    };
    setElements(prev => [...prev, newElement]);
    setSelectedElementId(newElement.id);
  }, [elements.length, updateHistory]);

  const updateElement = useCallback((id: string, newProps: Partial<CanvasElement>) => {
    setElements(prev => prev.map(el => (el.id === id ? { ...el, ...newProps } : el)));
  }, [updateHistory]);
  
  const deleteElement = useCallback((id: string) => {
    setElements(prev => prev.filter(el => el.id !== id));
    if (selectedElementId === id) {
      setSelectedElementId(null);
    }
  }, [selectedElementId, updateHistory]);
  
  const bringToFront = useCallback((id: string) => {
    setElements(prev => {
      const maxZ = Math.max(...prev.map(el => el.zIndex));
      return prev.map(el => el.id === id ? {...el, zIndex: maxZ + 1} : el)
    });
  }, [updateHistory]);

  const sendToBack = useCallback((id: string) => {
    setElements(prev => {
      const minZ = Math.min(...prev.map(el => el.zIndex));
      return prev.map(el => el.id === id ? {...el, zIndex: minZ - 1} : el)
    });
  }, [updateHistory]);
  
  const handleAiGenerate = async (prompt: string) => {
    setIsAiDialogOpen(false);
    const { toastId } = toast({
      title: "AI Image Generation",
      description: "Generating your image, please wait...",
    });
    try {
      const { imageUrl } = await generateImageFlow(prompt);
      addElement('image', {
        src: imageUrl,
        'data-ai-hint': prompt.split(' ').slice(0, 2).join(' '),
        width: 300,
        height: 200,
      });
      toast({ toastId, title: "Success!", description: "Your AI image has been added to the canvas." });
    } catch (error) {
      console.error(error);
      toast({ toastId, variant: "destructive", title: "Error", description: "Could not generate image." });
    }
  };

  const selectedElement = elements.find(el => el.id === selectedElementId) || null;

  return (
    <>
      <div className="flex flex-col h-screen w-full bg-background font-body text-foreground">
        <Header 
          elements={elements}
          undo={undo}
          redo={redo}
          canUndo={historyIndex > 0}
          canRedo={historyIndex < history.length - 1}
          onSave={() => toast({ title: "Save Successful!", description: "Your canvas has been saved." })}
          onLoad={() => toast({ title: "Load Canceled", description: "Loading has not been implemented yet." })}
        />
        <div className="flex flex-1 overflow-hidden">
          <Toolbar addElement={addElement} openAiDialog={() => setIsAiDialogOpen(true)} />
          <LayerPanel 
            elements={elements} 
            selectedElementId={selectedElementId}
            onSelectElement={setSelectedElementId}
            onBringToFront={bringToFront}
            onSendToBack={sendToBack}
            onDeleteElement={deleteElement}
          />
          <main className="flex-1 relative bg-gray-200 dark:bg-gray-800">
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
      <AiImageDialog
        isOpen={isAiDialogOpen}
        onClose={() => setIsAiDialogOpen(false)}
        onGenerate={handleAiGenerate}
      />
    </>
  );
}
