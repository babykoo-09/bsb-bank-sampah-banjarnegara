'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  BSB_PAYMENT_CHANNELS,
  INITIAL_HERO_SLIDES,
  INITIAL_PARTNERS,
  INITIAL_PRODUCTS,
  INITIAL_SITE_METRICS,
} from '../data/bsbInitialData';
import {
  getInMemoryAuthHeaders,
  isExpressBackendAvailable,
  setInMemorySessionToken,
} from '../lib/apiClient';
import {
  changeMockPassword,
  DEMO_QUICK_ACCOUNTS,
  getActiveSessionProfile,
  getSafePortalUsers,
  loginQuickAccount,
  loginWithMockCredentials,
  mockAddDistribution,
  mockAddLedgerEntry,
  mockAddProductionBatch,
  mockAddRawMaterial,
  mockApplyHardwareTelemetry,
  mockCancelBuyerOrder,
  mockConfirmOrderPaymentStaff,
  mockConfirmPaymentTransaction,
  mockCreateBuyerOrder,
  mockCreateHousingDeposit,
  mockCreatePaymentTransaction,
  mockCreateWorkerStaff,
  mockDeleteCancelledOrder,
  mockDeleteHousingDeposit,
  mockDeleteProduct,
  mockDeleteWorkerAdmin,
  mockPayBillTransaction,
  mockPayHousingIncentive,
  mockPollIotDeviceTelemetry,
  mockRecordEquipmentCheck,
  mockRegisterIotDevice,
  mockResetHeroSlides,
  mockResetPaymentConfig,
  mockSaveHeroSlides,
  mockSaveProduct,
  mockSubmitOrderPayment,
  mockSubmitPublicWorker,
  mockUpdateHousingDepositStaff,
  mockUpdateHousingIncentiveStatus,
  mockUpdateIotDeviceConnection,
  mockUpdateOrderStatusStaff,
  mockUpdatePaymentConfig,
  mockUpdateVisitStatus,
  mockUpdateWorkerStaff,
  mockVerifyWorkerStaff,
  readMockDatabase,
  registerMockAccount,
  resetAllMockData,
  setActiveSessionUid,
  updateMockProfile,
} from '../lib/localMockStore';
import {
  changePasswordSupabase,
  isSupabaseConfigured,
  signInWithEmailSupabase,
  signInWithGoogleSupabase,
  signOutSupabase,
  signUpWithEmailSupabase,
  supabase,
  type SupabaseAuthUser,
} from '../lib/supabase';
import {
  sbAddDistribution,
  sbAddLedgerEntry,
  sbAddProductionBatch,
  sbAddRawStock,
  sbApplyHardwareTelemetry,
  sbCancelOrder,
  sbConfirmOrderPayment,
  sbConfirmPaymentTransaction,
  sbCreateHousingDeposit,
  sbCreateOrder,
  sbCreatePaymentTransaction,
  sbCreateWorkerStaff,
  sbDeleteCancelledOrder,
  sbDeleteHousingDeposit,
  sbDeleteProduct,
  sbDeleteWorkerAdmin,
  sbLoadPublicData,
  sbLoadUserScopedData,
  sbPayBillTransaction,
  sbPayHousingIncentive,
  sbPollIotDeviceTelemetry,
  sbRecordEquipmentCheck,
  sbRegisterIotDevice,
  sbResetHeroSlides,
  sbResetPaymentConfig,
  sbSaveHeroSlides,
  sbSaveProduct,
  sbSeedDemoData,
  sbSubmitOrderPayment,
  sbSubmitPublicWorker,
  sbSyncUser,
  sbUpdateHousingIncentiveStatus,
  sbUpdateIotDeviceConnection,
  sbUpdateOrderStatus,
  sbUpdatePaymentConfig,
  sbUpdateUserProfile,
  sbUpdateVisitStatus,
  sbUpdateWorkerStaff,
  sbVerifyHousingDeposit,
  type HardwareTelemetryPayload,
  type PortalStatePayload,
  type PublicBootstrapPayload,
  type RecordEquipmentCheckInput,
  type RegisterIotDeviceInput,
  type UpdateIotDeviceConnectionPatch,
  type UpdateProfilePayload,
  type VerifyHousingDepositInput,
  type WorkerInputPayload,
} from '../lib/supabaseStore';
import type {
  BsbWorker,
  Distribution,
  FinancialLedgerEntry,
  HeroSlide,
  HousingDeposit,
  IncentivePaymentStatus,
  IoTDeviceTelemetry,
  Order,
  OrderStatus,
  Partner,
  PaymentChannelSettings,
  PaymentDirection,
  PaymentMethod,
  PaymentTransaction,
  Product,
  ProductionBatch,
  ProductionEquipmentCheck,
  RawMaterialStock,
  SiteMetric,
  UserProfile,
  UserRole,
  VisitBooking,
  VisitStatus,
} from '../types/bsb';

export type PortalTarget = 'buyer' | 'perumahan' | 'staff';
export type StorageBackendMode = 'supabase' | 'server' | 'local';

const EXPRESS_SESSION_STORAGE_KEY = 'bsb_express_session_token_v1';

export interface RegisterAccountPayload {
  displayName: string;
  email: string;
  password: string;
  role: 'pembeli' | 'perumahan';
  phone?: string;
  address?: string;
}

interface BsbPlatformContextValue {
  authReady: boolean;
  isSupabaseActive: boolean;
  storageBackend: StorageBackendMode;
  userProfile: UserProfile | null;
  demoMode: 'buyer' | 'perumahan' | null;
  isSigningIn: boolean;
  authError: string;
  clearAuthError: () => void;
  preselectedProductId: string | null;
  setPreselectedProductId: (id: string | null) => void;

  // Public Data
  products: Product[];
  partners: Partner[];
  metrics: SiteMetric;
  heroSlides: HeroSlide[];
  reloadPublicData: () => Promise<void>;

  // Auth & Store actions
  signInWithGooglePortal: (
    preferredRole?: 'pembeli' | 'perumahan',
  ) => Promise<void>;
  loginQuickRole: (role: UserRole) => Promise<UserProfile>;
  loginWithPassword: (email: string, password: string) => Promise<UserProfile>;
  registerLocalAccount: (
    payload: RegisterAccountPayload,
  ) => Promise<UserProfile>;
  changeCurrentPassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
  setAdminPreviewPortal: (target: 'buyer' | 'perumahan' | null) => void;
  signOutPortal: () => Promise<void>;
  updateCurrentProfile: (payload: UpdateProfilePayload) => Promise<UserProfile>;
  resetDemoData: () => Promise<void>;

