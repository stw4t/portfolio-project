require('dotenv').config();

const express = require('express');
const path = require('path');
const uploadRouter = require('./routes/upload');
const authRouter = require('./routes/auth');
const mongoose = require('mongoose');
const multer = require('multer');
const fs = require('fs');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const bcrypt = require('bcrypt');

const User = require('./models/User');
const Image = require('./models/Image');

const uploadEdit = multer({ dest: './public/uploads/' });

mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log("MongoDB connected"))
.catch((err) => console.error(err));

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || 'some_secret_key',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI }),
  cookie: { maxAge: 1000 * 60 * 60 * 24 } 
}));

function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/login');
}

app.use(authRouter);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use('/admin', requireAuth);

app.delete('/admin/delete/:id', async (req, res) => {
  try {
    await Image.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Ошибка при удалении проекта' });
  }
});

app.get('/admin/admin_edit/:id', async (req, res) => {
  try {
    const project = await Image.findById(req.params.id).lean();
    if (!project) return res.status(404).send('Проект не найден');
    res.render('pages/admin_edit', { project });
  } catch (err) {
    console.error(err);
    res.status(500).send('Ошибка при получении проекта');
  }
});

app.post('/admin/admin_edit/:id', uploadEdit.fields([
  { name: 'cover', maxCount: 1 },
  { name: 'images', maxCount: 20 }
]), async (req, res) => {
  try {
    const { title, description, category, removeIndexes } = req.body;
    const project = await Image.findById(req.params.id);

    if (!project) return res.status(404).json({ success: false, message: 'Проект не найден' });

    project.title = title;
    project.description = description;
    project.category = category;

    if (removeIndexes) {
      const indexes = JSON.parse(removeIndexes);
      indexes.sort((a, b) => b - a);
      for (const i of indexes) {
        const toRemove = project.paths[i];
        if (toRemove && fs.existsSync('public' + toRemove)) {
          fs.unlinkSync('public' + toRemove);
        }
        project.paths.splice(i, 1);
      }
    }

    if (req.files['cover']) {
      const newCover = req.files['cover'][0];
      if (fs.existsSync('public' + project.cover)) {
        fs.unlinkSync('public' + project.cover);
      }
      project.cover = '/uploads/' + newCover.filename;
    }

    if (req.files['images']) {
      const newImages = req.files['images'].map(file => '/uploads/' + file.filename);
      project.paths.push(...newImages);
    }

    await project.save();
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Ошибка при обновлении проекта' });
  }
});


app.get('/', (req, res) => {
  res.render('pages/index');
});

app.get('/about', (req, res) => {
  res.render('pages/about');
});

app.get('/social', (req, res) => {
  res.render('pages/social');
});

app.get('/showcase', async (req, res) => {
  try {
    const images = await Image.find().sort({ date: -1 }).lean();
    res.render('pages/showcase', { images });
  } catch (err) {
    console.error(err);
    res.status(500).send('Ошибка при загрузке проектов');
  }
});

app.get('/admin', async (req, res) => {
  try {
    const projects = await Image.find().sort({ date: -1 }).lean();
    res.render('admin', { projects });
  } catch (err) {
    console.error(err);
    res.status(500).send('Ошибка при загрузке проектов');
  }
});

app.get('/project/:id', async (req, res) => {
  try {
    const project = await Image.findById(req.params.id);
    if (!project) return res.status(404).render('pages/404');

    res.render('pages/project', { project });
  } catch (err) {
    console.error(err);
    res.status(500).send('Ошибка при загрузке проекта');
  }
});

app.use('/upload', uploadRouter);

app.post('/contact', (req, res) => {
  const { name, telegram, message } = req.body;

  if (!name || !telegram || !message) {
    return res.status(400).json({ success: false, message: 'Все поля обязательны' });
  }

  const dataPath = path.join(__dirname, 'data');
  const filePath = path.join(dataPath, 'contacts.json');

  if (!fs.existsSync(dataPath)) {
    fs.mkdirSync(dataPath);
  }

  let contacts = [];
  if (fs.existsSync(filePath)) {
    const fileData = fs.readFileSync(filePath, 'utf-8');
    try {
      contacts = JSON.parse(fileData);
    } catch (err) {
      contacts = [];
    }
  }

  contacts.push({
    name,
    telegram,
    message,
    date: new Date().toISOString()
  });

  fs.writeFileSync(filePath, JSON.stringify(contacts, null, 2));

  res.json({ success: true, message: 'Заявка успешно отправлена!' });
});

app.use((req, res) => {
  res.status(404).render('pages/404');
});

app.listen(PORT, () => {
  console.log(`Server started at http://localhost:${PORT}`);
});
