
"use client";

import { useState, useCallback, useMemo, useEffect } from 'react';
import { Header } from '@/components/canvasly/Header';
import { Toolbar } from '@/components/canvasly/Toolbar';
import { Canvas } from '@/components/canvasly/Canvas';
import { PropertiesPanel } from '@/components/canvasly/PropertiesPanel';
import { LayerPanel } from '@/components/canvasly/LayerPanel';
import type { CanvasElement, ElementType, Design } from '@/lib/types';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { useToast } from '@/hooks/use-toast';
import { AiImageDialog } from '@/components/canvasly/AiImageDialog';
import { generateImageFlow } from '@/ai/flows/generate-image-flow';
import { SaveDesignDialog } from '@/components/canvasly/SaveDesignDialog';
import { LoadDesignDialog } from '@/components/canvasly/LoadDesignDialog';
import { doc, setDoc, getDocs, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";


type DesignState = {
  id: string | null;
  name: string;
  elements: CanvasElement[];
}

export default function Home() {
  const [history, setHistory] = useState<DesignState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [isLoadDialogOpen, setIsLoadDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const currentDesign = useMemo(() => {
    return history[historyIndex] || { id: null, name: 'Untitled', elements: [] };
  }, [history, historyIndex]);

  useEffect(() => {
    // Initialize with a default empty state
    if (history.length === 0) {
      const initialDesign: DesignState = {
        id: crypto.randomUUID(),
        name: 'Untitled',
        elements: [],
      };
      setHistory([initialDesign]);
      setHistoryIndex(0);
    }
  }, [history.length]);
  

  const updateHistory = useCallback((newDesignState: DesignState) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newDesignState);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const setDesign = (updater: (prev: DesignState) => DesignState) => {
    const newDesign = updater(currentDesign);
    updateHistory(newDesign);
  };
  
  const setElements = (updater: (prev: CanvasElement[]) => CanvasElement[]) => {
    setDesign(prev => ({ ...prev, elements: updater(prev.elements) }));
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
    ['mod+s', (e) => { e.preventDefault(); setIsSaveDialogOpen(true); }],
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
      zIndex: currentDesign.elements.length,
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
        shadow: 'none',
        textAlign: 'left',
      }),
      ...(type === 'rect' && { backgroundColor: '#34A853', borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
      ...(type === 'circle' && { backgroundColor: '#4285F4', borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
      ...(type === 'triangle' && { backgroundColor: '#FBBC05', borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
      ...(type === 'star' && { backgroundColor: '#EA4335', borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
      ...(type === 'image' && { src: 'https://placehold.co/100x100.png', 'data-ai-hint': 'abstract', borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
    } as CanvasElement;
    setElements(prev => [...prev, newElement]);
    setSelectedElementId(newElement.id);
  }, [currentDesign.elements.length, setElements]);

  const updateElement = useCallback((id: string, newProps: Partial<CanvasElement>) => {
    setElements(prev => prev.map(el => (el.id === id ? { ...el, ...newProps } : el)));
  }, [setElements]);
  
  const deleteElement = useCallback((id: string) => {
    setElements(prev => prev.filter(el => el.id !== id));
    if (selectedElementId === id) {
      setSelectedElementId(null);
    }
  }, [selectedElementId, setElements]);
  
  const bringToFront = useCallback((id: string) => {
    setElements(prev => {
      const maxZ = Math.max(-1, ...prev.map(el => el.zIndex));
      return prev.map(el => el.id === id ? {...el, zIndex: maxZ + 1} : el)
    });
  }, [setElements]);

  const sendToBack = useCallback((id: string) => {
    setElements(prev => {
      const minZ = Math.min(Infinity, ...prev.map(el => el.zIndex));
      return prev.map(el => el.id === id ? {...el, zIndex: minZ - 1} : el)
    });
  }, [setElements]);
  
  const handleAiGenerate = async (prompt: string) => {
    setIsAiDialogOpen(false);
    const { id: toastId, update } = toast({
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
      update({ id: toastId, title: "Success!", description: "Your AI image has been added to the canvas." });
    } catch (error) {
      console.error(error);
      update({ id: toastId, variant: "destructive", title: "Error", description: "Could not generate image." });
    }
  };

  const handleSaveDesign = async (name: string) => {
    setIsSaving(true);
    const id = currentDesign.id || crypto.randomUUID();
    const designToSave: Design = {
      id,
      name,
      elements: currentDesign.elements,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, "designs", id), designToSave);
      setDesign(d => ({ ...d, id, name }));
      toast({ title: "Save Successful!", description: `"${name}" has been saved.` });
    } catch (error) {
      console.error("Error saving design: ", error);
      toast({ variant: "destructive", title: "Save Failed", description: "Could not save your design." });
    } finally {
      setIsSaving(false);
      setIsSaveDialogOpen(false);
    }
  };

  const handleLoadDesign = (design: Design) => {
    updateHistory({ id: design.id, name: design.name, elements: design.elements });
    setSelectedElementId(null);
    setIsLoadDialogOpen(false);
    toast({ title: "Load Successful!", description: `"${design.name}" has been loaded.` });
  };
  
  const selectedElement = currentDesign.elements.find(el => el.id === selectedElementId) || null;

  return (
    <>
      <div className="flex flex-col h-screen w-full bg-background font-body text-foreground">
        <Header 
          undo={undo}
          redo={redo}
          canUndo={historyIndex > 0}
          canRedo={historyIndex < history.length - 1}
          onSave={() => setIsSaveDialogOpen(true)}
          onLoad={() => setIsLoadDialogOpen(true)}
        />
        <div className="flex flex-1 overflow-hidden">
          <Toolbar addElement={addElement} openAiDialog={() => setIsAiDialogOpen(true)} />
          <LayerPanel 
            elements={currentDesign.elements} 
            selectedElementId={selectedElementId}
            onSelectElement={setSelectedElementId}
            onBringToFront={bringToFront}
            onSendToBack={sendToBack}
            onDeleteElement={deleteElement}
          />
          <main className="flex-1 relative bg-gray-200 dark:bg-gray-800">
            <Canvas
              elements={currentDesign.elements}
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
      <SaveDesignDialog
        isOpen={isSaveDialogOpen}
        onClose={() => setIsSaveDialogOpen(false)}
        onSave={handleSaveDesign}
        isSaving={isSaving}
        defaultName={currentDesign.name}
      />
      <LoadDesignDialog
        isOpen={isLoadDialogOpen}
        onClose={() => setIsLoadDialogOpen(false)}
        onLoad={handleLoadDesign}
      />
    </>
  );
}
