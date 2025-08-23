
export type ElementType = 'text' | 'rect' | 'circle' | 'image' | 'triangle' | 'star' | 'line' | 'pentagon' | 'drawing' | 'vector';
export type ShadowType = 'none' | 'sm' | 'md' | 'lg' | 'xl';
export type TextAlign = 'left' | 'center' | 'right';
export type FontFamily = 'Roboto' | 'Open Sans' | 'Lobster' | 'Playfair Display' | 'Pacifico' | 'Merriweather';
export type PageOrientation = 'portrait' | 'landscape';
export type PageSize = 'A4' | 'A3' | 'Letter' | 'Business Card' | 'Instagram Post';


interface BaseElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  borderWidth: number;
  borderColor: string;
  borderRadius?: number;
  shadow: ShadowType;
  scaleX: number;
  scaleY: number;
  opacity: number;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: FontFamily;
  color: string;
  textAlign: TextAlign;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  textShadow?: {
    enabled: boolean;
    color: string;
    blur: number;
    offsetX: number;
    offsetY: number;
  }
}

export interface RectElement extends BaseElement {
  type: 'rect';
  backgroundColor: string;
}

export interface TriangleElement extends BaseElement {
    type: 'triangle';
    backgroundColor: string;
}

export interface StarElement extends BaseElement {
    type: 'star';
    backgroundColor: string;
}

export interface PentagonElement extends BaseElement {
    type: 'pentagon';
    backgroundColor: string;
}

export interface LineElement extends BaseElement {
    type: 'line';
    stroke: string;
    strokeWidth: number;
}

export interface CircleElement extends BaseElement {
  type: 'circle';
  backgroundColor: string;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  'data-ai-hint': string;
}

export interface DrawingElement extends BaseElement {
  type: 'drawing';
  points: { x: number; y: number; pressure?: number }[];
  stroke: string;
  strokeWidth: number;
}

export interface VectorElement extends BaseElement {
  type: 'vector';
  svg: string; // SVG content as a string
  color: string;
}


export type CanvasElement = TextElement | RectElement | CircleElement | ImageElement | TriangleElement | StarElement | LineElement | PentagonElement | VectorElement; // DrawingElement removed for now

export interface Page {
    id: string;
    elements: CanvasElement[];
    width: number;
    height: number;
    backgroundColor: string;
}

export interface Design {
  id: string;
  name: string;
  pages: Page[];
  orientation: PageOrientation;
  pageSize: PageSize;
  width: number;
  height: number;
  createdAt: string;
  updatedAt: string;
  previewImageUrl?: string;
  backgroundColor?: string;
}
