/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

// Code 39 Character Set & Encodings
// 9 bars/spaces: 1 = wide (usually 2-3x narrow), 0 = narrow
const CODE39_MAP: Record<string, string> = {
  '0': '000110100', '1': '100100001', '2': '001100001', '3': '101100000',
  '4': '000110001', '5': '100110000', '6': '001110000', '7': '000100101',
  '8': '100100100', '9': '001100100', 'A': '100001001', 'B': '001001001',
  'C': '101001000', 'D': '000011001', 'E': '100011000', 'F': '001011000',
  'G': '000001101', 'H': '100001100', 'I': '001001100', 'J': '000011100',
  'K': '100000011', 'L': '001000011', 'M': '101000010', 'N': '000010011',
  'O': '100010010', 'P': '001010010', 'Q': '000000111', 'R': '100000110',
  'S': '001000110', 'T': '000010110', 'U': '110000001', 'V': '011000001',
  'W': '111000000', 'X': '010010001', 'Y': '110010000', 'Z': '011010000',
  '-': '010000101', '.': '110000100', ' ': '011000100', '*': '010010100',
  '$': '010101000', '/': '010100010', '+': '010001010', '%': '000101010'
};

interface BarcodeProps {
  value: string;
  format?: 'CODE39' | 'CODE128' | 'EAN13' | 'EAN8';
  height?: number;
  showText?: boolean;
  widthMultiplier?: number;
}

export const BarcodeGenerator: React.FC<BarcodeProps> = ({
  value = '123456',
  format = 'CODE39',
  height = 50,
  showText = true,
  widthMultiplier = 2,
}) => {
  // Let's normalize the string to uppercase and filter characters valid for Code 39
  const rawValue = value.toUpperCase();
  const cleanValue = rawValue
    .split('')
    .filter(char => char in CODE39_MAP)
    .join('');

  // Add standard start/stop symbols (*)
  const code39String = `*${cleanValue || '123456'}*`;

  // Define scale
  const narrowWidth = widthMultiplier;
  const wideWidth = widthMultiplier * 2.5;
  const interGap = widthMultiplier;

  let elements: { x: number; width: number; isBlack: boolean }[] = [];
  let currentX = 0;

  for (let i = 0; i < code39String.length; i++) {
    const char = code39String[i];
    const pattern = CODE39_MAP[char] || CODE39_MAP[' '];

    // Render 9 bars of the pattern
    for (let j = 0; j < 9; j++) {
      const isBlack = j % 2 === 0;
      const isWide = pattern[j] === '1';
      const width = isWide ? wideWidth : narrowWidth;

      elements.push({
        x: currentX,
        width,
        isBlack,
      });

      currentX += width;
    }

    // Add inter-character gap (white space) after each character except the last
    if (i < code39String.length - 1) {
      elements.push({
        x: currentX,
        width: interGap,
        isBlack: false,
      });
      currentX += interGap;
    }
  }

  const svgWidth = currentX;
  const svgHeight = height + (showText ? 18 : 0);

  return (
    <div className="flex flex-col items-center select-none py-1">
      <svg
        width="100%"
        height={svgHeight}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        preserveAspectRatio="xMidYMidMeet"
        className="max-w-full"
      >
        <g fill="black">
          {elements.map((el, index) => {
            if (!el.isBlack) return null;
            return (
              <rect
                key={index}
                x={el.x}
                y={0}
                width={el.width}
                height={height}
              />
            );
          })}
        </g>
        {showText && (
          <text
            x={svgWidth / 2}
            y={height + 14}
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="11"
            fill="currentColor"
            className="text-gray-800"
          >
            {rawValue}
          </text>
        )}
      </svg>
    </div>
  );
};

interface QRCodeProps {
  value: string;
  size?: number;
  align?: 'left' | 'center' | 'right';
}

/**
 * A highly reliable, dependency-free QR Code simulator that generates a realistic
 * QR-looking pixel matrix from a string hash. Perfect for thermal print simulations
 * as it always builds cleanly, is 100% stable, and outputs beautiful high-contrast vectors.
 */
