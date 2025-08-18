
"use client";

import type { CanvasElement, ShadowType, FontFamily, TextAlign, TextElement, LineElement, DrawingElement, VectorElement } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Trash2, ArrowUp, ArrowDown, AlignLeft, AlignCenter, AlignRight, Layers, ArrowUpFromLine, ArrowDownToLine, Upload, PencilRuler, FlipHorizontal, FlipVertical, ChevronsUpDown } from 'lucide-react';
import { useToast } from "@/hooks/use-toast"
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import React from 'react';

interface PropertiesPanelProps {
  element: CanvasElement | null;
  updateElement: (id: string, newProps: Partial<CanvasElement>, commit?: boolean) => void;
  deleteElement: (id: string) => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  isDrawing?: boolean;
  penColor?: string;
  setPenColor?: (color: string) => void;
  penWidth?: number;
  setPenWidth?: (width: number) => void;
}

function PropertyInput({ label, ...props }: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="grid grid-cols-2 items-center gap-2">
      <Label htmlFor={props.name} className="text-sm text-muted-foreground">{label}</Label>
      <Input id={props.name} {...props} className="h-8" />
    </div>
  );
}

const shadowOptions: {value: ShadowType, label: string}[] = [
  { value: 'none', label: 'None' },
  { value: 'sm', label: 'Small' },
  { value: 'md', label: 'Medium' },
  { value: 'lg', label: 'Large' },
  { value: 'xl', label: 'Extra Large' },
]

const fontOptions: {value: FontFamily, label: string}[] = [
    { value: 'Roboto', label: 'Roboto' },
    { value: 'Open Sans', label: 'Open Sans' },
    { value: 'Lobster', label: 'Lobster' },
    { value: 'Playfair Display', label: 'Playfair Display' },
    { value: 'Pacifico', label: 'Pacifico' },
    { value: 'Merriweather', label: 'Merriweather' },
]

const CollapsibleSection = ({ title, children, defaultOpen = true }: { title: string, children: React.ReactNode, defaultOpen?: boolean }) => (
    <Collapsible defaultOpen={defaultOpen}>
        <CollapsibleTrigger className="w-full flex justify-between items-center py-2 text-sm font-medium">
            <span>{title}</span>
            <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 pb-4">
            {children}
        </CollapsibleContent>
    </Collapsible>
);

