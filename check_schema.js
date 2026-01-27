const { PrismaClient } = require('./server/node_modules/.prisma/client');
const prisma = new PrismaClient();

async function checkSchema() {
  try {
    const result = await prisma.$queryRaw`SELECT column_name FROM information_schema.columns WHERE table_name = 'Ad' ORDER BY ordinal_position`;
    console.log('Columns in Ad table:');
    result.forEach(col => console.log('  -', col.column_name));
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkSchema();
