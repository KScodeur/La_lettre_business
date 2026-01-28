import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('\n=== Newsletter Configuration ===');
  const configs = await prisma.newsletterConfig.findMany({
    where: { active: true }
  });
  console.table(configs);

  console.log('\n=== Active Subscribers by Department ===');
  const subscribers = await prisma.subscriber.groupBy({
    by: ['country', 'department'],
    where: { status: 'ACTIVE' },
    _count: { country: true }
  });
  console.table(subscribers);

  console.log('\n=== Published Ads ===');
  const adsCount = await prisma.ad.count({
    where: { status: 'PUBLISHED' }
  });
  console.log(`Total published ads: ${adsCount}`);

  console.log('\n=== Recent Newsletter Jobs ===');
  const jobs = await prisma.newsletterJob.findMany({
    orderBy: { scheduledAt: 'desc' },
    take: 5
  });
  console.table(jobs.map(j => ({
    id: j.id.substring(0, 8),
    country: j.country,
    dept: j.departmentCode,
    status: j.status,
    scheduledAt: j.scheduledAt
  })));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