  // Buyer data & actions
  buyerOrders: Order[];
  createOrder: (
    order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>;
  cancelOrder: (orderId: string) => Promise<void>;
  deleteCancelledOrder: (orderId: string) => Promise<void>;

  // Perumahan data & actions
  housingDeposits: HousingDeposit[];
  submitHousingDeposit: (
    deposit: Omit<
      HousingDeposit,
      | 'id'
      | 'verifiedWeightKg'
      | 'actualUnitPriceRp'
      | 'actualValueRp'
      | 'incentivePaymentStatus'
      | 'adminNotes'
      | 'createdAt'
      | 'updatedAt'
    >,
  ) => Promise<HousingDeposit>;
  deleteHousingDeposit: (depositId: string) => Promise<void>;

  // Admin & Sekretaris workspace
  adminProducts: Product[];
  adminOrders: Order[];
  adminVisits: VisitBooking[];
  adminRawStocks: RawMaterialStock[];
  adminBatches: ProductionBatch[];
  adminDistributions: Distribution[];
  adminLedger: FinancialLedgerEntry[];
  adminHousingDeposits: HousingDeposit[];
  adminPayments: PaymentTransaction[];
  adminIotDevices: IoTDeviceTelemetry[];
  adminEquipmentChecks: ProductionEquipmentCheck[];
  adminHeroSlides: HeroSlide[];
  adminWorkers: BsbWorker[];
  saveHeroSlides: (slides: HeroSlide[]) => Promise<HeroSlide[]>;
  resetHeroSlides: () => Promise<HeroSlide[]>;
  submitPublicWorker: (input: WorkerInputPayload) => Promise<BsbWorker>;
  createWorkerStaff: (input: WorkerInputPayload) => Promise<BsbWorker>;
  updateWorkerStaff: (
    workerId: string,
    patch: Partial<WorkerInputPayload>,
  ) => Promise<BsbWorker>;
  verifyWorkerStaff: (workerId: string) => Promise<BsbWorker>;
  deleteWorkerAdmin: (workerId: string) => Promise<void>;
  buyerPayments: PaymentTransaction[];
  housingPayments: PaymentTransaction[];
  paymentConfig: PaymentChannelSettings;
  portalUsers: UserProfile[];
  needsInitialSeed: boolean;
  adminLoaded: boolean;
  reloadAdminData: () => Promise<PortalStatePayload | null | void>;
  seedDatabase: () => Promise<void>;

  saveProduct: (product: Product) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  addRawStock: (
    entry: Omit<RawMaterialStock, 'id' | 'createdAt'>,
  ) => Promise<void>;
  addProductionBatch: (
    batch: Omit<ProductionBatch, 'id' | 'createdAt'>,
  ) => Promise<void>;
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    notes?: string,
  ) => Promise<void>;
  submitOrderPayment: (
    orderId: string,
    payload: {
      method: PaymentMethod;
      referenceNumber?: string;
      detail?: string;
      proofImageUrl?: string;
    },
  ) => Promise<void>;
  confirmOrderPayment: (
    orderId: string,
    decision: 'terkonfirmasi' | 'ditolak',
    notes?: string,
  ) => Promise<void>;
  createPaymentTransaction: (payload: {
    direction: PaymentDirection;
    payerId: string;
    payerName: string;
    recipientId: string;
    recipientName: string;
    relatedType: PaymentTransaction['relatedType'];
    relatedId?: string;
    relatedCode?: string;
    description: string;
    amount: number;
    method: PaymentMethod;
    accountInfo?: string;
    referenceNumber?: string;
    proofImageUrl?: string;
    status: PaymentTransaction['status'];
    notes?: string;
  }) => Promise<PaymentTransaction>;
  payBillTransaction: (
    paymentId: string,
    payload: {
      method: PaymentMethod;
      accountInfo?: string;
      referenceNumber?: string;
      proofImageUrl?: string;
      notes?: string;
    },
  ) => Promise<void>;
  confirmPaymentTransaction: (
    paymentId: string,
    decision: 'terkonfirmasi' | 'ditolak',
    notes?: string,
  ) => Promise<void>;
  payHousingIncentive: (
    depositId: string,
    payload: {
      method: PaymentMethod;
      accountInfo?: string;
      referenceNumber?: string;
      proofImageUrl?: string;
      notes?: string;
    },
  ) => Promise<void>;
  updateVisitStatus: (
    bookingId: string,
    status: VisitStatus,
    adminNotes?: string,
  ) => Promise<void>;
  addDistribution: (
    dist: Omit<Distribution, 'id' | 'createdAt'>,
  ) => Promise<void>;
  addLedgerEntry: (
    entry: Omit<FinancialLedgerEntry, 'id' | 'createdAt'>,
  ) => Promise<void>;
  verifyHousingDeposit: (
    deposit: HousingDeposit,
    input: VerifyHousingDepositInput,
  ) => Promise<{ alreadyVerified?: boolean }>;
  updateHousingIncentiveStatus: (
    depositId: string,
    paymentStatus: IncentivePaymentStatus,
  ) => Promise<void>;
  updatePaymentConfig: (
    config: Partial<PaymentChannelSettings>,
  ) => Promise<PaymentChannelSettings>;
  resetPaymentConfig: () => Promise<PaymentChannelSettings>;
  recordEquipmentCheck: (
    input: RecordEquipmentCheckInput,
  ) => Promise<ProductionEquipmentCheck>;
  pollIotDeviceTelemetry: (
    deviceId: string,
    patch?: Partial<
      Pick<
        IoTDeviceTelemetry,
        | 'status'
        | 'reactorTempC'
        | 'condenserTempC'
        | 'burnerTempC'
        | 'pressureBar'
        | 'currentMaterialType'
        | 'currentInputWeightKg'
        | 'cleanOutputLiters'
        | 'dirtyOutputLiters'
        | 'reprocessOutputLiters'
        | 'residueKg'
        | 'isOnline'
      >
    >,
  ) => Promise<IoTDeviceTelemetry>;
  registerIotDevice: (
    input: RegisterIotDeviceInput,
  ) => Promise<IoTDeviceTelemetry>;
  updateIotDeviceConnection: (
    deviceId: string,
    patch: UpdateIotDeviceConnectionPatch,
  ) => Promise<IoTDeviceTelemetry>;
  applyHardwareTelemetry: (
    deviceCode: string,
    payload: HardwareTelemetryPayload,
  ) => Promise<{
    device: IoTDeviceTelemetry;
    createdCheck?: ProductionEquipmentCheck;
  }>;
}

const BsbPlatformContext = createContext<BsbPlatformContextValue | null>(null);

function formatAuthErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message;
    const lower = msg.toLowerCase();
    if (lower.includes('invalid login credentials')) {
      return 'Email atau password tidak sesuai.';
    }
    if (lower.includes('email not confirmed')) {
      return 'Email belum dikonfirmasi. Cek kotak masuk Anda atau nonaktifkan "Confirm email" di Supabase Auth.';
    }
    if (lower.includes('user already registered')) {
      return 'Email sudah terdaftar di Supabase Auth. Silakan masuk dengan password Anda.';
    }
    if (lower.includes('row-level security policy')) {
      return 'Kebijakan RLS Supabase belum mengizinkan akses profil. Jalankan ulang supabase/schema.sql di SQL Editor Supabase.';
    }
    return msg;
  }
  return 'Terjadi kesalahan autentikasi.';
}

