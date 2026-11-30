import { Router } from 'express';
import { ReviewController } from '../controllers/review.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', ReviewController.getReviews);
router.post('/', requireAuth, ReviewController.createReview);
router.delete('/:id', requireAuth, requireAdmin, ReviewController.deleteReview);

export default router;
