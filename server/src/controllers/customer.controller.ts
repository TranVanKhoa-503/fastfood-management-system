import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Customer } from '../models/Customer.js';
import { Order } from '../models/Order.js';
import { Review } from '../models/Review.js';
import { Shipper } from '../models/Shipper.js';
import { User } from '../models/User.js';
import { escapeRegex, parsePagination } from '../utils/query.js';

export class CustomerController {
  static async getCustomers(req: Request, res: Response) {
    try {
      const { search, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

      const query: Record<string, any> = {};
      if (search && (search as string).trim()) {
        const term = (search as string).trim();
        if (term.length > 100) return res.status(400).json({ success: false, message: 'Search text must be 100 characters or fewer' });
        const regex = new RegExp(escapeRegex(term), 'i');
        query.$or = [{ name: regex }, { email: regex }, { phone: regex }, { address: regex }];
      }

      const { page: p, limit: l, skip } = parsePagination(page as string | undefined, limit as string | undefined);
      const allowedSortFields = ['createdAt', 'name', 'email', 'totalSpent', 'orderCount'];
      const requestedSort = String(sortBy || 'createdAt');
      const safeSortBy = allowedSortFields.includes(requestedSort) ? requestedSort : 'createdAt';
      if (sortOrder && !['asc', 'desc'].includes(String(sortOrder))) {
        return res.status(400).json({ success: false, message: 'Sort order must be asc or desc' });
      }
      const sort: Record<string, 1 | -1> = { [safeSortBy]: sortOrder === 'asc' ? 1 : -1 };

      const [customers, total] = await Promise.all([
        Customer.find(query).sort(sort).skip(skip).limit(l),
        Customer.countDocuments(query),
      ]);

      res.json({
        success: true,
        data: {
          customers,
          pagination: {
            page: p,
            limit: l,
            total,
            totalPages: Math.ceil(total / l),
          },
        },
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  static async getCustomerById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: 'Invalid customer ID' });
      }

      const customer = await Customer.findById(id);
      if (!customer) {
        return res.status(404).json({ success: false, message: 'Customer not found' });
      }

      // Fetch customer's order history
      const orders = await Order.find({ customerId: id })
        .populate('storeId', 'name address')
        .populate('shipperId', 'fullName phone')
        .sort({ createdAt: -1 });

      res.json({
        success: true,
        data: {
          customer,
          orders,
        },
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  static async createCustomer(req: Request, res: Response) {
    try {
      const { name, email, phone, address } = req.body;
      if (![name, email, phone, address].every((value) => typeof value === 'string' && value.trim())) {
        return res.status(400).json({ success: false, message: 'All fields are required' });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const existing = await Customer.findOne({ email: normalizedEmail });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Email already exists' });
      }

      const customer = new Customer({
        name: String(name).trim(),
        email: normalizedEmail,
        phone: String(phone).trim(),
        address: String(address).trim(),
        totalSpent: 0,
        orderCount: 0,
      });

      await customer.save();
      res.status(201).json({ success: true, data: customer });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async updateCustomer(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: 'Invalid customer ID' });
      }

      const { name, email, phone, address } = req.body;
      const update: Record<string, string> = {};
      if (name !== undefined) update.name = String(name).trim();
      if (email !== undefined) update.email = String(email).trim().toLowerCase();
      if (phone !== undefined) update.phone = String(phone).trim();
      if (address !== undefined) update.address = String(address).trim();
      if (Object.values(update).some((value) => !value)) {
        return res.status(400).json({ success: false, message: 'Các trường thông tin khách hàng không được để trống.' });
      }
      if (update.email) {
        const [emailConflictCustomer, emailConflictUser] = await Promise.all([
          Customer.findOne({ email: update.email, _id: { $ne: id } }),
          User.findOne({ email: update.email, customerId: { $ne: id } }),
        ]);
        if (emailConflictCustomer || emailConflictUser) {
          return res.status(409).json({ success: false, message: 'Email này đã được sử dụng bởi tài khoản khác.' });
        }
      }
      const customer = await Customer.findByIdAndUpdate(
        id,
        update,
        { new: true, runValidators: true }
      );

      if (!customer) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy khách hàng.' });
      }

      // Keep linked User account in sync if name or email changed
      const userSync: Record<string, string> = {};
      if (update.name) userSync.name = update.name;
      if (update.email) userSync.email = update.email;
      if (Object.keys(userSync).length > 0) {
        await User.findOneAndUpdate({ customerId: id }, { $set: userSync });
      }

      res.json({ success: true, data: customer });
    } catch (error: any) {
      if (error?.code === 11000) {
        return res.status(409).json({ success: false, message: 'Email này đã tồn tại trong hệ thống.' });
      }
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async deleteCustomer(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const force = req.query.force === 'true';

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: 'ID khách hàng không hợp lệ.' });
      }

      const customer = await Customer.findById(id);
      if (!customer) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy khách hàng.' });
      }

      const customerOrders = await Order.find({ customerId: id }).select('_id shipperId status');
      if (customerOrders.length > 0 && !force) {
        return res.status(409).json({
          success: false,
          message: `Khách hàng đang có ${customerOrders.length} đơn hàng. Vui lòng xác nhận xóa kèm lịch sử đơn hàng.`,
        });
      }

      if (customerOrders.length > 0) {
        const orderIds = customerOrders.map((o) => o._id);
        const affectedShipperIds = Array.from(
          new Set(
            customerOrders
              .filter((o) => o.shipperId && !['delivered', 'cancelled'].includes(o.status))
              .map((o) => o.shipperId!.toString())
          )
        );

        await Promise.all([
          Review.deleteMany({ $or: [{ customerId: id }, { orderId: { $in: orderIds } }] }),
          Order.deleteMany({ customerId: id }),
        ]);

        // Release any shipper who no longer has active orders
        for (const shipperId of affectedShipperIds) {
          const remainingActive = await Order.countDocuments({
            shipperId: new mongoose.Types.ObjectId(shipperId),
            status: { $nin: ['delivered', 'cancelled'] },
          });
          if (remainingActive === 0) {
            await Shipper.findOneAndUpdate(
              { _id: shipperId, status: 'busy' },
              { $set: { status: 'available' } }
            );
          }
        }
      } else {
        await Review.deleteMany({ customerId: id });
      }

      await Promise.all([
        Customer.findByIdAndDelete(id),
        User.deleteOne({ customerId: id, role: 'customer' }),
      ]);

      res.json({ success: true, message: 'Xóa khách hàng thành công.' });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}
