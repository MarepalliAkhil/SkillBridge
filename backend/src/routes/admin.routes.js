const router = require('express').Router();
const ctrl = require('../controllers/admin.controller');
const validate = require('../middleware/validate');
const v = require('../validators/admin.validators');
const { protect, restrictTo } = require('../middleware/auth');

// Everything under /admin requires an administrator.
router.use(protect, restrictTo('admin'));

router.get('/stats', ctrl.stats);
router.get('/users', validate(v.listUsers), ctrl.listUsers);
router.patch('/users/:id/status', validate(v.setStatus), ctrl.setUserStatus);
router.get('/services', validate(v.listServices), ctrl.listServices);
router.patch('/services/:id/status', validate(v.setStatus), ctrl.setServiceStatus);
router.get('/reviews', validate(v.listReviews), ctrl.listReviews);
router.delete('/reviews/:id', validate(v.idOnly), ctrl.deleteReview);

module.exports = router;
