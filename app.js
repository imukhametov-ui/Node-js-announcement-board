import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';

const app = express();
const prisma = new PrismaClient();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;

app.get('/', async (req, res) => {
  try {
    const { search = '', sort = 'newest', page = '1' } = req.query;

    const currentPage = Math.max(Number(page) || 1, 1);
    const perPage = 10;
    const skip = (currentPage - 1) * perPage;

    const where = {};

    if (search.trim()) {
      where.title = {
        contains: search.trim()
      };
    }

    const orderBy = {
      createdAt: sort === 'oldest' ? 'asc' : 'desc'
    };

    const [announcements, total] = await Promise.all([
      prisma.announcement.findMany({
        where,
        orderBy,
        skip,
        take: perPage
      }),
      prisma.announcement.count({ where })
    ]);

    const totalPages = Math.ceil(total / perPage);

    res.render('index', {
      announcements,
      search,
      sort,
      currentPage,
      totalPages
    });

  } catch (error) {
    console.error(error);
    res.status(500).render('error');
  }
});
app.get('/announcements', (req, res) => {
  res.render('new', {
    errors: [],
    formData: {}
  });
});

app.post('/announcements', async (req, res) => {
  try {
    const { title, description, price, category, contactInfo } = req.body;

    const errors = [];

    if (!title || title.trim().length < 5) {
  errors.push('Назва має бути не менше 5 символів.');
    }

    if (!description || description.trim().length < 10) {
      errors.push('Опис має бути не менше 10 символів.');
    }

    if (!price || isNaN(price) || Number(price) <= 0) {
  errors.push('Ціна має бути додатним числом.');
    }

    if (!['sale', 'service', 'job', 'other'].includes(category)) {
  errors.push('Оберіть коректну категорію.');
    }

    if (!contactInfo || contactInfo.trim().length < 5) {
  errors.push('Контактна інформація має бути не менше 5 символів.');
    }

    if (errors.length > 0) {
      return res.status(400).render('new', {
        errors,
        formData: req.body
      });
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        description,
        price: Number(price),
        category,
        contactInfo
      }
    });

    res.redirect(`/announcements/${announcement.id}`);

  } catch (error) {
    console.error(error);
    res.status(500).render('error');
  }
});

app.get('/announcements/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    const announcement = await prisma.announcement.findUnique({
      where: { id }
    });

    if (!announcement) {
      return res.status(404).render('404');
    }

    res.render('announcement', { announcement });

  } catch (error) {
    console.error(error);
    res.status(500).render('error');
  }
});

app.delete('/announcements/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    await prisma.announcement.delete({
      where: { id }
    });

    res.status(204).end();

  } catch (error) {
    console.error(error);
    res.status(500).render('error');
  }
});
app.use((req, res) => {
  res.status(404).render('404');
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});