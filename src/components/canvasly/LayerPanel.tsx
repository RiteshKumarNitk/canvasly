
"use client";

import type { CanvasElement } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, ArrowUp, ArrowDown, Trash2, Type, RectangleHorizontal, Circle, Image as ImageIcon, Triangle, Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface LayerPanelProps {
  elements: CanvasElement[];
  selectedElementId: string | null;
  onSelectElement: (id: string) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onDeleteElement: (id: string) => void;
}

function getIcon(type: CanvasElement['type']) {
  switch (type) {
    case 'text': return <Type className="h-4 w-4" />;
    case 'rect': return <RectangleHorizontal className="h-4 w-4" />;
    case 'circle': return <Circle className="h-4 w-4" />;
    case 'triangle': return <Triangle className="h-4 w-4" />;
    case 'star': return <Star className="h-4 w-4" />;
    case 'image': return <ImageIcon className="h-4 w-4" />;
  }
}

export function LayerPanel({
  elements,
  selectedElementId,
  onSelectElement,
  onBringToFront,
  onSendToBack,
  onDeleteElement,
}: LayerPanelProps) {
  const sortedElements = [...elements].sort((a, b) => b.zIndex - a.zIndex);

  return (
    <aside className="w-64 bg-card border-r border-border p-2 flex flex-col gap-2 z-10">
      <h2 className="text-lg font-headline font-semibold text-center">Layers</h2>
      <ScrollArea className="flex-1">
        <div className="space-y-1 pr-2">
          {sortedElements.map((el) => (
            <div
              key={el.id}
              onClick={() => onSelectElement(el.id)}
              className={cn(
                "group flex items-center justify-between p-2 rounded-md cursor-pointer hover:bg-accent hover:text-accent-foreground",
                selectedElementId === el.id ? "bg-accent text-accent-foreground" : ""
              )}
            >
              <div className="flex items-center gap-2 truncate">
                {getIcon(el.type)}
                <span className="text-sm truncate">
                  {el.type === 'text' ? el.text : `${el.type} ${el.id.substring(0,4)}`}
                </span>
              </div>
              <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => {e.stopPropagation(); onBringToFront(el.id)}}><ArrowUp className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => {e.stopPropagation(); onSendToBack(el.id)}}><ArrowDown className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={(e) => {e.stopPropagation(); onDeleteElement(el.id)}}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </aside>
  );
}
