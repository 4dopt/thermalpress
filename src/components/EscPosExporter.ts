/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ReceiptDesign, ReceiptElement, ReceiptItem } from '../types';

interface EscPosCommand {
  mnemonic: string;
  bytes: number[];
  description: string;
}

/**
 * Generates an annotated, readable instruction list and raw bytes for ESC/POS thermal printers.
 */
export class EscPosExporter {
  private bytes: number[] = [];
  private annotations: { text: string; bytesStr: string; explanation: string }[] = [];

  constructor() {}

  // Reset state
  private clear() {
    this.bytes = [];
    this.annotations = [];
  }

  // Add standard command
  private addCmd(mnemonic: string, bytes: number[], description: string) {
    this.bytes.push(...bytes);
    const bytesStr = bytes.map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
    this.annotations.push({
      text: mnemonic,
      bytesStr,
      explanation: description
    });
  }

  // Add raw text
  private addText(text: string) {
    const encoder = new TextEncoder();
    const encoded = Array.from(encoder.encode(text));
    this.bytes.push(...encoded);

    // Group into logical pieces for visual logging
    const bytesStr = encoded.map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
    this.annotations.push({
      text: text.replace(/\n/g, '\\n'),
      bytesStr,
      explanation: `Raw characters: "${text.trim()}"`
    });
  }

  // Helper to format item column widths (for 58mm = 32 chars or 80mm = 42/48 chars)
  private formatRow(left: string, right: string, width: number): string {
    const spaceCount = width - left.length - right.length;
    if (spaceCount <= 0) {
      return left.substring(0, width - right.length - 1) + ' ' + right;
    }
    return left + ' '.repeat(spaceCount) + right;
  }

