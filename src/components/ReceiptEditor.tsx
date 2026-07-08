/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ReceiptDesign,
  ReceiptElement,
  PrintSettings,
  ElementType,
  ReceiptItem,
} from '../types';
import { TEMPLATES, DEFAULT_PRINTER_LOGO } from '../templates';
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Save,
  RotateCcw,
  PlusCircle,
  FileText,
  Upload,
  Layers,
  Settings,
  Palette,
  LayoutGrid,
} from 'lucide-react';
import canvasConfetti from 'canvas-confetti';

interface ReceiptEditorProps {
  currentDesign: ReceiptDesign;
  onUpdateDesign: (design: ReceiptDesign) => void;
  printSettings: PrintSettings;
  onUpdateSettings: (settings: PrintSettings) => void;
  onShowNotification: (title: string, message: string, type: 'success' | 'info' | 'error') => void;
}

export const ReceiptEditor: React.FC<ReceiptEditorProps> = ({
  currentDesign,
  onUpdateDesign,
  printSettings,
  onUpdateSettings,
  onShowNotification,
}) => {
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [localSavedDesigns, setLocalSavedDesigns] = useState<ReceiptDesign[]>(() => {
    try {
      const saved = localStorage.getItem('thermal_receipt_designs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeTab, setActiveTab] = useState<'elements' | 'templates' | 'style'>('elements');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // Load a preset template
  const handleLoadTemplate = (templateId: string) => {
    const template = TEMPLATES.find(t => t.id === templateId);
    if (template) {
      // Create a deep copy
      const copy: ReceiptDesign = JSON.parse(JSON.stringify(template));
      copy.createdAt = new Date().toISOString();
      copy.updatedAt = new Date().toISOString();
      onUpdateDesign(copy);
      setSelectedElementId(null);
      canvasConfetti({ particleCount: 60, spread: 40, origin: { y: 0.8 } });
      onShowNotification('Template Loaded', `Switched to "${template.name}" preset.`, 'success');
    }
  };

  // Local storage management
  const handleSaveDesignLocally = () => {
    const designToSave = {
      ...currentDesign,
      updatedAt: new Date().toISOString(),
    };

    let updatedList = [...localSavedDesigns];
    const existingIndex = updatedList.findIndex(d => d.id === designToSave.id);

    if (existingIndex >= 0) {
      updatedList[existingIndex] = designToSave;
    } else {
      updatedList.push(designToSave);
    }

    localStorage.setItem('thermal_receipt_designs', JSON.stringify(updatedList));
    setLocalSavedDesigns(updatedList);
    canvasConfetti({ particleCount: 80, spread: 60, colors: ['#4f46e5', '#10b981'] });
    onShowNotification('Design Saved', `"${currentDesign.name}" has been backed up to LocalStorage.`, 'success');
  };

  const handleDeleteLocalDesign = (designId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = localSavedDesigns.filter(d => d.id !== designId);
    localStorage.setItem('thermal_receipt_designs', JSON.stringify(filtered));
    setLocalSavedDesigns(filtered);
    onShowNotification('Design Deleted', 'Removed from saved designs.', 'info');
  };

  const handleLoadSavedDesign = (saved: ReceiptDesign) => {
    onUpdateDesign(JSON.parse(JSON.stringify(saved)));
    setSelectedElementId(null);
    onShowNotification('Design Loaded', `Successfully restored "${saved.name}".`, 'success');
  };

  // Elements operations
  const updateElement = (elementId: string, fields: Partial<ReceiptElement>) => {
    const updatedElements = currentDesign.elements.map(el => {
      if (el.id === elementId) {
        return { ...el, ...fields } as ReceiptElement;
      }
      return el;
    });
    onUpdateDesign({ ...currentDesign, elements: updatedElements });
  };

  const deleteElement = (elementId: string) => {
    const filtered = currentDesign.elements.filter(el => el.id !== elementId);
    onUpdateDesign({ ...currentDesign, elements: filtered });
    if (selectedElementId === elementId) {
      setSelectedElementId(null);
    }
    onShowNotification('Element Removed', 'Removed element from layout.', 'info');
  };

  const toggleVisibility = (elementId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = currentDesign.elements.map(el => {
      if (el.id === elementId) {
        return { ...el, visible: !el.visible };
      }
      return el;
    });
    onUpdateDesign({ ...currentDesign, elements: updated });
  };

  const moveElement = (index: number, direction: 'up' | 'down') => {
    const elements = [...currentDesign.elements];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= elements.length) return;

    // Swap
    const temp = elements[index];
    elements[index] = elements[targetIndex];
    elements[targetIndex] = temp;

    onUpdateDesign({ ...currentDesign, elements });
  };

  // Drag and Drop implementation
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const elements = [...currentDesign.elements];
    const draggedItem = elements[draggedIndex];
    
    // Remove from old index and insert into new
    elements.splice(draggedIndex, 1);
    elements.splice(index, 0, draggedItem);

    setDraggedIndex(index);
    onUpdateDesign({ ...currentDesign, elements });
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  // Add new layout elements
  const handleAddElement = (type: ElementType) => {
    const id = `el-${type}-${Math.random().toString(36).substr(2, 5)}`;
    let newElement: ReceiptElement;

    switch (type) {
      case 'logo':
        newElement = {
          id,
          type: 'logo',
          visible: true,
          src: DEFAULT_PRINTER_LOGO,
          width: 35,
          align: 'center',
          dither: true,
        };
        break;
      case 'header':
        newElement = {
          id,
          type: 'header',
          visible: true,
          title: 'NEW SECTION TITLE',
          subtitle: 'Optional short tagline',
          align: 'center',
          bold: true,
          size: 'large',
        };
        break;
      case 'text':
        newElement = {
          id,
          type: 'text',
          visible: true,
          text: 'Place your custom text or messaging right here.',
          align: 'left',
          bold: false,
          size: 'medium',
          wrap: true,
        };
        break;
      case 'spacer':
        newElement = {
          id,
          type: 'spacer',
          visible: true,
          height: 15,
        };
        break;
      case 'divider':
        newElement = {
          id,
          type: 'divider',
          visible: true,
          style: 'dashed',
        };
        break;
      case 'items':
        newElement = {
          id,
          type: 'items',
          visible: true,
          items: [
            { id: 'it-1', name: 'Premium Coffee Roast', qty: 1, price: 4.5 },
            { id: 'it-2', name: 'Fresh Butter Scone', qty: 2, price: 3.25 },
          ],
          showHeaders: true,
          qtyAlign: 'left',
          priceAlign: 'right',
          compact: false,
        };
        break;
      case 'totals':
        newElement = {
          id,
          type: 'totals',
          visible: true,
          subtotal: 11.0,
          taxRate: 8.25,
          taxLabel: 'Sales Tax (8.25%)',
          discount: 1.0,
          discountLabel: 'Voucher Discount',
          total: 10.91,
          paymentMethod: 'Cash',
          amountPaid: 15.0,
          change: 4.09,
        };
        break;
      case 'barcode':
        newElement = {
          id,
          type: 'barcode',
          visible: true,
          value: 'TXT-9482',
          format: 'CODE128',
          height: 45,
          showText: true,
          widthMultiplier: 2,
        };
        break;
      case 'qrcode':
        newElement = {
          id,
          type: 'qrcode',
          visible: true,
          value: 'https://laromacafe.com/promo',
          size: 85,
          align: 'center',
        };
        break;
      case 'footer':
        newElement = {
          id,
          type: 'footer',
          visible: true,
          text: 'Thank you for your business!\nPowering smart receipt spools.',
          align: 'center',
          size: 'small',
        };
        break;
      default:
        return;
    }

    onUpdateDesign({
      ...currentDesign,
      elements: [...currentDesign.elements, newElement],
    });
    setSelectedElementId(id);
    onShowNotification('Added Element', `Created a new ${type} element.`, 'success');
  };

  // Image Upload helper for logos
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>, elementId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Src = event.target?.result as string;
      updateElement(elementId, { src: base64Src });
      onShowNotification('Logo Uploaded', 'Custom branding image embedded.', 'success');
    };
    reader.readAsDataURL(file);
  };

  // Helper to append a item to table elements
  const handleAddProductItem = (element: any) => {
    const newItem: ReceiptItem = {
      id: `prod-${Math.random().toString(36).substr(2, 4)}`,
      name: 'New Product Item',
      qty: 1,
      price: 1.0,
    };
    const updatedItems = [...element.items, newItem];
    updateElement(element.id, { items: updatedItems });
  };

  const handleUpdateProductItem = (
    element: any,
    itemId: string,
    field: keyof ReceiptItem,
    val: any
  ) => {
    const updatedItems = element.items.map((item: ReceiptItem) => {
      if (item.id === itemId) {
        const updated = { ...item, [field]: val };
        updated.total = updated.qty * updated.price;
        return updated;
      }
      return item;
    });

    // Automatically recalculate totals of this layout element if needed
    updateElement(element.id, { items: updatedItems });
  };

  const handleDeleteProductItem = (element: any, itemId: string) => {
    const filtered = element.items.filter((item: ReceiptItem) => item.id !== itemId);
    updateElement(element.id, { items: filtered });
  };

  return (
    <div className="flex flex-col h-full bg-white border border-slate-300 rounded-2xl shadow-md overflow-hidden" id="receipt-editor">
      {/* Design Meta Row */}
      <div className="bg-slate-50 border-b border-slate-300 p-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Design Title</label>
            <input
              type="text"
              value={currentDesign.name}
              onChange={(e) => onUpdateDesign({ ...currentDesign, name: e.target.value })}
              className="w-full bg-transparent border-b border-slate-300 hover:border-slate-400 focus:border-blue-600 outline-none font-sans font-semibold text-slate-900 text-md py-0.5 transition-colors"
              placeholder="e.g. Cafe Ticket Layout"
              id="design-name-input"
            />
          </div>
          <div className="flex items-center gap-1.5 self-end">
            <button
              onClick={handleSaveDesignLocally}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg transition-all shadow-sm shadow-blue-200 hover:scale-[1.02] cursor-pointer"
              id="save-local-btn"
            >
              <Save className="w-3.5 h-3.5" />
              Save Design
            </button>
          </div>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex border-b border-slate-300 text-sm font-medium bg-slate-50">
        <button
          onClick={() => setActiveTab('elements')}
          className={`flex-1 py-3 text-center border-b-2 flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            activeTab === 'elements'
              ? 'border-blue-600 text-blue-600 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50'
          }`}
          id="tab-elements-btn"
        >
          <Layers className="w-4 h-4" />
          Layout Blocks
        </button>
        <button
          onClick={() => setActiveTab('templates')}
          className={`flex-1 py-3 text-center border-b-2 flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            activeTab === 'templates'
              ? 'border-blue-600 text-blue-600 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50'
          }`}
          id="tab-templates-btn"
        >
          <LayoutGrid className="w-4 h-4" />
          Presets
        </button>
        <button
          onClick={() => setActiveTab('style')}
          className={`flex-1 py-3 text-center border-b-2 flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            activeTab === 'style'
              ? 'border-blue-600 text-blue-600 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50'
          }`}
          id="tab-style-btn"
        >
          <Settings className="w-4 h-4" />
          Settings
        </button>
      </div>

      {/* Editor Main Scrollbox */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[640px] scrollbar-thin">
        {/* TAB 1: ELEMENTS TREE */}
        {activeTab === 'elements' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Quick Add Block Panel */}
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block mb-2">Insert Layout Block</span>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {[
                  { label: 'Logo', type: 'logo' },
                  { label: 'Header', type: 'header' },
                  { label: 'Text', type: 'text' },
                  { label: 'Spacer', type: 'spacer' },
                  { label: 'Divider', type: 'divider' },
                  { label: 'Items', type: 'items' },
                  { label: 'Totals', type: 'totals' },
                  { label: 'Barcode', type: 'barcode' },
                  { label: 'QR Code', type: 'qrcode' },
                  { label: 'Footer', type: 'footer' },
                ].map((btn) => (
                  <button
                    key={btn.type}
                    onClick={() => handleAddElement(btn.type as ElementType)}
                    className="p-1.5 bg-gray-50 dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3 h-3 text-blue-600 shrink-0" />
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Elements Draggable Tree */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block">Draggable Layout Spool</span>
              {currentDesign.elements.length === 0 ? (
                <div className="border border-dashed border-gray-300 dark:border-slate-800 rounded-xl p-6 text-center text-gray-400 text-xs">
                  Your layout is empty. Click inserts above to add receipt fields.
                </div>
              ) : (
                <div className="space-y-1.5" id="draggable-layout-container">
                  {currentDesign.elements.map((element, idx) => {
                    const isSelected = selectedElementId === element.id;
                    return (
                      <div
                        key={element.id}
                        draggable
                        onDragStart={() => handleDragStart(idx)}
                        onDragOver={(e) => handleDragOver(e, idx)}
                        onDragEnd={handleDragEnd}
                        onClick={() => setSelectedElementId(isSelected ? null : element.id)}
                        className={`group border rounded-xl p-2.5 flex flex-col transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50/70 dark:bg-blue-950/20 border-blue-500 shadow-sm'
                            : 'bg-white dark:bg-slate-950 hover:bg-gray-50 dark:hover:bg-slate-900/40 border-gray-200 dark:border-slate-800'
                        }`}
                        style={{ opacity: draggedIndex === idx ? 0.4 : 1 }}
                      >
                        {/* Summary Line */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <div className="cursor-grab hover:text-blue-600 p-0.5 text-gray-400">
                              <GripVertical className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-[10px] uppercase font-bold bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 px-1.5 py-0.5 rounded leading-none">
                              {element.type}
                            </span>
                            <span className="text-xs font-medium text-gray-700 dark:text-slate-300 truncate max-w-[120px]">
                              {element.type === 'header' && (element as any).title}
                              {element.type === 'text' && (element as any).text}
                              {element.type === 'barcode' && (element as any).value}
                              {element.type === 'qrcode' && (element as any).value}
                              {element.type === 'items' && `${(element as any).items.length} items`}
                              {element.type === 'totals' && `$${(element as any).total}`}
                              {element.type === 'logo' && 'Branding Logo'}
                              {element.type === 'divider' && `Line: ${(element as any).style}`}
                              {element.type === 'spacer' && `${(element as any).height}px Space`}
                              {element.type === 'footer' && 'Footer text'}
                            </span>
                          </div>

                          {/* Controls */}
                          <div className="flex items-center space-x-1.5">
                            <button
                              onClick={(e) => toggleVisibility(element.id, e)}
                              className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 p-1 rounded hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="Toggle Visibility"
                            >
                              {element.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-rose-500" />}
                            </button>
                            <div className="flex flex-col">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveElement(idx, 'up');
                                }}
                                disabled={idx === 0}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 disabled:opacity-30"
                              >
                                <ChevronUp className="w-3 h-3" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveElement(idx, 'down');
                                }}
                                disabled={idx === currentDesign.elements.length - 1}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 disabled:opacity-30"
                              >
                                <ChevronDown className="w-3 h-3" />
                              </button>
                            </div>
                            <button
                              onClick={(e) => {
                                  e.stopPropagation();
                                  deleteElement(element.id);
                              }}
                              className="text-gray-400 hover:text-rose-500 p-1 rounded hover:bg-gray-150 dark:hover:bg-slate-800 cursor-pointer ml-1"
                              title="Delete Element"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Collapsible Edit form for specific selected element */}
                        {isSelected && (
                          <div
                            className="mt-3 pt-3 border-t border-gray-150 dark:border-slate-800 space-y-3 cursor-default"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {element.type === 'logo' && (
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold text-gray-400 uppercase">Logo Customization</label>
                                <div className="flex items-center space-x-3 bg-gray-50 dark:bg-slate-900 p-2 rounded-lg border border-gray-150 dark:border-slate-800">
                                  <img
                                    src={(element as any).src}
                                    alt="Thumb"
                                    className="w-10 h-10 object-contain bg-white border rounded"
                                    referrerPolicy="no-referrer"
                                  />
                                  <div className="flex-1">
                                    <label className="flex items-center justify-center gap-1 bg-white hover:bg-gray-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-[10px] font-semibold py-1.5 px-3 border border-gray-300 dark:border-slate-700 rounded-lg cursor-pointer">
                                      <Upload className="w-3 h-3" /> Upload Custom Logo
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => handleLogoUpload(e, element.id)}
                                        className="hidden"
                                      />
                                    </label>
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Logo Width (%)</label>
                                    <input
                                      type="number"
                                      min="10"
                                      max="100"
                                      value={(element as any).width}
                                      onChange={(e) => updateElement(element.id, { width: parseInt(e.target.value) || 35 })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none focus:border-blue-500"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Logo Align</label>
                                    <select
                                      value={(element as any).align}
                                      onChange={(e) => updateElement(element.id, { align: e.target.value as any })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none focus:border-blue-500"
                                    >
                                      <option value="left">Left</option>
                                      <option value="center">Center</option>
                                      <option value="right">Right</option>
                                    </select>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <input
                                    type="checkbox"
                                    id={`dither-${element.id}`}
                                    checked={(element as any).dither}
                                    onChange={(e) => updateElement(element.id, { dither: e.target.checked })}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <label htmlFor={`dither-${element.id}`} className="text-[11px] font-semibold text-gray-600 dark:text-slate-400">
                                    Simulate 1-Bit Thermal Dithering (Monochrome)
                                  </label>
                                </div>
                              </div>
                            )}

                            {element.type === 'header' && (
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold text-gray-400 uppercase">Header text properties</label>
                                <div>
                                  <label className="text-[10px] text-gray-500 font-semibold block mb-0.5">Main Title</label>
                                  <input
                                    type="text"
                                    value={(element as any).title}
                                    onChange={(e) => updateElement(element.id, { title: e.target.value })}
                                    className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs outline-none focus:border-blue-500 font-semibold"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] text-gray-500 font-semibold block mb-0.5">Subtitle tagline (Optional)</label>
                                  <input
                                    type="text"
                                    value={(element as any).subtitle || ''}
                                    onChange={(e) => updateElement(element.id, { subtitle: e.target.value })}
                                    className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                                  />
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Align</label>
                                    <select
                                      value={(element as any).align}
                                      onChange={(e) => updateElement(element.id, { align: e.target.value as any })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-1.5 py-1 text-xs outline-none focus:border-blue-500"
                                    >
                                      <option value="left">Left</option>
                                      <option value="center">Center</option>
                                      <option value="right">Right</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Font Size</label>
                                    <select
                                      value={(element as any).size}
                                      onChange={(e) => updateElement(element.id, { size: e.target.value as any })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-1.5 py-1 text-xs outline-none focus:border-blue-500"
                                    >
                                      <option value="small">Small</option>
                                      <option value="medium">Medium</option>
                                      <option value="large">Large</option>
                                      <option value="xlarge">X-Large</option>
                                    </select>
                                  </div>
                                  <div className="flex items-center justify-center">
                                    <label className="flex items-center space-x-1 mt-4 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={(element as any).bold}
                                        onChange={(e) => updateElement(element.id, { bold: e.target.checked })}
                                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                      />
                                      <span className="text-[11px] font-semibold text-gray-600 dark:text-slate-400">Bold</span>
                                    </label>
                                  </div>
                                </div>
                              </div>
                            )}

                            {element.type === 'text' && (
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold text-gray-400 uppercase">Text block properties</label>
                                <div>
                                  <label className="text-[10px] text-gray-500 font-semibold block mb-1">Content Block</label>
                                  <textarea
                                    rows={3}
                                    value={(element as any).text}
                                    onChange={(e) => updateElement(element.id, { text: e.target.value })}
                                    className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs outline-none focus:border-blue-500 font-mono"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Align</label>
                                    <select
                                      value={(element as any).align}
                                      onChange={(e) => updateElement(element.id, { align: e.target.value as any })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none focus:border-blue-500"
                                    >
                                      <option value="left">Left</option>
                                      <option value="center">Center</option>
                                      <option value="right">Right</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Font Size</label>
                                    <select
                                      value={(element as any).size}
                                      onChange={(e) => updateElement(element.id, { size: e.target.value as any })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none focus:border-blue-500"
                                    >
                                      <option value="small">Small</option>
                                      <option value="medium">Medium</option>
                                      <option value="large">Large</option>
                                    </select>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-4">
                                  <label className="flex items-center space-x-1.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={(element as any).bold}
                                      onChange={(e) => updateElement(element.id, { bold: e.target.checked })}
                                      className="rounded border-gray-300 text-blue-600"
                                    />
                                    <span className="text-[11px] font-semibold text-gray-600 dark:text-slate-400">Bold Styling</span>
                                  </label>
                                  <label className="flex items-center space-x-1.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={(element as any).wrap}
                                      onChange={(e) => updateElement(element.id, { wrap: e.target.checked })}
                                      className="rounded border-gray-300 text-blue-600"
                                    />
                                    <span className="text-[11px] font-semibold text-gray-600 dark:text-slate-400">Enable Wrap</span>
                                  </label>
                                </div>
                              </div>
                            )}

                            {element.type === 'spacer' && (
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-gray-400 uppercase">Spacer height</label>
                                <div className="flex items-center space-x-3">
                                  <input
                                    type="range"
                                    min="5"
                                    max="100"
                                    value={(element as any).height}
                                    onChange={(e) => updateElement(element.id, { height: parseInt(e.target.value) || 15 })}
                                    className="flex-1 accent-blue-600"
                                  />
                                  <span className="text-xs font-mono font-bold text-gray-600 dark:text-slate-400">
                                    {(element as any).height}px
                                  </span>
                                </div>
                              </div>
                            )}

                            {element.type === 'divider' && (
                              <div>
                                <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">Divider stroke style</label>
                                <select
                                  value={(element as any).style}
                                  onChange={(e) => updateElement(element.id, { style: e.target.value as any })}
                                  className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                                >
                                  <option value="dashed">Dashed (---)</option>
                                  <option value="solid">Solid (___)</option>
                                  <option value="dotted">Dotted (...) </option>
                                  <option value="double">Double (===)</option>
                                </select>
                              </div>
                            )}

                            {element.type === 'items' && (
                              <div className="space-y-3">
                                <div className="flex items-center justify-between border-b pb-1.5">
                                  <label className="text-[10px] font-bold text-gray-400 uppercase">Product Spool Table</label>
                                  <button
                                    onClick={() => handleAddProductItem(element)}
                                    className="flex items-center gap-1 text-[10px] bg-blue-50 dark:bg-slate-900 hover:bg-blue-100 dark:hover:bg-slate-800 text-blue-600 dark:text-blue-400 font-bold px-2 py-1 rounded border border-blue-200 dark:border-slate-800 cursor-pointer"
                                  >
                                    <PlusCircle className="w-3 h-3" /> Add Item Row
                                  </button>
                                </div>

                                {/* Table layout config */}
                                <div className="grid grid-cols-2 gap-2">
                                  <label className="flex items-center space-x-1.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={(element as any).showHeaders}
                                      onChange={(e) => updateElement(element.id, { showHeaders: e.target.checked })}
                                      className="rounded border-gray-300 text-blue-600"
                                    />
                                    <span className="text-[11px] font-semibold text-gray-600 dark:text-slate-400">Show Headers</span>
                                  </label>
                                  <label className="flex items-center space-x-1.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={(element as any).compact}
                                      onChange={(e) => updateElement(element.id, { compact: e.target.checked })}
                                      className="rounded border-gray-300 text-blue-600"
                                    />
                                    <span className="text-[11px] font-semibold text-gray-600 dark:text-slate-400">Compact List</span>
                                  </label>
                                </div>

                                {/* Items Rows list */}
                                <div className="space-y-2 bg-gray-50 dark:bg-slate-900/60 p-2 rounded-lg border border-gray-150 dark:border-slate-800/80 max-h-[220px] overflow-y-auto">
                                  {(element as any).items.map((item: ReceiptItem, itIdx: number) => (
                                    <div key={item.id} className="flex gap-1 items-center border-b border-gray-200 dark:border-slate-800 pb-2 mb-2 last:border-0 last:pb-0 last:mb-0">
                                      <div className="flex-1 min-w-0">
                                        <input
                                          type="text"
                                          value={item.name}
                                          onChange={(e) => handleUpdateProductItem(element, item.id, 'name', e.target.value)}
                                          className="w-full bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded px-1.5 py-0.5 text-[11px] outline-none font-medium text-gray-800 dark:text-slate-200"
                                          placeholder="Item Name"
                                        />
                                      </div>
                                      <div className="w-10 shrink-0">
                                        <input
                                          type="number"
                                          min="1"
                                          value={item.qty}
                                          onChange={(e) => handleUpdateProductItem(element, item.id, 'qty', parseInt(e.target.value) || 1)}
                                          className="w-full bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded px-1 py-0.5 text-[11px] text-center outline-none"
                                          title="Qty"
                                        />
                                      </div>
                                      <div className="w-14 shrink-0">
                                        <input
                                          type="number"
                                          step="0.01"
                                          value={item.price}
                                          onChange={(e) => handleUpdateProductItem(element, item.id, 'price', parseFloat(e.target.value) || 0)}
                                          className="w-full bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded px-1 py-0.5 text-[11px] text-right outline-none font-mono"
                                          placeholder="Price"
                                          title="Price"
                                        />
                                      </div>
                                      <button
                                        onClick={() => handleDeleteProductItem(element, item.id)}
                                        className="text-gray-400 hover:text-rose-500 p-0.5"
                                        title="Delete product item row"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {element.type === 'totals' && (
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold text-gray-400 uppercase">Subtotals Ledger</label>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Subtotal ($)</label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={(element as any).subtotal}
                                      onChange={(e) => {
                                        const sub = parseFloat(e.target.value) || 0;
                                        const tax = sub * ((element as any).taxRate / 100);
                                        const tot = sub + tax - (element as any).discount;
                                        updateElement(element.id, { subtotal: sub, total: tot });
                                      }}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Tax Rate (%)</label>
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={(element as any).taxRate}
                                      onChange={(e) => {
                                        const r = parseFloat(e.target.value) || 0;
                                        const tax = (element as any).subtotal * (r / 100);
                                        const tot = (element as any).subtotal + tax - (element as any).discount;
                                        updateElement(element.id, { taxRate: r, total: tot });
                                      }}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Discount Amount ($)</label>
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={(element as any).discount}
                                      onChange={(e) => {
                                        const disc = parseFloat(e.target.value) || 0;
                                        const tax = (element as any).subtotal * ((element as any).taxRate / 100);
                                        const tot = (element as any).subtotal + tax - disc;
                                        updateElement(element.id, { discount: disc, total: tot });
                                      }}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Discount Label</label>
                                    <input
                                      type="text"
                                      value={(element as any).discountLabel}
                                      onChange={(e) => updateElement(element.id, { discountLabel: e.target.value })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Payment Method</label>
                                    <input
                                      type="text"
                                      value={(element as any).paymentMethod}
                                      onChange={(e) => updateElement(element.id, { paymentMethod: e.target.value })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Amount Paid ($)</label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={(element as any).amountPaid}
                                      onChange={(e) => {
                                        const paid = parseFloat(e.target.value) || 0;
                                        const diff = Math.max(0, paid - (element as any).total);
                                        updateElement(element.id, { amountPaid: paid, change: diff });
                                      }}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    />
                                  </div>
                                </div>
                                 <div className="p-2.5 bg-blue-50 dark:bg-slate-900 rounded-lg flex items-center justify-between">
                                  <span className="text-xs font-bold text-blue-900 dark:text-blue-400">Total Recalculated:</span>
                                  <span className="font-mono text-sm font-bold text-blue-700 dark:text-blue-300">
                                    ${(element as any).total.toFixed(2)}
                                  </span>
                                </div>
                              </div>
                            )}

                            {element.type === 'barcode' && (
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold text-gray-400 uppercase">Barcode setup</label>
                                <div>
                                  <label className="text-[10px] text-gray-500 font-semibold block mb-1">Raw Code Value</label>
                                  <input
                                    type="text"
                                    value={(element as any).value}
                                    onChange={(e) => updateElement(element.id, { value: e.target.value.toUpperCase() })}
                                    className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs outline-none focus:border-blue-500 font-mono"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Symbology</label>
                                    <select
                                      value={(element as any).format}
                                      onChange={(e) => updateElement(element.id, { format: e.target.value as any })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    >
                                      <option value="CODE128">Code 128 (Standard)</option>
                                      <option value="CODE39">Code 39 (Alphanumeric)</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Height (px)</label>
                                    <input
                                      type="number"
                                      min="20"
                                      max="120"
                                      value={(element as any).height}
                                      onChange={(e) => updateElement(element.id, { height: parseInt(e.target.value) || 45 })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    />
                                  </div>
                                </div>
                                <div className="flex items-center space-x-4">
                                  <label className="flex items-center space-x-1.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={(element as any).showText}
                                      onChange={(e) => updateElement(element.id, { showText: e.target.checked })}
                                      className="rounded border-gray-300 text-blue-600"
                                    />
                                    <span className="text-[11px] font-semibold text-gray-600 dark:text-slate-400">Show Label Text</span>
                                  </label>
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold inline mr-1">Scale:</label>
                                    <select
                                      value={(element as any).widthMultiplier}
                                      onChange={(e) => updateElement(element.id, { widthMultiplier: parseInt(e.target.value) || 2 })}
                                      className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-1 py-0.5 text-xs outline-none inline-block w-12"
                                    >
                                      <option value="1">1x</option>
                                      <option value="2">2x</option>
                                      <option value="3">3x</option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            )}

                            {element.type === 'qrcode' && (
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold text-gray-400 uppercase">QR Code setup</label>
                                <div>
                                  <label className="text-[10px] text-gray-500 font-semibold block mb-1">Data Payload / URL</label>
                                  <input
                                    type="text"
                                    value={(element as any).value}
                                    onChange={(e) => updateElement(element.id, { value: e.target.value })}
                                    className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs outline-none focus:border-blue-500 font-mono"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Display Size (px)</label>
                                    <input
                                      type="number"
                                      min="40"
                                      max="200"
                                      value={(element as any).size}
                                      onChange={(e) => updateElement(element.id, { size: parseInt(e.target.value) || 85 })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Align</label>
                                    <select
                                      value={(element as any).align}
                                      onChange={(e) => updateElement(element.id, { align: e.target.value as any })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    >
                                      <option value="left">Left</option>
                                      <option value="center">Center</option>
                                      <option value="right">Right</option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            )}

                            {element.type === 'footer' && (
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold text-gray-400 uppercase">Footer Disclaimer text</label>
                                <div>
                                  <label className="text-[10px] text-gray-500 font-semibold block mb-1">Footnote text block</label>
                                  <textarea
                                    rows={3}
                                    value={(element as any).text}
                                    onChange={(e) => updateElement(element.id, { text: e.target.value })}
                                    className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Align</label>
                                    <select
                                      value={(element as any).align}
                                      onChange={(e) => updateElement(element.id, { align: e.target.value as any })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    >
                                      <option value="left">Left</option>
                                      <option value="center">Center</option>
                                      <option value="right">Right</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-gray-500 font-semibold block mb-1">Size</label>
                                    <select
                                      value={(element as any).size}
                                      onChange={(e) => updateElement(element.id, { size: e.target.value as any })}
                                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2 py-1 text-xs outline-none"
                                    >
                                      <option value="small">Small (Font B)</option>
                                      <option value="medium">Medium (Font A)</option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: TEMPLATES & SAVED DESIGNS */}
        {activeTab === 'templates' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Presets List */}
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block mb-2">Preset Layout Blueprints</span>
              <div className="grid grid-cols-1 gap-2">
                {TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    onClick={() => handleLoadTemplate(tpl.id)}
                    className="flex items-start p-3 bg-gray-50 dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-850 border border-gray-200 dark:border-slate-800 hover:border-blue-200 dark:hover:border-slate-700 rounded-xl text-left transition-colors cursor-pointer"
                  >
                    <div className="bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400 p-2 rounded-lg mr-3 mt-0.5">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900 dark:text-white leading-tight">{tpl.name}</h4>
                      <p className="text-[10px] text-gray-500 dark:text-slate-400 mt-1">
                        Format: {tpl.width} | {tpl.elements.length} components spooled
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Saved Spool Backups list */}
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block mb-2">Saved Layout Spools (LocalStorage)</span>
              {localSavedDesigns.length === 0 ? (
                <div className="border border-dashed border-gray-200 dark:border-slate-800 rounded-xl p-6 text-center text-gray-400 text-xs italic">
                  No saved designs found. Press "Save Design" above to back up current progress.
                </div>
              ) : (
                <div className="space-y-1.5" id="saved-layouts-list">
                  {localSavedDesigns.map((saved) => (
                    <div
                      key={saved.id}
                      onClick={() => handleLoadSavedDesign(saved)}
                      className="group flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-850/80 border border-gray-200 dark:border-slate-800 rounded-xl cursor-pointer transition-colors"
                    >
                      <div className="truncate pr-2">
                        <span className="text-xs font-semibold text-gray-850 dark:text-slate-200 block truncate leading-tight">
                          {saved.name}
                        </span>
                        <span className="text-[10px] text-gray-500 dark:text-slate-400 mt-0.5 block">
                          Updated: {new Date(saved.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <button
                        onClick={(e) => handleDeleteLocalDesign(saved.id, e)}
                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-rose-500 p-1.5 rounded hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer transition-opacity"
                        title="Delete design permanently"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SETTINGS & ROLL STYLE */}
        {activeTab === 'style' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Paper Sizing */}
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block mb-2">Thermal Spool Dimensions</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onUpdateDesign({ ...currentDesign, width: '58mm' })}
                  className={`p-2.5 rounded-lg border text-xs font-semibold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                    currentDesign.width === '58mm'
                      ? 'bg-blue-50 border-blue-500 text-blue-600 dark:bg-slate-900'
                      : 'bg-white hover:bg-gray-50 border-gray-200 text-gray-600'
                  }`}
                  id="width-58-btn"
                >
                  <span className="text-sm">58mm</span>
                  <span className="text-[10px] text-gray-400 font-medium">Compact Mobile roll</span>
                </button>
                <button
                  onClick={() => onUpdateDesign({ ...currentDesign, width: '80mm' })}
                  className={`p-2.5 rounded-lg border text-xs font-semibold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                    currentDesign.width === '80mm'
                      ? 'bg-blue-50 border-blue-500 text-blue-600 dark:bg-slate-900'
                      : 'bg-white hover:bg-gray-50 border-gray-200 text-gray-600'
                  }`}
                  id="width-80-btn"
                >
                  <span className="text-sm">80mm</span>
                  <span className="text-[10px] text-gray-400 font-medium">Standard Desktop roll</span>
                </button>
              </div>
            </div>

            {/* Printhead Settings */}
            <div className="space-y-3">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block">Printhead Simulation Settings</span>

              <div>
                <label className="text-[10px] text-gray-500 font-semibold block mb-1">Font family mapping</label>
                <select
                  value={printSettings.fontFamily}
                  onChange={(e) => onUpdateSettings({ ...printSettings, fontFamily: e.target.value as any })}
                  className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs outline-none"
                >
                  <option value="monospace">Thermal Monospace (Default)</option>
                  <option value="courier">Classic Courier (Serif/Vintage)</option>
                  <option value="sans-serif">Clean Sans-Serif</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-gray-500 font-semibold block mb-1">Text Line Spacing</label>
                <select
                  value={currentDesign.lineSpacing}
                  onChange={(e) => onUpdateDesign({ ...currentDesign, lineSpacing: e.target.value as any })}
                  className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs outline-none"
                >
                  <option value="tight">Tight spacing (Thermal save)</option>
                  <option value="normal">Normal height</option>
                  <option value="relaxed">Relaxed space</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-gray-500 font-semibold block mb-1">Base Font Scaling</label>
                <select
                  value={currentDesign.fontSize}
                  onChange={(e) => onUpdateDesign({ ...currentDesign, fontSize: e.target.value as any })}
                  className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded px-2.5 py-1.5 text-xs outline-none"
                >
                  <option value="small">Small characters (Font B style)</option>
                  <option value="medium">Medium standard</option>
                  <option value="large">Large visible characters</option>
                </select>
              </div>

              {/* Ink fade density */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[10px] text-gray-500 font-semibold">Simulated Ink Burn Density</label>
                  <span className="text-[10px] font-mono font-bold text-gray-600 dark:text-slate-400">
                    {Math.round(printSettings.density * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.3"
                  max="1.0"
                  step="0.05"
                  value={printSettings.density}
                  onChange={(e) => onUpdateSettings({ ...printSettings, density: parseFloat(e.target.value) || 1 })}
                  className="w-full accent-blue-600"
                />
                <p className="text-[9px] text-gray-400 mt-1 italic">Slide left to simulate low-heat fading or exhausted batteries.</p>
              </div>

              {/* Colors */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="text-[10px] text-gray-500 font-semibold block mb-1">Paper Material Color</label>
                  <div className="flex gap-1">
                    <input
                      type="color"
                      value={printSettings.paperColor}
                      onChange={(e) => onUpdateSettings({ ...printSettings, paperColor: e.target.value })}
                      className="w-8 h-8 rounded border overflow-hidden cursor-pointer p-0 shrink-0"
                    />
                    <select
                      value={printSettings.paperColor}
                      onChange={(e) => onUpdateSettings({ ...printSettings, paperColor: e.target.value })}
                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded text-xs px-1"
                    >
                      <option value="#ffffff">Pure White</option>
                      <option value="#faf6eb">Vintage Off-White</option>
                      <option value="#fdf2f8">Pink Thermal</option>
                      <option value="#f0f9ff">Sky Blue</option>
                      <option value="#f0fdf4">Green Spool</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 font-semibold block mb-1">Ink Color</label>
                  <div className="flex gap-1">
                    <input
                      type="color"
                      value={printSettings.inkColor}
                      onChange={(e) => onUpdateSettings({ ...printSettings, inkColor: e.target.value })}
                      className="w-8 h-8 rounded border overflow-hidden cursor-pointer p-0 shrink-0"
                    />
                    <select
                      value={printSettings.inkColor}
                      onChange={(e) => onUpdateSettings({ ...printSettings, inkColor: e.target.value })}
                      className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded text-xs px-1"
                    >
                      <option value="#000000">Coal Black</option>
                      <option value="#1e293b">Slate Grey</option>
                      <option value="#1e3a8a">Indigo Blue</option>
                      <option value="#7c2d12">Red-Brown Hot</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Torn effect */}
              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="showTearEdge"
                  checked={printSettings.showTearEdge}
                  onChange={(e) => onUpdateSettings({ ...printSettings, showTearEdge: e.target.checked })}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <label htmlFor="showTearEdge" className="text-xs font-semibold text-gray-700 dark:text-slate-300 cursor-pointer">
                  Simulate Torn Paper Spool Edge (Realistic Cuts)
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
