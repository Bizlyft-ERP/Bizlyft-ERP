import { prisma } from './prisma';

export async function trackApiCall(companyCode: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await prisma.usageLog.upsert({
    where: { companyCode_date: { companyCode, date: today } },
    update: { apiCalls: { increment: 1 } },
    create: { companyCode, date: today, apiCalls: 1 },
  });
}

export async function trackActiveUser(companyCode: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const log = await prisma.usageLog.findUnique({
    where: { companyCode_date: { companyCode, date: today } },
  });

  if (log) {
    await prisma.usageLog.update({
      where: { id: log.id },
      data: { activeUsers: { increment: 1 } },
    });
  } else {
    await prisma.usageLog.create({
      data: { companyCode, date: today, activeUsers: 1 },
    });
  }
}
