// Demo data seed for screenshots and demos: 3 providers, 2 customers, 10 services, 8 requests in
// different statuses and 2 reviews.
//
// Usage (from backend/):  npm run seed        <- first: creates the admin and the default categories
//                         npm run seed:demo   <- then: this script (reads backend/.env)
//
// - Idempotent: every record is looked up by a fixed key (email / provider+title / service+customer+message /
//   request), so running it again creates nothing new.
// - Refuses to run when NODE_ENV=production.
// - All demo users share the password from DEMO_PASSWORD in backend/.env.
// - Records are written through the same Mongoose models the API uses; ratings are recalculated with the
//   existing review service (services/review.service.js), not computed here.
const bcrypt = require('bcryptjs');
const { config } = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Category = require('../src/models/Category');
const Service = require('../src/models/Service');
const Request = require('../src/models/Request');
const Review = require('../src/models/Review');
const { SALT_ROUNDS } = require('../src/services/auth.service');
const { recalcServiceRating } = require('../src/services/review.service');
const { canTransition } = require('../src/utils/requestStatus');

const DEMO_DOMAIN = 'skillbridge-demo.example'; // reserved TLD: can never be a real mailbox
const email = (local) => `${local}@${DEMO_DOMAIN}`;

const DEMO_USERS = [
  { key: 'priya', role: 'provider', name: 'Priya Sharma', email: email('priya.sharma'),
    providerProfile: { bio: 'Full-stack developer and UI/UX designer with 6 years of experience building web products.', location: 'Hyderabad', phone: '+91 90000 00001' } },
  { key: 'rahul', role: 'provider', name: 'Rahul Verma', email: email('rahul.verma'),
    providerProfile: { bio: 'Brand designer and video editor. I help small businesses look professional.', location: 'Bengaluru', phone: '+91 90000 00002' } },
  { key: 'ananya', role: 'provider', name: 'Ananya Rao', email: email('ananya.rao'),
    providerProfile: { bio: 'Photographer and content marketer covering events, products and SEO.', location: 'Vijayawada', phone: '+91 90000 00003' } },
  { key: 'karan', role: 'customer', name: 'Karan Mehta', email: email('karan.mehta') },
  { key: 'sneha', role: 'customer', name: 'Sneha Iyer', email: email('sneha.iyer') },
];

// category = slug created by `npm run seed`
const DEMO_SERVICES = [
  { key: 'website', provider: 'priya', category: 'web-development', title: 'Responsive business website',
    description: 'A fast, mobile-friendly website for your business with up to 5 pages, contact form and basic SEO.', price: 25000, priceUnit: 'project', location: 'Remote' },
  { key: 'mern', provider: 'priya', category: 'web-development', title: 'MERN stack web app development',
    description: 'Custom web applications with React, Node.js, Express and MongoDB, billed by the hour.', price: 1200, priceUnit: 'hour', location: 'Remote' },
  { key: 'appui', provider: 'priya', category: 'ui-ux-design', title: 'Mobile app UI/UX design',
    description: 'User research, wireframes and a clickable prototype for your mobile app idea.', price: 18000, priceUnit: 'project', location: 'Hyderabad' },
  { key: 'logo', provider: 'rahul', category: 'graphic-design', title: 'Logo and brand identity pack',
    description: 'A logo with colour palette, typography and usage guide, with three rounds of revisions.', price: 6000, priceUnit: 'fixed', location: 'Bengaluru' },
  { key: 'social', provider: 'rahul', category: 'graphic-design', title: 'Social media post design (10 posts)',
    description: 'Ten on-brand social media creatives delivered in editable and export-ready formats.', price: 2500, priceUnit: 'fixed', location: 'Remote' },
  { key: 'video', provider: 'rahul', category: 'video-editing', title: 'YouTube video editing',
    description: 'Cuts, captions, colour correction and music for videos up to 15 minutes.', price: 3500, priceUnit: 'fixed', location: 'Remote' },
  { key: 'event', provider: 'ananya', category: 'photography', title: 'Event photography (half day)',
    description: 'Up to 4 hours of coverage with 150+ edited photos delivered in an online gallery.', price: 8000, priceUnit: 'fixed', location: 'Vijayawada' },
  { key: 'product', provider: 'ananya', category: 'photography', title: 'Product photography for online stores',
    description: 'Clean white-background and lifestyle product photos, priced per project batch.', price: 4500, priceUnit: 'project', location: 'Hyderabad' },
  { key: 'seo', provider: 'ananya', category: 'digital-marketing', title: 'SEO audit and action plan',
    description: 'Technical and content SEO audit with a prioritised 90-day improvement plan.', price: 7000, priceUnit: 'project', location: 'Remote' },
  { key: 'blog', provider: 'ananya', category: 'content-writing', title: 'SEO blog article (1000 words)',
    description: 'Well-researched, original, SEO-optimised article with headings and meta description.', price: 1500, priceUnit: 'fixed', location: 'Remote' },
];