async function apiJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = getInMemoryAuthHeaders(
    init.body
      ? {
          'Content-Type': 'application/json',
          ...(init.headers as Record<string, string> | undefined),
        }
      : (init.headers as Record<string, string> | undefined),
  );
  const res = await fetch(url, { ...init, headers });
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
  } & T;
  if (!res.ok || json.ok === false) {
    throw new Error(json.error || `Permintaan gagal (${res.status}).`);
  }
  return json;
}

function buildLocalPortalPayload(profile: UserProfile): PortalStatePayload {
  const snap = readMockDatabase();
  const isStaff = profile.role === 'admin' || profile.role === 'sekretaris';
  const isAdmin = profile.role === 'admin';
  return {
    userProfile: profile,
    products: snap.products,
    partners: snap.partners,
    metrics: snap.metrics,
    heroSlides: snap.heroSlides,
    paymentConfig: snap.paymentConfig,
    needsInitialSeed: false,
    buyerOrders: snap.orders.filter((o) => o.buyerId === profile.uid),
    housingDeposits: snap.housingDeposits.filter(
      (d) => d.housingUnitId === profile.uid,
    ),
    buyerPayments: snap.payments.filter(
      (p) =>
        p.payerId === profile.uid && p.direction === 'pembeli_ke_bsb',
    ),
    housingPayments: snap.payments.filter(
      (p) =>
        p.payerId === profile.uid || p.recipientId === profile.uid,
    ),
    adminProducts: isStaff ? snap.products : [],
    adminOrders: isStaff ? snap.orders : [],
    adminVisits: isStaff ? snap.visits : [],
    adminRawStocks: isStaff ? snap.rawStocks : [],
    adminBatches: isStaff ? snap.batches : [],
    adminDistributions: isStaff ? snap.distributions : [],
    adminLedger: isStaff ? snap.ledger : [],
    adminHousingDeposits: isStaff ? snap.housingDeposits : [],
    adminPayments: isStaff ? snap.payments : [],
    adminIotDevices: isStaff ? snap.iotDevices : [],
    adminEquipmentChecks: isStaff ? snap.equipmentChecks : [],
    adminHeroSlides: snap.heroSlides,
    adminWorkers: isStaff ? snap.workers : [],
    portalUsers: isAdmin ? getSafePortalUsers() : [],
  };
}

