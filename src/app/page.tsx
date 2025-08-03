
"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import type { CanvasElement, ElementType, Design, Page, PageOrientation, DrawingElement } from '@/lib/types';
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
import { Download, Undo, Redo, Save, FolderOpen, RotateCw, Type, RectangleHorizontal, Circle, Triangle, Star, Image as ImageIcon, Sparkles, Plus, Trash2, Pencil, GripVertical, Minus, ArrowRight, Pentagon, Table, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, FileText, Brush, Shapes } from 'lucide-react';
import { Canvas } from '@/components/canvasly/Canvas';
import { PropertiesPanel } from '@/components/canvasly/PropertiesPanel';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { SlidersHorizontal } from 'lucide-react';

type PageSize = 'A4' | 'A3' | 'Letter';

const PAGE_DIMENSIONS = {
  A4: { width: 794, height: 1123 },
  A3: { width: 1123, height: 1587 },
  Letter: { width: 816, height: 1056 },
}

type DesignState = {
  id: string | null;
  name: string;
  elements: CanvasElement[];
  pageSize: PageSize;
  orientation: PageOrientation;
  width: number;
  height: number;
}

const createNewDesign = (): DesignState => ({
  id: crypto.randomUUID(),
  name: 'Untitled Design',
  elements: [],
  pageSize: 'A4',
  orientation: 'portrait',
  width: PAGE_DIMENSIONS.A4.width,
  height: PAGE_DIMENSIONS.A4.height,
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
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [copiedElement, setCopiedElement] = useState<CanvasElement | null>(null);
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [isLoadDialogOpen, setIsLoadDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTool, setActiveTool] = useState<'elements' | 'tools'>('elements');
  const [zoom, setZoom] = useState(1);
  const { toast } = useToast();
  const canvasRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penColor, setPenColor] = useState('#000000');
  const [penWidth, setPenWidth] = useState(4);


  const currentDesign = useMemo(() => {
    return history[historyIndex];
  }, [history, historyIndex]);

  useEffect(() => {
    if (history.length === 0) {
      setHistory([createNewDesign()]);
      setHistoryIndex(0);
    }
  }, [history.length]);
  

  const updateHistory = useCallback((newDesignState: DesignState) => {
    const newHistory = history.slice(0, historyIndex + 1);
    // Filter out dummy drawing elements before saving to history
    newDesignState.elements = newDesignState.elements.filter(el => {
        if (el.type === 'drawing' && el.x === -1000) return false;
        return true;
    });
    newHistory.push(newDesignState);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const setDesign = useCallback((updater: (prev: DesignState) => DesignState) => {
    if (!currentDesign) return;
    const newDesign = updater(currentDesign);
    updateHistory(newDesign);
  }, [currentDesign, updateHistory]);
  
  const setElements = useCallback((updater: (prev: CanvasElement[]) => CanvasElement[]) => {
    setDesign(prev => ({
        ...prev,
        elements: updater(prev.elements)
    }));
  }, [setDesign]);
  
  const setPageSize = useCallback((pageSize: PageSize, orientation: PageOrientation) => {
    const newDimensions = PAGE_DIMENSIONS[pageSize];
    const newWidth = orientation === 'portrait' ? newDimensions.width : newDimensions.height;
    const newHeight = orientation === 'portrait' ? newDimensions.height : newDimensions.width;

    setDesign(prev => ({
      ...prev,
      pageSize,
      orientation,
      width: newWidth,
      height: newHeight,
    }));
  }, [setDesign]);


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

  const deleteElement = useCallback((id: string) => {
    setElements(prev => prev.filter(el => el.id !== id));
    if (selectedElementId === id) {
      setSelectedElementId(null);
    }
  }, [selectedElementId, setElements]);

  const deleteSelectedElement = useCallback(() => {
    if (selectedElementId) {
      deleteElement(selectedElementId);
    }
  }, [selectedElementId, deleteElement]);

  const handleExport = useCallback((format: 'png' | 'jpeg') => {
    setSelectedElementId(null);

    // Use a short timeout to allow the UI to update (deselect element) before capturing
    setTimeout(() => {
        if (canvasRef.current) {
          const { id: toastId, update } = toast({
            title: "Exporting Design",
            description: "Preparing your design for download...",
          });
          html2canvas(canvasRef.current, {
            useCORS: true,
            scale: 2, 
            backgroundColor: '#ffffff',
            logging: false
          }).then(canvas => {
            const link = document.createElement('a');
            link.download = `${currentDesign.name.replace(/\s+/g, '-') || 'design'}.${format}`;
            link.href = canvas.toDataURL(`image/${format}`, 1.0);
            link.click();
            update({ id: toastId, title: "Export Successful!", description: "Your design has been downloaded." });
          }).catch(err => {
            console.error("Export failed", err);
            update({ id: toastId, variant: "destructive", title: "Export Failed", description: "Could not export your design." });
          });
        }
    }, 100);
  }, [currentDesign?.name, toast]);
  
  const copySelectedElement = useCallback(() => {
    const selectedElement = currentDesign?.elements.find(el => el.id === selectedElementId);
    if (selectedElement) {
        setCopiedElement(selectedElement);
        toast({ title: 'Copied!', description: 'Element copied to clipboard.' });
    }
  }, [currentDesign, selectedElementId, toast]);

  const pasteElement = useCallback(() => {
    if (copiedElement) {
        const maxZ = Math.max(-1, ...currentDesign.elements.map(el => el.zIndex));
        const newElement: CanvasElement = {
            ...copiedElement,
            id: crypto.randomUUID(),
            x: copiedElement.x + 20,
            y: copiedElement.y + 20,
            zIndex: maxZ + 1,
        };
        setElements(prev => [...prev, newElement]);
        setSelectedElementId(newElement.id);
    }
  }, [copiedElement, currentDesign?.elements, setElements]);

  useHotkeys([
    ['mod+z', undo],
    ['mod+shift+z', redo],
    ['mod+s', (e) => { e.preventDefault(); setIsSaveDialogOpen(true); }],
    ['mod+o', (e) => { e.preventDefault(); setIsLoadDialogOpen(true); }],
    ['Backspace', deleteSelectedElement],
    ['Delete', deleteSelectedElement],
    ['mod+c', copySelectedElement],
    ['mod+v', pasteElement],
    ['mod+=', (e) => {e.preventDefault(); setZoom(z => Math.min(z + 0.1, 2))}],
    ['mod+-', (e) => {e.preventDefault(); setZoom(z => Math.max(z - 0.1, 0.2))}],
    ['p', () => setIsDrawing(d => !d)],
    ['v', () => setIsDrawing(false)],
  ]);

  const addElement = useCallback((type: ElementType, props: Partial<CanvasElement> = {}) => {
    const maxZ = Math.max(0, ...currentDesign.elements.map(el => el.zIndex));
    let newElement: Partial<CanvasElement> = {
      id: crypto.randomUUID(),
      type,
      x: (currentDesign.width / 2) - 75,
      y: (currentDesign.height / 2) - 50,
      width: 100,
      height: 100,
      rotation: 0,
      zIndex: maxZ + 1,
      borderWidth: 0,
      borderColor: '#000000',
      shadow: 'none',
      ...props
    };

    switch (type) {
        case 'text':
            newElement = {
                ...newElement,
                text: 'Hello World',
                fontSize: 24,
                fontFamily: 'Roboto',
                color: '#000000',
                width: 150,
                height: 40,
                textAlign: 'left',
            };
            break;
        case 'rect':
            newElement = { ...newElement, type: 'rect', backgroundColor: '#34A853' };
            break;
        case 'circle':
            newElement = { ...newElement, type: 'circle', backgroundColor: '#4285F4' };
            break;
        case 'triangle':
            newElement = { ...newElement, type: 'triangle', backgroundColor: '#FBBC05' };
            break;
        case 'star':
            newElement = { ...newElement, type: 'star', backgroundColor: '#EA4335' };
            break;
        case 'pentagon':
            newElement = { ...newElement, type: 'pentagon', backgroundColor: '#4285F4' };
            break;
        case 'image':
            newElement = { ...newElement, type: 'image', src: 'https://placehold.co/100x100.png', 'data-ai-hint': 'abstract' };
            break;
        case 'line':
            newElement = { ...newElement, type: 'line', height: 2, stroke: '#000000', strokeWidth: 2 };
            break;
        case 'vector':
            newElement = { 
                ...newElement, 
                type: 'vector', 
                width: 50,
                height: 50,
                color: '#000000',
                svg: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-gem"><path d="M6 3h12l4 6-10 13L2 9z"/><path d="M12 22V9"/><path d="m3.5 8.5 17 0"/><path d="M2 9h20"/></svg>' 
            };
            break;
    }
    
    setElements(prev => [...prev, newElement as CanvasElement]);
    setSelectedElementId(newElement.id!);
  }, [currentDesign?.width, currentDesign?.height, currentDesign?.elements, setElements]);

  const updateElement = useCallback((id: string, newProps: Partial<CanvasElement>) => {
    if (newProps.x === -1000) { // Special case to delete drawing
        setElements(prev => prev.filter(el => el.id !== id));
        return;
    }
    setElements(prev => {
        const index = prev.findIndex(el => el.id === id);
        if (index === -1) {
            // Element not found, create it
            return [...prev, {id, ...newProps} as CanvasElement];
        }
        // Element found, update it
        return prev.map(el => (el.id === id ? { ...el, ...newProps } : el));
    });
  }, [setElements]);
  
  const bringToFront = useCallback((id: string) => {
    setElements(prev => {
      const maxZ = Math.max(-1, ...prev.map(el => el.zIndex));
      return prev.map(el => el.id === id ? {...el, zIndex: maxZ + 1} : el)
    });
  }, [setElements]);

  const sendToBack = useCallback((id: string) => {
    setElements(prev => {
      const minZ = Math.min(Infinity, ...prev.map(el => el.zIndex));
      const targetZ = minZ - 1;
      const zIndices = new Set(prev.map(el => el.zIndex));

      if (zIndices.has(targetZ)) {
        return prev.map(el => {
          if (el.id === id) return { ...el, zIndex: targetZ };
          if (el.zIndex <= targetZ) return { ...el, zIndex: el.zIndex - 1 };
          return el;
        });
      }

      return prev.map(el => el.id === id ? {...el, zIndex: targetZ} : el)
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
        x: (currentDesign.width / 2) - 150,
        y: (currentDesign.height / 2) - 100,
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
    const page: Page = {
        id: crypto.randomUUID(),
        elements: currentDesign.elements,
        width: currentDesign.width,
        height: currentDesign.height,
    }
    const designToSave: Design = {
      id,
      name,
      pages: [page],
      orientation: currentDesign.orientation,
      pageSize: currentDesign.pageSize,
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
    const firstPage = design.pages?.[0];
    const newDesignState = {
      id: design.id,
      name: design.name,
      elements: firstPage?.elements || [],
      orientation: design.orientation || 'portrait',
      pageSize: design.pageSize || 'A4',
      width: design.width || PAGE_DIMENSIONS.A4.width,
      height: design.height || PAGE_DIMENSIONS.A4.height,
    };
    setHistory([newDesignState]);
    setHistoryIndex(0);
    setSelectedElementId(null);
    setIsLoadDialogOpen(false);
    toast({ title: "Load Successful!", description: `"${design.name}" has been loaded.` });
  };
  
  const selectedElement = currentDesign?.elements.find(el => el.id === selectedElementId) || null;

  const openAiDialog = () => setIsAiDialogOpen(true);

  const handleWheelZoom = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        setZoom(z => Math.max(0.2, Math.min(z + delta, 2)));
    }
  }

  if (!currentDesign) {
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
                            <SidebarMenuButton onClick={() => addElement('vector')} tooltip="Add Vector Graphic"><Shapes/><span>Vector</span></SidebarMenuButton>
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
                        <Popover>
                            <PopoverTrigger asChild>
                                <SidebarMenuItem>
                                    <SidebarMenuButton tooltip="Pen Tool (P)" isActive={isDrawing}><Brush/><span>Pen</span></SidebarMenuButton>
                                </SidebarMenuItem>
                            </PopoverTrigger>
                            <PopoverContent>
                                <div className="grid gap-4">
                                    <h4 className="font-medium leading-none">Pen Tool</h4>
                                    <p className="text-sm text-muted-foreground">
                                        Click to activate, or press 'P'. Click again or press 'V' to deactivate.
                                    </p>
                                    <div className="grid gap-2">
                                        <Label htmlFor="pen-color">Color</Label>
                                        <Input id="pen-color" type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)} className="p-1"/>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="pen-width">Width ({penWidth}px)</Label>
                                        <Input id="pen-width" type="range" min="1" max="50" value={penWidth} onChange={(e) => setPenWidth(Number(e.target.value))} />
                                    </div>
                                    <Button onClick={() => setIsDrawing(!isDrawing)} variant={isDrawing ? 'secondary' : 'default'}>
                                        {isDrawing ? 'Deactivate Pen' : 'Activate Pen'}
                                    </Button>
                                </div>
                            </PopoverContent>
                        </Popover>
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
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8" title="Page Size">
                          <FileText />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => setPageSize('A4', 'portrait')}>A4 Portrait</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPageSize('A4', 'landscape')}>A4 Landscape</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPageSize('A3', 'portrait')}>A3 Portrait</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPageSize('A3', 'landscape')}>A3 Landscape</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPageSize('Letter', 'portrait')}>Letter Portrait</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPageSize('Letter', 'landscape')}>Letter Landscape</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <Button onClick={() => setIsSaveDialogOpen(true)} variant="ghost" size="icon" className="h-8 w-8"><Save/></Button>
                    <Button onClick={() => setIsLoadDialogOpen(true)} variant="ghost" size="icon" className="h-8 w-8"><FolderOpen/></Button>
                     <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                         <Button variant="outline" className="bg-primary text-primary-foreground hover:bg-primary/90 h-9">
                            <Download className="mr-2 h-4 w-4" />
                            Export
                         </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => handleExport('png')}>Export as PNG</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleExport('jpeg')}>Export as JPG</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>
            <main 
                className="flex-1 relative bg-gray-200 dark:bg-gray-800 overflow-auto p-4 flex items-start justify-center"
                onWheel={handleWheelZoom}
                style={{ userSelect: 'none' }}
            >
                <div className="flex flex-col items-center gap-4 py-4">
                    <Canvas
                        ref={canvasRef}
                        width={currentDesign.width}
                        height={currentDesign.height}
                        elements={currentDesign.elements}
                        selectedElementId={selectedElementId}
                        setSelectedElementId={setSelectedElementId}
                        updateElement={updateElement}
                        zoom={zoom}
                        isDrawing={isDrawing}
                        penColor={penColor}
                        penWidth={penWidth}
                    />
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
