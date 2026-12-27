import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import {
  DEFAULT_SETTINGS,
  DEMO_COUPONS,
  DEMO_MENU_ITEMS,
} from '../src/data/seedData.ts';
import type { Coupon, MenuItem, StaffMember, StaffRole, StoreSettings } from '../src/types/index.ts';

// Ephemeral fallback when SESSION_SECRET is unset (never hardcoded).
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const fromEnv = (process.env.SESSION_SECRET || '').trim();
  return fromEnv.length >= 16 ? fromEnv : EPHEMERAL_SESSION_SECRET;
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_ACCESS_PASSCODE || '').trim();
}

function getEnvAdminIdentifier(): string {
  return (process.env.ADMIN_IDENTIFIER || 'RAIHAN7478').trim().toUpperCase();
}

function getPaymentProviderKey(): string {
  return (process.env.PAYMENT_PROVIDER_KEY || '').trim();
}

function getPaymentProviderName(): string {
  return (process.env.PAYMENT_PROVIDER_NAME || '').trim();
}

// Constant-time string comparison using SHA-256 digests so buffer lengths always match.
function timingSafeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// Password hashing helpers using Node built-in scrypt (no plaintext storage)
function hashPassword(plain: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(plain, salt, 64);
  return { hash: derived.toString('hex'), salt: salt.toString('hex') };
}

