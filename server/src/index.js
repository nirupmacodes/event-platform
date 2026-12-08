import mongoose from 'mongoose';
import { app } from './app.js';
import { config } from './config.js';

try {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 });
} catch (error) {
  console.error('Could not connect to MongoDB:', error.message);
  process.exit(1);
}

app.listen(config.port, () => console.log(`API running on http://localhost:${config.port}`));
