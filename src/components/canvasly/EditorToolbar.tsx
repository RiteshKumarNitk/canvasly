
"use client";

import type { CanvasElement, ShadowType, FontFamily, TextAlign, TextElement, LineElement, VectorElement, ImageElement } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Trash2, ArrowUpFromLine, ArrowDownToLine, FlipHorizontal, FlipVertical, AlignLeft, AlignCenter, AlignRight, Palette, Blend, AlignHorizontalDistributeCenter, AlignVerticalDistributeCenter, AlignHorizontalJustifyStart, AlignHorizontalJustifyEnd, AlignVerticalJustifyStart, AlignVerticalJustifyEnd, Radius, Upload, Highlighter, Bold, Italic } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';


interface EditorToolbarProps {
  element: CanvasElement | null;
  updateElement: (id: string, newProps: Partial<CanvasElement>, commit?: boolean) => void;
  deleteElement: () => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  flipElement: (id: string, axis: 'x' | 'y') => void;
  alignElement: (id: string, alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  onReplaceImage: () => void;
  onReplaceVector: () => void;
  pageBackgroundColor: string;
  setPageBackgroundColor: (color: string) => void;
}

const shadowOptions: {value: ShadowType, label: string}[] = [
  { value: 'none', label: 'None' },
  { value: 'sm', label: 'Small' },
  { value: 'md', label: 'Medium' },
  { value: 'lg', label: 'Large' },
  { value: 'xl', label: 'Extra Large' },
];

const fontOptions: {value: FontFamily, label: string}[] = [
    { value: 'Roboto', label: 'Roboto' },
    { value: 'Open Sans', label: 'Open Sans' },
    { value: 'Lobster', label: 'Lobster' },
    { value: 'Playfair Display', label: 'Playfair Display' },
    { value: 'Pacifico', label: 'Pacifico' },
    { value: 'Merriweather', label: 'Merriweather' },
];

const TextShadowPopover = ({ element, updateElement }: { element: TextElement, updateElement: EditorToolbarProps['updateElement'] }) => {
    const shadow = element.textShadow || { enabled: false, color: '#000000', blur: 3, offsetX: 2, offsetY: 2 };

    const handleShadowChange = (prop: string, value: any) => {
        updateElement(element.id, { textShadow: { ...shadow, [prop]: value } }, false);
    };
    
    const handleShadowCommit = (prop: string, value: any) => {
        updateElement(element.id, { textShadow: { ...shadow, [prop]: value } }, true);
    };

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" title="Text Shadow"><Highlighter /></Button>
            </PopoverTrigger>
            <PopoverContent className="w-80">
                <div className="grid gap-4">
                    <div className="space-y-2">
                        <h4 className="font-medium leading-none">Text Shadow</h4>
                        <p className="text-sm text-muted-foreground">
                            Add a shadow to your text for emphasis.
                        </p>
                    </div>
                    <div className="grid gap-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="shadow-enabled">Enable</Label>
                            <Switch id="shadow-enabled" checked={shadow.enabled} onCheckedChange={(checked) => handleShadowCommit('enabled', checked)} />
                        </div>
                        {shadow.enabled && (
                            <>
                                <div className="grid grid-cols-3 items-center gap-4">
                                    <Label htmlFor="shadow-color">Color</Label>
                                    <Input id="shadow-color" type="color" value={shadow.color} onChange={(e) => handleShadowCommit('color', e.target.value)} className="col-span-2 h-8" />
                                </div>
                                <div className="grid grid-cols-3 items-center gap-4">
                                    <Label htmlFor="shadow-blur">Blur</Label>
                                    <Slider id="shadow-blur" min={0} max={20} step={1} value={[shadow.blur]} onValueChange={(v) => handleShadowChange('blur', v[0])} onValueCommit={(v) => handleShadowCommit('blur', v[0])} className="col-span-2" />
                                </div>
                                <div className="grid grid-cols-3 items-center gap-4">
                                    <Label htmlFor="shadow-offset-x">Offset X</Label>
                                    <Slider id="shadow-offset-x" min={-10} max={10} step={1} value={[shadow.offsetX]} onValueChange={(v) => handleShadowChange('offsetX', v[0])} onValueCommit={(v) => handleShadowCommit('offsetX', v[0])} className="col-span-2" />
                                </div>
                                <div className="grid grid-cols-3 items-center gap-4">
                                    <Label htmlFor="shadow-offset-y">Offset Y</Label>
                                    <Slider id="shadow-offset-y" min={-10} max={10} step={1} value={[shadow.offsetY]} onValueChange={(v) => handleShadowChange('offsetY', v[0])} onValueCommit={(v) => handleShadowCommit('offsetY', v[0])} className="col-span-2" />
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
};


export function EditorToolbar({ 
    element, 
    updateElement, 
    deleteElement, 
    bringToFront, 
    sendToBack,
    flipElement,
    alignElement,
    onReplaceImage,
    onReplaceVector,
    pageBackgroundColor,
    setPageBackgroundColor,
}: EditorToolbarProps) {

  if (!element) {
    return (
        <div className="flex items-center gap-2 p-1 rounded-lg bg-background">
            <div className="flex items-center gap-1">
                <label htmlFor="page-bg-color" className="text-sm font-medium flex items-center gap-2 pl-2"><Palette size={16}/> Page Background</label>
                <Input
                    id="page-bg-color"
                    type="color"
                    value={pageBackgroundColor}
                    onChange={(e) => setPageBackgroundColor(e.target.value)}
                    className="w-10 h-8 p-1"
                />
            </div>
        </div>
    );
  }

  const textElement = element.type === 'text' ? element as TextElement : null;
  const imageElement = element.type === 'image' ? element as ImageElement : null;
  const vectorElement = element.type === 'vector' ? element as VectorElement : null;
  const shapeElement = ['rect', 'circle', 'triangle', 'star', 'pentagon'].includes(element.type);
  const hasBorder = !['line', 'vector'].includes(element.type);
  const hasBorderRadius = ['rect', 'image'].includes(element.type);

  return (
    <div className="flex items-center flex-wrap gap-2 p-1 rounded-lg bg-background shadow-md">
        {textElement && (
            <>
                <Select value={textElement.fontFamily} onValueChange={(value: FontFamily) => updateElement(element.id, { fontFamily: value })}>
                    <SelectTrigger className="h-8 w-32">
                        <SelectValue placeholder="Select font" />
                    </SelectTrigger>
                    <SelectContent>
                        {fontOptions.map(opt => <SelectItem key={opt.value} value={opt.value} style={{fontFamily: opt.value}}>{opt.label}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Input
                    type="number"
                    value={textElement.fontSize}
                    onChange={(e) => updateElement(element.id, { fontSize: Number(e.target.value) })}
                    className="h-8 w-20"
                    min={1}
                />
                <Input
                    type="color"
                    value={textElement.color}
                    onChange={(e) => updateElement(element.id, { color: e.target.value })}
                    className="w-10 h-8 p-1"
                    title="Text Color"
                />
                <ToggleGroup 
                    type="multiple" 
                    value={[
                        ...(textElement.fontWeight === 'bold' ? ['bold'] : []),
                        ...(textElement.fontStyle === 'italic' ? ['italic'] : []),
                    ]} 
                    onValueChange={(value: string[]) => {
                        updateElement(element.id, {
                            fontWeight: value.includes('bold') ? 'bold' : 'normal',
                            fontStyle: value.includes('italic') ? 'italic' : 'normal',
                        })
                    }}
                    className="gap-0.5"
                >
                    <ToggleGroupItem value="bold" aria-label="Toggle bold" className="h-8 w-8 p-0"><Bold className="h-4 w-4"/></ToggleGroupItem>
                    <ToggleGroupItem value="italic" aria-label="Toggle italic" className="h-8 w-8 p-0"><Italic className="h-4 w-4"/></ToggleGroupItem>
                </ToggleGroup>
                <ToggleGroup 
                    type="single" 
                    value={textElement.textAlign} 
                    onValueChange={(value: TextAlign) => { if(value) updateElement(element.id, {textAlign: value})}}
                    className="gap-0.5"
                >
                    <ToggleGroupItem value="left" aria-label="Align left" className="h-8 w-8 p-0"><AlignLeft className="h-4 w-4"/></ToggleGroupItem>
                    <ToggleGroupItem value="center" aria-label="Align center" className="h-8 w-8 p-0"><AlignCenter className="h-4 w-4"/></ToggleGroupItem>
                    <ToggleGroupItem value="right" aria-label="Align right" className="h-8 w-8 p-0"><AlignRight className="h-4 w-4"/></ToggleGroupItem>
                </ToggleGroup>
                <TextShadowPopover element={textElement} updateElement={updateElement} />
                <Separator orientation="vertical" className="h-6" />
            </>
        )}
        
        {imageElement && (
             <>
                <Button variant="outline" size="sm" onClick={onReplaceImage} className="h-8"><Upload className="mr-2 h-4 w-4" /> Replace Image</Button>
                <Separator orientation="vertical" className="h-6" />
            </>
        )}
        
        {vectorElement && (
            <>
                <Button variant="outline" size="sm" onClick={onReplaceVector} className="h-8"><Upload className="mr-2 h-4 w-4" /> Replace Vector</Button>
                <Separator orientation="vertical" className="h-6" />
            </>
        )}

        {shapeElement && 'backgroundColor' in element && (
             <Input
                type="color"
                value={element.backgroundColor}
                onChange={(e) => updateElement(element.id, { backgroundColor: e.target.value })}
                className="w-10 h-8 p-1"
                title="Background Color"
            />
        )}
        {element.type === 'vector' && 'color' in element &&(
            <Input
                type="color"
                value={(element as VectorElement).color}
                onChange={(e) => updateElement(element.id, { color: e.target.value })}
                className="w-10 h-8 p-1"
                title="Vector Color"
            />
        )}
        {element.type === 'line' && (
            <Input
                type="color"
                value={(element as LineElement).stroke}
                onChange={(e) => updateElement(element.id, { stroke: e.target.value })}
                className="w-10 h-8 p-1"
                title="Line Color"
            />
        )}

        {hasBorder && (
            <>
                <Separator orientation="vertical" className="h-6" />
                <div className="flex items-center gap-1 rounded-md border border-input px-1">
                     <Input
                        type="color"
                        value={element.borderColor}
                        onChange={(e) => updateElement(element.id, { borderColor: e.target.value })}
                        className="w-8 h-7 p-1 border-none"
                        title="Border Color"
                    />
                    <Separator orientation="vertical" className="h-5" />
                    <Input
                        type="number"
                        value={element.borderWidth}
                        onChange={(e) => updateElement(element.id, { borderWidth: Number(e.target.value) })}
                        className="h-7 w-12 border-none focus-visible:ring-0"
                        min={0}
                        title="Border Width"
                    />
                </div>
            </>
        )}
        
        {hasBorderRadius && (
             <>
                <Separator orientation="vertical" className="h-6" />
                <div className="flex items-center gap-2">
                    <Label htmlFor="border-radius-slider" className="flex items-center gap-1.5" title="Border Radius"><Radius className="h-4 w-4" /></Label>
                    <Slider
                        id="border-radius-slider"
                        min={0}
                        max={Math.min(element.width, element.height) / 2}
                        step={1}
                        value={[element.borderRadius || 0]}
                        onValueChange={(value) => updateElement(element.id, { borderRadius: value[0] }, false)}
                        onValueCommit={(value) => updateElement(element.id, { borderRadius: value[0] }, true)}
                        className="w-24"
                    />
                    <Input
                        type="number"
                        value={element.borderRadius || 0}
                        onChange={(e) => updateElement(element.id, { borderRadius: Number(e.target.value) })}
                        className="h-7 w-14"
                        min={0}
                    />
                </div>
            </>
        )}

        <Separator orientation="vertical" className="h-6" />

        <div className="flex items-center gap-2">
            <Label htmlFor="opacity-slider" className="flex items-center gap-1.5" title="Opacity"><Blend className="h-4 w-4" /></Label>
            <Slider
                id="opacity-slider"
                min={0}
                max={1}
                step={0.01}
                value={[element.opacity]}
                onValueChange={(value) => updateElement(element.id, { opacity: value[0] }, false)}
                onValueCommit={(value) => updateElement(element.id, { opacity: value[0] }, true)}
                className="w-24"
            />
            <span className="text-xs font-medium w-10 text-center">{Math.round(element.opacity * 100)}%</span>
        </div>

        <Separator orientation="vertical" className="h-6" />
        
        <div className="flex items-center gap-0.5">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => alignElement(element.id, 'left')} title="Align Left"><AlignHorizontalJustifyStart /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => alignElement(element.id, 'center')} title="Align Center"><AlignHorizontalDistributeCenter /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => alignElement(element.id, 'right')} title="Align Right"><AlignHorizontalJustifyEnd /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => alignElement(element.id, 'top')} title="Align Top"><AlignVerticalJustifyStart /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => alignElement(element.id, 'middle')} title="Align Middle"><AlignVerticalDistributeCenter /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => alignElement(element.id, 'bottom')} title="Align Bottom"><AlignVerticalJustifyEnd /></Button>
        </div>
        
        <Separator orientation="vertical" className="h-6" />


        <div className="flex items-center gap-0.5">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => bringToFront(element.id)} title="Bring to Front"><ArrowUpFromLine /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => sendToBack(element.id)} title="Send to Back"><ArrowDownToLine /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => flipElement(element.id, 'x')} title="Flip Horizontal"><FlipHorizontal /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => flipElement(element.id, 'y')} title="Flip Vertical"><FlipVertical /></Button>
        </div>

        <Separator orientation="vertical" className="h-6" />
        
        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={deleteElement} title="Delete Element"><Trash2 /></Button>

    </div>
  );
}
