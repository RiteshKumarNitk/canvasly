
"use client";

import { useState, useEffect } from 'react';
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Design } from '@/lib/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { FolderOpen, FileText } from 'lucide-react';

interface LoadDesignDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onLoad: (design: Design) => void;
}

export function LoadDesignDialog({ isOpen, onClose, onLoad }: LoadDesignDialogProps) {
  const [designs, setDesigns] = useState<Design[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const fetchDesigns = async () => {
        setIsLoading(true);
        setError(null);
        try {
          const q = query(collection(db, "designs"), orderBy("updatedAt", "desc"));
          const querySnapshot = await getDocs(q);
          const fetchedDesigns: Design[] = [];
          querySnapshot.forEach((doc) => {
            fetchedDesigns.push(doc.data() as Design);
          });
          setDesigns(fetchedDesigns);
        } catch (err) {
          console.error(err);
          setError("Failed to load designs. Please try again later.");
        } finally {
          setIsLoading(false);
        }
      };
      fetchDesigns();
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FolderOpen className="text-primary"/>
            Load Design
          </DialogTitle>
          <DialogDescription>
            Select a previously saved design to load it onto the canvas.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-72 mt-4 pr-4">
            <div className="space-y-2">
            {isLoading && Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-2">
                    <Skeleton className="h-8 w-8 rounded" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-[250px]" />
                        <Skeleton className="h-3 w-[200px]" />
                    </div>
                </div>
            ))}
            {!isLoading && error && (
                <p className="text-center text-destructive">{error}</p>
            )}
            {!isLoading && !error && designs.length === 0 && (
                <p className="text-center text-muted-foreground">No saved designs found.</p>
            )}
            {!isLoading && !error && designs.map((design) => (
                <div key={design.id}
                    className="flex items-center justify-between p-2 rounded-md hover:bg-accent hover:text-accent-foreground cursor-pointer"
                    onClick={() => onLoad(design)}
                >
                    <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5"/>
                        <div>
                            <p className="font-medium">{design.name}</p>
                            <p className="text-xs text-muted-foreground">
                                Last updated: {new Date(design.updatedAt).toLocaleString()}
                            </p>
                        </div>
                    </div>
                    <Button variant="ghost" size="sm">Load</Button>
                </div>
            ))}
            </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
