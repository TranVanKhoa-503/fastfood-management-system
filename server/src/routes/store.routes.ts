import { Router } from 'express';
import { StoreController } from '../controllers/store.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', StoreController.getStores);
router.post('/', requireAuth, requireAdmin, StoreController.createStore);
router.get('/:id', StoreController.getStoreById);
router.put('/:id', requireAuth, requireAdmin, StoreController.updateStore);
router.delete('/:id', requireAuth, requireAdmin, StoreController.deleteStore);

export default router;
