import { evaluateStockDaysRemaining, type StockItem } from './stock';

export interface ProactiveReminder {
  reminderType: 'reorder' | 'pool_deadline' | 'approval_nudge' | 'gst_filing';
  severity: 'info' | 'warning' | 'urgent';
  titleEn: string;
  titleHi: string;
  actionUrl: string;
}

export function buildProactiveReminders(input: {
  stock: StockItem[];
  pendingApprovals: number;
  poolHoursLeft: number;
  gstDueInDays: number;
}): ProactiveReminder[] {
  const out: ProactiveReminder[] = [];

  for (const s of input.stock) {
    const status = evaluateStockDaysRemaining(s);
    if (status.needsReorder) {
      out.push({
        reminderType: 'reorder',
        severity: status.daysRemaining <= 3 ? 'urgent' : 'warning',
        titleEn: `Reorder alert: ${s.itemName} has ~${status.daysRemaining} days of stock left (${s.onHandQty} units).`,
        titleHi: `स्टॉक चेतावनी: ${s.itemName} लगभग ${status.daysRemaining} दिन का ही बचा है (${s.onHandQty} यूनिट)।`,
        actionUrl: '/agent-flow',
      });
    }
  }

  if (input.pendingApprovals > 0) {
    out.push({
      reminderType: 'approval_nudge',
      severity: 'info',
      titleEn: `${input.pendingApprovals} deal(s) waiting for your approval. No money moves until you confirm.`,
      titleHi: `${input.pendingApprovals} डील आपकी मंज़ूरी का इंतज़ार कर रही हैं। आपकी हाँ के बिना कोई पैसा नहीं कटेगा।`,
      actionUrl: '/agent-flow',
    });
  }

  if (input.poolHoursLeft <= 24) {
    out.push({
      reminderType: 'pool_deadline',
      severity: 'warning',
      titleEn: `Pooled bulk tier closes in ${input.poolHoursLeft} hours.`,
      titleHi: `समूह खरीद का सस्ता रेट ${input.poolHoursLeft} घंटे में बंद होगा।`,
      actionUrl: '/agent-flow',
    });
  }

  if (input.gstDueInDays <= 5) {
    out.push({
      reminderType: 'gst_filing',
      severity: input.gstDueInDays <= 2 ? 'urgent' : 'warning',
      titleEn: `GST summary check recommended (due in ${input.gstDueInDays} day(s)).`,
      titleHi: `GST हिसाब जाँच लें (${input.gstDueInDays} दिन बाकी)।`,
      actionUrl: '/agent-flow',
    });
  }

  return out;
}