export const BsbPlatformProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [storageBackend, setStorageBackend] = useState<StorageBackendMode>(
    isSupabaseConfigured ? 'supabase' : 'server',
  );
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [adminPreviewPortal, setAdminPreviewPortalState] = useState<
    'buyer' | 'perumahan' | null
  >(null);
  const [portalUsers, setPortalUsers] = useState<UserProfile[]>([]);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [preselectedProductId, setPreselectedProductId] = useState<
    string | null
  >(null);

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [partners, setPartners] = useState<Partner[]>(INITIAL_PARTNERS);
  const [metrics, setMetrics] = useState<SiteMetric>(INITIAL_SITE_METRICS);
  const [heroSlides, setHeroSlides] =
    useState<HeroSlide[]>(INITIAL_HERO_SLIDES);
  const [paymentConfig, setPaymentConfig] =
    useState<PaymentChannelSettings>(BSB_PAYMENT_CHANNELS);
  const [needsInitialSeed, setNeedsInitialSeed] = useState(false);

  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [housingDeposits, setHousingDeposits] = useState<HousingDeposit[]>([]);
  const [buyerPayments, setBuyerPayments] = useState<PaymentTransaction[]>([]);
  const [housingPayments, setHousingPayments] = useState<PaymentTransaction[]>(
    [],
  );

  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminVisits, setAdminVisits] = useState<VisitBooking[]>([]);
  const [adminRawStocks, setAdminRawStocks] = useState<RawMaterialStock[]>([]);
  const [adminBatches, setAdminBatches] = useState<ProductionBatch[]>([]);
  const [adminDistributions, setAdminDistributions] = useState<Distribution[]>(
    [],
  );
  const [adminLedger, setAdminLedger] = useState<FinancialLedgerEntry[]>([]);
  const [adminHousingDeposits, setAdminHousingDeposits] = useState<
    HousingDeposit[]
  >([]);
  const [adminPayments, setAdminPayments] = useState<PaymentTransaction[]>([]);
  const [adminIotDevices, setAdminIotDevices] = useState<IoTDeviceTelemetry[]>(
    [],
  );
  const [adminEquipmentChecks, setAdminEquipmentChecks] = useState<
    ProductionEquipmentCheck[]
  >([]);
  const [adminHeroSlides, setAdminHeroSlides] =
    useState<HeroSlide[]>(INITIAL_HERO_SLIDES);
  const [adminWorkers, setAdminWorkers] = useState<BsbWorker[]>([]);

  const userProfileRef = useRef<UserProfile | null>(null);
  const manualSignInActiveRef = useRef(false);
  const pendingPreferredRoleRef = useRef<'pembeli' | 'perumahan' | undefined>(
    undefined,
  );

  useEffect(() => {
    userProfileRef.current = userProfile;
  }, [userProfile]);

  const applyPublicPayload = useCallback((data: PublicBootstrapPayload) => {
    setProducts(data.products);
    setPartners(data.partners);
    setMetrics(data.metrics);
    setHeroSlides(data.heroSlides);
    setPaymentConfig(data.paymentConfig);
    setNeedsInitialSeed(data.needsInitialSeed);
  }, []);

  const applyPortalPayload = useCallback(
    (st: PortalStatePayload) => {
      applyPublicPayload(st);
      setUserProfile(st.userProfile);
      setBuyerOrders(st.buyerOrders ?? []);
      setHousingDeposits(st.housingDeposits ?? []);
      setBuyerPayments(st.buyerPayments ?? []);
      setHousingPayments(st.housingPayments ?? []);
      setAdminProducts(st.adminProducts ?? []);
      setAdminOrders(st.adminOrders ?? []);
      setAdminVisits(st.adminVisits ?? []);
      setAdminRawStocks(st.adminRawStocks ?? []);
      setAdminBatches(st.adminBatches ?? []);
      setAdminDistributions(st.adminDistributions ?? []);
      setAdminLedger(st.adminLedger ?? []);
      setAdminHousingDeposits(st.adminHousingDeposits ?? []);
      setAdminPayments(st.adminPayments ?? []);
      setAdminIotDevices(st.adminIotDevices ?? []);
      setAdminEquipmentChecks(st.adminEquipmentChecks ?? []);
      setAdminHeroSlides(st.adminHeroSlides ?? st.heroSlides);
      setAdminWorkers(st.adminWorkers ?? []);
      setPortalUsers(st.portalUsers ?? []);
    },
    [applyPublicPayload],
  );

  const clearProtectedState = useCallback(() => {
    setUserProfile(null);
    setAdminPreviewPortalState(null);
    setPortalUsers([]);
    setBuyerOrders([]);
    setHousingDeposits([]);
    setBuyerPayments([]);
    setHousingPayments([]);
    setAdminProducts([]);
    setAdminOrders([]);
    setAdminVisits([]);
    setAdminRawStocks([]);
    setAdminBatches([]);
    setAdminDistributions([]);
    setAdminLedger([]);
    setAdminHousingDeposits([]);
    setAdminPayments([]);
    setAdminIotDevices([]);
    setAdminEquipmentChecks([]);
    setAdminWorkers([]);
  }, []);

  const resolveNonSupabaseMode = useCallback(async (): Promise<'server' | 'local'> => {
    const serverUp = await isExpressBackendAvailable();
    const mode: 'server' | 'local' = serverUp ? 'server' : 'local';
    setStorageBackend(mode);
    return mode;
  }, []);

  const reloadPublicData = useCallback(async () => {
    if (isSupabaseConfigured) {
      setStorageBackend('supabase');
      const data = await sbLoadPublicData();
      applyPublicPayload(data);
      return;
    }
    const mode = await resolveNonSupabaseMode();
    if (mode === 'local') {
      const snap = readMockDatabase();
      applyPublicPayload({
        products: snap.products,
        partners: snap.partners,
        metrics: snap.metrics,
        heroSlides: snap.heroSlides,
        paymentConfig: snap.paymentConfig,
        needsInitialSeed: false,
      });
      return;
    }
    const res = await apiJson<
      { data?: PublicBootstrapPayload } & Partial<PublicBootstrapPayload>
    >('/api/public/bootstrap');
    const payload = res.data ?? res;
    applyPublicPayload({
      products: payload.products ?? INITIAL_PRODUCTS,
      partners: payload.partners ?? INITIAL_PARTNERS,
      metrics: payload.metrics ?? INITIAL_SITE_METRICS,
      heroSlides: payload.heroSlides ?? INITIAL_HERO_SLIDES,
      paymentConfig: payload.paymentConfig ?? BSB_PAYMENT_CHANNELS,
      needsInitialSeed: false,
    });
  }, [applyPublicPayload, resolveNonSupabaseMode]);

  const syncPortalState = useCallback(
    async (profileOverride?: UserProfile): Promise<PortalStatePayload | null> => {
      const targetProfile = profileOverride ?? userProfileRef.current;
      if (!targetProfile) {
        await reloadPublicData().catch(() => undefined);
        return null;
      }
      if (isSupabaseConfigured) {
        const st = await sbLoadUserScopedData(targetProfile);
        applyPortalPayload(st);
        return st;
      }
      const mode = await resolveNonSupabaseMode();
      if (mode === 'local') {
        const st = buildLocalPortalPayload(targetProfile);
        applyPortalPayload(st);
        return st;
      }
      const res = await apiJson<{ state: PortalStatePayload }>('/api/portal/state');
      const st: PortalStatePayload = {
        ...res.state,
        needsInitialSeed: false,
      };
      applyPortalPayload(st);
      return st;
    },
    [applyPortalPayload, reloadPublicData, resolveNonSupabaseMode],
  );

  const hydrateFromSupabaseUser = useCallback(
    async (
      sbUser: SupabaseAuthUser,
      preferredRole?: 'pembeli' | 'perumahan',
    ): Promise<UserProfile> => {
      const profile = await sbSyncUser(sbUser, preferredRole);
      const state = await sbLoadUserScopedData(profile);
      applyPortalPayload(state);
      return profile;
    },
    [applyPortalPayload],
  );

  useEffect(() => {
    let active = true;

    if (isSupabaseConfigured && supabase) {
      setStorageBackend('supabase');
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!active) return;
        if (manualSignInActiveRef.current) return;
        try {
          if (session?.user) {
            setInMemorySessionToken(session.access_token);
            await hydrateFromSupabaseUser(
              session.user,
              pendingPreferredRoleRef.current,
            );
            pendingPreferredRoleRef.current = undefined;
          } else {
            setInMemorySessionToken(null);
            clearProtectedState();
            await reloadPublicData().catch(() => undefined);
          }
        } catch (err) {
          if (active) {
            setAuthError(formatAuthErrorMessage(err));
          }
        } finally {
          if (active) {
            setAuthReady(true);
          }
        }
      });

      void supabase.auth.getSession().then(async ({ data }) => {
        if (!active) return;
        try {
          if (data.session?.user) {
            setInMemorySessionToken(data.session.access_token);
            await hydrateFromSupabaseUser(data.session.user);
          } else {
            await reloadPublicData().catch(() => undefined);
          }
        } catch (err) {
          if (active) {
            setAuthError(formatAuthErrorMessage(err));
          }
        } finally {
          if (active) {
            setAuthReady(true);
          }
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

    // Fallback: Express API (if /api/health responds) or browser localStorage (static Vercel)
    void (async () => {
      try {
        const mode = await resolveNonSupabaseMode();
        if (!active) return;

        if (mode === 'local') {
          const activeLocal = getActiveSessionProfile();
          if (activeLocal) {
            applyPortalPayload(buildLocalPortalPayload(activeLocal));
          } else {
            await reloadPublicData().catch(() => undefined);
          }
          setAuthReady(true);
          return;
        }

        const storedToken =
          typeof window !== 'undefined'
            ? window.localStorage.getItem(EXPRESS_SESSION_STORAGE_KEY)
            : null;
        if (storedToken) {
          setInMemorySessionToken(storedToken);
          try {
            const me = await apiJson<{ profile: UserProfile }>('/api/auth/me');
            if (!active) return;
            const stRes = await apiJson<{ state: PortalStatePayload }>(
              '/api/portal/state',
            );
            if (!active) return;
            applyPortalPayload({
              ...stRes.state,
              userProfile: me.profile,
              needsInitialSeed: false,
            });
            setAuthReady(true);
            return;
          } catch {
            setInMemorySessionToken(null);
            if (typeof window !== 'undefined') {
              window.localStorage.removeItem(EXPRESS_SESSION_STORAGE_KEY);
            }
          }
        }
        await reloadPublicData().catch(() => undefined);
      } finally {
        if (active) {
          setAuthReady(true);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [
    applyPortalPayload,
    clearProtectedState,
    hydrateFromSupabaseUser,
    reloadPublicData,
    resolveNonSupabaseMode,
  ]);

  const demoMode: 'buyer' | 'perumahan' | null =
    userProfile?.role === 'admin' ? adminPreviewPortal : null;

  const setAdminPreviewPortal = useCallback(
    (target: 'buyer' | 'perumahan' | null) => {
      if (userProfileRef.current?.role !== 'admin') {
        setAdminPreviewPortalState(null);
        return;
      }
      setAdminPreviewPortalState(target);
    },
    [],
  );

  const signInWithGooglePortal = async (
    preferredRole?: 'pembeli' | 'perumahan',
  ): Promise<void> => {
    setAuthError('');
    if (!isSupabaseConfigured) {
      const msg =
        'Login Google OAuth aktif setelah VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY dikonfigurasi.';
      setAuthError(msg);
      throw new Error(msg);
    }
    setIsSigningIn(true);
    pendingPreferredRoleRef.current = preferredRole;
    try {
      await signInWithGoogleSupabase();
    } catch (err) {
      const msg = formatAuthErrorMessage(err);
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const loginWithPassword = async (
    email: string,
    password: string,
  ): Promise<UserProfile> => {
    setAuthError('');
    setIsSigningIn(true);
    manualSignInActiveRef.current = true;
    try {
      if (isSupabaseConfigured) {
        const sbUser = await signInWithEmailSupabase(email, password);
        const session = await supabase?.auth.getSession();
        setInMemorySessionToken(session?.data.session?.access_token ?? null);
        const profile = await hydrateFromSupabaseUser(sbUser);
        if (profile.role !== 'admin') {
          setAdminPreviewPortalState(null);
        }
        setAuthReady(true);
        return profile;
      }

      const mode = await resolveNonSupabaseMode();
      if (mode === 'local') {
        const profile = loginWithMockCredentials(email, password);
        applyPortalPayload(buildLocalPortalPayload(profile));
        if (profile.role !== 'admin') {
          setAdminPreviewPortalState(null);
        }
        setAuthReady(true);
        return profile;
      }

      const res = await apiJson<{ profile: UserProfile; token: string }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        },
      );
      setInMemorySessionToken(res.token);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(EXPRESS_SESSION_STORAGE_KEY, res.token);
      }
      const stRes = await apiJson<{ state: PortalStatePayload }>(
        '/api/portal/state',
      );
      applyPortalPayload({
        ...stRes.state,
        userProfile: res.profile,
        needsInitialSeed: false,
      });
      if (res.profile.role !== 'admin') {
        setAdminPreviewPortalState(null);
      }
      setAuthReady(true);
      return res.profile;
    } catch (err) {
      const msg = formatAuthErrorMessage(err);
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      manualSignInActiveRef.current = false;
      setIsSigningIn(false);
    }
  };

  const loginQuickRole = async (role: UserRole): Promise<UserProfile> => {
    setAuthError('');
    setIsSigningIn(true);
    manualSignInActiveRef.current = true;
    try {
      if (isSupabaseConfigured) {
        const acc = DEMO_QUICK_ACCOUNTS.find((a) => a.role === role);
        if (!acc) {
          throw new Error('Akun demo untuk peran tersebut tidak ditemukan.');
        }
        try {
          const sbUser = await signInWithEmailSupabase(
            acc.email,
            acc.passwordHint,
          );
          const session = await supabase?.auth.getSession();
          setInMemorySessionToken(session?.data.session?.access_token ?? null);
          const profile = await hydrateFromSupabaseUser(
            sbUser,
            role === 'perumahan' ? 'perumahan' : 'pembeli',
          );
          if (profile.role !== 'admin') {
            setAdminPreviewPortalState(null);
          }
          setAuthReady(true);
          return profile;
        } catch (signInErr) {
          if (role === 'pembeli' || role === 'perumahan') {
            const { user, needsEmailConfirmation } =
              await signUpWithEmailSupabase({
                email: acc.email,
                password: acc.passwordHint,
                displayName: acc.label,
                role,
              });
            if (needsEmailConfirmation || !user) {
              throw new Error(
                `Akun ${acc.email} baru didaftarkan dan menunggu konfirmasi email di Supabase Auth (atau matikan "Confirm email" di Supabase Dashboard -> Authentication -> Providers -> Email).`,
              );
            }
            const session = await supabase?.auth.getSession();
            setInMemorySessionToken(session?.data.session?.access_token ?? null);
            const profile = await hydrateFromSupabaseUser(user, role);
            setAuthReady(true);
            return profile;
          }
          const detail =
            signInErr instanceof Error ? signInErr.message : '';
          if (detail.toLowerCase().includes('invalid login credentials')) {
            throw new Error(
              `Akun staf ${acc.email} belum dibuat atau passwordnya berbeda di Supabase Auth. Tambahkan di Supabase Dashboard -> Authentication -> Users.`,
            );
          }
          throw signInErr;
        }
      }

      const mode = await resolveNonSupabaseMode();
      if (mode === 'local') {
        const profile = loginQuickAccount(role);
        applyPortalPayload(buildLocalPortalPayload(profile));
        if (profile.role !== 'admin') {
          setAdminPreviewPortalState(null);
        }
        setAuthReady(true);
        return profile;
      }

      const res = await apiJson<{ profile: UserProfile; token: string }>(
        '/api/auth/demo-login',
        {
          method: 'POST',
          body: JSON.stringify({ role }),
        },
      );
      setInMemorySessionToken(res.token);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(EXPRESS_SESSION_STORAGE_KEY, res.token);
      }
      const stRes = await apiJson<{ state: PortalStatePayload }>(
        '/api/portal/state',
      );
      applyPortalPayload({
        ...stRes.state,
        userProfile: res.profile,
        needsInitialSeed: false,
      });
      if (res.profile.role !== 'admin') {
        setAdminPreviewPortalState(null);
      }
      setAuthReady(true);
      return res.profile;
    } catch (err) {
      const msg = formatAuthErrorMessage(err);
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      manualSignInActiveRef.current = false;
      setIsSigningIn(false);
    }
  };

  const registerLocalAccount = async (
    payload: RegisterAccountPayload,
  ): Promise<UserProfile> => {
    setAuthError('');
    setIsSigningIn(true);
    manualSignInActiveRef.current = true;
    try {
      if (isSupabaseConfigured) {
        const { user, needsEmailConfirmation } = await signUpWithEmailSupabase(
          payload,
        );
        if (needsEmailConfirmation || !user) {
          throw new Error(
            'Pendaftaran berhasil! Silakan cek kotak masuk email Anda untuk konfirmasi sebelum masuk.',
          );
        }
        const session = await supabase?.auth.getSession();
        setInMemorySessionToken(session?.data.session?.access_token ?? null);
        const profile = await hydrateFromSupabaseUser(user, payload.role);
        setAuthReady(true);
        return profile;
      }

      const mode = await resolveNonSupabaseMode();
      if (mode === 'local') {
        const profile = registerMockAccount(payload);
        applyPortalPayload(buildLocalPortalPayload(profile));
        setAuthReady(true);
        return profile;
      }

      const res = await apiJson<{ profile: UserProfile; token: string }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      setInMemorySessionToken(res.token);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(EXPRESS_SESSION_STORAGE_KEY, res.token);
      }
      const stRes = await apiJson<{ state: PortalStatePayload }>(
        '/api/portal/state',
      );
      applyPortalPayload({
        ...stRes.state,
        userProfile: res.profile,
        needsInitialSeed: false,
      });
      setAuthReady(true);
      return res.profile;
    } catch (err) {
      const msg = formatAuthErrorMessage(err);
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      manualSignInActiveRef.current = false;
      setIsSigningIn(false);
    }
  };

  const changeCurrentPassword = async (
    currentPassword: string,
    newPassword: string,
  ): Promise<void> => {
    if (isSupabaseConfigured) {
      await changePasswordSupabase(currentPassword, newPassword);
      return;
    }
    const mode = await resolveNonSupabaseMode();
    if (mode === 'local') {
      const current = userProfileRef.current;
      if (!current) {
        throw new Error('Silakan masuk ke akun Anda terlebih dahulu.');
      }
      changeMockPassword(current.uid, currentPassword, newPassword);
      return;
    }
    await apiJson('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        currentPassword,
        newPassword,
        confirmPassword: newPassword,
      }),
    });
  };

  const signOutPortal = async () => {
    setAuthError('');
    setPreselectedProductId(null);
    setAdminPreviewPortalState(null);
    setInMemorySessionToken(null);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(EXPRESS_SESSION_STORAGE_KEY);
    }
    if (isSupabaseConfigured) {
      await signOutSupabase();
    } else if (storageBackend === 'local') {
      setActiveSessionUid(null);
    }
    clearProtectedState();
    await reloadPublicData().catch(() => undefined);
  };

  const updateCurrentProfile = async (
    payload: UpdateProfilePayload,
  ): Promise<UserProfile> => {
    const current = userProfileRef.current;
    if (!current) {
      throw new Error('Silakan masuk ke akun Anda terlebih dahulu.');
    }
    if (isSupabaseConfigured) {
      const updated = await sbUpdateUserProfile(current.uid, payload);
      setUserProfile(updated);
      await syncPortalState(updated);
      return updated;
    }
    const mode = await resolveNonSupabaseMode();
    if (mode === 'local') {
      const updated = updateMockProfile(current.uid, payload);
      setUserProfile(updated);
      await syncPortalState(updated);
      return updated;
    }
    const res = await apiJson<{ profile: UserProfile }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setUserProfile(res.profile);
    await syncPortalState(res.profile);
    return res.profile;
  };

  const resetDemoData = async () => {
    const current = userProfileRef.current;
    if (isSupabaseConfigured) {
      if (!current || current.role !== 'admin') {
        throw new Error(
          'Hanya Admin Utama BSB yang berwenang memuat atau mereset data demo Supabase.',
        );
      }
      await sbSeedDemoData(current);
      await syncPortalState(current);
      return;
    }
    const mode = await resolveNonSupabaseMode();
    if (mode === 'local') {
      resetAllMockData();
      clearProtectedState();
      await reloadPublicData();
      return;
    }
    await apiJson('/api/auth/reset-demo', { method: 'POST' });
    await syncPortalState(current ?? undefined);
  };

  const requireActiveStaffName = (): string =>
    userProfileRef.current?.displayName || 'Staf BSB';

  const requireIsAdmin = (): boolean =>
    userProfileRef.current?.role === 'admin';

  const requireIsStaff = (): boolean =>
    userProfileRef.current?.role === 'admin' ||
    userProfileRef.current?.role === 'sekretaris';

  const value: BsbPlatformContextValue = {
    authReady,
    isSupabaseActive: isSupabaseConfigured,
    storageBackend,
    userProfile,
    demoMode,
    isSigningIn,
    authError,
    clearAuthError: () => setAuthError(''),
    preselectedProductId,
    setPreselectedProductId,

    products,
    partners,
    metrics,
    heroSlides,
    reloadPublicData,

    signInWithGooglePortal,
    loginQuickRole,
    loginWithPassword,
    registerLocalAccount,
    changeCurrentPassword,
    setAdminPreviewPortal,
    signOutPortal,
    updateCurrentProfile,
    resetDemoData,

    buyerOrders,
    createOrder: async (orderInput) => {
      if (isSupabaseConfigured) {
        await sbCreateOrder(orderInput);
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockCreateBuyerOrder(orderInput);
      } else {
        await apiJson('/api/orders', {
          method: 'POST',
          body: JSON.stringify(orderInput),
        });
      }
      await syncPortalState();
    },
    cancelOrder: async (orderId) => {
      if (isSupabaseConfigured) {
        await sbCancelOrder(orderId);
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockCancelBuyerOrder(orderId);
      } else {
        await apiJson(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
          method: 'POST',
        });
      }
      await syncPortalState();
    },
    deleteCancelledOrder: async (orderId) => {
      if (isSupabaseConfigured) {
        await sbDeleteCancelledOrder(orderId, requireIsAdmin());
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        const uid = userProfileRef.current?.uid ?? '';
        mockDeleteCancelledOrder(orderId, uid, requireIsAdmin());
      } else {
        await apiJson(`/api/orders/${encodeURIComponent(orderId)}`, {
          method: 'DELETE',
        });
      }
      await syncPortalState();
    },

    housingDeposits,
    submitHousingDeposit: async (depositInput) => {
      let created: HousingDeposit;
      if (isSupabaseConfigured) {
        created = await sbCreateHousingDeposit(depositInput);
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        created = mockCreateHousingDeposit(depositInput);
      } else {
        const res = await apiJson<{ deposit: HousingDeposit }>(
          '/api/housing-deposits',
          {
            method: 'POST',
            body: JSON.stringify(depositInput),
          },
        );
        created = res.deposit;
      }
      await syncPortalState();
      return created;
    },
    deleteHousingDeposit: async (depositId) => {
      if (isSupabaseConfigured) {
        await sbDeleteHousingDeposit(depositId, requireIsAdmin());
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockDeleteHousingDeposit(
          depositId,
          userProfileRef.current?.uid ?? '',
        );
      } else {
        await apiJson(
          `/api/housing-deposits/${encodeURIComponent(depositId)}`,
          { method: 'DELETE' },
        );
      }
      await syncPortalState();
    },

    adminProducts,
    adminOrders,
    adminVisits,
    adminRawStocks,
    adminBatches,
    adminDistributions,
    adminLedger,
    adminHousingDeposits,
    adminPayments,
    adminIotDevices,
    adminEquipmentChecks,
    adminHeroSlides,
    adminWorkers,

    saveHeroSlides: async (slides) => {
      const saved = isSupabaseConfigured
        ? await sbSaveHeroSlides(slides)
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockSaveHeroSlides(slides)
          : (
              await apiJson<{ slides: HeroSlide[] }>('/api/hero-slides', {
                method: 'PUT',
                body: JSON.stringify({ slides }),
              })
            ).slides;
      await syncPortalState();
      return saved;
    },
    resetHeroSlides: async () => {
      const reset = isSupabaseConfigured
        ? await sbResetHeroSlides()
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockResetHeroSlides()
          : (
              await apiJson<{ slides: HeroSlide[] }>('/api/hero-slides/reset', {
                method: 'POST',
              })
            ).slides;
      await syncPortalState();
      return reset;
    },

    submitPublicWorker: async (input) => {
      const created = isSupabaseConfigured
        ? await sbSubmitPublicWorker(input)
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockSubmitPublicWorker(input)
          : (
              await apiJson<{ worker: BsbWorker }>('/api/public/workers', {
                method: 'POST',
                body: JSON.stringify(input),
              })
            ).worker;
      if (userProfileRef.current) {
        await syncPortalState();
      }
      return created;
    },
    createWorkerStaff: async (input) => {
      const created = isSupabaseConfigured
        ? await sbCreateWorkerStaff(input, requireActiveStaffName())
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockCreateWorkerStaff(input, requireActiveStaffName())
          : (
              await apiJson<{ worker: BsbWorker }>('/api/workers', {
                method: 'POST',
                body: JSON.stringify(input),
              })
            ).worker;
      await syncPortalState();
      return created;
    },
    updateWorkerStaff: async (workerId, patch) => {
      const updated = isSupabaseConfigured
        ? await sbUpdateWorkerStaff(workerId, patch, requireActiveStaffName())
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockUpdateWorkerStaff(workerId, patch, requireActiveStaffName())
          : (
              await apiJson<{ worker: BsbWorker }>(
                `/api/workers/${encodeURIComponent(workerId)}`,
                {
                  method: 'PATCH',
                  body: JSON.stringify(patch),
                },
              )
            ).worker;
      await syncPortalState();
      return updated;
    },
    verifyWorkerStaff: async (workerId) => {
      const verified = isSupabaseConfigured
        ? await sbUpdateWorkerStaff(
            workerId,
            { verificationStatus: 'terverifikasi' },
            requireActiveStaffName(),
          )
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockVerifyWorkerStaff(workerId, requireActiveStaffName())
          : (
              await apiJson<{ worker: BsbWorker }>(
                `/api/workers/${encodeURIComponent(workerId)}/verify`,
                { method: 'POST' },
              )
            ).worker;
      await syncPortalState();
      return verified;
    },
    deleteWorkerAdmin: async (workerId) => {
      if (isSupabaseConfigured) {
        await sbDeleteWorkerAdmin(workerId);
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockDeleteWorkerAdmin(
          workerId,
          userProfileRef.current?.role ?? 'pembeli',
        );
      } else {
        await apiJson(`/api/workers/${encodeURIComponent(workerId)}`, {
          method: 'DELETE',
        });
      }
      await syncPortalState();
    },

    buyerPayments,
    housingPayments,
    paymentConfig,
    portalUsers,
    needsInitialSeed,
    adminLoaded: authReady,
    reloadAdminData: () => syncPortalState(),
    seedDatabase: resetDemoData,

    saveProduct: async (prod) => {
      if (isSupabaseConfigured) {
        await sbSaveProduct(prod);
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockSaveProduct(prod);
      } else {
        await apiJson('/api/products', {
          method: 'POST',
          body: JSON.stringify(prod),
        });
      }
      await syncPortalState();
    },
    deleteProduct: async (productId) => {
      if (isSupabaseConfigured) {
        await sbDeleteProduct(productId);
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockDeleteProduct(productId);
      } else {
        await apiJson(`/api/products/${encodeURIComponent(productId)}`, {
          method: 'DELETE',
        });
      }
      await syncPortalState();
    },
    addRawStock: async (entry) => {
      if (isSupabaseConfigured) {
        await sbAddRawStock({
          ...entry,
          recordedBy: entry.recordedBy || requireActiveStaffName(),
        });
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockAddRawMaterial({
          ...entry,
          recordedBy: entry.recordedBy || requireActiveStaffName(),
        });
      } else {
        await apiJson('/api/raw-stocks', {
          method: 'POST',
          body: JSON.stringify(entry),
        });
      }
      await syncPortalState();
    },
    addProductionBatch: async (batch) => {
      if (isSupabaseConfigured) {
        await sbAddProductionBatch(batch);
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockAddProductionBatch(batch);
      } else {
        await apiJson('/api/production-batches', {
          method: 'POST',
          body: JSON.stringify(batch),
        });
      }
      await syncPortalState();
    },
    updateOrderStatus: async (orderId, status, notes) => {
      if (isSupabaseConfigured) {
        await sbUpdateOrderStatus(
          orderId,
          status,
          notes,
          requireActiveStaffName(),
        );
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockUpdateOrderStatusStaff(
          orderId,
          status,
          notes,
          requireActiveStaffName(),
        );
      } else {
        await apiJson(`/api/orders/${encodeURIComponent(orderId)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status, notes }),
        });
      }
      await syncPortalState();
    },
    submitOrderPayment: async (orderId, payload) => {
      if (isSupabaseConfigured) {
        await sbSubmitOrderPayment(orderId, requireIsStaff(), payload);
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockSubmitOrderPayment(orderId, payload);
      } else {
        await apiJson(`/api/orders/${encodeURIComponent(orderId)}/payment`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      await syncPortalState();
    },
    confirmOrderPayment: async (orderId, decision, notes) => {
      if (isSupabaseConfigured) {
        await sbConfirmOrderPayment(
          orderId,
          decision,
          requireActiveStaffName(),
          notes,
        );
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockConfirmOrderPaymentStaff(
          orderId,
          decision,
          requireActiveStaffName(),
          notes,
        );
      } else {
        await apiJson(
          `/api/orders/${encodeURIComponent(orderId)}/confirm-payment`,
          {
            method: 'POST',
            body: JSON.stringify({ decision, notes }),
          },
        );
      }
      await syncPortalState();
    },
    createPaymentTransaction: async (payload) => {
      const created = isSupabaseConfigured
        ? await sbCreatePaymentTransaction({
            ...payload,
            confirmedBy:
              payload.status === 'terkonfirmasi'
                ? requireActiveStaffName()
                : undefined,
          })
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockCreatePaymentTransaction({
              direction: payload.direction,
              payerId: payload.payerId,
              payerName: payload.payerName,
              recipientId: payload.recipientId,
              recipientName: payload.recipientName,
              relatedType: payload.relatedType,
              relatedId: payload.relatedId,
              relatedCode: payload.relatedCode,
              description: payload.description,
              amount: payload.amount,
              method: payload.method,
              accountInfo: payload.accountInfo,
              referenceNumber: payload.referenceNumber,
              status: payload.status,
              notes: payload.notes,
              confirmedBy:
                payload.status === 'terkonfirmasi'
                  ? requireActiveStaffName()
                  : undefined,
            })
          : (
              await apiJson<{ payment: PaymentTransaction }>('/api/payments', {
                method: 'POST',
                body: JSON.stringify(payload),
              })
            ).payment;
      await syncPortalState();
      return created;
    },
    payBillTransaction: async (paymentId, payload) => {
      if (isSupabaseConfigured) {
        await sbPayBillTransaction(paymentId, requireIsAdmin(), payload);
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockPayBillTransaction(paymentId, payload);
      } else {
        await apiJson(`/api/payments/${encodeURIComponent(paymentId)}/pay`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      await syncPortalState();
    },
    confirmPaymentTransaction: async (paymentId, decision, notes) => {
      if (isSupabaseConfigured) {
        await sbConfirmPaymentTransaction(
          paymentId,
          requireIsAdmin(),
          decision,
          requireActiveStaffName(),
          notes,
        );
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockConfirmPaymentTransaction(
          paymentId,
          decision,
          requireActiveStaffName(),
          notes,
        );
      } else {
        await apiJson(
          `/api/payments/${encodeURIComponent(paymentId)}/confirm`,
          {
            method: 'POST',
            body: JSON.stringify({ decision, notes }),
          },
        );
      }
      await syncPortalState();
    },
    payHousingIncentive: async (depositId, payload) => {
      if (isSupabaseConfigured) {
        await sbPayHousingIncentive(
          depositId,
          payload,
          requireActiveStaffName(),
        );
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockPayHousingIncentive(
          depositId,
          payload,
          requireActiveStaffName(),
        );
      } else {
        await apiJson(
          `/api/housing-deposits/${encodeURIComponent(depositId)}/pay-incentive`,
          {
            method: 'POST',
            body: JSON.stringify(payload),
          },
        );
      }
      await syncPortalState();
    },
    updateVisitStatus: async (bookingId, status, adminNotes) => {
      if (isSupabaseConfigured) {
        await sbUpdateVisitStatus(bookingId, status, adminNotes);
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockUpdateVisitStatus(bookingId, status, adminNotes);
      } else {
        await apiJson(`/api/visits/${encodeURIComponent(bookingId)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status, adminNotes }),
        });
      }
      await syncPortalState();
    },
    addDistribution: async (dist) => {
      if (isSupabaseConfigured) {
        await sbAddDistribution({
          ...dist,
          recordedBy: dist.recordedBy || requireActiveStaffName(),
        });
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockAddDistribution({
          ...dist,
          recordedBy: dist.recordedBy || requireActiveStaffName(),
        });
      } else {
        await apiJson('/api/distributions', {
          method: 'POST',
          body: JSON.stringify(dist),
        });
      }
      await syncPortalState();
    },
    addLedgerEntry: async (entry) => {
      if (isSupabaseConfigured) {
        await sbAddLedgerEntry({
          ...entry,
          recordedBy: entry.recordedBy || requireActiveStaffName(),
        });
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockAddLedgerEntry({
          ...entry,
          recordedBy: entry.recordedBy || requireActiveStaffName(),
        });
      } else {
        await apiJson('/api/ledger', {
          method: 'POST',
          body: JSON.stringify(entry),
        });
      }
      await syncPortalState();
    },
    verifyHousingDeposit: async (deposit, input) => {
      let res: { alreadyVerified?: boolean };
      if (isSupabaseConfigured) {
        res = await sbVerifyHousingDeposit(
          deposit.id,
          input,
          requireActiveStaffName(),
        );
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        const out = mockUpdateHousingDepositStaff(
          deposit,
          input,
          requireActiveStaffName(),
        );
        res = { alreadyVerified: out.alreadyVerified };
      } else {
        res = await apiJson<{ alreadyVerified?: boolean }>(
          `/api/housing-deposits/${encodeURIComponent(deposit.id)}/verify`,
          {
            method: 'POST',
            body: JSON.stringify(input),
          },
        );
      }
      await syncPortalState();
      return res;
    },
    updateHousingIncentiveStatus: async (depositId, paymentStatus) => {
      if (isSupabaseConfigured) {
        await sbUpdateHousingIncentiveStatus(
          depositId,
          paymentStatus,
          requireActiveStaffName(),
        );
      } else if ((await resolveNonSupabaseMode()) === 'local') {
        mockUpdateHousingIncentiveStatus(depositId, paymentStatus);
      } else {
        await apiJson(
          `/api/housing-deposits/${encodeURIComponent(depositId)}/incentive-status`,
          {
            method: 'PATCH',
            body: JSON.stringify({ paymentStatus }),
          },
        );
      }
      await syncPortalState();
    },
    updatePaymentConfig: async (config) => {
      const updated = isSupabaseConfigured
        ? await sbUpdatePaymentConfig(config, requireActiveStaffName())
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockUpdatePaymentConfig(config, requireActiveStaffName())
          : (
              await apiJson<{ config: PaymentChannelSettings }>(
                '/api/payment-config',
                {
                  method: 'PUT',
                  body: JSON.stringify(config),
                },
              )
            ).config;
      await syncPortalState();
      return updated;
    },
    resetPaymentConfig: async () => {
      const reset = isSupabaseConfigured
        ? await sbResetPaymentConfig(requireActiveStaffName())
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockResetPaymentConfig(requireActiveStaffName())
          : (
              await apiJson<{ config: PaymentChannelSettings }>(
                '/api/payment-config/reset',
                { method: 'POST' },
              )
            ).config;
      await syncPortalState();
      return reset;
    },
    recordEquipmentCheck: async (input) => {
      const check = isSupabaseConfigured
        ? await sbRecordEquipmentCheck(input, requireActiveStaffName())
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockRecordEquipmentCheck(input, requireActiveStaffName())
          : (
              await apiJson<{ check: ProductionEquipmentCheck }>(
                '/api/iot/checks',
                {
                  method: 'POST',
                  body: JSON.stringify(input),
                },
              )
            ).check;
      await syncPortalState();
      return check;
    },
    pollIotDeviceTelemetry: async (deviceId, patch) => {
      const device = isSupabaseConfigured
        ? await sbPollIotDeviceTelemetry(deviceId, patch)
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockPollIotDeviceTelemetry(deviceId, patch)
          : (
              await apiJson<{ device: IoTDeviceTelemetry }>(
                `/api/iot/devices/${encodeURIComponent(deviceId)}/poll`,
                {
                  method: 'POST',
                  body: JSON.stringify({ patch }),
                },
              )
            ).device;
      await syncPortalState();
      return device;
    },
    registerIotDevice: async (input) => {
      const device = isSupabaseConfigured
        ? await sbRegisterIotDevice(input, requireActiveStaffName())
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockRegisterIotDevice(input, requireActiveStaffName())
          : (
              await apiJson<{ device: IoTDeviceTelemetry }>(
                '/api/iot/devices/register',
                {
                  method: 'POST',
                  body: JSON.stringify(input),
                },
              )
            ).device;
      await syncPortalState();
      return device;
    },
    updateIotDeviceConnection: async (deviceId, patch) => {
      const device = isSupabaseConfigured
        ? await sbUpdateIotDeviceConnection(deviceId, patch)
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockUpdateIotDeviceConnection(deviceId, patch)
          : (
              await apiJson<{ device: IoTDeviceTelemetry }>(
                `/api/iot/devices/${encodeURIComponent(deviceId)}/connection`,
                {
                  method: 'PATCH',
                  body: JSON.stringify(patch),
                },
              )
            ).device;
      await syncPortalState();
      return device;
    },
    applyHardwareTelemetry: async (deviceCode, payload) => {
      const res = isSupabaseConfigured
        ? await sbApplyHardwareTelemetry(deviceCode, payload)
        : (await resolveNonSupabaseMode()) === 'local'
          ? mockApplyHardwareTelemetry(deviceCode, payload)
          : await apiJson<{
              device: IoTDeviceTelemetry;
              createdCheck?: ProductionEquipmentCheck;
            }>('/api/iot/telemetry', {
              method: 'POST',
              body: JSON.stringify({ deviceCode, ...payload }),
            });
      await syncPortalState();
      return res;
    },
  };

  return (
    <BsbPlatformContext.Provider value={value}>
      {children}
    </BsbPlatformContext.Provider>
  );
};

export function useBsbPlatform(): BsbPlatformContextValue {
  const ctx = useContext(BsbPlatformContext);
  if (!ctx) {
    throw new Error('useBsbPlatform must be used within BsbPlatformProvider');
  }
  return ctx;
}
