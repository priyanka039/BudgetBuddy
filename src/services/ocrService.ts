import * as FileSystem from "expo-file-system/legacy";

import { Platform } from 'react-native';

export interface ExtractedReceiptData {
  merchant: string | null;
  amount: number | null;
  date: string | null;
  items: string[];
  rawText: string;
}

const OCR_SPACE_API_KEY = 'K87899142388957';

/**
 * Convert URI to base64 
 */
async function uriToBase64(uri: string): Promise<string> {
  if (Platform.OS === 'web') {
    // Web: Use fetch to get blob, then convert to base64
    const response = await fetch(uri);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        // Remove data:image/...;base64, prefix if present
        const base64Data = base64.split(',')[1] || base64;
        resolve(base64Data);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } else {
    // Mobile: Use expo-file-system
    const FileSystem = require('expo-file-system/legacy');
    return await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
  }
}

/**
 * Perform OCR using OCR.space API
 */
export async function performVisionOCR(
  imageUri: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  try {
    if (onProgress) onProgress(0.2);

    // Convert image to base64
    const base64Image = await uriToBase64(imageUri);

    if (onProgress) onProgress(0.4);

    // Create form data for OCR.space API
    const formData = new FormData();
    formData.append('base64Image', `data:image/jpeg;base64,${base64Image}`);
    formData.append('language', 'eng');
    formData.append('isOverlayRequired', 'false');
    formData.append('detectOrientation', 'true');
    formData.append('scale', 'true');
    formData.append('OCREngine', '2');

    if (onProgress) onProgress(0.6);

    // Call OCR.space API
    const response = await fetch('https://api.ocr.space/parse/image', {
      method: 'POST',
      headers: {
        'apikey': OCR_SPACE_API_KEY,
      },
      body: formData,
    });

    if (onProgress) onProgress(0.8);

    const result = await response.json();

    if (onProgress) onProgress(1.0);

    if (result.OCRExitCode !== 1 || !result.ParsedResults || result.ParsedResults.length === 0) {
      throw new Error(result.ErrorMessage || 'OCR processing failed');
    }

    return result.ParsedResults[0].ParsedText || '';
  } catch (error) {
    console.error('OCR.space API Error:', error);
    throw new Error('Failed to perform OCR: ' + (error as Error).message);
  }
}

/**
 * Complete receipt data extraction
 */
export async function extractReceiptData(
  imageUri: string,
  onProgress?: (progress: number) => void
): Promise<ExtractedReceiptData> {
  const rawText = await performVisionOCR(imageUri, onProgress);
  
  return {
    merchant: extractMerchant(rawText),
    amount: extractTotal(rawText),
    date: extractDate(rawText),
    items: extractItems(rawText),
    rawText
  };
}

/**
 * Extract merchant name from OCR text - ENHANCED VERSION
 */
