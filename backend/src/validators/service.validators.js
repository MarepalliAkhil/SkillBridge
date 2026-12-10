const { z } = require('zod');
const { objectId, idParam, pagination } = require('./common');
const { PRICE_UNITS } = require('../models/Service');

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((u) => u === '' || /^https?:\/\/\S+$/i.test(u), 'Image must be an http(s) URL');

const serviceFields = z.object({
  category: objectId,
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(100),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  price: z.number({ message: 'Price must be a number' }).min(0, 'Price cannot be negative').max(10000000),
  priceUnit: z.enum(PRICE_UNITS).default('fixed'),
  location: z.string().trim().min(2, 'Location is required').max(100),
  imageUrl: httpUrl.optional(),
});

exports.create = { body: serviceFields };
exports.update = {
  params: idParam,
  // partial(): every field optional; priceUnit's default must not silently overwrite on update.
  body: serviceFields.partial().extend({ priceUnit: z.enum(PRICE_UNITS).optional(), isActive: z.boolean().optional() }),
};
exports.idOnly = { params: idParam };

exports.list = {
  query: z.object({
    q: z.string().trim().max(100).optional(),
    category: objectId.optional(),
    location: z.string().trim().max(100).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating']).default('newest'),
    ...pagination,
  }),
};
