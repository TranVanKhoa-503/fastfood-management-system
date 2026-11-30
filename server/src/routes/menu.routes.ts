import { Router } from 'express';
import { MenuController } from '../controllers/menu.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', MenuController.getMenuItems);
router.post('/', requireAuth, requireAdmin, MenuController.createMenuItem);
router.get('/:id', MenuController.getMenuItemById);
router.put('/:id', requireAuth, requireAdmin, MenuController.updateMenuItem);
router.delete('/:id', requireAuth, requireAdmin, MenuController.deleteMenuItem);

export default router;
