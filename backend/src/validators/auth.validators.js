const { z } = require('zod');

const email = z.string().trim().toLowerCase().email('Invalid email address').max(100);

// bcrypt only uses the first 72 bytes, so cap the length.
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

exports.register = {
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
    email,
    password,
    // Admins can never self-register: only customer/provider are accepted.
    role: z.enum(['customer', 'provider'], { message: 'Role must be customer or provider' }),
  }),
};

exports.login = {
  body: z.object({
    email,
    password: z.string().min(1, 'Password is required').max(72),
  }),
};

exports.updateMe = {
  body: z.object({
    name: z.string().trim().min(2).max(60).optional(),
    providerProfile: z
      .object({
        bio: z.string().trim().max(500).optional(),
        location: z.string().trim().max(100).optional(),
        phone: z.string().trim().max(20).optional(),
      })
      .optional(),
  }),
};