  /**
   * Translates design into raw ESC/POS payload
   */
  public exportDesign(design: ReceiptDesign): {
    rawBytes: Uint8Array;
    hexString: string;
    annotatedText: string;
    summary: string;
  } {
    this.clear();

    const charWidth = design.width === '58mm' ? 32 : 42;

    // 1. Initialize printer
    this.addCmd('ESC @', [0x1B, 0x40], 'Initialize printer state');

    // Default line spacing (approx 30 dots, standard)
    this.addCmd('ESC 2', [0x1B, 0x32], 'Set default 1/6-inch line spacing');

    design.elements.forEach((element: ReceiptElement) => {
      if (!element.visible) return;

      switch (element.type) {
        case 'logo': {
          // ESC/POS doesn't have an instant URL logo downloader, so we output standard placeholder raster instructions
          // GS v 0 0 (print raster image)
          this.addCmd('ESC a 1', [0x1B, 0x61, 0x01], 'Align Center (for logo)');
          // A simulated 64x64 printer logo payload
          const mockLogoHeader = [0x1D, 0x76, 0x30, 0x00, 0x08, 0x00, 0x10, 0x00]; // GS v 0 m xL xH yL yH
          const mockLogoData = Array(128).fill(0xAA); // Checkerboard pattern (10101010)
          this.addCmd('GS v 0', [...mockLogoHeader, ...mockLogoData], `Draw 64x16 1-bit raster bit image (Mock Logo: ${element.width}% size)`);
          this.addCmd('LF', [0x0A], 'Line Feed');
          break;
        }

        case 'header': {
          const alignByte = element.align === 'left' ? 0x00 : element.align === 'right' ? 0x02 : 0x01;
          this.addCmd(`ESC a ${alignByte}`, [0x1B, 0x61, alignByte], `Align ${element.align.toUpperCase()}`);

          // Size formatting
          let sizeByte = 0x00; // Normal
          let sizeLabel = 'Normal Size';
          if (element.size === 'medium') {
            sizeByte = 0x01; // Double height
            sizeLabel = 'Double Height';
          } else if (element.size === 'large') {
            sizeByte = 0x10; // Double width
            sizeLabel = 'Double Width';
          } else if (element.size === 'xlarge') {
            sizeByte = 0x11; // Double height + Double width
            sizeLabel = 'Double Height & Width';
          }

          this.addCmd(`GS ! 0x${sizeByte.toString(16)}`, [0x1D, 0x21, sizeByte], `Set text size: ${sizeLabel}`);

          if (element.bold) {
            this.addCmd('ESC E 1', [0x1B, 0x45, 0x01], 'Bold ON');
          } else {
            this.addCmd('ESC E 0', [0x1B, 0x45, 0x00], 'Bold OFF');
          }

          this.addText(element.title + '\n');

          // Subtitle (printed smaller/regular)
          if (element.subtitle) {
            this.addCmd('GS ! 0x00', [0x1D, 0x21, 0x00], 'Set normal text size for subtitle');
            this.addCmd('ESC E 0', [0x1B, 0x45, 0x00], 'Bold OFF');
            this.addText(element.subtitle + '\n');
          }

          // Reset styles
          this.addCmd('GS ! 0x00', [0x1D, 0x21, 0x00], 'Reset text size');
          this.addCmd('ESC E 0', [0x1B, 0x45, 0x00], 'Reset Bold');
          break;
        }

        case 'text': {
          const alignByte = element.align === 'left' ? 0x00 : element.align === 'right' ? 0x02 : 0x01;
          this.addCmd(`ESC a ${alignByte}`, [0x1B, 0x61, alignByte], `Align ${element.align.toUpperCase()}`);

          let sizeByte = 0x00;
          if (element.size === 'medium') sizeByte = 0x01; // Double height
          if (element.size === 'large') sizeByte = 0x11; // Double size

          this.addCmd(`GS ! 0x${sizeByte.toString(16)}`, [0x1D, 0x21, sizeByte], `Set font size: ${element.size}`);

          if (element.bold) {
            this.addCmd('ESC E 1', [0x1B, 0x45, 0x01], 'Bold ON');
          } else {
            this.addCmd('ESC E 0', [0x1B, 0x45, 0x00], 'Bold OFF');
          }

          // Clean up string line breaks and print
          const lines = element.text.split('\n');
          lines.forEach(line => {
            this.addText(line + '\n');
          });

          // Reset
          this.addCmd('GS ! 0x00', [0x1D, 0x21, 0x00], 'Reset text size');
          this.addCmd('ESC E 0', [0x1B, 0x45, 0x00], 'Reset Bold');
          break;
        }

        case 'spacer': {
          // ESC/POS feed lines command: ESC d <n> (feed n lines) or feed paper dots
          const heightInLines = Math.max(1, Math.round(element.height / 12));
          this.addCmd(`ESC d ${heightInLines}`, [0x1B, 0x64, heightInLines], `Feed paper ${heightInLines} lines`);
          break;
        }

        case 'divider': {
          this.addCmd('ESC a 0', [0x1B, 0x61, 0x00], 'Align Left (for divider)');
          this.addCmd('ESC E 0', [0x1B, 0x45, 0x00], 'Bold OFF (for divider)');

          let dividerChar = '-';
          if (element.style === 'dashed') dividerChar = '-';
          else if (element.style === 'solid') dividerChar = '_';
          else if (element.style === 'dotted') dividerChar = '.';
          else if (element.style === 'double') dividerChar = '=';

          const dividerStr = dividerChar.repeat(charWidth) + '\n';
          this.addText(dividerStr);
          break;
        }

        case 'items': {
          this.addCmd('ESC a 0', [0x1B, 0x61, 0x00], 'Align Left');
          this.addCmd('ESC E 0', [0x1B, 0x45, 0x00], 'Bold OFF');

          // Print Table Headers if visible
          if (element.showHeaders) {
            this.addCmd('ESC E 1', [0x1B, 0x45, 0x01], 'Header Bold ON');
            let headerStr = '';
            if (charWidth === 32) {
              // 58mm compact layout
              headerStr = this.formatRow('Item (Qty x Price)', 'Total', 32);
            } else {
              // 80mm layout
              headerStr = this.formatRow('Item Name  (Qty x Price)', 'Amount', 42);
            }
            this.addText(headerStr + '\n');
            this.addCmd('ESC E 0', [0x1B, 0x45, 0x00], 'Header Bold OFF');

            // Draw a subtle dash line beneath header
            this.addText('-'.repeat(charWidth) + '\n');
          }

          element.items.forEach((item: ReceiptItem) => {
            const qtyPriceStr = `${item.qty}x$${item.price.toFixed(2)}`;
            const totalStr = `$${(item.total ?? item.qty * item.price).toFixed(2)}`;

            if (element.compact) {
              // Compacter layout: Name qty x price ..... $total
              const leftStr = `${item.name} (${qtyPriceStr})`;
              const row = this.formatRow(leftStr, totalStr, charWidth);
              this.addText(row + '\n');
            } else {
              // Two-line layout:
              // Line 1: Item Name
              // Line 2:   qty x price .............. $total
              this.addText(item.name + '\n');
              const leftDetail = `  ${qtyPriceStr}`;
              const rowDetail = this.formatRow(leftDetail, totalStr, charWidth);
              this.addText(rowDetail + '\n');
            }
          });
          break;
        }

        case 'totals': {
          this.addCmd('ESC a 2', [0x1B, 0x61, 0x02], 'Align Right (for totals)');
          this.addCmd('ESC E 0', [0x1B, 0x45, 0x00], 'Bold OFF');

          const writeTotalRow = (label: string, val: number, isBold: boolean = false) => {
            const valStr = `$${val.toFixed(2)}`;
            const row = this.formatRow(label, valStr, Math.min(24, charWidth));
            if (isBold) {
              this.addCmd('ESC E 1', [0x1B, 0x45, 0x01], 'Bold ON');
            }
            this.addText(row + '\n');
            if (isBold) {
              this.addCmd('ESC E 0', [0x1B, 0x45, 0x00], 'Bold OFF');
            }
          };

          writeTotalRow('Subtotal', element.subtotal);

          if (element.discount > 0) {
            writeTotalRow(`- ${element.discountLabel}`, element.discount);
          }

          const taxVal = element.subtotal * (element.taxRate / 100);
          writeTotalRow(element.taxLabel, taxVal);

          // Divider before main total
          this.addText('-'.repeat(Math.min(24, charWidth)) + '\n');

          // Grand Total
          writeTotalRow('TOTAL', element.total, true);

          // Divider after grand total
          this.addText('='.repeat(Math.min(24, charWidth)) + '\n');

          // Payment details
          const payLabel = `Paid via ${element.paymentMethod}`;
          const payRow = this.formatRow(payLabel, `$${element.amountPaid.toFixed(2)}`, Math.min(24, charWidth));
          this.addText(payRow + '\n');

          if (element.change > 0) {
            const changeRow = this.formatRow('Change', `$${element.change.toFixed(2)}`, Math.min(24, charWidth));
            this.addText(changeRow + '\n');
          }
          break;
        }

        case 'barcode': {
          this.addCmd('ESC a 1', [0x1B, 0x61, 0x01], 'Align Center (for Barcode)');

          // 1. Set barcode height: GS h <height> (in dots)
          const bHeight = Math.max(20, Math.min(200, element.height));
          this.addCmd(`GS h ${bHeight}`, [0x1D, 0x68, bHeight], `Set barcode height to ${bHeight} dots`);

          // 2. Set barcode width: GS w <width_multiplier> (2 to 6)
          const bWidth = Math.max(2, Math.min(4, element.widthMultiplier));
          this.addCmd(`GS w ${bWidth}`, [0x1D, 0x77, bWidth], `Set barcode width multiplier to ${bWidth}`);

          // 3. Set barcode text position: GS H <pos> (2 = below barcode)
          const textPos = element.showText ? 2 : 0;
          this.addCmd(`GS H ${textPos}`, [0x1D, 0x48, textPos], `Barcode HR text position: ${element.showText ? 'below' : 'none'}`);

          // 4. Print barcode: GS k <type> <data> 0x00
          // For CODE 39, the type is usually 4. Code must be uppercase and have valid characters
          const cleanVal = element.value.toUpperCase().replace(/[^0-9A-Z\-.$/+%* ]/g, '');
          const barcodeData = cleanVal || '123456';
          const encoder = new TextEncoder();
          const encodedVal = Array.from(encoder.encode(barcodeData));

          this.addCmd(`GS k 4 (CODE39) "${barcodeData}"`, [0x1D, 0x6B, 0x04, ...encodedVal, 0x00], `Print CODE39 barcode: "${barcodeData}"`);
          this.addCmd('LF', [0x0A], 'Line Feed');
          break;
        }

        case 'qrcode': {
          this.addCmd('ESC a 1', [0x1B, 0x61, 0x01], 'Align Center (for QR Code)');

          // Epson standard QR Code commands (Model 2)
          // 1. Store the QR Code data in the printer memory buffer (GS ( k <pL> <pH> cn fn m [data])
          const qrData = element.value || 'https://google.com';
          const encoder = new TextEncoder();
          const encodedData = Array.from(encoder.encode(qrData));

          // Length calculation: len = qrData.length + 3
          const totalLen = encodedData.length + 3;
          const pL = totalLen & 0xFF;
          const pH = (totalLen >> 8) & 0xFF;

          // Function 180: Store data in buffer: GS ( k pL pH cn fn m [data]
          // cn = 48 (0x30), fn = 80 (0x50), m = 48 (0x30)
          const storeDataCmd = [0x1D, 0x28, 0x6B, pL, pH, 0x30, 0x50, 0x30, ...encodedData];
          this.addCmd('GS ( k Fn80 StoreData', storeDataCmd, `Buffer QR Code data: "${qrData}"`);

          // 2. Set QR Code size: GS ( k pL pH cn fn n (cn=48, fn=67, n=size_in_dots, e.g. 4 to 12)
          const dotSize = Math.max(3, Math.min(16, Math.round(element.size / 15)));
          const sizeCmd = [0x1D, 0x28, 0x6B, 0x03, 0x00, 0x30, 0x43, dotSize];
          this.addCmd(`GS ( k Fn67 Size ${dotSize}`, sizeCmd, `Set QR module pixel size to ${dotSize} dots`);

          // 3. Set Error Correction Level: GS ( k pL pH cn fn n (cn=48, fn=69, n=48 (L), 49 (M), 50 (Q), 51 (H))
          const errCmd = [0x1D, 0x28, 0x6B, 0x03, 0x00, 0x30, 0x45, 0x31]; // 49 = M
          this.addCmd('GS ( k Fn69 ErrM', errCmd, 'Set QR Error Correction Level to M (15%)');

          // 4. Print QR Code from buffer: GS ( k pL pH cn fn m (cn=48, fn=81, m=48)
          const printCmd = [0x1D, 0x28, 0x6B, 0x03, 0x00, 0x30, 0x51, 0x30];
          this.addCmd('GS ( k Fn81 Print', printCmd, 'Render and print QR Code from buffer');
          this.addCmd('LF', [0x0A], 'Line Feed');
          break;
        }

        case 'footer': {
          const alignByte = element.align === 'left' ? 0x00 : element.align === 'right' ? 0x02 : 0x01;
          this.addCmd(`ESC a ${alignByte}`, [0x1B, 0x61, alignByte], `Align ${element.align.toUpperCase()}`);

          // Size formatting
          const sizeByte = element.size === 'small' ? 0x01 : 0x00; // Small is Font B (0x01) or default Font A (0x00) with small flag
          if (sizeByte === 0x01) {
            this.addCmd('ESC M 1', [0x1B, 0x4D, 0x01], 'Select Font B (Small)');
          } else {
            this.addCmd('ESC M 0', [0x1B, 0x4D, 0x00], 'Select Font A (Normal)');
          }

          const lines = element.text.split('\n');
          lines.forEach(line => {
            this.addText(line + '\n');
          });

          // Reset font choice
          this.addCmd('ESC M 0', [0x1B, 0x4D, 0x00], 'Reset to Font A');
          break;
        }
      }
    });

    // Feed paper and cut
    this.addCmd('Feed Lines', [0x1B, 0x64, 0x05], 'Feed paper 5 lines to clear printhead');
    this.addCmd('GS V 66 0', [0x1D, 0x56, 0x42, 0x00], 'Advance paper and trigger full cutter');

    // Produce output variables
    const rawBytes = new Uint8Array(this.bytes);

    // Format hexadecimal block
    const hexString = this.bytes
      .map(b => b.toString(16).toUpperCase().padStart(2, '0'))
      .join(' ');

    // Annotated layout structure
    let annotatedText = '==================================================\n';
    annotatedText += ` ESC/POS BYTE COMMAND FLOW (${design.width} paper size)\n`;
    annotatedText += '==================================================\n\n';
    this.annotations.forEach((anno, idx) => {
      annotatedText += `[STEP ${String(idx + 1).padStart(3, '0')}]  ${anno.text.padEnd(25)} | Bytes: ${anno.bytesStr.substring(0, 35)}${anno.bytesStr.length > 35 ? '...' : ''}\n`;
      annotatedText += `           ↳ EXPLANATION: ${anno.explanation}\n\n`;
    });

    const summary = `Generated ESC/POS Byte Stream of ${this.bytes.length} bytes containing ${this.annotations.length} sequenced instruction blocks for standard thermal printhead drivers.`;

    return {
      rawBytes,
      hexString,
      annotatedText,
      summary
    };
  }
}