// status = the final status; the history is built step by step with the real state machine.
// review: only allowed on completed requests.
const DEMO_REQUESTS = [
  { key: 'r1', customer: 'karan', service: 'website', status: 'completed', daysAgo: 20,
    message: 'We need a 5-page website for our new cafe, with a menu and a contact form.',
    review: { rating: 5, comment: 'Delivered on time and the site looks great on mobile. Very professional.' } },
  { key: 'r2', customer: 'sneha', service: 'logo', status: 'completed', daysAgo: 14,
    message: 'Looking for a modern logo and colour palette for my bakery brand.',
    review: { rating: 4, comment: 'Good designs and quick revisions. Would have liked one more concept.' } },
  { key: 'r3', customer: 'karan', service: 'social', status: 'completed', daysAgo: 9,
    message: 'Need ten Instagram posts for our festival campaign, in our brand colours.' },
  { key: 'r4', customer: 'karan', service: 'event', status: 'in_progress', daysAgo: 6, preferredInDays: 3,
    message: 'Birthday function this weekend, about 80 guests. Need photos of the whole event.' },
  { key: 'r5', customer: 'sneha', service: 'appui', status: 'accepted', daysAgo: 3, preferredInDays: 10,
    message: 'We are building a fitness tracking app and need the screens designed.' },
  { key: 'r6', customer: 'karan', service: 'seo', status: 'pending', daysAgo: 1, preferredInDays: 14,
    message: 'Our online store gets very little organic traffic. Please audit it and suggest fixes.' },
  { key: 'r7', customer: 'sneha', service: 'video', status: 'rejected', daysAgo: 8,
    message: 'Need a 30 minute wedding highlight video edited from 5 hours of footage.',
    finalNote: 'Sorry, I am fully booked this month.' },
  { key: 'r8', customer: 'sneha', service: 'blog', status: 'cancelled', daysAgo: 5,
    message: 'Need a blog post about healthy snacks, 1000 words with SEO keywords.',
    finalNote: 'Changed my plans, will request later.' },
];

// Statuses a request passes through to reach each final status.
const STATUS_PATHS = {
  pending: ['pending'],
  accepted: ['pending', 'accepted'],
  rejected: ['pending', 'rejected'],
  in_progress: ['pending', 'accepted', 'in_progress'],
  completed: ['pending', 'accepted', 'in_progress', 'completed'],
  cancelled: ['pending', 'cancelled'],
};

// The customer creates the request and may cancel it; the provider makes every other change.
const actorFor = (status) => (status === 'pending' || status === 'cancelled' ? 'customer' : 'provider');

// Builds a statusHistory that is valid according to the real lifecycle rules (utils/requestStatus.js).
function buildHistory({ status, customerId, providerId, daysAgo = 5, finalNote, now = new Date() }) {
  const path = STATUS_PATHS[status];
  if (!path) throw new Error(`Unknown demo request status: ${status}`);
  const start = now.getTime() - daysAgo * 24 * 60 * 60 * 1000;
  const history = [];
  path.forEach((step, i) => {
    const actor = actorFor(step);
    if (i > 0 && !canTransition(actor, path[i - 1], step)) {
      throw new Error(`Invalid demo transition ${path[i - 1]} -> ${step} for ${actor}`);
    }
    history.push({
      status: step,
      changedBy: actor === 'customer' ? customerId : providerId,
      changedAt: new Date(start + i * 60 * 60 * 1000),
    });
  });
  if (finalNote) history[history.length - 1].note = finalNote;
  return history;
}

// The document inserted into the requests collection (same shape the API creates).
function buildRequestPayload({ def, service, customer, provider, now = new Date() }) {
  return {
    service: service._id,
    customer: customer._id,
    provider: provider._id,
    serviceSnapshot: { title: service.title, price: service.price, priceUnit: service.priceUnit },
    message: def.message,
    preferredDate: def.preferredInDays ? new Date(now.getTime() + def.preferredInDays * 24 * 60 * 60 * 1000) : undefined,
    status: def.status,
    statusHistory: buildHistory({
      status: def.status,
      customerId: customer._id,
      providerId: provider._id,
      daysAgo: def.daysAgo,
      finalNote: def.finalNote,
      now,
    }),
  };
}

// Same password rules as registration (validators/auth.validators.js).
function validateDemoPassword(password) {
  const ok = typeof password === 'string' && password.length >= 8 && password.length <= 72 && /[A-Za-z]/.test(password) && /\d/.test(password);
  if (!ok) throw new Error('Set DEMO_PASSWORD in backend/.env (8-72 characters, with at least one letter and one number)');
}