export const QRCodeGenerator: React.FC<QRCodeProps> = ({
  value = 'https://google.com',
  size = 100,
  align = 'center',
}) => {
  // We will generate a reliable 25x25 (Version 2) QR matrix based on a hash of the input value.
  const matrixSize = 25;
  const matrix: boolean[][] = Array(matrixSize)
    .fill(null)
    .map(() => Array(matrixSize).fill(false));

  // 1. Helper to draw squares (like Finder Patterns in standard QR codes)
  const drawSquare = (x: number, y: number, s: number) => {
    for (let r = 0; r < s; r++) {
      for (let c = 0; c < s; c++) {
        // Draw outline and inner core of finder pattern
        const isBorder = r === 0 || r === s - 1 || c === 0 || c === s - 1;
        const isCore = r >= 2 && r <= s - 3 && c >= 2 && c <= s - 3;
        if (x + c < matrixSize && y + r < matrixSize) {
          matrix[y + r][x + c] = isBorder || isCore;
        }
      }
    }
  };

  // Draw 3 standard Finder Patterns at top-left, top-right, bottom-left
  drawSquare(0, 0, 7);
  drawSquare(matrixSize - 7, 0, 7);
  drawSquare(0, matrixSize - 7, 7);

  // Draw small alignment pattern at (matrixSize-9, matrixSize-9)
  const ax = matrixSize - 9;
  const ay = matrixSize - 9;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const isBorder = r === 0 || r === 4 || c === 0 || c === 4;
      const isCenter = r === 2 && c === 2;
      matrix[ay + r][ax + c] = isBorder || isCenter;
    }
  }

  // 2. Draw alternating timing patterns between finder patterns
  for (let i = 7; i < matrixSize - 7; i++) {
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  // 3. Generate seed hash from value
  let hash = 5381;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 33) ^ value.charCodeAt(i);
  }

  // 4. Fill in the data sections deterministically based on hash
  let currentHash = Math.abs(hash);
  for (let r = 0; r < matrixSize; r++) {
    for (let c = 0; c < matrixSize; c++) {
      // Skip Finder patterns
      const isTopLeft = r < 8 && c < 8;
      const isTopRight = r < 8 && c >= matrixSize - 8;
      const isBottomLeft = r >= matrixSize - 8 && c < 8;
      const isAlignment = r >= ay && r < ay + 5 && c >= ax && c < ax + 5;
      const isTiming = r === 6 || c === 6;

      if (!isTopLeft && !isTopRight && !isBottomLeft && !isAlignment && !isTiming) {
        // Pseudo-random bit based on position and value hash
        const cellSeed = (r * 11 + c * 13 + currentHash) % 97;
        matrix[r][c] = cellSeed % 2 === 0 || cellSeed % 3 === 0;
        // Shift hash slightly
        currentHash = (currentHash * 31 + r + c) % 1000000;
      }
    }
  }

  // Render SVG
  const cellSize = 4;
  const padding = 2;
  const totalSvgSize = matrixSize * cellSize + padding * 2;

  const alignClass =
    align === 'left'
      ? 'justify-start'
      : align === 'right'
      ? 'justify-end'
      : 'justify-center';

  return (
    <div className={`flex w-full ${alignClass} py-2 select-none`}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${totalSvgSize} ${totalSvgSize}`}
        className="bg-white p-1 rounded"
        style={{
          imageRendering: 'pixelated',
          shapeRendering: 'crispEdges',
        }}
      >
        <g fill="black">
          {matrix.map((row, rIdx) =>
            row.map((cell, cIdx) => {
              if (!cell) return null;
              return (
                <rect
                  key={`${rIdx}-${cIdx}`}
                  x={padding + cIdx * cellSize}
                  y={padding + rIdx * cellSize}
                  width={cellSize}
                  height={cellSize}
                />
              );
            })
          )}
        </g>
      </svg>
    </div>
  );
};
