
"use client";

import { Button } from "@/components/ui/button";
import { Download, Undo, Redo, Save, FolderOpen } from "lucide-react";
import type { CanvasElement } from "@/lib/types";

interface HeaderProps {
  elements: CanvasElement[];
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onSave: () => void;
  onLoad: () => void;
}

export function Header({ elements, undo, redo, canUndo, canRedo, onSave, onLoad }: HeaderProps) {
  const handleExport = () => {
    let minX = Infinity, minY = Infinity, maxX = 0, maxY = 0;
    if (elements.length === 0) {
      minX = 0; minY = 0; maxX = 800; maxY = 600;
    } else {
      elements.forEach(el => {
        const elMinX = el.x;
        const elMinY = el.y;
        const elMaxX = el.x + el.width;
        const elMaxY = el.y + el.height;
        
        minX = Math.min(minX, elMinX);
        minY = Math.min(minY, elMinY);
        maxX = Math.max(maxX, elMaxX);
        maxY = Math.max(maxY, elMaxY);
      });
    }

    const padding = 20;
    const svgWidth = maxX - minX + padding * 2;
    const svgHeight = maxY - minY + padding * 2;
    const offsetX = -minX + padding;
    const offsetY = -minY + padding;

    const svgContent = `
      <svg width="${svgWidth}" height="${svgHeight}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
        <style>
          .shadow { filter: drop-shadow(2px 4px 6px rgba(0,0,0,0.1)); }
          .shadow-md { filter: drop-shadow(4px 6px 12px rgba(0,0,0,0.15)); }
          .shadow-lg { filter: drop-shadow(10px 15px 25px rgba(0,0,0,0.2)); }
          .shadow-xl { filter: drop-shadow(20px 30px 40px rgba(0,0,0,0.25)); }
        </style>
        <rect width="100%" height="100%" fill="hsl(var(--background))" />
        <g transform="translate(${offsetX}, ${offsetY})">
        ${elements
          .sort((a, b) => a.zIndex - b.zIndex)
          .map(el => {
            const transform = `rotate(${el.rotation} ${el.x + el.width / 2} ${el.y + el.height / 2})`;
            const commonAttrs = `transform="${transform}" class="${el.shadow ? `shadow-${el.shadow}` : ''}" stroke="${el.borderColor}" stroke-width="${el.borderWidth}"`;
            switch (el.type) {
              case 'rect':
                return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" fill="${el.backgroundColor}" ${commonAttrs} />`;
              case 'circle':
                return `<ellipse cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${el.backgroundColor}" ${commonAttrs} />`;
              case 'text':
                return `<foreignObject x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" ${commonAttrs}>
                          <div xmlns="http://www.w3.org/1999/xhtml" style="font-family: '${el.fontFamily}', sans-serif; font-size: ${el.fontSize}px; color: ${el.color}; width: 100%; height: 100%; white-space: pre-wrap; word-break: break-word; line-height: 1.2;">
                            ${el.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}
                          </div>
                        </foreignObject>`;
              case 'image':
                 return `<image href="${el.src}" x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" ${commonAttrs} />`;
              default:
                return '';
            }
          })
          .join('')}
        </g>
      </svg>
    `;
    const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "canvasly-design.svg";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <header className="flex items-center justify-between p-2 border-b border-border bg-card shadow-sm z-20">
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-headline font-semibold text-primary px-2">Canvasly</h1>
        <div className="flex items-center gap-1">
          <Button onClick={onSave} variant="ghost" size="icon" className="h-8 w-8"><Save className="h-4 w-4"/></Button>
          <Button onClick={onLoad} variant="ghost" size="icon" className="h-8 w-8"><FolderOpen className="h-4 w-4"/></Button>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={undo} disabled={!canUndo} variant="ghost" size="icon" className="h-8 w-8"><Undo className="h-4 w-4" /></Button>
        <Button onClick={redo} disabled={!canRedo} variant="ghost" size="icon" className="h-8 w-8"><Redo className="h-4 w-4" /></Button>
        <Button onClick={handleExport} variant="outline" className="bg-accent text-accent-foreground hover:bg-accent/90 h-9">
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
      </div>
    </header>
  );
}
