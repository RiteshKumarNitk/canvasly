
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
import { SidebarProvider, Sidebar, SidebarTrigger, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Download, Undo, Redo, Save, FolderOpen, RotateCw, Type, RectangleHorizontal, Circle, Triangle, Star, Image as ImageIcon, Sparkles, Plus, Trash2, Pencil, GripVertical, Minus, ArrowRight, Pentagon, Table, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, FileText, Brush, Shapes, MessageSquareQuote, ChevronsUpDown, Gem, FlipHorizontal, FlipVertical, LayoutTemplate, PanelLeft, Upload } from 'lucide-react';
import { Canvas } from '@/components/canvasly/Canvas';
import { EditorToolbar } from '@/components/canvasly/EditorToolbar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { TemplatesView } from '@/components/canvasly/TemplatesView';

type PageSize = 'A4' | 'A3' | 'Letter' | 'Business Card' | 'Instagram Post';

const PAGE_DIMENSIONS = {
  A4: { width: 794, height: 1123 },
  A3: { width: 1123, height: 1587 },
  Letter: { width: 816, height: 1056 },
  'Business Card': { width: 336, height: 192 },
  'Instagram Post': { width: 1080, height: 1080 },
}

export type DesignState = {
  id: string | null;
  name: string;
  elements: CanvasElement[];
  pageSize: PageSize;
  orientation: PageOrientation;
  width: number;
  height: number;
  backgroundColor: string;
}

const createNewDesign = (): DesignState => ({
  id: crypto.randomUUID(),
  name: 'Untitled Design',
  elements: [],
  pageSize: 'A4',
  orientation: 'portrait',
  width: PAGE_DIMENSIONS.A4.width,
  height: PAGE_DIMENSIONS.A4.height,
  backgroundColor: '#FFFFFF',
});

