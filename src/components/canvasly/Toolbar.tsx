
"use client";

import { Type, RectangleHorizontal, Circle, Image as ImageIcon, Sparkles, Star, Triangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { ElementType, CanvasElement } from "@/lib/types";
import { Separator } from "@/components/ui/separator";

interface ToolbarProps {
  addElement: (type: ElementType, props?: Partial<CanvasElement>) => void;
  openAiDialog: () => void;
}

const tools = [
  { type: 'text' as ElementType, icon: Type, label: 'Text' },
  { type: 'rect' as ElementType, icon: RectangleHorizontal, label: 'Rectangle' },
  { type: 'circle' as ElementType, icon: Circle, label: 'Circle' },
  { type: 'triangle' as ElementType, icon: Triangle, label: 'Triangle' },
  { type: 'star' as ElementType, icon: Star, label: 'Star' },
  { type: 'image' as ElementType, icon: ImageIcon, label: 'Image' },
];

export function Toolbar({ addElement, openAiDialog }: ToolbarProps) {
  return (
    <aside className="flex flex-col items-center gap-2 p-2 border-r border-border bg-card z-10">
      <TooltipProvider delayDuration={100}>
        {tools.map(tool => (
          <Tooltip key={tool.type}>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={() => addElement(tool.type)} className="h-10 w-10">
                <tool.icon className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Add {tool.label}</p>
            </TooltipContent>
          </Tooltip>
        ))}
        <Separator className="my-2"/>
         <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={openAiDialog} className="h-10 w-10 text-purple-500 hover:text-purple-600">
                <Sparkles className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Generate Image with AI</p>
            </TooltipContent>
          </Tooltip>
      </TooltipProvider>
    </aside>
  );
}
