
"use client";

import type { Design } from '@/lib/types';
import { templates } from '@/lib/templates';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';

interface TemplatesViewProps {
  onSelectTemplate: (template: Design) => void;
  onBackToEditor: () => void;
}

export function TemplatesView({ onSelectTemplate, onBackToEditor }: TemplatesViewProps) {
  return (
    <div className="h-full w-full">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Choose a Template</h2>
            <Button variant="outline" onClick={onBackToEditor}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Editor
            </Button>
        </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {templates.map((template, index) => (
          <div
            key={index}
            className="group relative cursor-pointer overflow-hidden rounded-lg shadow-md transition-transform duration-200 hover:scale-105"
            onClick={() => onSelectTemplate(template)}
          >
            <Image
              src={template.previewImageUrl || `https://placehold.co/400x500.png?text=${encodeURIComponent(template.name)}`}
              alt={template.name}
              width={400}
              height={500}
              className="w-full h-full object-cover bg-muted"
              data-ai-hint="template design"
            />
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <span className="text-white text-lg font-semibold text-center p-2">{template.name}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