function assertSafeEnvironment(cfg) {
  if (cfg.isProduction || cfg.env === 'production') {
    throw new Error('Refusing to run the demo seed when NODE_ENV=production');
  }
}

// Creates whatever is missing and returns counts. Uses the models passed to it by require (stubbed in tests).
async function runSeed({ password }) {
  validateDemoPassword(password);
  const summary = { users: { created: 0, existing: 0 }, services: { created: 0, existing: 0 }, requests: { created: 0, existing: 0 }, reviews: { created: 0, existing: 0 } };

  // 1. Categories must already exist (created by `npm run seed`).
  const slugs = [...new Set(DEMO_SERVICES.map((s) => s.category))];
  const categories = await Category.find({ slug: { $in: slugs } });
  const categoryBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
  const missing = slugs.filter((s) => !categoryBySlug[s]);
  if (missing.length) throw new Error(`Categories missing (${missing.join(', ')}). Run "npm run seed" first.`);

  // 2. Users, keyed by email. Existing users are left untouched (including their password).
  const users = {};
  let passwordHash;
  for (const def of DEMO_USERS) {
    let user = await User.findOne({ email: def.email });
    if (user) {
      if (user.role !== def.role) throw new Error(`${def.email} already exists with role "${user.role}", expected "${def.role}"`);
      summary.users.existing += 1;
    } else {
      passwordHash = passwordHash || (await bcrypt.hash(password, SALT_ROUNDS));
      user = await User.create({ name: def.name, email: def.email, passwordHash, role: def.role, providerProfile: def.providerProfile });
      summary.users.created += 1;
    }
    users[def.key] = user;
  }

  // 3. Services, keyed by provider + title.
  const services = {};
  for (const def of DEMO_SERVICES) {
    const provider = users[def.provider];
    let service = await Service.findOne({ provider: provider._id, title: def.title });
    if (service) {
      summary.services.existing += 1;
    } else {
      service = await Service.create({
        provider: provider._id, category: categoryBySlug[def.category]._id, title: def.title, description: def.description,
        price: def.price, priceUnit: def.priceUnit, location: def.location,
      });
      summary.services.created += 1;
    }
    services[def.key] = service;
  }

  // 4. Requests (keyed by service + customer + message) and their reviews (keyed by request).
  const reviewedServices = new Set();
  for (const def of DEMO_REQUESTS) {
    if (def.review && def.status !== 'completed') throw new Error(`Demo request ${def.key}: only completed requests can have a review`);
    const service = services[def.service];
    const customer = users[def.customer];
    const provider = users[DEMO_SERVICES.find((s) => s.key === def.service).provider];

    let request = await Request.findOne({ service: service._id, customer: customer._id, message: def.message });
    if (request) {
      summary.requests.existing += 1;
    } else {
      request = await Request.create(buildRequestPayload({ def, service, customer, provider }));
      summary.requests.created += 1;
    }

    if (def.review) {
      const existingReview = await Review.findOne({ request: request._id });
      if (existingReview) {
        summary.reviews.existing += 1;
      } else {
        await Review.create({ request: request._id, service: service._id, customer: customer._id, provider: provider._id, ...def.review });
        await Request.updateOne({ _id: request._id }, { reviewed: true });
        summary.reviews.created += 1;
      }
      reviewedServices.add(service._id);
    }
  }

  // 5. Ratings come from the real review service (avgRating / reviewCount on each reviewed service).
  for (const serviceId of reviewedServices) await recalcServiceRating(serviceId);

  return summary;
}

async function main() {
  assertSafeEnvironment(config);
  if (!config.mongoUri) throw new Error('MONGODB_URI is not set');
  validateDemoPassword(process.env.DEMO_PASSWORD);
  await connectDB();
  const summary = await runSeed({ password: process.env.DEMO_PASSWORD });

  console.log('\nDemo seed finished (created / already existed):');
  for (const [name, c] of Object.entries(summary)) console.log(`  ${name.padEnd(9)} ${c.created} / ${c.existing}`);
  console.log('\nDemo logins (password = DEMO_PASSWORD from backend/.env):');
  for (const u of DEMO_USERS) console.log(`  ${u.role.padEnd(9)} ${u.email}`);
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error('Demo seed failed:', err.message);
      process.exitCode = 1;
    })
    .finally(disconnectDB);
}

module.exports = { DEMO_USERS, DEMO_SERVICES, DEMO_REQUESTS, buildHistory, buildRequestPayload, validateDemoPassword, assertSafeEnvironment, runSeed };
