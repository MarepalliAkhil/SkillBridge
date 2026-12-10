const router = require('express').Router();
const ctrl = require('../controllers/service.controller');
const validate = require('../middleware/validate');
const v = require('../validators/service.validators');
const reviewCtrl = require('../controllers/review.controller');
const reviewV = require('../validators/review.validators');
const { protect, optionalAuth, restrictTo } = require('../middleware/auth');

router.get('/', validate(v.list), ctrl.list);
// '/mine' must be declared before '/:id' so it is not treated as an id.
router.get('/mine', protect, restrictTo('provider'), ctrl.mine);
router.post('/', protect, restrictTo('provider'), validate(v.create), ctrl.create);
router.get('/:id', optionalAuth, validate(v.idOnly), ctrl.getOne);
router.get('/:id/reviews', validate(reviewV.listForService), reviewCtrl.listForService);
router.patch('/:id', protect, restrictTo('provider'), validate(v.update), ctrl.update);

module.exports = router;
