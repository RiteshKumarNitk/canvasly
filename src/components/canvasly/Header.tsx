
"use client";

import { Button } from "@/components/ui/button";
import { Download, Undo, Redo, Save, FolderOpen } from "lucide-react";
import type { CanvasElement } from "@/lib/types";

interface HeaderProps {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onSave: () => void;
  onLoad: () => void;
}

export function Header({ undo, redo, canUndo, canRedo, onSave, onLoad }: HeaderProps) {
  const handleExport = () => {
    // This function needs access to the elements, which it no longer has.
    // This is a placeholder. For full functionality, we'd need to lift state
    // or pass elements down. For now, we will disable it conceptually.
    alert("Export functionality is temporarily disabled.");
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
        <Button onClick={handleExport} variant="outline" className="bg-accent text-accent-foreground hover:bg-accent/90 h-9" disabled>
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
      </div>
    </header>
  );
}