export function extractMerchant(text: string): string | null {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  
  const skipPatterns = /^(receipt|invoice|bill|tax|gst|vat|total|subtotal|sub-total|date|time|amount|thank|you|visit|again|welcome|customer|copy|store|branch|phone|tel|email|address|street|road|city|state|pin|zip|www\.|https?:|fssai|gstin)/i;
  const footerPatterns = /thank|visit|welcome|powered|scan|download|app|website|call|contact|follow|like|share|terms|conditions/i;
  
  const merchantCandidates: Array<{line: string, score: number, index: number}> = [];
  
  for (let i = 0; i < Math.min(15, lines.length); i++) {
    const line = lines[i];
    
    if (line.length < 2 || line.length > 80) continue;
    if (skipPatterns.test(line)) continue;
    if (footerPatterns.test(line)) continue;
    
    const digitCount = (line.match(/\d/g) || []).length;
    if (digitCount > line.length * 0.5) continue;
    
    if (/₹|Rs\.?|\$|USD|INR|\d+\.\d{2}/.test(line)) continue;
    
    const letterCount = (line.match(/[a-zA-Z]/g) || []).length;
    const totalChars = line.replace(/\s/g, '').length;
    const letterRatio = totalChars > 0 ? letterCount / totalChars : 0;
    
    let score = 0;
    
    if (letterRatio > 0.7) score += 4;
    else if (letterRatio > 0.6) score += 3;
    else if (letterRatio > 0.5) score += 2;
    else if (letterRatio > 0.4) score += 1;
    
    if (i === 0) score += 6;
    else if (i === 1) score += 5;
    else if (i === 2) score += 4;
    else if (i < 5) score += 3;
    else if (i < 10) score += 1;
    
    const upperCount = (line.match(/[A-Z]/g) || []).length;
    if (upperCount > 3) score += 3;
    else if (upperCount > 1) score += 1;
    
    if (/mart|store|shop|mall|market|cafe|restaurant|hotel|pharmacy|supermarket|grocery|retail|outlet|center|centre|pvt|ltd|limited|inc|corp/i.test(line)) {
      score += 4;
    }
    
    if (line.length >= 4 && line.length <= 50) score += 2;
    
    if (/^[A-Z][a-z]+(\s+[A-Z][a-z]+)*$/.test(line)) score += 2;
    
    if (score > 0) {
      merchantCandidates.push({line, score, index: i});
    }
  }
  
  merchantCandidates.sort((a, b) => b.score - a.score);
  
  if (merchantCandidates.length > 0) {
    const winner = merchantCandidates[0];
    return winner.line
      .replace(/[^a-zA-Z0-9\s&'.,-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();
  }
  
  return null;
}

/**
 * Extract total amount from OCR text - ENHANCED VERSION
 */
export function extractTotal(text: string): number | null {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  const totalKeywords = [
    /(?:^|\s)(grand\s*total|net\s*total|final\s*total|total\s*amount|amount\s*payable|net\s*payable)(?:\s|:)/i,
    /(?:^|\s)(total|balance)(?:\s|:)/i,
    /(?:^|\s)(amount|pay|due)(?:\s|:)/i
  ];
  
  const moneyPatterns = [
    /(?:₹|Rs\.?|INR)\s*(\d{1,3}(?:[,\s]\d{3})*(?:\.\d{1,2})?)/gi,
    /\b(\d{1,3}(?:,\d{3})*\.\d{2})\b/g,
    /\b(\d{2,6}(?:\.\d{2})?)\b/g
  ];
  
  let totalCandidates: Array<{amount: number, priority: number, lineIndex: number}> = [];

  for (let priority = 0; priority < totalKeywords.length; priority++) {
    const keyword = totalKeywords[priority];
    
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex];
      
      if (keyword.test(line)) {
        for (const pattern of moneyPatterns) {
          const matches = [...line.matchAll(pattern)];
          matches.forEach(match => {
            const cleaned = match[1].replace(/[,\s]/g, '');
            const num = parseFloat(cleaned);
            if (!isNaN(num) && num > 0 && num < 1000000) {
              totalCandidates.push({amount: num, priority, lineIndex});
            }
          });
        }
      }
    }
  }

  if (totalCandidates.length > 0) {
    totalCandidates.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      if (a.lineIndex !== b.lineIndex) return b.lineIndex - a.lineIndex;
      return b.amount - a.amount;
    });
    return totalCandidates[0].amount;
  }
  
  const bottomHalfStart = Math.floor(lines.length / 2);
  let maxAmount = 0;
  
  for (let i = bottomHalfStart; i < lines.length; i++) {
    const line = lines[i];
    for (const pattern of moneyPatterns) {
      const matches = [...line.matchAll(pattern)];
      matches.forEach(match => {
        const cleaned = match[1].replace(/[,\s]/g, '');
        const num = parseFloat(cleaned);
        if (!isNaN(num) && num > maxAmount && num < 1000000) {
          maxAmount = num;
        }
      });
    }
  }
  
  return maxAmount > 0 ? maxAmount : null;
}

/**
 * Extract date from OCR text - ENHANCED VERSION
 */
export function extractDate(text: string): string | null {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const fullText = lines.join(' ');
  
  const datePatterns = [
    /\b(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})\b/,
    /\b(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2})\b/,
    /\b(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})\b/,
    /\b(\d{1,2}[\s\-](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\-\.]\d{4})\b/i,
    /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\.]\d{1,2},?\s+\d{4})\b/i,
    /\b(\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})\b/i
  ];

  for (const pattern of datePatterns) {
    const match = fullText.match(pattern);
    if (match) {
      try {
        const dateStr = match[1];
        
        let parsedDate: Date;
        if (/^\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}$/.test(dateStr)) {
          const parts = dateStr.split(/[\/\-\.]/);
          const day = parseInt(parts[0]);
          const month = parseInt(parts[1]) - 1;
          const year = parts[2].length === 2 ? 2000 + parseInt(parts[2]) : parseInt(parts[2]);
          parsedDate = new Date(year, month, day);
        } else {
          parsedDate = new Date(dateStr);
        }
        
        const now = new Date();
        const twoYearsAgo = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        if (!isNaN(parsedDate.getTime()) && parsedDate <= tomorrow && parsedDate >= twoYearsAgo) {
          return parsedDate.toISOString();
        }
      } catch (error) {
        continue;
      }
    }
  }

  return null;
}

