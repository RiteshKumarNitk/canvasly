
"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import type { CanvasElement, ElementType, Design, Page, PageOrientation } from '@/lib/types';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { useToast } from '@/hooks/use-toast';
import { AiImageDialog } from '@/components/canvasly/AiImageDialog';
import { generateImageFlow } from '@/ai/flows/generate-image-flow';
import { SaveDesignDialog } from '@/components/canvasly/SaveDesignDialog';
import { LoadDesignDialog } from '@/components/canvasly/LoadDesignDialog';
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import html2canvas from 'html2canvas';
import { SidebarProvider, Sidebar, SidebarTrigger, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, useSidebar } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Download, Undo, Redo, Save, FolderOpen, RotateCw, Type, RectangleHorizontal, Circle, Triangle, Star, Image as ImageIcon, Sparkles, Plus, Trash2, Pencil, GripVertical, Minus, ArrowRight, Pentagon, Table, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { Canvas } from '@/components/canvasly/Canvas';
import { PropertiesPanel } from '@/components/canvasly/PropertiesPanel';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

type DesignState = {
  id: string | null;
  name: string;
  pages: Page[];
  orientation: PageOrientation;
  width: number;
  height: number;
}

const A4_DIMENSIONS = {
  portrait: { width: 794, height: 1123 },
  landscape: { width: 1123, height: 794 },
}

const createNewPage = (): Page => ({
  id: crypto.randomUUID(),
  elements: [],
  width: A4_DIMENSIONS.portrait.width,
  height: A4_DIMENSIONS.portrait.height,
});

const SidebarToggleButton = () => {
    const { toggleSidebar } = useSidebar();
    return (
        <Button variant="ghost" size="icon" onClick={toggleSidebar} className="h-8 w-8">
            <GripVertical />
        </Button>
    )
}

