/**
 * Parses a QR Code string to extract possible transaction details.
 * Supports Thai PromptPay (EMVCo) QR formats and general text/URLs containing numbers.
 */
export interface ParsedQRResult {
  amount?: number;
  note: string;
  categorySuggestion?: string;
  detectedType: 'promptpay' | 'invoice' | 'general';
}

export function parseQRCodeText(text: string): ParsedQRResult {
  const cleanText = text.trim();

  // 1. Thai PromptPay (EMVCo Format)
  // Usually starts with "000201"
  if (cleanText.startsWith('000201')) {
    try {
      const amount = parseEMVCoAmount(cleanText);
      
      // Try to parse transfer recipient details (Tag 29 or 30)
      let recipient = 'โอนเงินพร้อมเพย์';
      if (cleanText.includes('A000000677010111')) {
        // Tag 29/30 contains PromptPay info
        recipient = 'โอนพร้อมเพย์ (บัญชีผู้รับเงิน)';
      }

      return {
        amount: amount,
        note: `สแกนพร้อมเพย์: ${amount ? `โอนเงิน ฿${amount.toLocaleString()}` : 'ชำระเงิน'}`,
        categorySuggestion: 'การเดินทาง', // Default suggestion
        detectedType: 'promptpay',
      };
    } catch (e) {
      console.warn('Failed to parse EMVCo QR:', e);
    }
  }

  // 2. Common slip check URL / Bank invoice (starts with HTTP)
  if (cleanText.startsWith('http://') || cleanText.startsWith('https://')) {
    // Try to find if there's any query parameters for amount
    const url = new URL(cleanText);
    const amountParam = url.searchParams.get('amount') || url.searchParams.get('amt') || url.searchParams.get('price');
    if (amountParam && !isNaN(parseFloat(amountParam))) {
      return {
        amount: parseFloat(amountParam),
        note: `ใบเสร็จออนไลน์: ${url.hostname}`,
        categorySuggestion: 'ช้อปปิ้ง',
        detectedType: 'invoice',
      };
    }

    // Try parsing numbers from the URL path (e.g. invoice text)
    return {
      note: `ลิงก์ใบเสร็จ: ${url.hostname}`,
      categorySuggestion: 'ช้อปปิ้ง',
      detectedType: 'invoice',
    };
  }

  // 3. General text parsing - search for money values (e.g. "150 บาท", "Total 500", "฿350")
  // Regex to look for patterns like ฿150, 150B, 150 บาท, 150.00
  const moneyPatterns = [
    /฿\s*([0-9,]+(?:\.[0-9]{2})?)/i, // ฿150 or ฿ 150.00
    /([0-9,]+(?:\.[0-9]{2})?)\s*(?:บาท|baht|thb|b)/i, // 150 บาท or 150.00 THB
    /(?:total|ยอดสุทธิ|รวม|ราคา|price|amount)\s*:?\s*([0-9,]+(?:\.[0-9]{2})?)/i // Total: 150.00
  ];

  for (const pattern of moneyPatterns) {
    const match = cleanText.match(pattern);
    if (match && match[1]) {
      const parsedAmount = parseFloat(match[1].replace(/,/g, ''));
      if (!isNaN(parsedAmount) && parsedAmount > 0) {
        return {
          amount: parsedAmount,
          note: `แสกนข้อความ: ${cleanText.length > 30 ? cleanText.substring(0, 30) + '...' : cleanText}`,
          categorySuggestion: 'อาหารและเครื่องดื่ม',
          detectedType: 'general',
        };
      }
    }
  }

  // Fallback if no numbers detected
  return {
    note: cleanText.length > 50 ? cleanText.substring(0, 50) + '...' : cleanText,
    categorySuggestion: 'อื่นๆ (รายจ่าย)',
    detectedType: 'general',
  };
}

/**
 * EMVCo parser helper to extract Amount (Tag 54)
 * Format is: Tag (2 digits) + Length (2 digits) + Value
 */
function parseEMVCoAmount(qr: string): number | undefined {
  let index = 0;
  while (index < qr.length - 4) {
    const tag = qr.substring(index, index + 2);
    const lengthStr = qr.substring(index + 2, index + 4);
    const length = parseInt(lengthStr, 10);
    
    if (isNaN(length)) {
      break;
    }

    const value = qr.substring(index + 4, index + 4 + length);

    if (tag === '54') {
      const amountVal = parseFloat(value);
      if (!isNaN(amountVal)) {
        return amountVal;
      }
    }

    index = index + 4 + length;
  }
  return undefined;
}
