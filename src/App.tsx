/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import {
  Printer,
  FileCode,
  Download,
  Copy,
  Check,
  HelpCircle,
  Code,
  ExternalLink,
  Layers,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { ReceiptDesign, PrintSettings } from './types';
import { TEMPLATES } from './templates';
import { ReceiptEditor } from './components/ReceiptEditor';
import { ReceiptPreview } from './components/ReceiptPreview';
import { PrinterController } from './components/PrinterController';
import { EscPosExporter } from './components/EscPosExporter';
import { AnimatePresence, motion } from 'motion/react';

export default function App() {
  // Initial default design (loaded from the Supermarket Retail template)
  const [currentDesign, setCurrentDesign] = useState<ReceiptDesign>(() => {
    // Load first template (Supermarket Retail)
    const defaultTemplate = TEMPLATES[0];
    return JSON.parse(JSON.stringify(defaultTemplate));
  });

  // Print settings state
  const [printSettings, setPrintSettings] = useState<PrintSettings>({
    printerWidth: '80mm',
    density: 1.0,
    paperColor: '#faf6eb', // Vintage Off-White
    inkColor: '#000000', // Coal Black
    showTearEdge: true,
    fontFamily: 'monospace',
  });

  // ESC/POS export states
  const [exportStats, setExportStats] = useState<{
    rawBytes: Uint8Array;
    hexString: string;
    annotatedText: string;
    summary: string;
  } | null>(null);

  // Copy success feedback state
  const [copiedHex, setCopiedHex] = useState(false);

  // Simple custom Toast Notification system
  const [toast, setToast] = useState<{
    id: string;
    title: string;
    message: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);

  const showNotification = (title: string, message: string, type: 'success' | 'info' | 'error') => {
    const id = Math.random().toString();
    setToast({ id, title, message, type });
  };

  // Toast Auto-Dismiss
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Recalculate ESC/POS commands whenever the design changes
  useEffect(() => {
    try {
      const exporter = new EscPosExporter();
      const stats = exporter.exportDesign(currentDesign);
      setExportStats(stats);
    } catch (err: any) {
      console.error('Error generating ESC/POS:', err);
    }
  }, [currentDesign]);

  const handleDownloadBinFile = () => {
    if (!exportStats) return;
    const blob = new Blob([exportStats.rawBytes], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt_spool_${currentDesign.id || 'design'}.bin`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification('Compiled Binary Downloaded', 'The raw ESC/POS .bin command sequence is ready for flashing.', 'success');
  };

  const handleCopyHex = () => {
    if (!exportStats) return;
    navigator.clipboard.writeText(exportStats.hexString);
    setCopiedHex(true);
    setTimeout(() => setCopiedHex(false), 2000);
    showNotification('Hex Copied', 'ESC/POS hex instructions copied to your clipboard.', 'success');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col selection:bg-blue-600 selection:text-white antialiased">
      {/* Dynamic Toast Alerts */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-xl p-4 shadow-2xl border flex items-start gap-3 backdrop-blur-md ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-emerald-100'
                : toast.type === 'error'
                ? 'bg-rose-50 border-rose-300 text-rose-800 shadow-rose-100'
                : 'bg-blue-50 border-blue-300 text-blue-800 shadow-blue-105'
            }`}
          >
            <div className="flex-1">
              <h4 className="font-sans font-bold text-sm leading-none">{toast.title}</h4>
              <p className="text-[11px] opacity-80 mt-1">{toast.message}</p>
            </div>
            <button onClick={() => setToast(null)} className="text-xs hover:opacity-100 opacity-60 font-semibold cursor-pointer select-none">
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main App Bar Header */}
      <header className="bg-white border-b border-slate-300 shrink-0 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3 text-center sm:text-left">
            <div className="bg-blue-600 text-white p-2.5 rounded-lg shadow-md shadow-blue-200 shrink-0">
              <Printer className="w-5.5 h-5.5 text-white" />
            </div>
            <div>
              <h1 className="font-sans font-bold text-slate-900 text-base md:text-lg tracking-tight flex items-center justify-center sm:justify-start gap-1.5">
                ThermalPress v2.0
                <span className="text-[9px] bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">PRO</span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">Interactive vector spool designer with custom 1D/2D barcodes & WebUSB capabilities</p>
            </div>
          </div>

          {/* Connected Peripheral Info Badge */}
          <div className="flex items-center space-x-3 shrink-0">
            <div className="flex items-center bg-green-50 text-green-700 px-3 py-1.5 rounded-full border border-green-200 text-xs font-medium shadow-xs">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
              Printer Engine: Online
            </div>
            <div className="h-6 w-px bg-slate-300"></div>
            <a
              href="https://ai.studio/build"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 hover:text-slate-800 border border-slate-300 transition-colors shadow-sm cursor-pointer"
            >
              Google AI Studio Build
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </header>

      {/* Main content grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        {/* LEFT COLUMN: Receipt designer tree controls (7 cols on lg) */}
        <section className="lg:col-span-7 flex flex-col min-h-0 h-full">
          <ReceiptEditor
            currentDesign={currentDesign}
            onUpdateDesign={setCurrentDesign}
            printSettings={printSettings}
            onUpdateSettings={setPrintSettings}
            onShowNotification={showNotification}
          />
        </section>

        {/* RIGHT COLUMN: Realistic visual preview paper (5 cols on lg) */}
        <section className="lg:col-span-5 flex flex-col justify-start items-center min-h-0 h-full">
          <div className="w-full bg-white border border-slate-300 rounded-2xl p-6 shadow-md flex flex-col items-center justify-center relative overflow-hidden min-h-[480px]">
            {/* Visual backdrop patterns */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-3xl z-0"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl z-0"></div>

            <div className="relative z-10 w-full flex flex-col items-center">
              <ReceiptPreview
                design={currentDesign}
                settings={printSettings}
                onShowNotification={showNotification}
              />
            </div>
          </div>
        </section>
      </main>

      {/* Lower full-width hardware terminal dashboard & byte hex inspector */}
      <section className="max-w-7xl w-full mx-auto px-4 md:px-6 pb-12 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Printer Controller Device Links (7 cols) */}
          <div className="lg:col-span-7">
            <PrinterController
              currentDesign={currentDesign}
              onShowNotification={showNotification}
            />
          </div>

          {/* ESC/POS Byte Inspector (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl overflow-hidden shadow-md flex flex-col">
            <div className="bg-slate-50 border-b border-slate-300 p-4 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <FileCode className="text-blue-600 w-5 h-5 shrink-0" />
                <div>
                  <h3 className="font-sans font-semibold text-slate-950 text-sm tracking-tight leading-none">ESC/POS Byte Inspector</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Compiled printer hex sequences</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleCopyHex}
                  disabled={!exportStats}
                  className="p-1.5 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded transition-colors cursor-pointer"
                  title="Copy Hex String"
                  id="copy-hex-btn"
                >
                  {copiedHex ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={handleDownloadBinFile}
                  disabled={!exportStats}
                  className="p-1.5 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded transition-colors cursor-pointer"
                  title="Download Raw .bin Payload"
                  id="download-bin-btn"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Hex Display Area */}
            <div className="flex-1 bg-black p-4 font-mono text-[10px] leading-relaxed text-yellow-400 h-56 overflow-y-auto select-all scrollbar-thin">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-widest flex items-center gap-1">
                  <Code className="w-3 h-3" /> Hex dump
                </span>
                {exportStats && (
                  <span className="text-[10px] text-slate-400 font-semibold">
                    {exportStats.rawBytes.length} Bytes compiled
                  </span>
                )}
              </div>

              {exportStats ? (
                <div className="whitespace-pre-wrap select-text selection:bg-yellow-500/20 break-all leading-normal text-[11px]">
                  {exportStats.hexString}
                </div>
              ) : (
                <div className="text-slate-500 italic flex items-center justify-center h-full">
                  Waiting for layout elements...
                </div>
              )}
            </div>

            {/* Instruction breakdown box */}
            <div className="bg-slate-50 p-3 border-t border-slate-300 text-[11px] text-slate-600">
              <span className="font-semibold text-slate-800">Detailed instruction timeline:</span>
              <div className="mt-1 bg-white p-2 rounded border border-slate-200 max-h-[140px] overflow-y-auto font-mono text-[10px] text-slate-700 leading-normal scrollbar-thin">
                {exportStats ? (
                  <pre className="whitespace-pre-wrap select-text">{exportStats.annotatedText}</pre>
                ) : (
                  <span className="italic text-slate-400">Waiting for compiler...</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer Info bar */}
      <footer className="bg-slate-900 border-t border-slate-300 py-6 text-center text-xs text-slate-400 shrink-0">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="flex items-center gap-1 justify-center md:justify-start">
            <Printer className="w-3.5 h-3.5 text-blue-500" />
            <span>ThermalPress v2.0 • Designed for USB Class-7 & Bluetooth POS peripherals.</span>
          </p>
          <div className="flex items-center space-x-4">
            <span className="text-[11px] font-mono font-medium text-slate-300">Local Time: 2026-07-08</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
