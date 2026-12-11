type TxClient = {
  stockMovement: {
    create: (args: { data: Record<string, unknown> }) => Promise<unknown>;
    findMany: (args: { where: Record<string, unknown> }) => Promise<Array<{ itemId: string; quantity: unknown; movementType: string }>>;
    deleteMany: (args: { where: Record<string, unknown> }) => Promise<unknown>;
  };
  stockBalance: {
    upsert: (args: { where: Record<string, unknown>; update: Record<string, unknown>; create: Record<string, unknown> }) => Promise<unknown>;
  };
};

interface StockItem {
  itemId: string | null;
  quantity: number;
  itemName: string;
}

export async function createStockMovements(
  tx: TxClient,
  items: StockItem[],
  movementType: 'STOCK_IN' | 'STOCK_OUT',
  referenceType: string,
  referenceId: string,
  reference: string,
) {
  for (const item of items) {
    if (!item.itemId || item.quantity <= 0) continue;

    await tx.stockMovement.create({
      data: {
        itemId: item.itemId,
        movementType,
        quantity: item.quantity,
        referenceType,
        referenceId,
        reference,
        notes: `Auto: ${reference} — ${item.itemName}`,
      },
    });

    const delta = movementType === 'STOCK_IN' ? item.quantity : -item.quantity;
    await tx.stockBalance.upsert({
      where: { itemId: item.itemId },
      update: { currentStock: { increment: delta } },
      create: { itemId: item.itemId, currentStock: Math.max(0, delta) },
    });
  }
}

export async function reverseStockMovements(tx: TxClient, referenceId: string) {
  const existing = await tx.stockMovement.findMany({ where: { referenceId } });

  for (const mov of existing) {
    const qty = Number(mov.quantity);
    const reverseDelta = mov.movementType === 'STOCK_IN' ? -qty : qty;
    await tx.stockBalance.upsert({
      where: { itemId: mov.itemId },
      update: { currentStock: { increment: reverseDelta } },
      create: { itemId: mov.itemId, currentStock: 0 },
    });
  }

  await tx.stockMovement.deleteMany({ where: { referenceId } });
}
