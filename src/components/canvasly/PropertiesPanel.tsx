"use client";

import type { CanvasElement } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { useToast } from "@/hooks/use-toast"
import { Textarea } from '../ui/textarea';

interface PropertiesPanelProps {
  element: CanvasElement;
  updateElement: (id: string, newProps: Partial<CanvasElement>) => void;
  deleteElement: (id: string) => void;
}

function PropertyInput({ label, ...props }: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="grid grid-cols-2 items-center">
      <Label htmlFor={props.name} className="text-sm text-muted-foreground">{label}</Label>
      <Input id={props.name} {...props} className="h-8" />
    </div>
  );
}

export function PropertiesPanel({ element, updateElement, deleteElement }: PropertiesPanelProps) {
  const { toast } = useToast();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const isNumeric = ['x', 'y', 'width', 'height', 'rotation', 'fontSize', 'zIndex'].includes(name);
    updateElement(element.id, { [name]: isNumeric ? Number(value) : value });
  };
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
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

  const changeZIndex = (direction: 'up' | 'down') => {
    const change = direction === 'up' ? 1 : -1;
    updateElement(element.id, { zIndex: Math.max(0, element.zIndex + change) });
  }

  return (
    <aside className="w-80 bg-card border-l border-border p-4 flex flex-col gap-4 z-10">
      <h2 className="text-lg font-headline font-semibold text-center">Properties</h2>
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground capitalize">{element.type} Properties</p>
          <PropertyInput label="X" name="x" value={Math.round(element.x)} onChange={handleInputChange} type="number" />
          <PropertyInput label="Y" name="y" value={Math.round(element.y)} onChange={handleInputChange} type="number" />
          <PropertyInput label="Width" name="width" value={Math.round(element.width)} onChange={handleInputChange} type="number" min={1} />
          <PropertyInput label="Height" name="height" value={Math.round(element.height)} onChange={handleInputChange} type="number" min={1} />
          <PropertyInput label="Rotation" name="rotation" value={element.rotation} onChange={handleInputChange} type="number" />
        </div>
        
        <div className="grid grid-cols-2 items-center">
          <Label htmlFor="zIndex" className="text-sm text-muted-foreground">Layer (Z)</Label>
          <div className="flex items-center space-x-1">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => changeZIndex('down')}><ArrowDown className="h-4 w-4" /></Button>
            <Input id="zIndex" name="zIndex" type="number" value={element.zIndex} onChange={handleInputChange} className="w-12 text-center h-8" />
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => changeZIndex('up')}><ArrowUp className="h-4 w-4" /></Button>
          </div>
        </div>

        {element.type === 'text' && (
          <>
            <div className="pt-2 space-y-2">
              <Label htmlFor="text">Content</Label>
              <Textarea id="text" name="text" value={element.text} onChange={handleInputChange} className="bg-background" rows={3} />
            </div>
            <PropertyInput label="Font Size" name="fontSize" value={element.fontSize} onChange={handleInputChange} type="number" min={1} />
            <PropertyInput label="Color" name="color" value={element.color} onChange={handleInputChange} type="color" className="p-1" />
          </>
        )}
        {(element.type === 'rect' || element.type === 'circle') && (
          <PropertyInput label="Background" name="backgroundColor" value={element.backgroundColor} onChange={handleInputChange} type="color" className="p-1" />
        )}
        {element.type === 'image' && (
            <div className="pt-2 space-y-2">
              <Label htmlFor="image-upload">Image Source</Label>
              <Input id="image-upload" type="file" accept="image/*" onChange={handleImageUpload} />
            </div>
        )}
      </div>

      <Button variant="destructive" className="w-full" onClick={() => deleteElement(element.id)}>
        <Trash2 className="mr-2 h-4 w-4" />
        Delete Element
      </Button>
    </aside>
  );
}
