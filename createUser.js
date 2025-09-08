require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');

mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(async () => {
  const username = 'admin';
  const password = 'admin'; 

  const passwordHash = await bcrypt.hash(password, 10);

  const user = new User({ username, passwordHash });
  await user.save();

  console.log('Пользователь создан');
  mongoose.disconnect();
}).catch(console.error);
