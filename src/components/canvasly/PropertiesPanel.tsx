
"use client";

import type { CanvasElement, ShadowType, FontFamily, TextAlign, TextElement, LineElement, DrawingElement, VectorElement } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Trash2, ArrowUp, ArrowDown, AlignLeft, AlignCenter, AlignRight, Layers, ArrowUpFromLine, ArrowDownToLine, Upload, PencilRuler } from 'lucide-react';
import { useToast } from "@/hooks/use-toast"
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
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
    updateElement(element.id, { [name]: isNumeric ? Number(value) : value }, true);
  };
  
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


  return (
    <aside className="w-80 bg-card border-l border-border p-4 flex flex-col gap-4 z-10">
      <h2 className="text-lg font-headline font-semibold text-center">Properties</h2>
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        
       {isDrawing && !element && (
            <div className="space-y-4">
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
            <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Arrange</p>
                <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" onClick={() => bringToFront(element.id)}><ArrowUpFromLine className="mr-2"/> Front</Button>
                    <Button variant="outline" onClick={() => sendToBack(element.id)}><ArrowDownToLine className="mr-2"/> Back</Button>
                </div>
            </div>
            
            <Separator/>

            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground capitalize">Transform</p>
              <PropertyInput label="X" name="x" value={Math.round(element.x)} onChange={e => updateElement(element.id, { x: Number(e.target.value)})} type="number" />
              <PropertyInput label="Y" name="y" value={Math.round(element.y)} onChange={e => updateElement(element.id, { y: Number(e.target.value)})} type="number" />
              <PropertyInput label="Width" name="width" value={Math.round(element.width)} onChange={e => updateElement(element.id, { width: Number(e.target.value)})} type="number" min={1} />
              {element.type !== 'line' && <PropertyInput label="Height" name="height" value={Math.round(element.height)} onChange={e => updateElement(element.id, { height: Number(e.target.value)})} type="number" min={1} />}
              <PropertyInput label="Rotation" name="rotation" value={Math.round(element.rotation)} onChange={e => updateElement(element.id, { rotation: Number(e.target.value)})} type="number" />
            </div>
            
            <Separator/>

            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Styling</p>
              {'backgroundColor' in element && (
                 <PropertyInput label="Background" name="backgroundColor" value={element.backgroundColor} onChange={handleInputChange} type="color" className="p-1" />
              )}
              {element.type !== 'line' && element.type !== 'drawing' && (
                  <>
                    <PropertyInput label="Border Width" name="borderWidth" value={element.borderWidth} onChange={handleInputChange} type="number" min={0} />
                    <PropertyInput label="Border Color" name="borderColor" value={element.borderColor} onChange={handleInputChange} type="color" className="p-1" />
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
            </div>

            <Separator/>
            
            {element.type === 'text' && (
              <div className="space-y-2">
                 <p className="text-sm font-medium text-muted-foreground">Text</p>
                <Textarea id="text" name="text" value={element.text} onChange={handleInputChange} className="bg-background" rows={3} />
                <PropertyInput label="Font Size" name="fontSize" value={element.fontSize} onChange={handleInputChange} type="number" min={1} />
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
                <PropertyInput label="Color" name="color" value={element.color} onChange={handleInputChange} type="color" className="p-1" />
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
              </div>
            )}

            {(element.type === 'line' || element.type === 'drawing') && (
              <div className="space-y-2">
                 <p className="text-sm font-medium text-muted-foreground capitalize">{element.type}</p>
                 <PropertyInput label="Stroke" name="stroke" value={(element as LineElement | DrawingElement).stroke} onChange={handleInputChange} type="color" className="p-1" />
                 <PropertyInput label="Thickness" name="strokeWidth" value={(element as LineElement | DrawingElement).strokeWidth} onChange={handleInputChange} type="number" min={1} />
              </div>
            )}

            {element.type === 'vector' && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground capitalize">Vector</p>
                <PropertyInput label="Color" name="color" value={(element as VectorElement).color} onChange={handleInputChange} type="color" className="p-1" />
                <div className="space-y-1">
                    <Label>SVG Code</Label>
                    <Textarea name="svg" value={(element as VectorElement).svg} onChange={handleInputChange} rows={4} placeholder="Paste SVG code here" />
                </div>
                <div className="space-y-1">
                    <Label>Upload SVG</Label>
                    <Input id="svg-upload" type="file" accept="image/svg+xml" onChange={handleSvgUpload} className="hidden" ref={svgFileInputRef} />
                    <Button variant="outline" size="sm" className="w-full" onClick={() => svgFileInputRef.current?.click()}>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload SVG File
                    </Button>
                </div>
              </div>
            )}

            {element.type === 'image' && (
                <div className="space-y-2">
                  <Label htmlFor="image-upload">Image Source</Label>
                  <Input id="image-upload" type="file" accept="image/*" onChange={handleImageUpload} />
                </div>
            )}
         </>
       )}
      </div>

      {element && (
        <Button variant="destructive" className="w-full" onClick={() => deleteElement(element.id)}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Element
        </Button>
      )}
    </aside>
  );
}

    