function verifyPassword(plain: string, expectedHashHex: string, saltHex: string): boolean {
  try {
    const derived = crypto.scryptSync(plain, Buffer.from(saltHex, 'hex'), 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

// HMAC-SHA256 bearer session token
interface SessionPayload {
  sub: string;
  identifier: string;
  displayName: string;
  role: StaffRole;
  exp: number;
}

function signToken(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expected = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

interface StoredCredential {
  id: string;
  identifier: string;
  displayName: string;
  role: StaffRole;
  active: boolean;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  lastLoginAt?: string;
}

// Runtime store (persists for warm serverless instance lifetime or Express server process)
const serverState: {
  ownerClaimedHash: { hash: string; salt: string } | null;
  ownerIdentifierOverride: string | null;
  ownerDisplayName: string;
  staff: StoredCredential[];
  settings: StoreSettings;
  menuItems: MenuItem[];
  coupons: Coupon[];
  serverAudit: Array<{
    id: string;
    actorId: string;
    actorLabel: string;
    action: string;
    target: string;
    summary: string;
    createdAt: string;
  }>;
} = {
  ownerClaimedHash: null,
  ownerIdentifierOverride: null,
  ownerDisplayName: 'Kitchen Owner',
  staff: [],
  settings: { ...DEFAULT_SETTINGS },
  menuItems: DEMO_MENU_ITEMS.map((item) => ({ ...item })),
  coupons: DEMO_COUPONS.map((c) => ({ ...c })),
  serverAudit: [],
};

function getOwnerIdentifier(): string {
  return serverState.ownerIdentifierOverride || getEnvAdminIdentifier();
}

function recordServerAudit(actor: { id: string; label: string }, action: string, target: string, summary: string) {
  serverState.serverAudit.unshift({
    id: `srv-aud-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    actorId: actor.id,
    actorLabel: actor.label,
    action,
    target,
    summary,
    createdAt: new Date().toISOString(),
  });
  if (serverState.serverAudit.length > 200) {
    serverState.serverAudit.length = 200;
  }
}

function authStatus() {
  const envConfigured = getEnvPasscode().length > 0;
  const passwordClaimed = serverState.ownerClaimedHash !== null;
  const paymentKey = getPaymentProviderKey();
  const paymentName = getPaymentProviderName();
  return {
    envConfigured,
    passwordClaimed,
    needsSetup: !envConfigured && !passwordClaimed,
    paymentConfigured: paymentKey.length > 0,
    paymentProviderName: paymentName || (paymentKey ? 'Configured Provider' : 'Demo Mode'),
  };
}

interface AuthedRequest extends Request {
  staffSession?: SessionPayload;
}

function requireStaffAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Management sign-in required.' });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.staffSession = payload;
  next();
}

function requireOwnerRole(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.staffSession || req.staffSession.role !== 'owner') {
    res.status(403).json({ error: 'Owner permission required for access settings.' });
    return;
  }
  next();
}

// Simple in-memory rate limit for auth endpoints
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

// Zod schemas
const setupAdminSchema = z.object({
  identifier: z.string().trim().min(4).max(40).regex(/^[A-Za-z0-9_.\-]+$/),
  displayName: z.string().trim().min(2).max(80).default('Kitchen Owner'),
  password: z.string().min(8).max(128),
});

const loginAdminSchema = z.object({
  identifier: z.string().trim().min(2).max(80),
  password: z.string().min(1).max(128),
});

const quoteRequestSchema = z.object({
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1).max(128),
        quantity: z.number().int().min(1).max(50),
        selectedOptionIds: z.array(z.string().max(128)).max(30).default([]),
      }),
    )
    .min(1)
    .max(30),
  fulfillmentType: z.enum(['delivery', 'pickup']),
  couponCode: z.string().trim().max(40).optional().default(''),
});

const createStaffSchema = z.object({
  identifier: z.string().trim().min(3).max(40).regex(/^[A-Za-z0-9_.\-]+$/),
  displayName: z.string().trim().min(2).max(80),
  role: z.enum(['manager', 'kitchen', 'support']),
  password: z.string().min(8).max(128),
});

const updateSettingsSchema = z.object({
  brandName: z.string().trim().min(1).max(80).optional(),
  brandInitials: z.string().trim().min(1).max(4).optional(),
  heroTitle: z.string().trim().min(1).max(160).optional(),
  heroSubtitle: z.string().trim().min(1).max(320).optional(),
  language: z.enum(['en', 'bn', 'hi', 'ta', 'te', 'mr']).optional(),
  currencyCode: z.string().trim().min(1).max(8).optional(),
  currencySymbol: z.string().trim().min(1).max(8).optional(),
  taxRate: z.number().min(0).max(50).optional(),
  deliveryFee: z.number().min(0).max(5000).optional(),
  freeDeliveryThreshold: z.number().min(0).max(50000).optional(),
  serviceArea: z.string().trim().max(200).optional(),
  contactEmail: z.string().trim().max(180).optional(),
  contactPhone: z.string().trim().max(60).optional(),
  contactAddress: z.string().trim().max(260).optional(),
  openingHours: z.string().trim().max(180).optional(),
  deliveryEnabled: z.boolean().optional(),
  pickupEnabled: z.boolean().optional(),
  showOffersSection: z.boolean().optional(),
  showPopularSection: z.boolean().optional(),
});

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function calculateQuote(input: z.infer<typeof quoteRequestSchema>) {
  let subtotal = 0;
  const verifiedItems: Array<{
    menuItemId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }> = [];

  for (const reqItem of input.items) {
    const product = serverState.menuItems.find((m) => m.id === reqItem.menuItemId && !m.archived);
    if (!product) {
      throw new Error(`Item not found or unavailable: ${reqItem.menuItemId}`);
    }
    if (!product.available) {
      throw new Error(`${product.name} is currently unavailable.`);
    }

    let unitPrice = product.basePrice;
    const validOptionSet = new Set(reqItem.selectedOptionIds);
    for (const group of product.customizationGroups || []) {
      for (const opt of group.options) {
        if (validOptionSet.has(opt.id)) {
          if (!opt.available) {
            throw new Error(`Option "${opt.label}" for ${product.name} is currently unavailable.`);
          }
          unitPrice += opt.priceDelta;
        }
      }
    }
    unitPrice = Math.max(0, round2(unitPrice));
    const lineTotal = round2(unitPrice * reqItem.quantity);
    subtotal = round2(subtotal + lineTotal);
    verifiedItems.push({
      menuItemId: product.id,
      name: product.name,
      quantity: reqItem.quantity,
      unitPrice,
      lineTotal,
    });
  }

  let discount = 0;
  let appliedCoupon: string | null = null;
  let couponError: string | null = null;
  const normalizedCode = (input.couponCode || '').trim().toUpperCase();
  if (normalizedCode) {
    const coupon = serverState.coupons.find((c) => c.code.toUpperCase() === normalizedCode);
    if (!coupon || !coupon.active) {
      couponError = `Coupon "${normalizedCode}" is not valid or inactive.`;
    } else if (coupon.validUntil && new Date(coupon.validUntil).getTime() < Date.now()) {
      couponError = `Coupon "${normalizedCode}" has expired.`;
    } else if (coupon.maxUses !== undefined && coupon.usedCount >= coupon.maxUses) {
      couponError = `Coupon "${normalizedCode}" has reached its usage limit.`;
    } else if (subtotal < coupon.minOrder) {
      couponError = `Minimum order of ${serverState.settings.currencySymbol}${coupon.minOrder.toFixed(0)} required for ${coupon.code}.`;
    } else {
      discount =
        coupon.discountType === 'percent'
          ? round2(subtotal * (coupon.value / 100))
          : round2(Math.min(subtotal, coupon.value));
      appliedCoupon = coupon.code;
    }
  }

  const taxable = Math.max(0, round2(subtotal - discount));
  const tax = round2(taxable * (serverState.settings.taxRate / 100));
  const deliveryFee =
    input.fulfillmentType === 'delivery' &&
    serverState.settings.deliveryEnabled &&
    taxable < serverState.settings.freeDeliveryThreshold
      ? round2(serverState.settings.deliveryFee)
      : 0;
  const total = round2(taxable + tax + deliveryFee);

  return {
    subtotal,
    discount,
    appliedCoupon,
    couponError,
    tax,
    deliveryFee,
    total,
    freeDeliveryThreshold: serverState.settings.freeDeliveryThreshold,
    currencySymbol: serverState.settings.currencySymbol,
    taxRate: serverState.settings.taxRate,
    isServerVerified: true,
    verifiedItems,
  };
}

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  const jsonParser = express.json({ limit: '512kb' });
  app.use((req, res, next) => {
    // Vercel serverless runtime may pre-parse req.body before Express executes.
    const existingBody = (req as Request & { body?: unknown }).body;
    if (existingBody !== undefined && existingBody !== null && typeof existingBody === 'object' && !Buffer.isBuffer(existingBody)) {
      next();
      return;
    }
    if (typeof existingBody === 'string') {
      try {
        (req as Request & { body?: unknown }).body = existingBody.trim() ? JSON.parse(existingBody) : {};
        next();
      } catch {
        res.status(400).json({ error: 'Invalid JSON request body.' });
      }
      return;
    }
    jsonParser(req, res, next);
  });

  // Basic security headers (no X-Frame-Options to preserve preview iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Never cache API responses (especially auth/status endpoints)
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // ---- Public Health & Config Readiness ----
  app.get('/api/config/status', (_req, res) => {
    res.status(200).json(authStatus());
  });

  // ---- Server-Side Order Price Quote & Coupon Validation ----
  app.post('/api/orders/quote', (req, res) => {
    const parsed = quoteRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order quote request.' });
      return;
    }
    try {
      const quote = calculateQuote(parsed.data);
      res.status(200).json(quote);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate quote.' });
    }
  });

  // ---- Management Auth: First-Run Setup (locks itself once claimed or env configured) ----
  app.post('/api/auth/admin/setup', (req, res) => {
    const status = authStatus();
    if (!status.needsSetup) {
      res.status(403).json({
        error: 'Initial admin setup is already locked. Sign in with your configured credentials.',
      });
      return;
    }
    const parsed = setupAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Provide a valid identifier (4+ characters) and a password of at least 8 characters.',
      });
      return;
    }
    const { identifier, displayName, password } = parsed.data;
    const ownerId = identifier.toUpperCase();
    serverState.ownerIdentifierOverride = ownerId;
    serverState.ownerDisplayName = displayName;
    serverState.ownerClaimedHash = hashPassword(password);

    recordServerAudit(
      { id: 'owner-primary', label: displayName },
      'ADMIN_CLAIMED',
      ownerId,
      'Initial owner password claimed securely using scrypt hashing.',
    );

    const token = signToken({
      sub: 'owner-primary',
      identifier: ownerId,
      displayName: serverState.ownerDisplayName,
      role: 'owner',
      exp: Date.now() + 8 * 60 * 60 * 1000,
    });

    res.status(200).json({
      token,
      user: {
        id: 'owner-primary',
        identifier: ownerId,
        displayName: serverState.ownerDisplayName,
        role: 'owner' as StaffRole,
      },
      status: authStatus(),
    });
  });

  // ---- Management Auth: Sign In ----
  app.post('/api/auth/admin/login', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`login:${clientIp}`)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a minute and try again.' });
      return;
    }
    const parsed = loginAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter both your management identifier and password.' });
      return;
    }
    const inputId = parsed.data.identifier.trim().toUpperCase();
    const inputPassword = parsed.data.password;

    // 1. Check primary owner (env passcode ALWAYS overrides claimed fallback hash)
    const ownerId = getOwnerIdentifier();
    const envPasscode = getEnvPasscode();
    if (inputId === ownerId) {
      if (envPasscode.length === 0 && !serverState.ownerClaimedHash) {
        res.status(428).json({
          code: 'SETUP_REQUIRED',
          error: 'First-time owner sign-in: choose and confirm a strong password (8+ characters) to activate management access.',
        });
        return;
      }
      let valid = false;
      if (envPasscode.length > 0) {
        valid = timingSafeEqualString(inputPassword, envPasscode);
      } else if (serverState.ownerClaimedHash) {
        valid = verifyPassword(
          inputPassword,
          serverState.ownerClaimedHash.hash,
          serverState.ownerClaimedHash.salt,
        );
      }
      if (!valid) {
        res.status(401).json({ error: 'Invalid sign-in credentials.' });
        return;
      }
      const token = signToken({
        sub: 'owner-primary',
        identifier: ownerId,
        displayName: serverState.ownerDisplayName,
        role: 'owner',
        exp: Date.now() + 8 * 60 * 60 * 1000,
      });
      res.status(200).json({
        token,
        user: {
          id: 'owner-primary',
          identifier: ownerId,
          displayName: serverState.ownerDisplayName,
          role: 'owner' as StaffRole,
        },
      });
      return;
    }

    // 2. Check configured staff accounts
    const staff = serverState.staff.find((s) => s.identifier.toUpperCase() === inputId && s.active);
    if (!staff || !verifyPassword(inputPassword, staff.passwordHash, staff.passwordSalt)) {
      res.status(401).json({ error: 'Invalid sign-in credentials.' });
      return;
    }
    staff.lastLoginAt = new Date().toISOString();
    const token = signToken({
      sub: staff.id,
      identifier: staff.identifier,
      displayName: staff.displayName,
      role: staff.role,
      exp: Date.now() + 8 * 60 * 60 * 1000,
    });
    res.status(200).json({
      token,
      user: {
        id: staff.id,
        identifier: staff.identifier,
        displayName: staff.displayName,
        role: staff.role,
      },
    });
  });

  // ---- Verify active management bearer session ----
  app.get('/api/auth/admin/session', requireStaffAuth, (req: AuthedRequest, res) => {
    const s = req.staffSession!;
    res.status(200).json({
      user: {
        id: s.sub,
        identifier: s.identifier,
        displayName: s.displayName,
        role: s.role,
      },
      status: authStatus(),
    });
  });

  // ---- Protected Admin Routes ----
  app.post('/api/admin/catalog/sync', requireStaffAuth, (req: AuthedRequest, res) => {
    const body = (req.body || {}) as { menuItems?: MenuItem[]; coupons?: Coupon[]; settings?: StoreSettings };
    if (Array.isArray(body.menuItems) && body.menuItems.length <= 200) {
      serverState.menuItems = body.menuItems.filter(
        (m) => m && typeof m.id === 'string' && typeof m.basePrice === 'number' && m.basePrice >= 0,
      );
    }
    if (Array.isArray(body.coupons) && body.coupons.length <= 100) {
      serverState.coupons = body.coupons.filter(
        (c) => c && typeof c.code === 'string' && typeof c.value === 'number' && c.value >= 0,
      );
    }
    if (body.settings && typeof body.settings === 'object') {
      const parsed = updateSettingsSchema.safeParse(body.settings);
      if (parsed.success) {
        serverState.settings = {
          ...serverState.settings,
          ...parsed.data,
          updatedAt: new Date().toISOString(),
        };
      }
    }
    res.status(200).json({ ok: true });
  });

  app.get('/api/admin/staff', requireStaffAuth, (_req: AuthedRequest, res) => {
    const list: StaffMember[] = [
      {
        id: 'owner-primary',
        identifier: getOwnerIdentifier(),
        displayName: serverState.ownerDisplayName,
        role: 'owner',
        active: true,
        createdAt: '2026-12-23T00:00:00.000Z',
      },
      ...serverState.staff.map((s) => ({
        id: s.id,
        identifier: s.identifier,
        displayName: s.displayName,
        role: s.role,
        active: s.active,
        createdAt: s.createdAt,
        lastLoginAt: s.lastLoginAt,
      })),
    ];
    res.status(200).json({ staff: list, status: authStatus() });
  });

  app.post('/api/admin/staff', requireStaffAuth, requireOwnerRole, (req: AuthedRequest, res) => {
    const parsed = createStaffSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid staff account details. Password must be 8+ characters.' });
      return;
    }
    const normalizedId = parsed.data.identifier.toUpperCase();
    if (
      normalizedId === getOwnerIdentifier() ||
      serverState.staff.some((s) => s.identifier.toUpperCase() === normalizedId)
    ) {
      res.status(409).json({ error: 'That management identifier is already in use.' });
      return;
    }
    const { hash, salt } = hashPassword(parsed.data.password);
    const created: StoredCredential = {
      id: `staff-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      identifier: normalizedId,
      displayName: parsed.data.displayName,
      role: parsed.data.role,
      active: true,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
    };
    serverState.staff.push(created);
    recordServerAudit(
      { id: req.staffSession!.sub, label: req.staffSession!.displayName },
      'STAFF_ADDED',
      created.identifier,
      `Added ${created.role} account for ${created.displayName}.`,
    );
    res.status(201).json({
      member: {
        id: created.id,
        identifier: created.identifier,
        displayName: created.displayName,
        role: created.role,
        active: created.active,
        createdAt: created.createdAt,
      },
    });
  });

  app.patch('/api/admin/staff/:staffId', requireStaffAuth, requireOwnerRole, (req: AuthedRequest, res) => {
    const { staffId } = req.params;
    const member = serverState.staff.find((s) => s.id === staffId);
    if (!member) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') {
      member.active = req.body.active;
    }
    if (req.body?.role && ['manager', 'kitchen', 'support'].includes(req.body.role)) {
      member.role = req.body.role;
    }
    recordServerAudit(
      { id: req.staffSession!.sub, label: req.staffSession!.displayName },
      'STAFF_UPDATED',
      member.identifier,
      `Updated access: role=${member.role}, active=${member.active}.`,
    );
    res.status(200).json({ ok: true });
  });

  app.patch('/api/admin/owner-identifier', requireStaffAuth, requireOwnerRole, (req: AuthedRequest, res) => {
    const parsed = z
      .object({ identifier: z.string().trim().min(4).max(40).regex(/^[A-Za-z0-9_.\-]+$/) })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Identifier must be 4–40 letters, digits, or _ - .' });
      return;
    }
    const previous = getOwnerIdentifier();
    const nextId = parsed.data.identifier.toUpperCase();
    serverState.ownerIdentifierOverride = nextId;
    recordServerAudit(
      { id: req.staffSession!.sub, label: req.staffSession!.displayName },
      'IDENTIFIER_CHANGED',
      nextId,
      `Updated owner login identifier from ${previous} to ${nextId}.`,
    );
    res.status(200).json({ identifier: nextId });
  });

  app.get('/api/admin/audit', requireStaffAuth, (_req: AuthedRequest, res) => {
    res.status(200).json({ logs: serverState.serverAudit });
  });

  app.post('/api/admin/audit', requireStaffAuth, (req: AuthedRequest, res) => {
    const parsed = z
      .object({
        action: z.string().min(1).max(80),
        target: z.string().min(1).max(160),
        summary: z.string().min(1).max(400),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid audit entry.' });
      return;
    }
    recordServerAudit(
      { id: req.staffSession!.sub, label: req.staffSession!.displayName },
      parsed.data.action,
      parsed.data.target,
      parsed.data.summary,
    );
    res.status(201).json({ ok: true });
  });

  // Always return JSON for unmatched /api/* routes (never HTML)
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Ensure JSON body parse errors and unexpected server errors return JSON
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    const isApiRequest =
      req.path.startsWith('/api') || (req.originalUrl || '').startsWith('/api');
    if (!isApiRequest) {
      next(err);
      return;
    }
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    console.error('API error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  return app;
}
