const router = require('express').Router();

// Each feature module registers its router here as it is built.
router.use('/health', require('./health.routes'));
router.use('/auth', require('./auth.routes'));
router.use('/categories', require('./category.routes'));
router.use('/services', require('./service.routes'));
router.use('/requests', require('./request.routes'));
router.use('/admin', require('./admin.routes'));

module.exports = router;