/**
 * Extract line items from receipt - ENHANCED VERSION
 */
export function extractItems(text: string): string[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  
  const items: string[] = [];
  
  const skipPatterns = /^(receipt|invoice|bill|tax|gst|vat|cgst|sgst|igst|cess|total|subtotal|sub-total|sub\s*total|grand\s*total|net\s*total|amount|balance|date|time|thank|you|visit|again|customer|payment|cash|card|upi|debit|credit|change|due|discount|savings|offer|saved|fssai|gstin|cin|pan|address|phone|tel|email|website|www|https?|powered|scan|download|welcome)/i;
  
  const merchantPatterns = /^(pvt|ltd|limited|inc|corp|llc|restaurant|cafe|store|shop|mart|market|mall|outlet|branch|franchise)/i;
  
  const itemWithPricePatterns = [
    /^(.+?)\s+(?:₹|Rs\.?|INR|rs)\s*(\d{1,6}(?:[,\s]\d{3})*(?:\.\d{1,2})?)\s*$/i,
    /^(.+?)\s+(\d{1,6}(?:[,\s]\d{3})*\.\d{2})\s*$/,
    /^(.+?)\s{3,}(\d{1,6}(?:[,\s]\d{3})*(?:\.\d{1,2})?)\s*$/,
    /^(\d{1,6}(?:\.\d{2})?)\s{2,}(.+)$/
  ];
  
  let itemCount = 0;
  const maxItems = 15;
  
  const startIndex = Math.min(5, Math.floor(lines.length * 0.2));
  const endIndex = Math.max(lines.length - 5, Math.floor(lines.length * 0.8));
  
  for (let i = startIndex; i < endIndex && itemCount < maxItems; i++) {
    const line = lines[i];
    
    if (line.length < 3 || line.length > 100) continue;
    if (skipPatterns.test(line)) continue;
    if (merchantPatterns.test(line)) continue;
    if (/^\d+$/.test(line) || /^[A-Z0-9\-]{4,}$/.test(line)) continue;
    if (/total/i.test(line)) continue;
    
    const digitCount = (line.match(/\d/g) || []).length;
    if (digitCount > line.length * 0.6) continue;
    if (/\d+.*(?:street|road|avenue|lane|st|rd|ave)/i.test(line)) continue;
    
    let matched = false;
    for (const pattern of itemWithPricePatterns) {
      const match = line.match(pattern);
      if (match) {
        let itemName: string;
        let price: string;
        
        if (/^\d/.test(match[1]) && match[1].length <= 10) {
          price = match[1];
          itemName = match[2];
        } else {
          itemName = match[1];
          price = match[2];
        }
        
        itemName = itemName.trim();
        
        const letterCount = (itemName.match(/[a-zA-Z]/g) || []).length;
        const letterRatio = itemName.length > 0 ? letterCount / itemName.length : 0;
        
        if (letterRatio > 0.5 && itemName.length >= 3 && itemName.length <= 60) {
          const priceNum = parseFloat(price.replace(/[,\s]/g, ''));
          if (!isNaN(priceNum) && priceNum >= 0.01 && priceNum <= 999999) {
            const cleanedName = itemName
              .replace(/\s+/g, ' ')
              .replace(/[^\w\s&'.-]/g, '')
              .trim()
              .toLowerCase()
              .split(' ')
              .map(word => word.charAt(0).toUpperCase() + word.slice(1))
              .join(' ');
            
            if (cleanedName.length >= 3 && !skipPatterns.test(cleanedName)) {
              items.push(`${cleanedName} - ₹${priceNum.toFixed(2)}`);
              itemCount++;
              matched = true;
              break;
            }
          }
        }
      }
    }
  }
  
  const uniqueItems = [...new Set(items)];
  return uniqueItems.slice(0, maxItems);
}