export default function Home() {
  const [history, setHistory] = useState<DesignState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [isLoadDialogOpen, setIsLoadDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTool, setActiveTool] = useState<'elements' | 'tools'>('elements');
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const { toast } = useToast();
  const canvasRef = useRef<HTMLDivElement>(null);


  const currentDesign = useMemo(() => {
    return history[historyIndex] || { id: null, name: 'Untitled', pages: [createNewPage()], orientation: 'portrait', ...A4_DIMENSIONS.portrait };
  }, [history, historyIndex]);

  const currentPage = useMemo(() => {
    return currentDesign.pages[currentPageIndex];
  }, [currentDesign, currentPageIndex]);


  useEffect(() => {
    if (history.length === 0) {
      const initialDesign: DesignState = {
        id: crypto.randomUUID(),
        name: 'Untitled Design',
        pages: [createNewPage()],
        orientation: 'portrait',
        ...A4_DIMENSIONS.portrait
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
  
  const setElements = (updater: (prev: CanvasElement[]) => CanvasElement[], pageIndex: number) => {
    setDesign(prev => {
        const newPages = [...prev.pages];
        newPages[pageIndex] = {
            ...newPages[pageIndex],
            elements: updater(newPages[pageIndex].elements)
        };
        return { ...prev, pages: newPages };
    });
  };

  const addPage = () => {
    setDesign(prev => ({
        ...prev,
        pages: [...prev.pages, createNewPage()]
    }));
    setCurrentPageIndex(currentDesign.pages.length);
  }
  
  const setPageOrientation = useCallback((orientation: PageOrientation) => {
    const dimensions = A4_DIMENSIONS[orientation];
    setDesign(prev => ({
      ...prev,
      orientation,
      ...dimensions,
      pages: prev.pages.map(p => ({...p, ...dimensions}))
    }));
  }, []);


  const canUndo = useMemo(() => historyIndex > 0, [historyIndex]);
  const canRedo = useMemo(() => historyIndex < history.length - 1, [historyIndex, history.length]);

  const undo = useCallback(() => {
    if (canUndo) {
      setHistoryIndex(historyIndex - 1);
      setSelectedElementId(null);
    }
  }, [canUndo, historyIndex]);

  const redo = useCallback(() => {
    if (canRedo) {
      setHistoryIndex(historyIndex + 1);
      setSelectedElementId(null);
    }
  }, [canRedo, historyIndex]);

  const handleExport = useCallback(() => {
    if (canvasRef.current) {
      const { id: toastId, update } = toast({
        title: "Exporting Design",
        description: "Preparing your design for download...",
      });
      html2canvas(canvasRef.current, {
        useCORS: true,
        scale: 2, 
        backgroundColor: null,
        logging: false
      }).then(canvas => {
        const link = document.createElement('a');
        link.download = `${currentDesign.name.replace(/\s+/g, '-') || 'design'}-page-${currentPageIndex + 1}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        update({ id: toastId, title: "Export Successful!", description: "Your design has been downloaded." });
      }).catch(err => {
        console.error("Export failed", err);
        update({ id: toastId, variant: "destructive", title: "Export Failed", description: "Could not export your design." });
      });
    }
  }, [currentDesign.name, currentPageIndex, toast]);

  const deleteSelectedElement = useCallback(() => {
    if (selectedElementId) {
      deleteElement(selectedElementId);
    }
  }, [selectedElementId]);
  
  useHotkeys([
    ['mod+z', undo],
    ['mod+shift+z', redo],
    ['mod+s', (e) => { e.preventDefault(); setIsSaveDialogOpen(true); }],
    ['mod+o', (e) => { e.preventDefault(); setIsLoadDialogOpen(true); }],
    ['Backspace', deleteSelectedElement],
    ['Delete', deleteSelectedElement],
    ['mod+=', (e) => {e.preventDefault(); setZoom(z => Math.min(z + 0.1, 2))}],
    ['mod+-', (e) => {e.preventDefault(); setZoom(z => Math.max(z - 0.1, 0.2))}],
  ]);

  const addElement = useCallback((type: ElementType, props: Partial<CanvasElement> = {}) => {
    const newElement: CanvasElement = {
      id: crypto.randomUUID(),
      type,
      x: (currentPage.width / 2) - 75,
      y: (currentPage.height / 2) - 50,
      width: 100,
      height: 100,
      rotation: 0,
      zIndex: currentPage.elements.length,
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
      ...(type === 'pentagon' && { backgroundColor: '#4285F4', borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
      ...(type === 'image' && { src: 'https://placehold.co/100x100.png', 'data-ai-hint': 'abstract', borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
      ...(type === 'line' && { height: 2, stroke: '#000000', strokeWidth: 2, borderWidth: 0, borderColor: '#000000', shadow: 'none' }),
    } as CanvasElement;
    setElements(prev => [...prev, newElement], currentPageIndex);
    setSelectedElementId(newElement.id);
  }, [currentPage.width, currentPage.height, currentPage.elements.length, currentPageIndex]);

  const updateElement = useCallback((id: string, newProps: Partial<CanvasElement>) => {
    setElements(prev => prev.map(el => (el.id === id ? { ...el, ...newProps } : el)), currentPageIndex);
  }, [currentPageIndex]);
  
  const deleteElement = useCallback((id: string) => {
    setElements(prev => prev.filter(el => el.id !== id), currentPageIndex);
    if (selectedElementId === id) {
      setSelectedElementId(null);
    }
  }, [selectedElementId, currentPageIndex]);
  
  const bringToFront = useCallback((id: string) => {
    setElements(prev => {
      const maxZ = Math.max(-1, ...prev.map(el => el.zIndex));
      return prev.map(el => el.id === id ? {...el, zIndex: maxZ + 1} : el)
    }, currentPageIndex);
  }, [currentPageIndex]);

  const sendToBack = useCallback((id: string) => {
    setElements(prev => {
      const minZ = Math.min(Infinity, ...prev.map(el => el.zIndex));
      return prev.map(el => el.id === id ? {...el, zIndex: minZ - 1} : el)
    }, currentPageIndex);
  }, [currentPageIndex]);
  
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
        x: (currentPage.width / 2) - 150,
        y: (currentPage.height / 2) - 100,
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
      pages: currentDesign.pages,
      orientation: currentDesign.orientation,
      width: currentDesign.width,
      height: currentDesign.height,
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
    updateHistory({
      id: design.id,
      name: design.name,
      pages: design.pages || [createNewPage()],
      orientation: design.orientation || 'portrait',
      width: design.width || A4_DIMENSIONS.portrait.width,
      height: design.height || A4_DIMENSIONS.portrait.height,
    });
    setCurrentPageIndex(0);
    setSelectedElementId(null);
    setIsLoadDialogOpen(false);
    toast({ title: "Load Successful!", description: `"${design.name}" has been loaded.` });
  };
  
  const selectedElement = currentPage?.elements.find(el => el.id === selectedElementId) || null;

  const openAiDialog = () => setIsAiDialogOpen(true);

  const handleWheelZoom = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        setZoom(z => Math.max(0.2, Math.min(z + delta, 2)));
    }
  }

  if (!currentPage) {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background">
            <p>Loading design...</p>
        </div>
    );
  }

  return (
    <>
      <SidebarProvider>
        <div className="flex h-screen w-full bg-background font-body text-foreground">
          <div className="flex-col border-r bg-card hidden md:flex">
             <SidebarMenu className="p-2">
                 <SidebarMenuItem>
                     <SidebarMenuButton onClick={() => setActiveTool('elements')} tooltip="Elements" isActive={activeTool === 'elements'}><RectangleHorizontal/></SidebarMenuButton>
                 </SidebarMenuItem>
                 <SidebarMenuItem>
                     <SidebarMenuButton onClick={() => setActiveTool('tools')} tooltip="Tools" isActive={activeTool === 'tools'}><Pencil/></SidebarMenuButton>
                 </SidebarMenuItem>
             </SidebarMenu>
          </div>
          <Sidebar collapsible="icon" className="shadow-lg">
            <SidebarHeader>
                <h1 className="text-xl font-headline font-semibold text-primary px-2 group-data-[collapsible=icon]:hidden">{activeTool === 'elements' ? 'Elements' : 'Tools'}</h1>
            </SidebarHeader>
            <SidebarContent>
                {activeTool === 'elements' && (
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => addElement('text')} tooltip="Add Text"><Type/><span>Text</span></SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => addElement('rect')} tooltip="Add Rectangle"><RectangleHorizontal/><span>Rectangle</span></SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => addElement('circle')} tooltip="Add Circle"><Circle/><span>Circle</span></SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => addElement('triangle')} tooltip="Add Triangle"><Triangle/><span>Triangle</span></SidebarMenuButton>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => addElement('star')} tooltip="Add Star"><Star/><span>Star</span></SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => addElement('pentagon')} tooltip="Add Pentagon"><Pentagon/><span>Pentagon</span></SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => addElement('image')} tooltip="Add Image"><ImageIcon/><span>Image</span></SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => openAiDialog()} className="text-purple-500 hover:text-purple-500" tooltip="Generate with AI"><Sparkles/><span>AI Generate</span></SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                )}
                 {activeTool === 'tools' && (
                    <SidebarMenu>
                         <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => addElement('line')} tooltip="Add Line"><Minus/><span>Line</span></SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => {}} tooltip="Add Arrow"><ArrowRight/><span>Arrow</span></SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton onClick={() => {}} tooltip="Pen Tool"><Pencil/><span>Pen</span></SidebarMenuButton>
                        </SidebarMenuItem>
                         <Popover>
                            <PopoverTrigger asChild>
                                <SidebarMenuItem>
                                    <SidebarMenuButton tooltip="Add Table"><Table/><span>Table</span></SidebarMenuButton>
                                </SidebarMenuItem>
                            </PopoverTrigger>
                            <PopoverContent>
                                <div className="grid gap-4">
                                    <h4 className="font-medium leading-none">Table Generator</h4>
                                    <p className="text-sm text-muted-foreground">
                                        Set the number of rows and columns for your table.
                                    </p>
                                    <div className="grid gap-2">
                                        <Label htmlFor="rows">Rows</Label>
                                        <Input id="rows" type="number" defaultValue="3" />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="cols">Columns</Label>
                                        <Input id="cols" type="number" defaultValue="3" />
                                    </div>
                                    <Button>Create Table</Button>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </SidebarMenu>
                )}
            </SidebarContent>
          </Sidebar>
          
          <div className="flex flex-col flex-1">
            <header className="flex items-center justify-between p-2 border-b border-border bg-card shadow-sm z-20">
                <div className="flex items-center gap-2">
                    <SidebarToggleButton />
                    <h2 className="font-semibold">{currentDesign.name}</h2>
                </div>
                 <div className="flex items-center gap-2">
                    <Button onClick={() => setZoom(z => Math.max(z - 0.1, 0.2))} variant="ghost" size="icon" className="h-8 w-8"><ZoomOut/></Button>
                    <span className="text-sm font-medium w-12 text-center">{Math.round(zoom * 100)}%</span>
                    <Button onClick={() => setZoom(z => Math.min(z + 0.1, 2))} variant="ghost" size="icon" className="h-8 w-8"><ZoomIn/></Button>
                 
                    <Button onClick={undo} disabled={!canUndo} variant="ghost" size="icon" className="h-8 w-8"><Undo /></Button>
                    <Button onClick={redo} disabled={!canRedo} variant="ghost" size="icon" className="h-8 w-8"><Redo /></Button>
                    <Button onClick={() => setPageOrientation(currentDesign.orientation === 'portrait' ? 'landscape' : 'portrait')} variant="ghost" size="icon" className="h-8 w-8" title={`Switch to ${currentDesign.orientation === 'portrait' ? 'Landscape' : 'Portrait'}`}>
                        <RotateCw/>
                    </Button>
                    <Button onClick={() => setIsSaveDialogOpen(true)} variant="ghost" size="icon" className="h-8 w-8"><Save/></Button>
                    <Button onClick={() => setIsLoadDialogOpen(true)} variant="ghost" size="icon" className="h-8 w-8"><FolderOpen/></Button>
                    <Button onClick={handleExport} variant="outline" className="bg-primary text-primary-foreground hover:bg-primary/90 h-9">
                    <Download className="mr-2 h-4 w-4" />
                    Export
                    </Button>
                </div>
            </header>
            <main 
                className="flex-1 relative bg-gray-200 dark:bg-gray-800 overflow-auto p-4 flex items-start justify-center"
                onWheel={handleWheelZoom}
                style={{ userSelect: 'none' }}
            >
                <div className="flex flex-col items-center gap-4">
                    <Canvas
                        ref={canvasRef}
                        width={currentPage.width}
                        height={currentPage.height}
                        elements={currentPage.elements}
                        selectedElementId={selectedElementId}
                        setSelectedElementId={setSelectedElementId}
                        updateElement={updateElement}
                        zoom={zoom}
                    />
                     <div className="flex items-center gap-2 bg-card p-1 rounded-lg shadow-md">
                        <Button variant="ghost" size="icon" onClick={() => setCurrentPageIndex(p => Math.max(0, p - 1))} disabled={currentPageIndex === 0}><ChevronLeft/></Button>
                        <span className="text-sm font-medium">Page {currentPageIndex + 1} of {currentDesign.pages.length}</span>
                        <Button variant="ghost" size="icon" onClick={() => setCurrentPageIndex(p => Math.min(currentDesign.pages.length - 1, p + 1))} disabled={currentPageIndex === currentDesign.pages.length - 1}><ChevronRight/></Button>
                        <Button variant="outline" size="sm" onClick={addPage}>
                            <Plus className="mr-2 h-4 w-4"/>
                            Add Page
                        </Button>
                    </div>
                </div>
            </main>
          </div>

          {selectedElement && (
            <PropertiesPanel
                element={selectedElement}
                updateElement={updateElement}
                deleteElement={deleteElement}
                bringToFront={bringToFront}
                sendToBack={sendToBack}
            />
          )}

        </div>
      </SidebarProvider>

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

    
