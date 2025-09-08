const express = require('express');
const multer = require('multer');
const path = require('path');
const Image = require('../models/Image');
const router = express.Router();

const storage = multer.diskStorage({
  destination: './public/uploads/',
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext);
  }
});

const upload = multer({ storage });

const multiUpload = upload.fields([
  { name: 'cover', maxCount: 1 },
  { name: 'images', maxCount: 20 }
]);

router.post('/', multiUpload, async (req, res) => {

  const { title, description, category } = req.body;
  const coverFile = req.files['cover']?.[0];
  const imageFiles = req.files['images'] || [];

  const filePaths = imageFiles.map(file => `/uploads/${file.filename}`);
  const coverPath = coverFile ? `/uploads/${coverFile.filename}` : '';

  try {
    const newImage = new Image({
      title,
      description,
      category,
      cover: coverPath,
      paths: filePaths
    });

    await newImage.save();
    res.redirect('/admin');
  } catch (err) {
    console.error(err);
    res.status(500).send('Ошибка при сохранении');
  }
});

module.exports = router;
