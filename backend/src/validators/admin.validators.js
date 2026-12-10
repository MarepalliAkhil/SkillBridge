const { z } = require('zod');
const { idParam, pagination } = require('./common');
const { ROLES } = require('../models/User');

const boolString = z.enum(['true', 'false']).transform((v) => v === 'true');

exports.listUsers = {
  query: z.object({
    q: z.string().trim().max(100).optional(),
    role: z.enum(ROLES).optional(),
    isActive: boolString.optional(),
    ...pagination,
  }),
};

exports.listServices = {
  query: z.object({
    q: z.string().trim().max(100).optional(),
    isActive: boolString.optional(),
    ...pagination,
  }),
};

exports.listReviews = { query: z.object({ ...pagination }) };

exports.setStatus = {
  params: idParam,
  body: z.object({ isActive: z.boolean({ message: 'isActive must be true or false' }) }),
};

exports.idOnly = { params: idParam };