export default function Home() {
  const [history, setHistory] = useState<DesignState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [liveDesign, setLiveDesign] = useState<DesignState | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [copiedElement, setCopiedElement] = useState<CanvasElement | null>(null);
  const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [isLoadDialogOpen, setIsLoadDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [zoom, setZoom] = useState(1);
  const { toast } = useToast();
  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const replaceVectorFileInputRef = useRef<HTMLInputElement>(null);
  const [currentView, setCurrentView] = useState<'editor' | 'templates'>('editor');
  const [isDragging, setIsDragging] = useState(false);

  const currentDesign = useMemo(() => {
    return liveDesign || history[historyIndex];
  }, [liveDesign, history, historyIndex]);

  useEffect(() => {
    if (history.length === 0) {
      const newDesign = createNewDesign();
      setHistory([newDesign]);
      setHistoryIndex(0);
    }
  }, [history.length]);
  

  const updateHistory = useCallback((newDesignState: DesignState) => {
    const newHistory = history.slice(0, historyIndex + 1);
    const finalState = { ...newDesignState };
    newHistory.push(finalState);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const setDesign = useCallback((updater: (prev: DesignState) => DesignState, commit: boolean = true) => {
    if (!currentDesign) return;
    const newDesign = updater(currentDesign);
    if (commit) {
        updateHistory(newDesign);
        setLiveDesign(null);
    } else {
        setLiveDesign(newDesign);
    }
  }, [currentDesign, updateHistory]);
  
  const setElements = useCallback((updater: (prev: CanvasElement[]) => CanvasElement[], commit: boolean = true) => {
    setDesign(prev => ({
        ...prev,
        elements: updater(prev.elements)
    }), commit);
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
      setLiveDesign(null);
    }
  }, [canUndo, historyIndex]);

  const redo = useCallback(() => {
    if (canRedo) {
      setHistoryIndex(historyIndex + 1);
      setSelectedElementId(null);
      setLiveDesign(null);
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
    ['mod+=', (e) => {e.preventDefault(); setZoom(z => Math.min(z + 0.1, 2));}],
    ['mod+-', (e) => {e.preventDefault(); setZoom(z => Math.max(z - 0.1, 0.2));}],
    ['Escape', () => { setEditingElementId(null) }],
  ]);
  
  const handleExport = useCallback((format: 'png' | 'jpeg') => {
    setSelectedElementId(null);

    setTimeout(() => {
        if (canvasRef.current) {
          const { id: toastId, update } = toast({
            title: "Exporting Design",
            description: "Preparing your design for download...",
          });
          html2canvas(canvasRef.current, {
            useCORS: true,
            scale: 3, 
            backgroundColor: currentDesign.backgroundColor,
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
  }, [currentDesign?.name, currentDesign?.backgroundColor, toast]);
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const src = event.target.result as string;
          const img = new window.Image();
          img.onload = () => {
            const ratio = Math.min(300 / img.width, 200 / img.height);
            addElement('image', {
              src,
              'data-ai-hint': 'uploaded image',
              x: (currentDesign.width / 2) - (img.width * ratio / 2),
              y: (currentDesign.height / 2) - (img.height * ratio / 2),
              width: img.width * ratio,
              height: img.height * ratio,
            });
          };
          img.src = src;
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedElementId) return;

    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            if (event.target?.result) {
                const src = event.target.result as string;
                updateElement(selectedElementId, { src, 'data-ai-hint': 'uploaded image' });
            }
        };
        reader.readAsDataURL(file);
    }
  };

  const triggerImageReplacement = () => {
      replaceFileInputRef.current?.click();
  };

  const handleUpdateVector = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedElementId) return;

    const file = e.target.files?.[0];
    if (file && file.type === 'image/svg+xml') {
        const reader = new FileReader();
        reader.onload = (event) => {
            if (event.target?.result) {
                const svg = event.target.result as string;
                updateElement(selectedElementId, { svg });
            }
        };
        reader.readAsText(file);
    } else {
        toast({ variant: 'destructive', title: 'Invalid File', description: 'Please upload a valid .svg file.'})
    }
  };

  const triggerVectorReplacement = () => {
      replaceVectorFileInputRef.current?.click();
  };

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
      borderRadius: 0,
      shadow: 'none',
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
      ...props
    };

    switch (type) {
        case 'text':
            newElement = {
                ...newElement,
                type: 'text',
                text: 'Hello World',
                fontSize: 24,
                fontFamily: 'Roboto',
                color: '#000000',
                width: 150,
                height: 40,
                textAlign: 'left',
                fontWeight: 'normal',
                fontStyle: 'normal',
                textShadow: {
                    enabled: false,
                    color: '#000000',
                    blur: 3,
                    offsetX: 2,
                    offsetY: 2,
                },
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

  const updateElement = useCallback((id: string, newProps: Partial<CanvasElement>, commit: boolean = true) => {
    setElements(prev => {
        return prev.map(el => (el.id === id ? { ...el, ...newProps } : el));
    }, commit);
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

  const flipElement = useCallback((id: string, axis: 'x' | 'y') => {
      setElements(prev => prev.map(el => {
          if (el.id === id) {
              return {
                  ...el,
                  scaleX: axis === 'x' ? el.scaleX * -1 : el.scaleX,
                  scaleY: axis === 'y' ? el.scaleY * -1 : el.scaleY,
              };
          }
          return el;
      }));
  }, [setElements]);

  const alignElement = useCallback((id: string, alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    const el = currentDesign.elements.find(e => e.id === id);
    if (!el) return;

    let newX = el.x;
    let newY = el.y;

    switch (alignment) {
        case 'left':
            newX = 0;
            break;
        case 'center':
            newX = (currentDesign.width / 2) - (el.width / 2);
            break;
        case 'right':
            newX = currentDesign.width - el.width;
            break;
        case 'top':
            newY = 0;
            break;
        case 'middle':
            newY = (currentDesign.height / 2) - (el.height / 2);
            break;
        case 'bottom':
            newY = currentDesign.height - el.height;
            break;
    }
    updateElement(id, { x: newX, y: newY });
  }, [currentDesign?.elements, currentDesign?.width, currentDesign?.height, updateElement]);
  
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
        backgroundColor: currentDesign.backgroundColor,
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
      backgroundColor: currentDesign.backgroundColor,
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

  const loadDesign = (design: Design) => {
    const firstPage = design.pages?.[0];
    const newDesignState: DesignState = {
      id: design.id,
      name: design.name,
      elements: firstPage?.elements || [],
      orientation: design.orientation || 'portrait',
      pageSize: design.pageSize || 'A4',
      width: design.width || PAGE_DIMENSIONS.A4.width,
      height: design.height || PAGE_DIMENSIONS.A4.height,
      backgroundColor: firstPage?.backgroundColor || design.backgroundColor || '#FFFFFF',
    };
    setHistory([newDesignState]);
    setHistoryIndex(0);
    setSelectedElementId(null);
    setLiveDesign(null);
  };
  
  const handleLoadDesign = (design: Design) => {
    loadDesign(design);
    setIsLoadDialogOpen(false);
    toast({ title: "Load Successful!", description: `"${design.name}" has been loaded.` });
  };
  
  const handleLoadTemplate = (design: Design) => {
    loadDesign(design);
    setCurrentView('editor');
    toast({ title: "Template Loaded!", description: `"${design.name}" is ready to be customized.` });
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
        <div className="flex h-screen w-full items-center justify-center bg-gray-100">
            <p>Loading design...</p>
        </div>
    );
  }
  
  const CollapsibleSidebarSection = ({ title, icon, children }: { title: string, icon: React.ReactNode, children: React.ReactNode }) => (
    <Collapsible defaultOpen>
        <CollapsibleTrigger className="w-full">
            <div className="flex items-center justify-between p-2 rounded-lg hover:bg-sidebar-accent">
                <div className="flex items-center gap-2 font-semibold">
                    {icon}
                    <span>{title}</span>
                </div>
                <ChevronsUpDown className="h-4 w-4" />
            </div>
        </CollapsibleTrigger>
        <CollapsibleContent className="p-2 space-y-2">
            {children}
        </CollapsibleContent>
    </Collapsible>
);

  return (
    <>
      <SidebarProvider>
        <div className="flex h-screen w-full bg-muted/40 font-body text-foreground">
          <Sidebar>
            <SidebarHeader className="p-2">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-headline font-bold text-primary group-data-[collapsible=icon]:hidden px-2">Canvasly</h1>
                 <SidebarTrigger className="group-data-[collapsible=icon]:hidden" />
              </div>
            </SidebarHeader>
            <SidebarContent className="p-2">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton onClick={() => openAiDialog()} className="bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 font-semibold" tooltip="Generate with AI"><Sparkles/><span>AI Generate</span></SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton onClick={() => setCurrentView('templates')} className="" tooltip="Templates"><LayoutTemplate/><span>Templates</span></SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                
                <Separator className="my-4" />

                <CollapsibleSidebarSection title="Text & Media" icon={<MessageSquareQuote className="h-5 w-5"/>}>
                     <SidebarMenu>
                        <SidebarMenuItem>
                            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => addElement('text')}><Type/><span>Text</span></Button>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                           <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
                           <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => fileInputRef.current?.click()}><Upload/><span>Upload</span></Button>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => addElement('image')}><ImageIcon/><span>Placeholder</span></Button>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </CollapsibleSidebarSection>
                
                 <CollapsibleSidebarSection title="Shapes" icon={<Shapes className="h-5 w-5"/>}>
                     <SidebarMenu>
                        <SidebarMenuItem>
                            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => addElement('rect')}><RectangleHorizontal/><span>Rectangle</span></Button>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => addElement('circle')}><Circle/><span>Circle</span></Button>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => addElement('triangle')}><Triangle/><span>Triangle</span></Button>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => addElement('star')}><Star/><span>Star</span></Button>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                           <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => addElement('pentagon')}><Pentagon/><span>Pentagon</span></Button>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => addElement('line')}><Minus/><span>Line</span></Button>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => addElement('vector')}><Gem/><span>Vector</span></Button>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </CollapsibleSidebarSection>
            </SidebarContent>
          </Sidebar>
          
          <div className="flex flex-col flex-1">
             <header className="flex h-14 items-center justify-between gap-y-2 p-2 border-b border-border bg-card shadow-sm z-20">
                <div className="flex items-center gap-2">
                    <SidebarTrigger className="md:hidden"/>
                    {currentView === 'editor' ? (
                       <Input 
                            value={currentDesign.name} 
                            onChange={(e) => setDesign(d => ({ ...d, name: e.target.value }), false)}
                            onBlur={() => setDesign(d => ({...d}), true)}
                            className="text-lg font-semibold border-none focus-visible:ring-0 shadow-none bg-transparent w-48 md:w-auto"
                        />
                    ) : (
                       <h2 className="text-lg font-semibold">Templates</h2>
                    )}
                </div>
                
                <div className="flex items-center gap-1 md:gap-2">
                    <Button onClick={() => setZoom(z => Math.max(z - 0.1, 0.2))} variant="ghost" size="icon" className="h-8 w-8"><ZoomOut/></Button>
                    <span className="text-sm font-medium w-12 text-center">{Math.round(zoom * 100)}%</span>
                    <Button onClick={() => setZoom(z => Math.min(z + 0.1, 2))} variant="ghost" size="icon" className="h-8 w-8"><ZoomIn/></Button>
                
                    <Separator orientation="vertical" className="h-6 mx-1 md:mx-2" />

                    <Button onClick={undo} disabled={!canUndo} variant="ghost" size="icon" className="h-8 w-8" title="Undo (Cmd+Z)"><Undo /></Button>
                    <Button onClick={redo} disabled={!canRedo} variant="ghost" size="icon" className="h-8 w-8" title="Redo (Cmd+Shift+Z)"><Redo /></Button>
                    
                    <Separator orientation="vertical" className="h-6 mx-1 md:mx-2" />

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8" title="Page Size">
                          <FileText />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => setPageSize('A4', 'portrait')}>A4 Portrait</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPageSize('A4', 'landscape')}>A4 Landscape</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => setPageSize('A3', 'portrait')}>A3 Portrait</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPageSize('A3', 'landscape')}>A3 Landscape</DropdownMenuItem>
                        <DropdownMenuSeparator />
                         <DropdownMenuItem onClick={() => setPageSize('Letter', 'portrait')}>Letter Portrait</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPageSize('Letter', 'landscape')}>Letter Landscape</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => setPageSize('Business Card', 'landscape')}>Business Card</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPageSize('Instagram Post', 'portrait')}>Instagram Post</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <Button onClick={() => setIsSaveDialogOpen(true)} variant="ghost" size="icon" className="h-8 w-8" title="Save Design"><Save/></Button>
                    <Button onClick={() => setIsLoadDialogOpen(true)} variant="ghost" size="icon" className="h-8 w-8" title="Load Design"><FolderOpen/></Button>
                     <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                         <Button className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-3 md:px-4">
                            <Download className="mr-0 md:mr-2 h-4 w-4" />
                            <span className="hidden md:inline">Export</span>
                         </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => handleExport('png')}>Export as PNG</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleExport('jpeg')}>Export as JPG</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>
            {currentView === 'editor' && (
                <div className="flex h-14 items-center justify-center p-2 border-b border-border bg-card shadow-sm z-10">
                    <EditorToolbar 
                      element={selectedElement}
                      updateElement={updateElement}
                      deleteElement={deleteSelectedElement}
                      bringToFront={bringToFront}
                      sendToBack={sendToBack}
                      flipElement={flipElement}
                      alignElement={alignElement}
                      onReplaceImage={triggerImageReplacement}
                      onReplaceVector={triggerVectorReplacement}
                      pageBackgroundColor={currentDesign.backgroundColor}
                      setPageBackgroundColor={(color) => setDesign(d => ({ ...d, backgroundColor: color }))}
                    />
                </div>
            )}
            
            <main 
                className="flex-1 relative bg-muted overflow-auto p-4"
                onMouseDown={() => {setSelectedElementId(null); setEditingElementId(null);}}
                onWheel={currentView === 'editor' ? handleWheelZoom : undefined}
            >
              {currentView === 'editor' ? (
                <div className="flex flex-col items-center gap-4 py-4">
                    <input type="file" ref={replaceFileInputRef} onChange={handleUpdateImage} accept="image/*" className="hidden" />
                    <input type="file" ref={replaceVectorFileInputRef} onChange={handleUpdateVector} accept=".svg" className="hidden" />
                    <Canvas
                        ref={canvasRef}
                        width={currentDesign.width}
                        height={currentDesign.height}
                        elements={currentDesign.elements}
                        selectedElementId={selectedElementId}
                        setSelectedElementId={setSelectedElementId}
                        updateElement={updateElement}
                        zoom={zoom}
                        backgroundColor={currentDesign.backgroundColor}
                        editingElementId={editingElementId}
                        setEditingElementId={setEditingElementId}
                    />
                </div>
              ) : (
                <TemplatesView 
                  onSelectTemplate={handleLoadTemplate}
                  onBackToEditor={() => setCurrentView('editor')}
                />
              )}

            </main>
          </div>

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
