// Idempotent seed: creates the admin account and the 7 default categories.
// Usage: npm run seed   (reads backend/.env)
const bcrypt = require('bcryptjs');
const { config } = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Category = require('../src/models/Category');
const slugify = require('../src/utils/slugify');
const { SALT_ROUNDS } = require('../src/services/auth.service');

const DEFAULT_CATEGORIES = [
  ['Web Development', 'Websites, web apps and APIs'],
  ['Graphic Design', 'Logos, branding, posters and illustration'],
  ['Video Editing', 'Editing, motion graphics and post-production'],
  ['Photography', 'Events, portraits, product and commercial photography'],
  ['Digital Marketing', 'SEO, social media and advertising campaigns'],
  ['Content Writing', 'Blogs, copywriting, technical and creative writing'],
  ['UI/UX Design', 'Product design, wireframes and prototypes'],
];

async function seedCategories() {
  for (const [name, description] of DEFAULT_CATEGORIES) {
    const slug = slugify(name);
    const result = await Category.updateOne({ slug }, { $setOnInsert: { name, slug, description, isActive: true } }, { upsert: true });
    console.log(`${result.upsertedCount ? 'Created' : 'Exists '} category: ${name}`);
  }
}

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = process.env.ADMIN_NAME || 'Administrator';
  if (!email || password.length < 8) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in backend/.env');
  }
  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin already exists: ${email} (role: ${existing.role}) - unchanged`);
    return;
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  await User.create({ name, email, passwordHash, role: 'admin' });
  console.log(`Admin created: ${email}`);
}

(async () => {
  if (!config.mongoUri) throw new Error('MONGODB_URI is not set');
  await connectDB();
  await seedAdmin();
  await seedCategories();
})()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
