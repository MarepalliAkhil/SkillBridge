const { z } = require('zod');
const { idParam, pagination } = require('./common');

exports.create = {
  params: idParam,
  body: z.object({
    rating: z.number({ message: 'Rating must be a number' }).int('Rating must be a whole number').min(1).max(5),
    comment: z.string().trim().max(1000).optional(),
  }),
};

exports.listForService = {
  params: idParam,
  query: z.object({ ...pagination }),
};
