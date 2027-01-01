export type DraftPurpose = 'rfq' | 'pool_join' | 'trap_decline' | 'po_summary';
export type DraftChannel = 'whatsapp' | 'email';

export interface SupplierDraft {
  supplierName: string;
  isSimulated: boolean;
  channel: DraftChannel;
  purpose: DraftPurpose;
  language: 'hi' | 'en';
  subject: string | null;
  bodyText: string;
  status: 'draft_awaiting_approval';
  autoSent: false;
}

const formatINR = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Generates ready-to-copy supplier communication drafts.
 * Golden rule: autoSent is ALWAYS false — owner must review and approve first.
 */
export function buildSupplierDraft(input: {
  supplierName: string;
  isSimulated: boolean;
  channel: DraftChannel;
  purpose: DraftPurpose;
  language: 'hi' | 'en';
  itemName: string;
  quantity: number;
  targetUnitPaise: number;
  pooledTotalQty?: number;
}): SupplierDraft {
  const simTag = input.isSimulated ? ' [SIMULATED DEMO]' : '';
  let subject: string | null = null;
  let bodyText = '';

  if (input.purpose === 'trap_decline') {
    subject = input.channel === 'email' ? `Quote Declined — ${input.itemName}${simTag}` : null;
    bodyText =
      input.language === 'hi'
        ? `नमस्ते ${input.supplierName}${simTag}, धन्यवाद। किराया और GST जोड़ने के बाद आपकी कीमत ${formatINR(input.targetUnitPaise)}/यूनिट हमारी सीमा से ऊपर है। इसलिए हम अभी यह ऑर्डर नहीं ले पा रहे हैं।`
        : `Hello ${input.supplierName}${simTag}, thank you for the quote. After freight and GST, the landed rate (${formatINR(input.targetUnitPaise)}/unit) exceeds our cap, so we are declining this offer.`;
  } else if (input.purpose === 'pool_join') {
    subject = input.channel === 'email' ? `Pooled RFQ Confirmation — ${input.itemName}${simTag}` : null;
    bodyText =
      input.language === 'hi'
        ? `नमस्ते ${input.supplierName}${simTag}, हमारे समूह में कुल ${input.pooledTotalQty ?? input.quantity} ${input.itemName} की मात्रा तैयार है। कृपया ${formatINR(input.targetUnitPaise)}/यूनिट (किराया व GST सहित) का अंतिम इनवॉइस प्रारूप साझा करें।`
        : `Hello ${input.supplierName}${simTag}, our pooled order (${input.pooledTotalQty ?? input.quantity} total ${input.itemName}) is ready. Please confirm the all-in landed invoice format at ${formatINR(input.targetUnitPaise)}/unit incl. freight & GST.`;
  } else if (input.purpose === 'po_summary') {
    subject = input.channel === 'email' ? `PO Summary (Simulated) — ${input.quantity} ${input.itemName}${simTag}` : null;
    bodyText =
      input.language === 'hi'
        ? `नमस्ते ${input.supplierName}${simTag}, मालिक की मंज़ूरी के बाद ${input.quantity} ${input.itemName} का PO सारांश तैयार है (दर ${formatINR(input.targetUnitPaise)}/यूनिट)।`
        : `Hello ${input.supplierName}${simTag}, owner-approved PO summary for ${input.quantity} ${input.itemName} at ${formatINR(input.targetUnitPaise)}/unit landed.`;
  } else {
    subject = input.channel === 'email' ? `RFQ Request — ${input.quantity} ${input.itemName}${simTag}` : null;
    bodyText =
      input.language === 'hi'
        ? `नमस्ते ${input.supplierName}${simTag}, हमें ${input.quantity} ${input.itemName} चाहिए। कृपया बेस रेट, किराया और GST अलग-अलग लिखकर पक्का कोट भेजें।`
        : `Hello ${input.supplierName}${simTag}, we need ${input.quantity} ${input.itemName}. Please share itemized base price, freight, and GST.`;
  }

  return {
    supplierName: input.supplierName,
    isSimulated: input.isSimulated,
    channel: input.channel,
    purpose: input.purpose,
    language: input.language,
    subject,
    bodyText,
    status: 'draft_awaiting_approval',
    autoSent: false,
  };
}
