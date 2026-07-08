/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ReceiptDesign, ReceiptElement } from './types';

// Simple base64 vector logo representation for default logos (a small printer icon and a coffee cup)
export const DEFAULT_PRINTER_LOGO = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>';

export const DEFAULT_COFFEE_LOGO = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/></svg>';

export const DEFAULT_TICKET_LOGO = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 11v2"/><path d="M13 17v2"/></svg>';

export const TEMPLATES: ReceiptDesign[] = [
  {
    id: 'supermarket',
    name: 'Supermarket Retail',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    width: '80mm',
    fontSize: 'medium',
    lineSpacing: 'normal',
    elements: [
      {
        id: 'logo-1',
        type: 'logo',
        visible: true,
        src: DEFAULT_PRINTER_LOGO,
        width: 40,
        align: 'center',
        dither: true
      },
      {
        id: 'header-1',
        type: 'header',
        visible: true,
        title: 'MEGA-MART SUPERMARKET',
        subtitle: 'The Smarter Place to Shop',
        align: 'center',
        bold: true,
        size: 'large'
      },
      {
        id: 'text-1',
        type: 'text',
        visible: true,
        text: 'Store #4920 - Tel: (555) 019-3829\n100 Retail Boulevard, Austin, TX 78701\nVAT No: VAT-894819-A',
        align: 'center',
        bold: false,
        size: 'small',
        wrap: true
      },
      {
        id: 'divider-1',
        type: 'divider',
        visible: true,
        style: 'dashed'
      },
      {
        id: 'text-2',
        type: 'text',
        visible: true,
        text: 'Cashier: Michael S.\nDate: 08/07/2026 11:24 AM\nTxn ID: #983-02947-210',
        align: 'left',
        bold: false,
        size: 'small',
        wrap: true
      },
      {
        id: 'divider-2',
        type: 'divider',
        visible: true,
        style: 'solid'
      },
      {
        id: 'items-1',
        type: 'items',
        visible: true,
        items: [
          { id: 'i1', name: 'Organic Bananas 1.2kg', qty: 1, price: 3.49 },
          { id: 'i2', name: 'Fresh Whole Milk 1gal', qty: 2, price: 4.19 },
          { id: 'i3', name: 'Sourdough Sliced Bread', qty: 1, price: 2.99 },
          { id: 'i4', name: 'Greek Yogurt Honey 32oz', qty: 2, price: 5.50 },
          { id: 'i5', name: 'Kitchen Paper Towels 6pk', qty: 1, price: 8.99 }
        ],
        showHeaders: true,
        qtyAlign: 'left',
        priceAlign: 'right',
        compact: false
      },
      {
        id: 'divider-3',
        type: 'divider',
        visible: true,
        style: 'dashed'
      },
      {
        id: 'totals-1',
        type: 'totals',
        visible: true,
        subtotal: 30.76,
        taxRate: 8.25,
        taxLabel: 'Sales Tax (8.25%)',
        discount: 2.50,
        discountLabel: 'Club Card Discount',
        total: 30.80,
        paymentMethod: 'Cash',
        amountPaid: 40.00,
        change: 9.20
      },
      {
        id: 'divider-4',
        type: 'divider',
        visible: true,
        style: 'double'
      },
      {
        id: 'barcode-1',
        type: 'barcode',
        visible: true,
        value: '98302947210',
        format: 'CODE128',
        height: 50,
        showText: true,
        widthMultiplier: 2
      },
      {
        id: 'footer-1',
        type: 'footer',
        visible: true,
        text: 'Thank you for shopping at Mega-Mart!\nSave your receipts on our MegaApp\nReturn Policy: 30 Days with receipt\n*** CUSTOMER COPY ***',
        align: 'center',
        size: 'small'
      }
    ]
  },
  {
    id: 'cafe',
    name: 'Cozy Cafe & Bakery',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    width: '58mm',
    fontSize: 'small',
    lineSpacing: 'tight',
    elements: [
      {
        id: 'logo-2',
        type: 'logo',
        visible: true,
        src: DEFAULT_COFFEE_LOGO,
        width: 35,
        align: 'center',
        dither: true
      },
      {
        id: 'header-2',
        type: 'header',
        visible: true,
        title: "L'AROMA CAFE",
        subtitle: 'Artisanal Roasters & Kitchen',
        align: 'center',
        bold: true,
        size: 'medium'
      },
      {
        id: 'text-3',
        type: 'text',
        visible: true,
        text: 'Table 14 (Indoor)\nServer: Emma W.\nDate: 08/07/2026 10:45 AM',
        align: 'center',
        bold: false,
        size: 'small',
        wrap: true
      },
      {
        id: 'divider-5',
        type: 'divider',
        visible: true,
        style: 'dotted'
      },
      {
        id: 'items-2',
        type: 'items',
        visible: true,
        items: [
          { id: 'c1', name: 'Double Espresso', qty: 2, price: 3.50 },
          { id: 'c2', name: 'Avocado Toast + Egg', qty: 1, price: 12.00 },
          { id: 'c3', name: 'Butter Croissant', qty: 1, price: 4.25 },
          { id: 'c4', name: 'Matcha Latte Latte', qty: 1, price: 5.25 }
        ],
        showHeaders: false,
        qtyAlign: 'left',
        priceAlign: 'right',
        compact: true
      },
      {
        id: 'divider-6',
        type: 'divider',
        visible: true,
        style: 'dashed'
      },
      {
        id: 'totals-2',
        type: 'totals',
        visible: true,
        subtotal: 28.50,
        taxRate: 7.5,
        taxLabel: 'GST (7.5%)',
        discount: 0.0,
        discountLabel: 'Promo Discount',
        total: 30.64,
        paymentMethod: 'Credit Card',
        amountPaid: 30.64,
        change: 0.0
      },
      {
        id: 'divider-7',
        type: 'divider',
        visible: true,
        style: 'solid'
      },
      {
        id: 'qrcode-1',
        type: 'qrcode',
        visible: true,
        value: 'https://laroma.com/feedback/table14',
        size: 80,
        align: 'center'
      },
      {
        id: 'text-4',
        type: 'text',
        visible: true,
        text: 'Scan for WiFi & Feedback\nWiFi Code: AROMA_CHILL_2026',
        align: 'center',
        bold: false,
        size: 'small',
        wrap: true
      },
      {
        id: 'footer-2',
        type: 'footer',
        visible: true,
        text: 'Please visit us again!\nMade with passion & caffeine',
        align: 'center',
        size: 'small'
      }
    ]
  },
  {
    id: 'ticket',
    name: 'Event Ticket / Pass',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    width: '80mm',
    fontSize: 'medium',
    lineSpacing: 'normal',
    elements: [
      {
        id: 'logo-3',
        type: 'logo',
        visible: true,
        src: DEFAULT_TICKET_LOGO,
        width: 30,
        align: 'center',
        dither: true
      },
      {
        id: 'header-3',
        type: 'header',
        visible: true,
        title: 'NEON SYMPHONY FESTIVAL',
        subtitle: 'Official Admission Pass',
        align: 'center',
        bold: true,
        size: 'large'
      },
      {
        id: 'divider-8',
        type: 'divider',
        visible: true,
        style: 'double'
      },
      {
        id: 'text-5',
        type: 'text',
        visible: true,
        text: 'EVENT: NEON BEATS SUMMIT 2026\nDATE: Saturday, August 15, 2026\nTIME: Gates open 6:00 PM | Show 8:00 PM\nVENUE: Zenith Dome, Sector 4\n\nTICKET LEVEL: VIP PASS\nSECTION: Floor-A  |  ROW: 03  |  SEAT: 18',
        align: 'left',
        bold: true,
        size: 'medium',
        wrap: true
      },
      {
        id: 'divider-9',
        type: 'divider',
        visible: true,
        style: 'dashed'
      },
      {
        id: 'text-6',
        type: 'text',
        visible: true,
        text: 'HOLDER: JAY BHOSLAY\nORDER: #NBS-9048-8422\nPRICE: $175.00 (Tax Incl.)',
        align: 'left',
        bold: false,
        size: 'small',
        wrap: true
      },
      {
        id: 'spacer-1',
        type: 'spacer',
        visible: true,
        height: 15
      },
      {
        id: 'barcode-2',
        type: 'barcode',
        visible: true,
        value: 'NBS-9048-8422-VIP',
        format: 'CODE128',
        height: 60,
        showText: true,
        widthMultiplier: 2
      },
      {
        id: 'footer-3',
        type: 'footer',
        visible: true,
        text: 'IMPORTANT INFORMATION:\nThis pass is non-refundable. ID check required at gate.\nNo outside food or professional video equipment.\nEnjoy the show!',
        align: 'center',
        size: 'small'
      }
    ]
  },
  {
    id: 'parking',
    name: 'Parking Ticket',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    width: '58mm',
    fontSize: 'small',
    lineSpacing: 'tight',
    elements: [
      {
        id: 'header-4',
        type: 'header',
        visible: true,
        title: 'METRO PARKING SOLUTIONS',
        subtitle: 'Downtown Garage - Plaza B',
        align: 'center',
        bold: true,
        size: 'medium'
      },
      {
        id: 'divider-10',
        type: 'divider',
        visible: true,
        style: 'solid'
      },
      {
        id: 'text-7',
        type: 'text',
        visible: true,
        text: 'ENTRY TIME: 08/07/2026 09:12 AM\nTICKET NUMBER: #04829-10\nLICENSE PLATE: CA-8X94-M\nRATE: $4.50 per hour',
        align: 'center',
        bold: false,
        size: 'small',
        wrap: true
      },
      {
        id: 'spacer-2',
        type: 'spacer',
        visible: true,
        height: 10
      },
      {
        id: 'qrcode-2',
        type: 'qrcode',
        visible: true,
        value: 'PARK-04829-10-20260708',
        size: 90,
        align: 'center'
      },
      {
        id: 'spacer-3',
        type: 'spacer',
        visible: true,
        height: 5
      },
      {
        id: 'text-8',
        type: 'text',
        visible: true,
        text: 'KEEP TICKET IN VEHICLE\nScan at automated machine to pay prior to exit.\nOvertime charges apply after 15 mins grace period.\nLost ticket fee: $45.00',
        align: 'center',
        bold: false,
        size: 'small',
        wrap: true
      },
      {
        id: 'divider-11',
        type: 'divider',
        visible: true,
        style: 'dashed'
      },
      {
        id: 'footer-4',
        type: 'footer',
        visible: true,
        text: 'Have a safe journey!',
        align: 'center',
        size: 'small'
      }
    ]
  },
  {
    id: 'voucher',
    name: 'Discount Voucher / Coupon',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    width: '80mm',
    fontSize: 'medium',
    lineSpacing: 'normal',
    elements: [
      {
        id: 'header-5',
        type: 'header',
        visible: true,
        title: 'VALUED CUSTOMER EXCLUSIVE',
        subtitle: 'STYLE BARN APPAREL',
        align: 'center',
        bold: true,
        size: 'large'
      },
      {
        id: 'divider-12',
        type: 'divider',
        visible: true,
        style: 'dotted'
      },
      {
        id: 'text-9',
        type: 'text',
        visible: true,
        text: '*** 25% OFF ***\n\nYOUR NEXT PURCHASE OVER $50',
        align: 'center',
        bold: true,
        size: 'large',
        wrap: true
      },
      {
        id: 'spacer-4',
        type: 'spacer',
        visible: true,
        height: 10
      },
      {
        id: 'text-10',
        type: 'text',
        visible: true,
        text: 'Redeemable at any Style Barn outlet or online.\nPromo Code: EXTRA25OFF\nValid from: July 1, 2026\nExpiry date: December 31, 2026',
        align: 'center',
        bold: false,
        size: 'small',
        wrap: true
      },
      {
        id: 'divider-13',
        type: 'divider',
        visible: true,
        style: 'dashed'
      },
      {
        id: 'barcode-3',
        type: 'barcode',
        visible: true,
        value: 'EXTRA25OFF-STYLEBARN',
        format: 'CODE128',
        height: 45,
        showText: true,
        widthMultiplier: 2
      },
      {
        id: 'footer-5',
        type: 'footer',
        visible: true,
        text: 'Terms & Conditions apply. One coupon per purchase.\nCannot be combined with clearance items or other discounts.',
        align: 'center',
        size: 'small'
      }
    ]
  }
];
