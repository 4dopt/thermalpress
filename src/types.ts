/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ElementType =
  | 'logo'
  | 'header'
  | 'text'
  | 'spacer'
  | 'divider'
  | 'items'
  | 'totals'
  | 'barcode'
  | 'qrcode'
  | 'footer';

export interface BaseElement {
  id: string;
  type: ElementType;
  visible: boolean;
}

export interface LogoElement extends BaseElement {
  type: 'logo';
  src: string; // base64 or URL
  width: number; // percentage or px
  align: 'left' | 'center' | 'right';
  dither: boolean; // 1-bit dithered representation
}

export interface HeaderElement extends BaseElement {
  type: 'header';
  title: string;
  subtitle?: string;
  align: 'left' | 'center' | 'right';
  bold: boolean;
  size: 'small' | 'medium' | 'large' | 'xlarge';
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  align: 'left' | 'center' | 'right';
  bold: boolean;
  size: 'small' | 'medium' | 'large';
  wrap: boolean;
}

export interface SpacerElement extends BaseElement {
  type: 'spacer';
  height: number; // in pixels
}

export interface DividerElement extends BaseElement {
  type: 'divider';
  style: 'dashed' | 'solid' | 'dotted' | 'double';
}

export interface ReceiptItem {
  id: string;
  name: string;
  qty: number;
  price: number;
  total?: number;
}

export interface ItemsElement extends BaseElement {
  type: 'items';
  items: ReceiptItem[];
  showHeaders: boolean;
  qtyAlign: 'left' | 'center' | 'right';
  priceAlign: 'right';
  compact: boolean;
}

export interface TotalsElement extends BaseElement {
  type: 'totals';
  subtotal: number;
  taxRate: number; // percentage
  taxLabel: string;
  discount: number; // raw value
  discountLabel: string;
  total: number;
  paymentMethod: string;
  amountPaid: number;
  change: number;
}

export interface BarcodeElement extends BaseElement {
  type: 'barcode';
  value: string;
  format: 'CODE39' | 'CODE128' | 'EAN13' | 'EAN8';
  height: number; // in px
  showText: boolean;
  widthMultiplier: number; // 1 to 3
}

export interface QRCodeElement extends BaseElement {
  type: 'qrcode';
  value: string;
  size: number; // in px
  align: 'left' | 'center' | 'right';
}

export interface FooterElement extends BaseElement {
  type: 'footer';
  text: string;
  align: 'left' | 'center' | 'right';
  size: 'small' | 'medium';
}

export type ReceiptElement =
  | LogoElement
  | HeaderElement
  | TextElement
  | SpacerElement
  | DividerElement
  | ItemsElement
  | TotalsElement
  | BarcodeElement
  | QRCodeElement
  | FooterElement;

export interface ReceiptDesign {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  width: '58mm' | '80mm';
  fontSize: 'small' | 'medium' | 'large';
  lineSpacing: 'tight' | 'normal' | 'relaxed';
  elements: ReceiptElement[];
}

export interface PrintSettings {
  printerWidth: '58mm' | '80mm';
  density: number; // 0.1 to 1.0 (for simulating fading)
  paperColor: string; // hex
  inkColor: string; // hex
  showTearEdge: boolean;
  fontFamily: 'monospace' | 'sans-serif' | 'courier';
}
