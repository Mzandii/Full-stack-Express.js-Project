// MUST BE AT THE VERY TOP - BEFORE ANY OTHER IMPORTS
const dotenv = require('dotenv');
dotenv.config({ path: './config.env' });

// Now import everything else
const mongoose = require('mongoose');
const app = require('./app');

//////DATABASES CONFIG//////
const DB = process.env.DATABASE.replace('<PASSWORD>', process.env.DATABASE_PASSWORD);

mongoose
  .connect(DB)
  .then(() => console.log('DB connection successful!'))
  .catch((err) => console.error('DB connection error:', err));

//////SERVER CONFIG ///////
const port = 3000;
app.listen(port, () => {
  console.log(`app running on port ${port}...`);
});
