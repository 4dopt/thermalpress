/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from 'react';
import { ReceiptDesign, PrintSettings, ReceiptElement } from '../types';
import { BarcodeGenerator, QRCodeGenerator } from './BarcodeGenerator';
import { Download, FileText, Image as ImageIcon, Sparkles } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface ReceiptPreviewProps {
  design: ReceiptDesign;
  settings: PrintSettings;
  onShowNotification: (title: string, message: string, type: 'success' | 'info' | 'error') => void;
}

export const ReceiptPreview: React.FC<ReceiptPreviewProps> = ({
  design,
  settings,
  onShowNotification,
}) => {
  const paperRef = useRef<HTMLDivElement>(null);

  // Set width dynamically
  const is80mm = design.width === '80mm';
  const paperWidthClass = is80mm ? 'w-[380px]' : 'w-[280px]';

  // Format font styles based on settings
  const getFontFamilyClass = () => {
    switch (settings.fontFamily) {
      case 'monospace':
        return 'font-mono';
      case 'courier':
        return 'font-serif tracking-normal';
      case 'sans-serif':
      default:
        return 'font-sans';
    }
  };

  const getLineSpacingClass = () => {
    switch (design.lineSpacing) {
      case 'tight':
        return 'leading-[1.1] space-y-0.5';
      case 'relaxed':
        return 'leading-[1.6] space-y-2';
      case 'normal':
      default:
        return 'leading-[1.3] space-y-1.5';
    }
  };

  const getFontSizeClass = () => {
    switch (design.fontSize) {
      case 'small':
        return 'text-[11px]';
      case 'large':
        return 'text-[14px]';
      case 'medium':
      default:
        return 'text-[12px]';
    }
  };

  // 1-Bit Dither Filter Styling for Logos
  const logoStyle = (dither: boolean): React.CSSProperties => {
    if (!dither) return {};
    return {
      imageRendering: 'pixelated',
      filter: 'contrast(1000%) grayscale(100%)',
    };
  };

  const handleExportPNG = async () => {
    if (!paperRef.current) return;
    onShowNotification('Generating Image', 'Rasterizing design to standard high-resolution PNG...', 'info');

    try {
      const canvas = await html2canvas(paperRef.current, {
        backgroundColor: settings.paperColor,
        scale: 2, // 2x scale for print-ready clarity
        useCORS: true,
      });

      const image = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = image;
      link.download = `receipt_${design.id || 'design'}.png`;
      link.click();
      onShowNotification('Export Successful', 'PNG file downloaded to your system!', 'success');
    } catch (err: any) {
      console.error(err);
      onShowNotification('Export Failed', `Error: ${err.message}`, 'error');
    }
  };

  const handleExportPDF = async () => {
    if (!paperRef.current) return;
    onShowNotification('Generating PDF', 'Compiling vector layouts to standard thermal PDF roll...', 'info');

    try {
      const canvas = await html2canvas(paperRef.current, {
        backgroundColor: settings.paperColor,
        scale: 2,
        useCORS: true,
      });

      const imgData = canvas.toDataURL('image/png');
      
      // Calculate dimensions in mm for receipt aspect ratio
      const pdfWidthMm = is80mm ? 80 : 58;
      const aspect = canvas.height / canvas.width;
      const pdfHeightMm = pdfWidthMm * aspect;

      // Create a single-page custom-size PDF
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pdfWidthMm, pdfHeightMm],
      });

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidthMm, pdfHeightMm);
      pdf.save(`receipt_${design.id || 'design'}.pdf`);
      onShowNotification('Export Successful', 'Thermal PDF layout file downloaded!', 'success');
    } catch (err: any) {
      console.error(err);
      onShowNotification('Export Failed', `Error: ${err.message}`, 'error');
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Export Toolbar */}
      <div className="flex items-center justify-between w-full mb-4 bg-gray-50 dark:bg-slate-900 border border-gray-250/50 dark:border-slate-800 p-2.5 rounded-xl">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-blue-500" />
          <span className="text-xs font-semibold text-gray-700 dark:text-slate-300">Layout Preview ({design.width})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleExportPNG}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-xs font-medium text-gray-700 dark:text-slate-200 border border-gray-200 dark:border-slate-700 transition-all cursor-pointer shadow-sm hover:scale-[1.02]"
            id="export-png-btn"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Save PNG
          </button>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all cursor-pointer shadow-sm hover:scale-[1.02]"
            id="export-pdf-btn"
          >
            <FileText className="w-3.5 h-3.5" />
            Save PDF (Print Roll)
          </button>
        </div>
      </div>

      {/* Realistic 3D Spooled Thermal Receipt roll Container */}
      <div className="relative group transition-transform duration-300 select-none max-w-full">
        {/* Paper top roller effect */}
        {settings.showTearEdge && (
          <div className="absolute top-[-8px] left-1/2 transform -translate-x-1/2 w-[98%] h-4 bg-gradient-to-b from-gray-300 to-transparent opacity-60 rounded-t-full blur-[2px] z-0"></div>
        )}

        {/* Paper Body */}
        <div
          ref={paperRef}
          id="spooled-paper-receipt"
          className={`relative ${paperWidthClass} min-h-[300px] shadow-2xl p-6 transition-all duration-300`}
          style={{
            backgroundColor: settings.paperColor,
            color: settings.inkColor,
            opacity: settings.density, // simulate ink density/fading
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), inset 0 2px 4px rgba(255,255,255,0.8)',
          }}
        >
          {/* Paper Content Wrapper */}
          <div className={`${getFontFamilyClass()} ${getFontSizeClass()} ${getLineSpacingClass()} transition-all`}>
            {design.elements.map((element: ReceiptElement) => {
              if (!element.visible) return null;

              switch (element.type) {
                case 'logo': {
                  const alignClass =
                    element.align === 'left'
                      ? 'justify-start'
                      : element.align === 'right'
                      ? 'justify-end'
                      : 'justify-center';
                  return (
                    <div key={element.id} className={`flex w-full ${alignClass} py-2 mb-1`} data-element-id={element.id}>
                      <img
                        src={element.src}
                        alt="Logo"
                        referrerPolicy="no-referrer"
                        className="max-h-24 object-contain transition-all"
                        style={{
                          width: `${element.width}%`,
                          ...logoStyle(element.dither),
                        }}
                      />
                    </div>
                  );
                }

                case 'header': {
                  const alignClass =
                    element.align === 'left'
                      ? 'text-left'
                      : element.align === 'right'
                      ? 'text-right'
                      : 'text-center';
                  const titleSizeClass =
                    element.size === 'xlarge'
                      ? 'text-lg font-bold tracking-tight'
                      : element.size === 'large'
                      ? 'text-md font-bold'
                      : element.size === 'medium'
                      ? 'text-sm font-semibold'
                      : 'text-xs font-semibold';
                  return (
                    <div key={element.id} className={`${alignClass} py-1`} data-element-id={element.id}>
                      <h1 className={`${titleSizeClass} uppercase leading-tight ${element.bold ? 'font-black' : 'font-semibold'}`}>
                        {element.title}
                      </h1>
                      {element.subtitle && (
                        <p className="text-[11px] opacity-80 mt-0.5 leading-tight">{element.subtitle}</p>
                      )}
                    </div>
                  );
                }

                case 'text': {
                  const alignClass =
                    element.align === 'left'
                      ? 'text-left'
                      : element.align === 'right'
                      ? 'text-right'
                      : 'text-center';
                  const textStyle =
                    element.size === 'large'
                      ? 'text-sm'
                      : element.size === 'medium'
                      ? 'text-xs'
                      : 'text-[11px]';
                  return (
                    <div
                      key={element.id}
                      className={`${alignClass} ${textStyle} ${element.bold ? 'font-bold' : 'font-normal'} py-0.5 ${
                        element.wrap ? 'whitespace-pre-wrap' : 'truncate'
                      }`}
                      data-element-id={element.id}
                    >
                      {element.text}
                    </div>
                  );
                }

                case 'spacer':
                  return (
                    <div
                      key={element.id}
                      style={{ height: `${element.height}px` }}
                      className="w-full"
                      data-element-id={element.id}
                    />
                  );

                case 'divider': {
                  let borderStyle = 'border-dashed';
                  if (element.style === 'solid') borderStyle = 'border-solid';
                  if (element.style === 'dotted') borderStyle = 'border-dotted';
                  if (element.style === 'double') borderStyle = 'border-double border-b-2';
                  return (
                    <div
                      key={element.id}
                      className={`w-full border-t ${borderStyle} my-2 opacity-70`}
                      style={{ borderColor: settings.inkColor }}
                      data-element-id={element.id}
                    />
                  );
                }

                case 'items':
                  return (
                    <div key={element.id} className="w-full py-1 text-[11px] md:text-xs" data-element-id={element.id}>
                      {element.showHeaders && (
                        <div className="flex justify-between font-bold border-b pb-1 mb-1" style={{ borderColor: settings.inkColor }}>
                          <span className="flex-1 text-left">Item</span>
                          <span className="w-16 text-center">Qty</span>
                          <span className="w-20 text-right">Total</span>
                        </div>
                      )}
                      <div className="space-y-1">
                        {element.items.map((item) => (
                          <div key={item.id} className="flex justify-between items-start leading-tight">
                            <div className="flex-1 text-left mr-2">
                              <span className="font-medium block">{item.name}</span>
                              <span className="text-[10px] opacity-75">
                                {item.qty} x ${item.price.toFixed(2)}
                              </span>
                            </div>
                            <span className="w-16 text-center text-[10px] opacity-75 self-center">{item.qty}</span>
                            <span className="w-20 text-right font-medium self-center">
                              ${(item.total ?? item.qty * item.price).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );

                case 'totals': {
                  const taxVal = element.subtotal * (element.taxRate / 100);
                  return (
                    <div key={element.id} className="w-full py-1 ml-auto max-w-[240px] text-[11px] md:text-xs text-right space-y-1" data-element-id={element.id}>
                      <div className="flex justify-between">
                        <span className="opacity-85">Subtotal</span>
                        <span>${element.subtotal.toFixed(2)}</span>
                      </div>
                      {element.discount > 0 && (
                        <div className="flex justify-between text-blue-600 dark:text-blue-400">
                          <span className="opacity-85">{element.discountLabel}</span>
                          <span>-${element.discount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="opacity-85">{element.taxLabel}</span>
                        <span>${taxVal.toFixed(2)}</span>
                      </div>
                      <div className="border-t border-dotted my-1" style={{ borderColor: settings.inkColor }}></div>
                      <div className="flex justify-between font-bold text-sm">
                        <span>TOTAL</span>
                        <span>${element.total.toFixed(2)}</span>
                      </div>
                      <div className="border-t border-double border-b-2 my-1 py-0.5" style={{ borderColor: settings.inkColor }}></div>
                      <div className="flex justify-between text-[10px] opacity-80">
                        <span>Paid via {element.paymentMethod}</span>
                        <span>${element.amountPaid.toFixed(2)}</span>
                      </div>
                      {element.change > 0 && (
                        <div className="flex justify-between text-[10px] opacity-80">
                          <span>Change</span>
                          <span>${element.change.toFixed(2)}</span>
                        </div>
                      )}
                    </div>
                  );
                }

                case 'barcode':
                  return (
                    <div key={element.id} className="w-full py-2 flex justify-center" data-element-id={element.id}>
                      <BarcodeGenerator
                        value={element.value}
                        format={element.format}
                        height={element.height}
                        showText={element.showText}
                        widthMultiplier={element.widthMultiplier}
                      />
                    </div>
                  );

                case 'qrcode':
                  return (
                    <div key={element.id} className="w-full py-1 flex justify-center" data-element-id={element.id}>
                      <QRCodeGenerator
                        value={element.value}
                        size={element.size}
                        align={element.align}
                      />
                    </div>
                  );

                case 'footer': {
                  const alignClass =
                    element.align === 'left'
                      ? 'text-left'
                      : element.align === 'right'
                      ? 'text-right'
                      : 'text-center';
                  const footerSizeClass = element.size === 'small' ? 'text-[10px] opacity-75' : 'text-[11px] opacity-85';
                  return (
                    <div
                      key={element.id}
                      className={`w-full py-1 whitespace-pre-wrap leading-tight mt-1 border-t border-dotted pt-2 ${alignClass} ${footerSizeClass}`}
                      style={{ borderColor: settings.inkColor }}
                      data-element-id={element.id}
                    >
                      {element.text}
                    </div>
                  );
                }

                default:
                  return null;
              }
            })}
          </div>

          {/* Side paper cut guide guides */}
          <div className="absolute left-[-4px] top-0 bottom-0 w-1 bg-gradient-to-r from-transparent to-gray-200/20"></div>
          <div className="absolute right-[-4px] top-0 bottom-0 w-1 bg-gradient-to-l from-transparent to-gray-200/20"></div>
        </div>

        {/* Paper bottom torn edge simulation */}
        {settings.showTearEdge && (
          <div
            className={`absolute bottom-[-10px] left-0 right-0 h-3 z-10`}
            style={{
              backgroundImage: `repeating-linear-gradient(135deg, ${settings.paperColor} 0px, ${settings.paperColor} 4px, transparent 4px, transparent 8px), repeating-linear-gradient(-135deg, ${settings.paperColor} 0px, ${settings.paperColor} 4px, transparent 4px, transparent 8px)`,
              backgroundSize: '8px 8px',
              filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.1))',
            }}
          ></div>
        )}
      </div>
    </div>
  );
};
