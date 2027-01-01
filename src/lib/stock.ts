export interface LedgerEntryInput {
  entryType: 'sale' | 'purchase' | 'freight' | 'gst_paid' | 'saving';
  amountPaise: number;
}

export interface StockItem {
  itemSku: string;
  itemName: string;
  onHandQty: number;
  reorderAtQty: number;
  dailyBurnQty: number;
}

export function computeLedgerTotalsPaise(entries: LedgerEntryInput[]) {
  let salesPaise = 0;
  let expensesPaise = 0;
  let gstPaidPaise = 0;
  let savingsPaise = 0;

  for (const e of entries) {
    if (!Number.isSafeInteger(e.amountPaise) || e.amountPaise < 0) {
      throw new Error('Ledger amountPaise must be a non-negative integer');
    }
    if (e.entryType === 'sale') salesPaise += e.amountPaise;
    if (e.entryType === 'purchase' || e.entryType === 'freight') expensesPaise += e.amountPaise;
    if (e.entryType === 'gst_paid') gstPaidPaise += e.amountPaise;
    if (e.entryType === 'saving') savingsPaise += e.amountPaise;
  }

  return {
    salesPaise,
    expensesPaise,
    gstPaidPaise,
    savingsPaise,
    netOperatingPaise: salesPaise - expensesPaise - gstPaidPaise,
  };
}

export function evaluateStockDaysRemaining(item: StockItem) {
  const daysRemaining = item.dailyBurnQty > 0 ? Math.floor(item.onHandQty / item.dailyBurnQty) : 999;
  const needsReorder = item.onHandQty <= item.reorderAtQty || daysRemaining <= 7;
  return {
    ...item,
    daysRemaining,
    needsReorder,
  };
}
