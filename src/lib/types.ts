
export type ElementType = 'text' | 'rect' | 'circle' | 'image';
export type ShadowType = 'none' | 'sm' | 'md' | 'lg' | 'xl';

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
  fontFamily: string;
  color: string;
}

export interface RectElement extends BaseElement {
  type: 'rect';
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

export type CanvasElement = TextElement | RectElement | CircleElement | ImageElement;

export interface Design {
  id: string;
  name: string;
  elements: CanvasElement[];
  createdAt: string;
  updatedAt: string;
}
