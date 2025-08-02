
export type ElementType = 'text' | 'rect' | 'circle' | 'image' | 'triangle' | 'star';
export type ShadowType = 'none' | 'sm' | 'md' | 'lg' | 'xl';
export type TextAlign = 'left' | 'center' | 'right';
export type FontFamily = 'Roboto' | 'Open Sans' | 'Lobster' | 'Playfair Display' | 'Pacifico' | 'Merriweather';
export type PageOrientation = 'portrait' | 'landscape';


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
  shadow: ShadowType;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: FontFamily;
  color: string;
  textAlign: TextAlign;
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

export interface CircleElement extends BaseElement {
  type: 'circle';
  backgroundColor: string;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  'data-ai-hint': string;
}

export type CanvasElement = TextElement | RectElement | CircleElement | ImageElement | TriangleElement | StarElement;

export interface Design {
  id: string;
  name: string;
  elements: CanvasElement[];
  orientation: PageOrientation;
  width: number;
  height: number;
  createdAt: string;
  updatedAt: string;
}
