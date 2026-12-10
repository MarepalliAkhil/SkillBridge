const router = require('express').Router();
const ctrl = require('../controllers/request.controller');
const validate = require('../middleware/validate');
const v = require('../validators/request.validators');
const reviewCtrl = require('../controllers/review.controller');
const reviewV = require('../validators/review.validators');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);

router.post('/', restrictTo('customer'), validate(v.create), ctrl.create);
router.get('/mine', restrictTo('customer'), validate(v.list), ctrl.mine);
router.get('/incoming', restrictTo('provider'), validate(v.list), ctrl.incoming);
router.get('/:id', validate(v.idOnly), ctrl.getOne);
router.patch('/:id/status', validate(v.updateStatus), ctrl.updateStatus);

router.post('/:id/review', restrictTo('customer'), validate(reviewV.create), reviewCtrl.create);

module.exports = router;
