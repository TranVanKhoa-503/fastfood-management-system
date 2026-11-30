import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User, IUser } from '../models/User.js';
import { Customer, ICustomer } from '../models/Customer.js';
import { signAuthToken } from '../middleware/auth.js';
import { ENV } from '../config/env.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s().]{9,15}$/;

const formatUserResponse = (user: IUser, customer?: ICustomer | null) => {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    customerId: user.customerId ? user.customerId.toString() : undefined,
    phone: customer?.phone,
    address: customer?.address,
    totalSpent: customer?.totalSpent,
    orderCount: customer?.orderCount,
    createdAt: user.createdAt,
  };
};

export const ensureDefaultAccounts = async () => {
  try {
    // Drop legacy non-sparse username_1 unique index if present from older schemas
    try {
      const indexes = await User.collection.indexes();
      if (indexes.some((idx) => idx.name === 'username_1')) {
        await User.collection.dropIndex('username_1');
        console.log('[FastFood Auth] Dropped legacy username_1 index on users collection');
      }
    } catch {
      // Ignore if collection does not exist yet
    }

    const adminEmail = ENV.DEFAULT_ADMIN_EMAIL.trim().toLowerCase();
    const existingAdmin = await User.findOne({ email: adminEmail }).select('+passwordHash');
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(ENV.DEFAULT_ADMIN_PASSWORD, 10);
      await User.create({
        name: 'Admin Master',
        email: adminEmail,
        passwordHash,
        role: 'admin',
      });
      console.log(`[FastFood Auth] Created default admin account: ${adminEmail}`);
    } else if (!existingAdmin.passwordHash || !existingAdmin.name) {
      const passwordHash = await bcrypt.hash(ENV.DEFAULT_ADMIN_PASSWORD, 10);
      existingAdmin.name = existingAdmin.name || 'Admin Master';
      existingAdmin.passwordHash = existingAdmin.passwordHash || passwordHash;
      existingAdmin.role = 'admin';
      await existingAdmin.save();
      console.log(`[FastFood Auth] Synchronized default admin account: ${adminEmail}`);
    }

    const demoCustomerEmail = 'customer@fastfood.vn';
    const existingCustomerUser = await User.findOne({ email: demoCustomerEmail });
    if (!existingCustomerUser) {
      let customer = await Customer.findOne({ email: demoCustomerEmail });
      if (!customer) {
        customer = await Customer.create({
          name: 'Nguyễn Minh Anh',
          email: demoCustomerEmail,
          phone: '0912345678',
          address: '25 Tràng Tiền, Quận Hoàn Kiếm, Hà Nội',
        });
      }
      const passwordHash = await bcrypt.hash('Customer@123', 10);
      await User.create({
        name: customer.name,
        email: demoCustomerEmail,
        passwordHash,
        role: 'customer',
        customerId: customer._id,
      });
      console.log(`[FastFood Auth] Created default customer account: ${demoCustomerEmail}`);
    }
  } catch (error) {
    console.error('[FastFood Auth] Failed to ensure default accounts:', error);
  }
};

export class AuthController {
  static async register(req: Request, res: Response) {
    try {
      const { name, email, password, phone, address } = req.body ?? {};

      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Họ và tên phải có từ 2 đến 100 ký tự.',
        });
      }

      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Địa chỉ email không hợp lệ.',
        });
      }

      if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Mật khẩu phải có ít nhất 6 ký tự.',
        });
      }

      if (typeof phone !== 'string' || !PHONE_REGEX.test(phone.trim())) {
        return res.status(400).json({
          success: false,
          message: 'Số điện thoại không hợp lệ (9–15 ký tự).',
        });
      }

      if (typeof address !== 'string' || address.trim().length < 5 || address.trim().length > 300) {
        return res.status(400).json({
          success: false,
          message: 'Địa chỉ giao hàng phải có từ 5 đến 300 ký tự.',
        });
      }

      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.',
        });
      }

      // Link existing Customer by email or create a new Customer record
      let customer = await Customer.findOne({ email: normalizedEmail });
      if (!customer) {
        customer = await Customer.create({
          name: name.trim(),
          email: normalizedEmail,
          phone: phone.trim(),
          address: address.trim(),
        });
      } else {
        customer.name = name.trim();
        customer.phone = phone.trim();
        customer.address = address.trim();
        await customer.save();
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'customer',
        customerId: customer._id,
      });

      const token = signAuthToken({
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        name: user.name,
        customerId: customer._id.toString(),
      });

      res.status(201).json({
        success: true,
        data: {
          token,
          user: formatUserResponse(user, customer),
        },
      });
    } catch (error: any) {
      if (error?.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'Email này đã được sử dụng.',
        });
      }
      res.status(400).json({
        success: false,
        message: error?.message || 'Đăng ký thất bại.',
      });
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body ?? {};
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

      if (!normalizedEmail || typeof password !== 'string' || !password) {
        return res.status(400).json({
          success: false,
          message: 'Vui lòng nhập đầy đủ email và mật khẩu.',
        });
      }

      const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
      if (!user || !user.passwordHash) {
        return res.status(401).json({
          success: false,
          message: 'Email hoặc mật khẩu không chính xác.',
        });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Email hoặc mật khẩu không chính xác.',
        });
      }

      let customer: ICustomer | null = null;
      if (user.role === 'customer' && user.customerId) {
        customer = await Customer.findById(user.customerId);
      }

      const token = signAuthToken({
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        name: user.name,
        customerId: user.customerId ? user.customerId.toString() : undefined,
      });

      res.json({
        success: true,
        data: {
          token,
          user: formatUserResponse(user, customer),
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error?.message || 'Đăng nhập thất bại.',
      });
    }
  }

  static async me(req: Request, res: Response) {
    try {
      if (!req.user?.userId) {
        return res.status(401).json({
          success: false,
          message: 'Chưa xác thực người dùng.',
        });
      }

      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Tài khoản không còn tồn tại.',
        });
      }

      let customer: ICustomer | null = null;
      if (user.role === 'customer' && user.customerId) {
        customer = await Customer.findById(user.customerId);
      }

      res.json({
        success: true,
        data: {
          user: formatUserResponse(user, customer),
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error?.message || 'Không thể tải thông tin tài khoản.',
      });
    }
  }
}