export function PropertiesPanel({ 
    element, 
    updateElement, 
    deleteElement, 
    bringToFront, 
    sendToBack,
    isDrawing,
    penColor,
    setPenColor,
    penWidth,
    setPenWidth,
}: PropertiesPanelProps) {
  const { toast } = useToast();
  const svgFileInputRef = React.useRef<HTMLInputElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!element) return;
    const { name, value } = e.target;
    const isNumeric = ['x', 'y', 'width', 'height', 'rotation', 'fontSize', 'zIndex', 'borderWidth', 'strokeWidth'].includes(name);
    updateElement(element.id, { [name]: isNumeric ? Number(value) : value }, false);
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!element) return;
    const { name, value } = e.target;
    const isNumeric = ['x', 'y', 'width', 'height', 'rotation', 'fontSize', 'zIndex', 'borderWidth', 'strokeWidth'].includes(name);
    updateElement(element.id, { [name]: isNumeric ? Number(value) : value }, true);
  }
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && element) {
      const file = e.target.files[0];
      if (file.size > 2 * 1024 * 1024) { // 2MB limit
        toast({
          variant: "destructive",
          title: "Image too large",
          description: "Please upload images smaller than 2MB.",
        })
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        updateElement(element.id, { src: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSvgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && element) {
      const file = e.target.files[0];
      if (file.type !== 'image/svg+xml') {
        toast({
          variant: "destructive",
          title: "Invalid file type",
          description: "Please upload an SVG file.",
        });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        updateElement(element.id, { svg: reader.result as string });
      };
      reader.readAsText(file);
    }
  }

  const handleFlip = (axis: 'x' | 'y') => {
      if (!element) return;
      if (axis === 'x') {
          updateElement(element.id, { scaleX: element.scaleX * -1 });
      } else {
          updateElement(element.id, { scaleY: element.scaleY * -1 });
      }
  }


  return (
    <aside className="w-80 bg-card border-l border-border flex flex-col z-10">
      <h2 className="text-lg font-headline font-semibold text-center p-4 border-b">Properties</h2>
      <div className="flex-1 space-y-2 overflow-y-auto px-4">
        
       {isDrawing && !element && (
            <div className="space-y-4 py-4">
                <div className="flex items-center gap-2 text-muted-foreground font-semibold">
                    <PencilRuler/>
                    <h3>Pen Tool</h3>
                </div>
                 <div className="grid grid-cols-2 items-center gap-2">
                    <Label htmlFor="pen-color" className="text-sm text-muted-foreground">Color</Label>
                    <Input id="pen-color" type="color" value={penColor} onChange={(e) => setPenColor?.(e.target.value)} className="p-1 h-8" />
                </div>
                <div className="grid grid-cols-2 items-center gap-2">
                    <Label htmlFor="pen-width" className="text-sm text-muted-foreground">Width ({penWidth}px)</Label>
                    <Input id="pen-width" type="range" min="1" max="50" value={penWidth} onChange={(e) => setPenWidth?.(Number(e.target.value))} />
                </div>
                <Separator/>
            </div>
       )}

       {element && (
         <>
            <CollapsibleSection title="Arrange">
                <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="sm" onClick={() => bringToFront(element.id)}><ArrowUpFromLine className="mr-2"/> Front</Button>
                    <Button variant="outline" size="sm" onClick={() => sendToBack(element.id)}><ArrowDownToLine className="mr-2"/> Back</Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleFlip('x')}><FlipHorizontal className="mr-2"/> Flip H</Button>
                    <Button variant="outline" size="sm" onClick={() => handleFlip('y')}><FlipVertical className="mr-2"/> Flip V</Button>
                </div>
            </CollapsibleSection>
            
            <Separator/>

            <CollapsibleSection title="Transform">
              <PropertyInput label="X" name="x" value={Math.round(element.x)} onChange={handleInputChange} onBlur={handleInputBlur} type="number" />
              <PropertyInput label="Y" name="y" value={Math.round(element.y)} onChange={handleInputChange} onBlur={handleInputBlur} type="number" />
              <PropertyInput label="Width" name="width" value={Math.round(element.width)} onChange={handleInputChange} onBlur={handleInputBlur} type="number" min={1} />
              {element.type !== 'line' && <PropertyInput label="Height" name="height" value={Math.round(element.height)} onChange={handleInputChange} onBlur={handleInputBlur} type="number" min={1} />}
              <PropertyInput label="Rotation" name="rotation" value={Math.round(element.rotation)} onChange={handleInputChange} onBlur={handleInputBlur} type="number" />
            </CollapsibleSection>
            
            <Separator/>

            <CollapsibleSection title="Styling">
              {'backgroundColor' in element && (
                 <PropertyInput label="Background" name="backgroundColor" value={element.backgroundColor} onChange={(e) => updateElement(element.id, { backgroundColor: e.target.value })} type="color" className="p-1" />
              )}
              {element.type !== 'line' && element.type !== 'drawing' && element.type !== 'vector' && (
                  <>
                    <PropertyInput label="Border Width" name="borderWidth" value={element.borderWidth} onChange={handleInputChange} onBlur={handleInputBlur} type="number" min={0} />
                    <PropertyInput label="Border Color" name="borderColor" value={element.borderColor} onChange={(e) => updateElement(element.id, { borderColor: e.target.value })} type="color" className="p-1" />
                  </>
              )}
              <div className="grid grid-cols-2 items-center gap-2">
                <Label className="text-sm text-muted-foreground">Shadow</Label>
                <Select value={element.shadow} onValueChange={(value: ShadowType) => updateElement(element.id, { shadow: value })}>
                  <SelectTrigger className="h-8">
                    <SelectValue placeholder="Select shadow" />
                  </SelectTrigger>
                  <SelectContent>
                    {shadowOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </CollapsibleSection>

            <Separator/>
            
            {element.type === 'text' && (
              <CollapsibleSection title="Text">
                <Textarea id="text" name="text" value={element.text} onChange={handleInputChange} onBlur={handleInputBlur} className="bg-background" rows={3} />
                <PropertyInput label="Font Size" name="fontSize" value={element.fontSize} onChange={handleInputChange} onBlur={handleInputBlur} type="number" min={1} />
                 <div className="grid grid-cols-2 items-center gap-2">
                  <Label className="text-sm text-muted-foreground">Font Family</Label>
                  <Select value={element.fontFamily} onValueChange={(value: FontFamily) => updateElement(element.id, { fontFamily: value })}>
                    <SelectTrigger className="h-8">
                      <SelectValue placeholder="Select font" />
                    </SelectTrigger>
                    <SelectContent>
                      {fontOptions.map(opt => <SelectItem key={opt.value} value={opt.value} style={{fontFamily: opt.value}}>{opt.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <PropertyInput label="Color" name="color" value={element.color} onChange={(e) => updateElement(element.id, { color: e.target.value })} type="color" className="p-1" />
                <div className="grid grid-cols-2 items-center gap-2">
                  <Label className="text-sm text-muted-foreground">Alignment</Label>
                  <ToggleGroup 
                    type="single" 
                    value={element.textAlign} 
                    onValueChange={(value: TextAlign) => { if(value) updateElement(element.id, {textAlign: value})}}
                    className="grid grid-cols-3"
                    >
                    <ToggleGroupItem value="left" aria-label="Align left"><AlignLeft className="h-4 w-4"/></ToggleGroupItem>
                    <ToggleGroupItem value="center" aria-label="Align center"><AlignCenter className="h-4 w-4"/></ToggleGroupItem>
                    <ToggleGroupItem value="right" aria-label="Align right"><AlignRight className="h-4 w-4"/></ToggleGroupItem>
                  </ToggleGroup>
                </div>
              </CollapsibleSection>
            )}

            {(element.type === 'line' || element.type === 'drawing') && (
              <CollapsibleSection title={element.type === 'line' ? 'Line' : 'Drawing'}>
                 <PropertyInput label="Stroke" name="stroke" value={(element as LineElement | DrawingElement).stroke} onChange={(e) => updateElement(element.id, { stroke: e.target.value })} type="color" className="p-1" />
                 <PropertyInput label="Thickness" name="strokeWidth" value={(element as LineElement | DrawingElement).strokeWidth} onChange={handleInputChange} onBlur={handleInputBlur} type="number" min={1} />
              </CollapsibleSection>
            )}

            {element.type === 'vector' && (
              <CollapsibleSection title="Vector">
                <PropertyInput label="Color" name="color" value={(element as VectorElement).color} onChange={(e) => updateElement(element.id, { color: e.target.value })} type="color" className="p-1" />
                <div className="space-y-1">
                    <Label>SVG Code</Label>
                    <Textarea name="svg" value={(element as VectorElement).svg} onChange={handleInputChange} onBlur={handleInputBlur} rows={4} placeholder="Paste SVG code here" />
                </div>
                <div className="space-y-1">
                    <Label>Upload SVG</Label>
                    <Input id="svg-upload" type="file" accept="image/svg+xml" onChange={handleSvgUpload} className="hidden" ref={svgFileInputRef} />
                    <Button variant="outline" size="sm" className="w-full" onClick={() => svgFileInputRef.current?.click()}>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload SVG File
                    </Button>
                </div>
              </CollapsibleSection>
            )}

            {element.type === 'image' && (
                <CollapsibleSection title="Image">
                  <Label htmlFor="image-upload">Replace Image</Label>
                  <Input id="image-upload" type="file" accept="image/*" onChange={handleImageUpload} />
                </CollapsibleSection>
            )}
         </>
       )}
      </div>

      {element && (
        <div className="p-4 border-t">
            <Button variant="destructive" className="w-full" onClick={() => deleteElement(element.id)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Element
            </Button>
        </div>
      )}
    </aside>
  );
}
