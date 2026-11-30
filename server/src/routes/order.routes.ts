import { Router } from 'express';
import { OrderController } from '../controllers/order.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/export/csv', requireAuth, requireAdmin, OrderController.exportCSV);
router.get('/', requireAuth, OrderController.getOrders);
router.post('/', requireAuth, OrderController.createOrder);
router.get('/:id', requireAuth, OrderController.getOrderById);
router.patch('/:id/status', requireAuth, requireAdmin, OrderController.updateStatus);
router.patch('/:id/assign-shipper', requireAuth, requireAdmin, OrderController.assignShipper);

export default router;
