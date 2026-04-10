import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');

  // Create a sample user
  const hashedPassword = await bcrypt.hash('password123', 10);
  const user = await prisma.user.create({
    data: {
      email: 'john.doe@example.com',
      password: hashedPassword,
      firstName: 'John',
      lastName: 'Doe',
    },
  });

  console.log('Created user:', user);

  // Create sample articles
  const articles = await Promise.all([
    prisma.article.create({
      data: {
        title: 'Getting Started with NestJS',
        content: 'NestJS is a progressive Node.js framework for building efficient, reliable and scalable server-side applications...',
        published: true,
        authorId: user.id,
      },
    }),
    prisma.article.create({
      data: {
        title: 'Understanding JSON:API Specification',
        content: 'JSON:API is a specification for how a client should request that resources be fetched or modified...',
        published: true,
        authorId: user.id,
      },
    }),
    prisma.article.create({
      data: {
        title: 'Draft Article - Not Published',
        content: 'This is a draft article that is not yet published...',
        published: false,
        authorId: user.id,
      },
    }),
  ]);

  console.log('Created articles:', articles);

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
