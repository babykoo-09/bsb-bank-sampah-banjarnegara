import {
  BSB_COORDS,
  BSB_PAYMENT_CHANNELS,
  DEMO_BUYER_INITIAL_ORDERS,
  HOUSING_MATERIAL_RATES,
  INITIAL_EQUIPMENT_CHECKS,
  INITIAL_HERO_SLIDES,
  INITIAL_HOUSING_DEPOSITS,
  INITIAL_IOT_DEVICES,
  INITIAL_LEDGER_ENTRIES,
  INITIAL_PARTNERS,
  INITIAL_PAYMENT_TRANSACTIONS,
  INITIAL_PRODUCTION_BATCHES,
  INITIAL_PRODUCTS,
  INITIAL_RAW_STOCKS,
  INITIAL_SITE_METRICS,
  PAYMENT_METHOD_LABEL,
} from '../data/bsbInitialData';
import type {
  BsbWorker,
  Distribution,
  EquipmentStatus,
  FinancialLedgerEntry,
  GeoCoordinates,
  HeroSlide,
  HousingDeposit,
  IncentivePaymentStatus,
  IoTConnectionMode,
  IoTConnectionStatus,
  IoTDeviceTelemetry,
  MaterialType,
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
  WorkerVerificationStatus,
  WorkerWorkStatus,
} from '../types/bsb';
import { clampToBanjarnegara } from './banjarnegaraGeoJson';
import { requireSupabaseClient, type SupabaseAuthUser } from './supabase';
import {
  evaluateEquipmentAlert,
  generateCode,
  getDateISO,
  normalizePhoneDigits,
} from './validators';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'fdntyone@gmail.com';

export interface VerifyHousingDepositInput {
  nextStatus: 'dijemput_diterima' | 'tertimbang_tercatat';
  verifiedWeightKg?: number;
  actualUnitPriceRp?: number;
  actualValueRp?: number;
  incentivePaymentStatus?: IncentivePaymentStatus;
  adminNotes: string;
}

export interface UpdateProfilePayload {
  displayName: string;
  email: string;
  picName?: string;
  phone?: string;
  address?: string;
  bankAccountInfo?: string;
  coordinates?: GeoCoordinates;
}

export interface WorkerInputPayload {
  fullName: string;
  position: string;
  phone: string;
  address: string;
  joinDate?: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  photoUrl?: string;
  notes?: string;
  workStatus?: WorkerWorkStatus;
  verificationStatus?: WorkerVerificationStatus;
}

export interface RecordEquipmentCheckInput {
  deviceId: string;
  batchCode?: string;
  materialType: MaterialType;
  inputWeightKg: number;
  reactorTempC: number;
  condenserTempC: number;
  burnerTempC: number;
  machineStatus: EquipmentStatus;
  cleanOutputLiters: number;
  dirtyOutputLiters: number;
  reprocessOutputLiters: number;
  residueKg: number;
  source: 'iot_sensor' | 'inspeksi_lapangan';
  notes?: string;
}

export interface RegisterIotDeviceInput {
  deviceCode: string;
  deviceName: string;
  location: string;
  capacityKg: number;
  connectionMode: IoTConnectionMode;
  externalEndpointUrl?: string;
}

export interface UpdateIotDeviceConnectionPatch {
  connectionMode?: IoTConnectionMode;
  connectionStatus?: IoTConnectionStatus;
  externalEndpointUrl?: string;
  pollIntervalSec?: number;
  rotateToken?: boolean;
}

export interface HardwareTelemetryPayload {
  eventId?: string;
  reactorTempC: number;
  condenserTempC: number;
  burnerTempC: number;
  pressureBar?: number;
  machineStatus?: EquipmentStatus;
  materialType?: MaterialType;
  inputWeightKg?: number;
  cleanOutputLiters?: number;
  dirtyOutputLiters?: number;
  reprocessOutputLiters?: number;
  residueKg?: number;
  batchCode?: string;
  notes?: string;
  saveCheckLog?: boolean;
  receivedAt?: string;
  sourceLabel?: string;
}

export interface PublicVisitLookupResult {
  ticketCode: string;
  institutionName: string;
  picName?: string;
  visitDate: string;
  participantCount: number;
  status: VisitBooking['status'];
  adminNotes?: string;
  updatedAt?: string;
}

export interface PublicBootstrapPayload {
  products: Product[];
  partners: Partner[];
  metrics: SiteMetric;
  heroSlides: HeroSlide[];
  paymentConfig: PaymentChannelSettings;
  needsInitialSeed: boolean;
}

export interface PortalStatePayload extends PublicBootstrapPayload {
  userProfile: UserProfile;
  buyerOrders: Order[];
  housingDeposits: HousingDeposit[];
  buyerPayments: PaymentTransaction[];
  housingPayments: PaymentTransaction[];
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
  portalUsers: UserProfile[];
}

/* ==================== HELPERS ==================== */

type DbRow = Record<string, unknown>;

function createId(prefix: string): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let rand = '';
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint8Array(6);
    window.crypto.getRandomValues(arr);
    for (let i = 0; i < arr.length; i += 1) {
      rand += chars[arr[i] % chars.length];
    }
  } else {
    rand = Math.random().toString(36).slice(2, 8);
  }
  return `${prefix}-${Date.now()}-${rand}`;
}

export function generateIotDeviceToken(deviceCode: string): string {
  const cleanCode = deviceCode
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 10);
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let rand = '';
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint8Array(12);
    window.crypto.getRandomValues(arr);
    for (let i = 0; i < arr.length; i += 1) {
      rand += chars[arr[i] % chars.length];
    }
  } else {
    rand = `${Math.random().toString(36).slice(2, 8)}${Math.random().toString(36).slice(2, 8)}`;
  }
  return `bsb-iot-${cleanCode}-${rand}`;
}

function safeStr(val: string | undefined, maxLen: number): string | null {
  if (val === undefined) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function reqStr(val: string | undefined, fallback: string, minLen: number, maxLen: number): string {
  const trimmed = (val ?? '').trim();
  const base = trimmed.length >= minLen ? trimmed : fallback;
  return base.slice(0, maxLen);
}

function unwrapError(error: { message: string } | null, context: string): never {
  throw new Error(error?.message ? `${context}: ${error.message}` : `Operasi Supabase gagal (${context}).`);
}

async function requireAuthenticatedUid(): Promise<string> {
  const client = requireSupabaseClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user?.id) {
    throw new Error('Silakan masuk dengan akun Anda terlebih dahulu.');
  }
  return user.id;
}

/* ==================== ROW MAPPERS ==================== */

function mapProduct(r: DbRow): Product {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    category: String(r.category ?? 'petasol'),
    description: String(r.description ?? ''),
    price: Number(r.price ?? 0),
    unit: String(r.unit ?? 'unit'),
    stock: Number(r.stock ?? 0),
    isActive: Boolean(r.is_active ?? true),
    lkppInfo: typeof r.lkpp_info === 'string' ? r.lkpp_info : undefined,
    imageUrl: typeof r.image_url === 'string' ? r.image_url : undefined,
    updatedAt: typeof r.updated_at === 'string' ? r.updated_at : undefined,
  };
}

function mapPartner(r: DbRow): Partner {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    region: String(r.region ?? ''),
    partnerType: (r.partner_type as Partner['partnerType']) ?? 'komunitas',
    capacityInfo: String(r.capacity_info ?? ''),
    yearJoined: Number(r.year_joined ?? 2024),
  };
}

function mapHeroSlide(r: DbRow): HeroSlide {
  return {
    id: String(r.id),
    title: String(r.title ?? ''),
    caption: String(r.caption ?? ''),
    imageUrl: String(r.image_url ?? ''),
    isActive: Boolean(r.is_active ?? true),
    order: Number(r.sort_order ?? 1),
    updatedAt: typeof r.updated_at === 'string' ? r.updated_at : undefined,
  };
}

function mapMetrics(r: DbRow): SiteMetric {
  return {
    id: String(r.id ?? 'metrics'),
    plasticProcessedTons: Number(r.plastic_processed_tons ?? INITIAL_SITE_METRICS.plasticProcessedTons),
    petasolProducedLiters: Number(r.petasol_produced_liters ?? INITIAL_SITE_METRICS.petasolProducedLiters),
    replicationPartnersCount: Number(r.replication_partners_count ?? INITIAL_SITE_METRICS.replicationPartnersCount),
    updatedAt: typeof r.updated_at === 'string' ? r.updated_at : undefined,
  };
}

function mapPaymentConfig(r: DbRow): PaymentChannelSettings {
  return {
    bankName: String(r.bank_name ?? BSB_PAYMENT_CHANNELS.bankName),
    accountNumber: String(r.account_number ?? BSB_PAYMENT_CHANNELS.accountNumber),
    accountHolder: String(r.account_holder ?? BSB_PAYMENT_CHANNELS.accountHolder),
    secondaryBank: String(r.secondary_bank ?? BSB_PAYMENT_CHANNELS.secondaryBank),
    qrisMerchantName: String(r.qris_merchant_name ?? BSB_PAYMENT_CHANNELS.qrisMerchantName),
    qrisMerchantCity: String(r.qris_merchant_city ?? BSB_PAYMENT_CHANNELS.qrisMerchantCity),
    qrisNmid: String(r.qris_nmid ?? BSB_PAYMENT_CHANNELS.qrisNmid),
    qrisPayload: String(r.qris_payload ?? BSB_PAYMENT_CHANNELS.qrisPayload),
    qrisAllowCustomAmount:
      typeof r.qris_allow_custom_amount === 'boolean'
        ? r.qris_allow_custom_amount
        : BSB_PAYMENT_CHANNELS.qrisAllowCustomAmount,
    qrisCustomImageUrl: typeof r.qris_custom_image_url === 'string' ? r.qris_custom_image_url : undefined,
    qrisNotes: typeof r.qris_notes === 'string' ? r.qris_notes : BSB_PAYMENT_CHANNELS.qrisNotes,
    codNote: String(r.cod_note ?? BSB_PAYMENT_CHANNELS.codNote),
    updatedAt: typeof r.updated_at === 'string' ? r.updated_at : undefined,
    updatedBy: typeof r.updated_by === 'string' ? r.updated_by : undefined,
  };
}

function mapVisit(r: DbRow): VisitBooking {
  return {
    id: String(r.id),
    ticketCode: String(r.ticket_code ?? ''),
    picName: String(r.pic_name ?? ''),
    institutionName: String(r.institution_name ?? ''),
    institutionEmail: String(r.institution_email ?? ''),
    whatsapp: String(r.whatsapp ?? ''),
    visitDate: String(r.visit_date ?? ''),
    participantCount: Number(r.participant_count ?? 1),
    purpose: String(r.purpose ?? ''),
    status: (r.status as VisitStatus) ?? 'menunggu',
    adminNotes: typeof r.admin_notes === 'string' ? r.admin_notes : undefined,
    createdAt: typeof r.created_at === 'string' ? r.created_at : undefined,
    updatedAt: typeof r.updated_at === 'string' ? r.updated_at : undefined,
  };
}

function mapOrder(r: DbRow): Order {
  return {
    id: String(r.id),
    orderCode: String(r.order_code ?? ''),
    buyerId: String(r.buyer_id ?? ''),
    buyerName: String(r.buyer_name ?? ''),
    buyerPhone: String(r.buyer_phone ?? ''),
    buyerEmail: typeof r.buyer_email === 'string' ? r.buyer_email : undefined,
    deliveryAddress: String(r.delivery_address ?? ''),
    deliveryLat: Number(r.delivery_lat ?? BSB_COORDS.lat),
    deliveryLng: Number(r.delivery_lng ?? BSB_COORDS.lng),
    distanceKm: Number(r.distance_km ?? 0),
    items: Array.isArray(r.items) ? (r.items as Order['items']) : [],
    totalAmount: Number(r.total_amount ?? 0),
    paymentMethod: (r.payment_method as PaymentMethod) ?? 'cod',
    paymentDetail: typeof r.payment_detail === 'string' ? r.payment_detail : undefined,
    paymentReference: typeof r.payment_reference === 'string' ? r.payment_reference : undefined,
    paymentProofUrl: typeof r.payment_proof_url === 'string' ? r.payment_proof_url : undefined,
    paymentStatus: (r.payment_status as Order['paymentStatus']) ?? undefined,
    paidAt: typeof r.paid_at === 'string' ? r.paid_at : undefined,
    paymentConfirmedAt: typeof r.payment_confirmed_at === 'string' ? r.payment_confirmed_at : undefined,
    paymentConfirmedBy: typeof r.payment_confirmed_by === 'string' ? r.payment_confirmed_by : undefined,
    status: (r.status as OrderStatus) ?? 'pesan',
    notes: typeof r.notes === 'string' ? r.notes : undefined,
    createdAt: typeof r.created_at === 'string' ? r.created_at : undefined,
    updatedAt: typeof r.updated_at === 'string' ? r.updated_at : undefined,
  };
}

function mapHousingDeposit(r: DbRow): HousingDeposit {
  const coords =
    r.coordinates &&
    typeof r.coordinates === 'object' &&
    typeof (r.coordinates as GeoCoordinates).lat === 'number' &&
    typeof (r.coordinates as GeoCoordinates).lng === 'number'
      ? {
          lat: (r.coordinates as GeoCoordinates).lat,
          lng: (r.coordinates as GeoCoordinates).lng,
        }
      : undefined;

  return {
    id: String(r.id),
    depositCode: String(r.deposit_code ?? ''),
    housingUnitId: String(r.housing_unit_id ?? ''),
    housingName: String(r.housing_name ?? ''),
    picName: String(r.pic_name ?? ''),
    phone: String(r.phone ?? ''),
    materialType: r.material_type as HousingDeposit['materialType'],
    isFaspol: Boolean(r.is_faspol),
    estimatedWeightKg: Number(r.estimated_weight_kg ?? 0),
    verifiedWeightKg: r.verified_weight_kg != null ? Number(r.verified_weight_kg) : undefined,
    isActualWeight: Boolean(r.is_actual_weight),
    estimatedUnitPriceRp: Number(r.estimated_unit_price_rp ?? 0),
    estimatedValueRp: Number(r.estimated_value_rp ?? 0),
    actualUnitPriceRp: r.actual_unit_price_rp != null ? Number(r.actual_unit_price_rp) : undefined,
    actualValueRp: r.actual_value_rp != null ? Number(r.actual_value_rp) : undefined,
    incentivePaymentStatus: (r.incentive_payment_status as IncentivePaymentStatus) ?? undefined,
    incentivePaymentMethod: (r.incentive_payment_method as PaymentMethod) ?? undefined,
    incentivePaymentAccount:
      typeof r.incentive_payment_account === 'string' ? r.incentive_payment_account : undefined,
    incentivePaymentRef:
      typeof r.incentive_payment_ref === 'string' ? r.incentive_payment_ref : undefined,
    incentivePaymentProofUrl:
      typeof r.incentive_payment_proof_url === 'string' ? r.incentive_payment_proof_url : undefined,
    incentivePaidAt: typeof r.incentive_paid_at === 'string' ? r.incentive_paid_at : undefined,
    incentiveConfirmedByHousing:
      typeof r.incentive_confirmed_by_housing === 'boolean'
        ? r.incentive_confirmed_by_housing
        : undefined,
    incentiveConfirmedAt:
      typeof r.incentive_confirmed_at === 'string' ? r.incentive_confirmed_at : undefined,
    pickupMethod: r.pickup_method as HousingDeposit['pickupMethod'],
    plannedDate: String(r.planned_date ?? ''),
    address: String(r.address ?? ''),
    coordinates: coords,
    notes: typeof r.notes === 'string' ? r.notes : undefined,
    status: (r.status as HousingDeposit['status']) ?? 'diajukan',
    adminNotes: typeof r.admin_notes === 'string' ? r.admin_notes : undefined,
    createdAt: typeof r.created_at === 'string' ? r.created_at : undefined,
    updatedAt: typeof r.updated_at === 'string' ? r.updated_at : undefined,
  };
}

function mapPayment(r: DbRow): PaymentTransaction {
  return {
    id: String(r.id),
    paymentCode: String(r.payment_code ?? ''),
    direction: r.direction as PaymentDirection,
    payerId: String(r.payer_id ?? ''),
    payerName: String(r.payer_name ?? ''),
    recipientId: String(r.recipient_id ?? ''),
    recipientName: String(r.recipient_name ?? ''),
    relatedType: r.related_type as PaymentTransaction['relatedType'],
    relatedId: typeof r.related_id === 'string' ? r.related_id : undefined,
    relatedCode: typeof r.related_code === 'string' ? r.related_code : undefined,
    description: String(r.description ?? ''),
    amount: Number(r.amount ?? 0),
    method: (r.method as PaymentMethod) ?? 'transfer_bank',
    accountInfo: typeof r.account_info === 'string' ? r.account_info : undefined,
    referenceNumber: typeof r.reference_number === 'string' ? r.reference_number : undefined,
    proofImageUrl: typeof r.proof_image_url === 'string' ? r.proof_image_url : undefined,
    status: (r.status as PaymentTransaction['status']) ?? 'menunggu_pembayaran',
    createdAt: typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
    updatedAt: typeof r.updated_at === 'string' ? r.updated_at : undefined,
    paidAt: typeof r.paid_at === 'string' ? r.paid_at : undefined,
    confirmedAt: typeof r.confirmed_at === 'string' ? r.confirmed_at : undefined,
    confirmedBy: typeof r.confirmed_by === 'string' ? r.confirmed_by : undefined,
    notes: typeof r.notes === 'string' ? r.notes : undefined,
  };
}

function mapRawStock(r: DbRow): RawMaterialStock {
  return {
    id: String(r.id),
    materialType: r.material_type as MaterialType,
    sourceName: String(r.source_name ?? ''),
    weightKg: Number(r.weight_kg ?? 0),
    notes: typeof r.notes === 'string' ? r.notes : undefined,
    recordedBy: String(r.recorded_by ?? ''),
    createdAt: typeof r.created_at === 'string' ? r.created_at : undefined,
  };
}

function mapBatch(r: DbRow): ProductionBatch {
  return {
    id: String(r.id),
    batchCode: String(r.batch_code ?? ''),
    materialType: r.material_type as MaterialType,
    inputWeightKg: Number(r.input_weight_kg ?? 0),
    outputPetasolLiters: Number(r.output_petasol_liters ?? 0),
    outputResidueKg: Number(r.output_residue_kg ?? 0),
    productId: String(r.product_id ?? ''),
    operatorName: String(r.operator_name ?? ''),
    notes: typeof r.notes === 'string' ? r.notes : undefined,
    createdAt: typeof r.created_at === 'string' ? r.created_at : undefined,
  };
}

function mapDistribution(r: DbRow): Distribution {
  return {
    id: String(r.id),
    productId: typeof r.product_id === 'string' ? r.product_id : undefined,
    productName: String(r.product_name ?? ''),
    recipientName: String(r.recipient_name ?? ''),
    recipientType: r.recipient_type as Distribution['recipientType'],
    quantity: Number(r.quantity ?? 0),
    unit: String(r.unit ?? ''),
    destinationAddress: String(r.destination_address ?? ''),
    lat: r.lat != null ? Number(r.lat) : undefined,
    lng: r.lng != null ? Number(r.lng) : undefined,
    notes: typeof r.notes === 'string' ? r.notes : undefined,
    recordedBy: String(r.recorded_by ?? ''),
    createdAt: typeof r.created_at === 'string' ? r.created_at : undefined,
  };
}

function mapLedgerEntry(r: DbRow): FinancialLedgerEntry {
  return {
    id: String(r.id),
    type: r.type as FinancialLedgerEntry['type'],
    category: String(r.category ?? ''),
    description: String(r.description ?? ''),
    amount: Number(r.amount ?? 0),
    referenceCode: typeof r.reference_code === 'string' ? r.reference_code : undefined,
    entryDate: String(r.entry_date ?? getDateISO(0)),
    recordedBy: String(r.recorded_by ?? ''),
    createdAt: typeof r.created_at === 'string' ? r.created_at : undefined,
  };
}

function mapIotDevice(r: DbRow): IoTDeviceTelemetry {
  return {
    id: String(r.id),
    deviceCode: String(r.device_code ?? ''),
    deviceName: String(r.device_name ?? ''),
    location: String(r.location ?? ''),
    capacityKg: Number(r.capacity_kg ?? 50),
    status: (r.status as EquipmentStatus) ?? 'siaga',
    isOnline: Boolean(r.is_online),
    connectionMode: (r.connection_mode as IoTConnectionMode) ?? 'simulasi',
    connectionStatus: (r.connection_status as IoTConnectionStatus) ?? 'menunggu_data',
    deviceToken: String(r.device_token ?? ''),
    externalEndpointUrl:
      typeof r.external_endpoint_url === 'string' ? r.external_endpoint_url : undefined,
    pollIntervalSec: r.poll_interval_sec != null ? Number(r.poll_interval_sec) : undefined,
    lastPayloadSource:
      (r.last_payload_source as IoTDeviceTelemetry['lastPayloadSource']) ?? undefined,
    reactorTempC: Number(r.reactor_temp_c ?? 30),
    condenserTempC: Number(r.condenser_temp_c ?? 28),
    burnerTempC: Number(r.burner_temp_c ?? 30),
    pressureBar: Number(r.pressure_bar ?? 1),
    currentMaterialType: (r.current_material_type as MaterialType) ?? 'PP',
    currentInputWeightKg: Number(r.current_input_weight_kg ?? 0),
    cleanOutputLiters: Number(r.clean_output_liters ?? 0),
    dirtyOutputLiters: Number(r.dirty_output_liters ?? 0),
    reprocessOutputLiters: Number(r.reprocess_output_liters ?? 0),
    residueKg: Number(r.residue_kg ?? 0),
    operatorName: String(r.operator_name ?? 'Operator BSB'),
    lastHeartbeatAt:
      typeof r.last_heartbeat_at === 'string'
        ? r.last_heartbeat_at
        : new Date().toISOString(),
  };
}

function mapEquipmentCheck(r: DbRow): ProductionEquipmentCheck {
  return {
    id: String(r.id),
    checkCode: String(r.check_code ?? ''),
    deviceId: String(r.device_id ?? ''),
    deviceCode: String(r.device_code ?? ''),
    deviceName: String(r.device_name ?? ''),
    batchCode: typeof r.batch_code === 'string' ? r.batch_code : undefined,
    materialType: (r.material_type as MaterialType) ?? 'PP',
    inputWeightKg: Number(r.input_weight_kg ?? 1),
    reactorTempC: Number(r.reactor_temp_c ?? 30),
    condenserTempC: Number(r.condenser_temp_c ?? 28),
    burnerTempC: Number(r.burner_temp_c ?? 30),
    machineStatus: (r.machine_status as EquipmentStatus) ?? 'siaga',
    alertLevel: r.alert_level as ProductionEquipmentCheck['alertLevel'],
    cleanOutputLiters: Number(r.clean_output_liters ?? 0),
    dirtyOutputLiters: Number(r.dirty_output_liters ?? 0),
    reprocessOutputLiters: Number(r.reprocess_output_liters ?? 0),
    residueKg: Number(r.residue_kg ?? 0),
    source: (r.source as ProductionEquipmentCheck['source']) ?? 'inspeksi_lapangan',
    notes: typeof r.notes === 'string' ? r.notes : undefined,
    checkedBy: String(r.checked_by ?? ''),
    checkedAt:
      typeof r.checked_at === 'string' ? r.checked_at : new Date().toISOString(),
  };
}

function mapWorker(r: DbRow): BsbWorker {
  return {
    id: String(r.id),
    workerCode: String(r.worker_code ?? ''),
    fullName: String(r.full_name ?? ''),
    position: String(r.position ?? ''),
    phone: String(r.phone ?? ''),
    address: String(r.address ?? ''),
    joinDate: String(r.join_date ?? getDateISO(0)),
    workStatus: (r.work_status as WorkerWorkStatus) ?? 'aktif',
    verificationStatus:
      (r.verification_status as WorkerVerificationStatus) ?? 'menunggu_verifikasi',
    emergencyContactName: String(r.emergency_contact_name ?? ''),
    emergencyContactPhone: String(r.emergency_contact_phone ?? ''),
    photoUrl: typeof r.photo_url === 'string' ? r.photo_url : undefined,
    notes: typeof r.notes === 'string' ? r.notes : undefined,
    submissionSource:
      (r.submission_source as BsbWorker['submissionSource']) ?? 'form_mandiri',
    verifiedBy: typeof r.verified_by === 'string' ? r.verified_by : undefined,
    verifiedAt: typeof r.verified_at === 'string' ? r.verified_at : undefined,
    createdAt:
      typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
    updatedAt: typeof r.updated_at === 'string' ? r.updated_at : undefined,
  };
}

/* ==================== AUTH & USER PROFILE SYNC ==================== */

export async function sbSyncUser(
  authUser: SupabaseAuthUser,
  preferredRole?: 'pembeli' | 'perumahan',
): Promise<UserProfile> {
  const client = requireSupabaseClient();
  const uid = authUser.id;
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const email = reqStr(
    authUser.email?.toLowerCase(),
    `${uid}@supabase.local`,
    3,
    160,
  );
  const fallbackName = reqStr(
    (typeof meta.display_name === 'string' && meta.display_name) ||
      (typeof meta.full_name === 'string' && meta.full_name) ||
      (typeof meta.name === 'string' && meta.name) ||
      email.split('@')[0],
    'Pengguna BSB',
    2,
    120,
  );
  const metaRole = meta.role === 'perumahan' ? 'perumahan' : undefined;
  const resolvedFallbackRole: UserRole =
    email === BOOTSTRAPPED_ADMIN_EMAIL || email === 'admin@bsb.id'
      ? 'admin'
      : email === 'sekretaris@bsb.id'
        ? 'sekretaris'
        : preferredRole ?? metaRole ?? 'pembeli';

  const [{ data: pubRow, error: pubErr }, { data: privRow }] = await Promise.all([
    client.from('profiles').select('*').eq('uid', uid).maybeSingle(),
    client.from('profile_private').select('*').eq('uid', uid).maybeSingle(),
  ]);

  if (pubErr) {
    unwrapError(pubErr, 'profiles.select');
  }

  let effectivePub = pubRow as DbRow | null;
  let effectivePriv = privRow as DbRow | null;

  if (!effectivePub) {
    const nowIso = new Date().toISOString();
    const { data: insertedPub, error: insPubErr } = await client
      .from('profiles')
      .upsert({
        uid,
        display_name: fallbackName,
        role: resolvedFallbackRole,
        created_at: nowIso,
        updated_at: nowIso,
      })
      .select('*')
      .single();
    if (insPubErr) unwrapError(insPubErr, 'profiles.upsert');
    effectivePub = insertedPub as DbRow;
  }

  if (!effectivePriv) {
    const nowIso = new Date().toISOString();
    const { data: insertedPriv, error: insPrivErr } = await client
      .from('profile_private')
      .upsert({
        uid,
        email,
        phone: typeof meta.phone === 'string' && meta.phone ? meta.phone : null,
        address:
          typeof meta.address === 'string' && meta.address
            ? meta.address
            : 'Kab. Banjarnegara, Jawa Tengah',
        coordinates: { lat: BSB_COORDS.lat, lng: BSB_COORDS.lng },
        updated_at: nowIso,
      })
      .select('*')
      .single();
    if (insPrivErr) unwrapError(insPrivErr, 'profile_private.upsert');
    effectivePriv = insertedPriv as DbRow;
  }

  const coords =
    effectivePriv?.coordinates &&
    typeof effectivePriv.coordinates === 'object' &&
    typeof (effectivePriv.coordinates as GeoCoordinates).lat === 'number' &&
    typeof (effectivePriv.coordinates as GeoCoordinates).lng === 'number'
      ? {
          lat: (effectivePriv.coordinates as GeoCoordinates).lat,
          lng: (effectivePriv.coordinates as GeoCoordinates).lng,
        }
      : undefined;

  return {
    uid,
    displayName: String(effectivePub.display_name ?? fallbackName),
    email: String(effectivePriv?.email ?? email),
    picName:
      typeof effectivePriv?.pic_name === 'string'
        ? effectivePriv.pic_name
        : undefined,
    phone:
      typeof effectivePriv?.phone === 'string' ? effectivePriv.phone : undefined,
    address:
      typeof effectivePriv?.address === 'string'
        ? effectivePriv.address
        : undefined,
    bankAccountInfo:
      typeof effectivePriv?.bank_account_info === 'string'
        ? effectivePriv.bank_account_info
        : undefined,
    coordinates: coords,
    role: (effectivePub.role as UserRole) ?? resolvedFallbackRole,
    createdAt:
      typeof effectivePub.created_at === 'string'
        ? effectivePub.created_at
        : undefined,
    updatedAt:
      typeof effectivePub.updated_at === 'string'
        ? effectivePub.updated_at
        : undefined,
  };
}

export async function sbUpdateUserProfile(
  uid: string,
  payload: UpdateProfilePayload,
): Promise<UserProfile> {
  const client = requireSupabaseClient();
  await requireAuthenticatedUid();
  const nowIso = new Date().toISOString();
  const displayName = reqStr(payload.displayName, 'Pengguna BSB', 2, 120);
  const email = reqStr(payload.email.toLowerCase(), `${uid}@supabase.local`, 3, 160);
  const coords = payload.coordinates
    ? clampToBanjarnegara(payload.coordinates.lat, payload.coordinates.lng)
    : undefined;

  const { data: pubData, error: pubErr } = await client
    .from('profiles')
    .update({
      display_name: displayName,
      updated_at: nowIso,
    })
    .eq('uid', uid)
    .select('*')
    .single();
  if (pubErr) unwrapError(pubErr, 'profiles.update');

  const privPatch: DbRow = {
    uid,
    email,
    pic_name: safeStr(payload.picName, 100),
    phone: safeStr(payload.phone, 20),
    address: safeStr(payload.address, 350),
    bank_account_info: safeStr(payload.bankAccountInfo, 180),
    updated_at: nowIso,
  };
  if (coords) {
    privPatch.coordinates = coords;
  }

  const { data: privData, error: privErr } = await client
    .from('profile_private')
    .upsert(privPatch)
    .select('*')
    .single();
  if (privErr) unwrapError(privErr, 'profile_private.upsert');

  const freshCoords =
    privData?.coordinates &&
    typeof privData.coordinates === 'object' &&
    typeof (privData.coordinates as GeoCoordinates).lat === 'number'
      ? {
          lat: (privData.coordinates as GeoCoordinates).lat,
          lng: (privData.coordinates as GeoCoordinates).lng,
        }
      : undefined;

  return {
    uid,
    displayName: String(pubData.display_name ?? displayName),
    email: String(privData?.email ?? email),
    picName: typeof privData?.pic_name === 'string' ? privData.pic_name : undefined,
    phone: typeof privData?.phone === 'string' ? privData.phone : undefined,
    address: typeof privData?.address === 'string' ? privData.address : undefined,
    bankAccountInfo:
      typeof privData?.bank_account_info === 'string'
        ? privData.bank_account_info
        : undefined,
    coordinates: freshCoords,
    role: (pubData.role as UserRole) ?? 'pembeli',
    createdAt:
      typeof pubData.created_at === 'string' ? pubData.created_at : undefined,
    updatedAt:
      typeof pubData.updated_at === 'string' ? pubData.updated_at : undefined,
  };
}

/* ==================== PUBLIC BOOTSTRAP & USER SCOPED QUERIES ==================== */

export async function sbLoadPublicData(): Promise<PublicBootstrapPayload> {
  const client = requireSupabaseClient();
  const [prodRes, partRes, slideRes, metricsRes, payCfgRes] = await Promise.all([
    client.from('products').select('*').limit(100),
    client.from('partners').select('*').limit(100),
    client.from('hero_slides').select('*').order('sort_order', { ascending: true }).limit(50),
    client.from('site_metrics').select('*').eq('id', 'metrics').maybeSingle(),
    client.from('payment_config').select('*').eq('id', 'paymentConfig').maybeSingle(),
  ]);

  if (prodRes.error) unwrapError(prodRes.error, 'products.select');
  if (partRes.error) unwrapError(partRes.error, 'partners.select');
  if (slideRes.error) unwrapError(slideRes.error, 'hero_slides.select');
  if (metricsRes.error) unwrapError(metricsRes.error, 'site_metrics.select');
  if (payCfgRes.error) unwrapError(payCfgRes.error, 'payment_config.select');

  const prodRows = (prodRes.data ?? []) as DbRow[];
  const partRows = (partRes.data ?? []) as DbRow[];
  const slideRows = (slideRes.data ?? []) as DbRow[];

  const needsInitialSeed = prodRows.length === 0;

  return {
    products: prodRows.length
      ? prodRows.map(mapProduct)
      : INITIAL_PRODUCTS.map((p) => ({ ...p })),
    partners: partRows.length
      ? partRows.map(mapPartner)
      : INITIAL_PARTNERS.map((p) => ({ ...p })),
    heroSlides: slideRows.length
      ? slideRows.map(mapHeroSlide)
      : INITIAL_HERO_SLIDES.map((s) => ({ ...s })),
    metrics: metricsRes.data
      ? mapMetrics(metricsRes.data as DbRow)
      : { ...INITIAL_SITE_METRICS, id: 'metrics' },
    paymentConfig: payCfgRes.data
      ? mapPaymentConfig(payCfgRes.data as DbRow)
      : { ...BSB_PAYMENT_CHANNELS },
    needsInitialSeed,
  };
}

export async function sbLoadUserScopedData(
  profile: UserProfile,
): Promise<PortalStatePayload> {
  const client = requireSupabaseClient();
  const pub = await sbLoadPublicData();
  const uid = profile.uid;
  const isStaff = profile.role === 'admin' || profile.role === 'sekretaris';
  const isAdmin = profile.role === 'admin';

  if (!isStaff) {
    const [ordersRes, depositsRes, payRes] = await Promise.all([
      profile.role === 'pembeli'
        ? client
            .from('orders')
            .select('*')
            .eq('buyer_id', uid)
            .order('created_at', { ascending: false })
            .limit(100)
        : Promise.resolve({ data: [], error: null }),
      profile.role === 'perumahan'
        ? client
            .from('housing_deposits')
            .select('*')
            .eq('housing_unit_id', uid)
            .order('created_at', { ascending: false })
            .limit(100)
        : Promise.resolve({ data: [], error: null }),
      client
        .from('payments')
        .select('*')
        .or(`payer_id.eq.${uid},recipient_id.eq.${uid}`)
        .order('created_at', { ascending: false })
        .limit(150),
    ]);

    if (ordersRes.error) unwrapError(ordersRes.error, 'orders.scoped');
    if (depositsRes.error) unwrapError(depositsRes.error, 'housing_deposits.scoped');
    if (payRes.error) unwrapError(payRes.error, 'payments.scoped');

    const buyerOrders = ((ordersRes.data ?? []) as DbRow[]).map(mapOrder);
    const housingDeposits = ((depositsRes.data ?? []) as DbRow[]).map(mapHousingDeposit);
    const scopedPayments = ((payRes.data ?? []) as DbRow[]).map(mapPayment);

    return {
      ...pub,
      userProfile: profile,
      buyerOrders,
      housingDeposits,
      buyerPayments: scopedPayments.filter(
        (p) => p.direction === 'pembeli_ke_bsb' && p.payerId === uid,
      ),
      housingPayments: scopedPayments.filter(
        (p) =>
          (p.direction === 'bsb_ke_perumahan' && p.recipientId === uid) ||
          (p.direction === 'perumahan_ke_bsb' && p.payerId === uid),
      ),
      adminProducts: [],
      adminOrders: [],
      adminVisits: [],
      adminRawStocks: [],
      adminBatches: [],
      adminDistributions: [],
      adminLedger: [],
      adminHousingDeposits: [],
      adminPayments: [],
      adminIotDevices: [],
      adminEquipmentChecks: [],
      adminHeroSlides: pub.heroSlides,
      adminWorkers: [],
      portalUsers: [],
    };
  }

  const [
    ordersRes,
    visitsRes,
    rawRes,
    batchRes,
    distRes,
    ledgerRes,
    housingRes,
    paymentsRes,
    iotRes,
    checksRes,
    workersRes,
    usersRes,
    privRes,
  ] = await Promise.all([
    client.from('orders').select('*').order('created_at', { ascending: false }).limit(150),
    client.from('visits').select('*').order('created_at', { ascending: false }).limit(150),
    client.from('raw_stocks').select('*').order('created_at', { ascending: false }).limit(150),
    client.from('production_batches').select('*').order('created_at', { ascending: false }).limit(150),
    client.from('distributions').select('*').order('created_at', { ascending: false }).limit(150),
    client.from('ledger_entries').select('*').order('created_at', { ascending: false }).limit(200),
    client.from('housing_deposits').select('*').order('created_at', { ascending: false }).limit(150),
    client.from('payments').select('*').order('created_at', { ascending: false }).limit(200),
    client.from('iot_devices').select('*').limit(50),
    client.from('equipment_checks').select('*').order('checked_at', { ascending: false }).limit(150),
    client.from('workers').select('*').order('created_at', { ascending: false }).limit(150),
    client.from('profiles').select('*').limit(100),
    isAdmin
      ? client.from('profile_private').select('*').limit(100)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (ordersRes.error) unwrapError(ordersRes.error, 'orders.admin');
  if (visitsRes.error) unwrapError(visitsRes.error, 'visits.admin');
  if (rawRes.error) unwrapError(rawRes.error, 'raw_stocks.admin');
  if (batchRes.error) unwrapError(batchRes.error, 'production_batches.admin');
  if (distRes.error) unwrapError(distRes.error, 'distributions.admin');
  if (ledgerRes.error) unwrapError(ledgerRes.error, 'ledger_entries.admin');
  if (housingRes.error) unwrapError(housingRes.error, 'housing_deposits.admin');
  if (paymentsRes.error) unwrapError(paymentsRes.error, 'payments.admin');
  if (iotRes.error) unwrapError(iotRes.error, 'iot_devices.admin');
  if (checksRes.error) unwrapError(checksRes.error, 'equipment_checks.admin');
  if (workersRes.error) unwrapError(workersRes.error, 'workers.admin');
  if (usersRes.error) unwrapError(usersRes.error, 'profiles.admin');

  const adminOrders = ((ordersRes.data ?? []) as DbRow[]).map(mapOrder);
  const adminVisits = ((visitsRes.data ?? []) as DbRow[]).map(mapVisit);
  const adminRawStocks = ((rawRes.data ?? []) as DbRow[]).map(mapRawStock);
  const adminBatches = ((batchRes.data ?? []) as DbRow[]).map(mapBatch);
  const adminDistributions = ((distRes.data ?? []) as DbRow[]).map(mapDistribution);
  const adminLedger = ((ledgerRes.data ?? []) as DbRow[]).map(mapLedgerEntry);
  const adminHousingDeposits = ((housingRes.data ?? []) as DbRow[]).map(mapHousingDeposit);
  const adminPayments = ((paymentsRes.data ?? []) as DbRow[]).map(mapPayment);
  const adminIotDevices = ((iotRes.data ?? []) as DbRow[]).map(mapIotDevice);
  const adminEquipmentChecks = ((checksRes.data ?? []) as DbRow[]).map(mapEquipmentCheck);
  const adminWorkers = ((workersRes.data ?? []) as DbRow[]).map(mapWorker);

  const privMap = new Map<string, DbRow>();
  for (const p of (privRes.data ?? []) as DbRow[]) {
    privMap.set(String(p.uid), p);
  }

  const portalUsers: UserProfile[] = ((usersRes.data ?? []) as DbRow[]).map((u) => {
    const uUid = String(u.uid);
    const priv = privMap.get(uUid);
    const coords =
      priv?.coordinates &&
      typeof priv.coordinates === 'object' &&
      typeof (priv.coordinates as GeoCoordinates).lat === 'number'
        ? {
            lat: (priv.coordinates as GeoCoordinates).lat,
            lng: (priv.coordinates as GeoCoordinates).lng,
          }
        : undefined;
    return {
      uid: uUid,
      displayName: String(u.display_name ?? ''),
      email: typeof priv?.email === 'string' ? priv.email : 'Terlindungi (Privat)',
      picName: typeof priv?.pic_name === 'string' ? priv.pic_name : undefined,
      phone: typeof priv?.phone === 'string' ? priv.phone : undefined,
      address: typeof priv?.address === 'string' ? priv.address : undefined,
      bankAccountInfo:
        typeof priv?.bank_account_info === 'string'
          ? priv.bank_account_info
          : undefined,
      coordinates: coords,
      role: (u.role as UserRole) ?? 'pembeli',
      createdAt: typeof u.created_at === 'string' ? u.created_at : undefined,
      updatedAt: typeof u.updated_at === 'string' ? u.updated_at : undefined,
    };
  });

  return {
    ...pub,
    userProfile: profile,
    buyerOrders: adminOrders.filter((o) => o.buyerId === uid || isAdmin),
    housingDeposits: adminHousingDeposits.filter(
      (d) => d.housingUnitId === uid || isAdmin,
    ),
    buyerPayments: adminPayments.filter(
      (p) => p.direction === 'pembeli_ke_bsb' && (p.payerId === uid || isAdmin),
    ),
    housingPayments: adminPayments.filter(
      (p) =>
        (p.direction === 'bsb_ke_perumahan' || p.direction === 'perumahan_ke_bsb') &&
        (p.payerId === uid || p.recipientId === uid || isAdmin),
    ),
    adminProducts: pub.products,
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
    adminHeroSlides: pub.heroSlides,
    adminWorkers,
    portalUsers,
  };
}

/* ==================== VISITS (ATOMIC BOOKING + PUBLIC TICKET LOOKUP) ==================== */

export async function sbSubmitVisitBooking(
  payload: Omit<VisitBooking, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
): Promise<VisitBooking> {
  const client = requireSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  const id = createId('visit');
  const ticketCode = payload.ticketCode.trim().toUpperCase();
  const nowIso = new Date().toISOString();

  const picName = reqStr(payload.picName, 'Penanggung Jawab', 3, 100);
  const institutionName = reqStr(payload.institutionName, 'Instansi', 3, 150);
  const institutionEmail = reqStr(
    payload.institutionEmail.toLowerCase(),
    'email@instansi.id',
    5,
    160,
  );
  const whatsapp = reqStr(payload.whatsapp, '081200000000', 10, 20);
  const participantCount = Math.max(
    1,
    Math.min(300, Math.round(Number(payload.participantCount) || 1)),
  );
  const purpose = reqStr(
    payload.purpose,
    'Kunjungan edukasi Bank Sampah Banjarnegara.',
    10,
    500,
  );
  const adminNotes = safeStr(payload.adminNotes, 300);

  const { error: ticketErr } = await client.from('visit_tickets').upsert({
    ticket_code: ticketCode,
    institution_name: institutionName,
    visit_date: payload.visitDate,
    participant_count: participantCount,
    status: 'menunggu',
    admin_notes: adminNotes,
    updated_at: nowIso,
  });
  if (ticketErr) unwrapError(ticketErr, 'visit_tickets.upsert');

  const { error: visitErr } = await client.from('visits').insert({
    id,
    ticket_code: ticketCode,
    submitter_uid: user?.id ?? null,
    pic_name: picName,
    institution_name: institutionName,
    institution_email: institutionEmail,
    whatsapp,
    visit_date: payload.visitDate,
    participant_count: participantCount,
    purpose,
    status: 'menunggu',
    admin_notes: adminNotes,
    created_at: nowIso,
    updated_at: nowIso,
  });
  if (visitErr) unwrapError(visitErr, 'visits.insert');

  return {
    id,
    ticketCode,
    picName,
    institutionName,
    institutionEmail,
    whatsapp,
    visitDate: payload.visitDate,
    participantCount,
    purpose,
    status: 'menunggu',
    adminNotes: adminNotes ?? undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function sbLookupVisitTicket(
  ticketCode: string,
): Promise<PublicVisitLookupResult | null> {
  const clean = ticketCode.trim().toUpperCase();
  if (!/^BSB-VIS-[A-Z0-9]{4,10}$/.test(clean)) {
    return null;
  }
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('visit_tickets')
    .select('*')
    .eq('ticket_code', clean)
    .maybeSingle();
  if (error) unwrapError(error, 'visit_tickets.lookup');
  if (!data) return null;
  const d = data as DbRow;
  return {
    ticketCode: String(d.ticket_code ?? clean),
    institutionName: String(d.institution_name ?? ''),
    visitDate: String(d.visit_date ?? ''),
    participantCount: Number(d.participant_count ?? 1),
    status: (d.status as VisitStatus) ?? 'menunggu',
    adminNotes: typeof d.admin_notes === 'string' ? d.admin_notes : undefined,
    updatedAt: typeof d.updated_at === 'string' ? d.updated_at : undefined,
  };
}

export async function sbUpdateVisitStatus(
  bookingId: string,
  status: VisitStatus,
  adminNotes?: string,
): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: visitRow, error: getErr } = await client
    .from('visits')
    .select('ticket_code')
    .eq('id', bookingId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'visits.get');
  if (!visitRow) {
    throw new Error('Data pengajuan kunjungan tidak ditemukan.');
  }

  const cleanNotes = safeStr(adminNotes, 300);
  const ticketCode = String((visitRow as DbRow).ticket_code ?? '');

  const { error: updErr } = await client
    .from('visits')
    .update({
      status,
      admin_notes: cleanNotes,
      updated_at: nowIso,
    })
    .eq('id', bookingId);
  if (updErr) unwrapError(updErr, 'visits.update');

  if (ticketCode) {
    const { error: tErr } = await client
      .from('visit_tickets')
      .update({
        status,
        admin_notes: cleanNotes,
        updated_at: nowIso,
      })
      .eq('ticket_code', ticketCode);
    if (tErr) unwrapError(tErr, 'visit_tickets.update');
  }
}

/* ==================== ORDERS & STOCK RESERVATION ==================== */

export async function sbCreateOrder(
  orderInput: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<Order> {
  const uid = await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const id = createId('ord');
  const nowIso = new Date().toISOString();

  const productIds = orderInput.items.map((i) => i.productId);
  const { data: prodRows, error: prodErr } = await client
    .from('products')
    .select('*')
    .in('id', productIds);
  if (prodErr) unwrapError(prodErr, 'products.selectForOrder');

  const prodMap = new Map<string, DbRow>();
  for (const p of (prodRows ?? []) as DbRow[]) {
    prodMap.set(String(p.id), p);
  }

  for (const item of orderInput.items) {
    const pRow = prodMap.get(item.productId);
    if (!pRow || !pRow.is_active) {
      throw new Error(`Produk "${item.productName}" tidak tersedia atau nonaktif.`);
    }
    const currentStock = Number(pRow.stock ?? 0);
    if (currentStock < item.quantity) {
      throw new Error(
        `Stok "${String(pRow.name)}" tersisa ${currentStock} ${String(pRow.unit)}. Kurangi jumlah pesanan Anda.`,
      );
    }
  }

  for (const item of orderInput.items) {
    const pRow = prodMap.get(item.productId)!;
    const currentStock = Number(pRow.stock ?? 0);
    const { error: stockErr } = await client
      .from('products')
      .update({
        stock: Math.max(currentStock - item.quantity, 0),
        updated_at: nowIso,
      })
      .eq('id', item.productId);
    if (stockErr) unwrapError(stockErr, 'products.decrementStock');
  }

  const clamped = clampToBanjarnegara(
    orderInput.deliveryLat,
    orderInput.deliveryLng,
  );
  const hasOrderProofOrDetail = Boolean(
    orderInput.paymentDetail ||
      orderInput.paymentReference ||
      orderInput.paymentProofUrl,
  );
  const paymentMethod = orderInput.paymentMethod ?? 'cod';
  const paidAt =
    paymentMethod !== 'cod' && hasOrderProofOrDetail
      ? nowIso
      : orderInput.paymentProofUrl
        ? nowIso
        : undefined;

  const orderCode = reqStr(orderInput.orderCode, generateCode('BSB-ORD'), 4, 40);
  const buyerName = reqStr(orderInput.buyerName, 'Pembeli BSB', 2, 120);
  const buyerPhone = reqStr(orderInput.buyerPhone, '081200000000', 10, 20);
  const deliveryAddress = reqStr(
    orderInput.deliveryAddress,
    'Kab. Banjarnegara',
    5,
    350,
  );
  const distanceKm = Math.max(
    0,
    Math.min(2000, Number(orderInput.distanceKm) || 0),
  );
  const totalAmount = Math.max(0, Number(orderInput.totalAmount) || 0);

  const { error: ordErr } = await client.from('orders').insert({
    id,
    order_code: orderCode,
    buyer_id: uid,
    buyer_name: buyerName,
    buyer_phone: buyerPhone,
    buyer_email: safeStr(orderInput.buyerEmail, 160),
    delivery_address: deliveryAddress,
    delivery_lat: clamped.lat,
    delivery_lng: clamped.lng,
    distance_km: distanceKm,
    items: orderInput.items,
    total_amount: totalAmount,
    payment_method: paymentMethod,
    payment_detail: safeStr(orderInput.paymentDetail, 160),
    payment_reference: safeStr(orderInput.paymentReference, 100),
    payment_proof_url: safeStr(orderInput.paymentProofUrl, 750_000),
    payment_status: 'menunggu_verifikasi',
    paid_at: paidAt ?? null,
    status: 'pesan',
    notes: safeStr(orderInput.notes, 300),
    created_at: nowIso,
    updated_at: nowIso,
  });
  if (ordErr) unwrapError(ordErr, 'orders.insert');

  if (totalAmount > 0) {
    const payId = createId('pay');
    const payStatus =
      paymentMethod === 'cod' && !orderInput.paymentProofUrl
        ? 'menunggu_pembayaran'
        : hasOrderProofOrDetail
          ? 'menunggu_konfirmasi'
          : 'menunggu_pembayaran';
    const descRaw = `Pembayaran pesanan ${orderCode} (${orderInput.items
      .map((i) => `${i.productName} x ${i.quantity}`)
      .join(', ')})`;

    const { error: payErr } = await client.from('payments').insert({
      id: payId,
      payment_code: generateCode('BSB-PAY'),
      direction: 'pembeli_ke_bsb',
      payer_id: uid,
      payer_name: reqStr(orderInput.buyerName, 'Pembeli BSB', 2, 140),
      recipient_id: 'bsb-kasilib',
      recipient_name: 'Bank Sampah Banjarnegara (BSB Kasilib)',
      related_type: 'order',
      related_id: id,
      related_code: orderCode,
      description: descRaw.slice(0, 250),
      amount: totalAmount,
      method: paymentMethod,
      account_info: safeStr(orderInput.paymentDetail, 180),
      reference_number: safeStr(orderInput.paymentReference, 100),
      proof_image_url: safeStr(orderInput.paymentProofUrl, 750_000),
      status: payStatus,
      paid_at: paidAt ?? null,
      created_at: nowIso,
      updated_at: nowIso,
    });
    if (payErr) unwrapError(payErr, 'payments.insertForOrder');
  }

  return {
    id,
    orderCode,
    buyerId: uid,
    buyerName,
    buyerPhone,
    buyerEmail: orderInput.buyerEmail,
    deliveryAddress,
    deliveryLat: clamped.lat,
    deliveryLng: clamped.lng,
    distanceKm,
    items: orderInput.items,
    totalAmount,
    paymentMethod,
    paymentDetail: orderInput.paymentDetail,
    paymentReference: orderInput.paymentReference,
    paymentProofUrl: orderInput.paymentProofUrl,
    paymentStatus: 'menunggu_verifikasi',
    paidAt,
    status: 'pesan',
    notes: orderInput.notes,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function sbCancelOrder(orderId: string): Promise<void> {
  const uid = await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: ordRow, error: getErr } = await client
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'orders.get');
  if (!ordRow) throw new Error('Pesanan tidak ditemukan.');
  const target = mapOrder(ordRow as DbRow);

  if (target.buyerId !== uid) {
    throw new Error('Anda hanya dapat membatalkan pesanan milik akun Anda sendiri.');
  }
  if (target.status !== 'pesan') {
    throw new Error('Pesanan hanya dapat dibatalkan oleh pembeli saat status masih Pesan.');
  }

  for (const item of target.items) {
    const { data: pRow } = await client
      .from('products')
      .select('stock')
      .eq('id', item.productId)
      .maybeSingle();
    if (pRow) {
      await client
        .from('products')
        .update({
          stock: Number((pRow as DbRow).stock ?? 0) + item.quantity,
          updated_at: nowIso,
        })
        .eq('id', item.productId);
    }
  }

  const { error: updErr } = await client
    .from('orders')
    .update({
      status: 'dibatalkan',
      payment_status: 'ditolak',
      updated_at: nowIso,
    })
    .eq('id', orderId);
  if (updErr) unwrapError(updErr, 'orders.cancel');

  const { data: payRows } = await client
    .from('payments')
    .select('*')
    .eq('payer_id', uid)
    .eq('related_code', target.orderCode);

  for (const pRow of (payRows ?? []) as DbRow[]) {
    if (
      pRow.status === 'menunggu_pembayaran' ||
      pRow.status === 'menunggu_konfirmasi'
    ) {
      await client
        .from('payments')
        .update({
          status: 'ditolak',
          notes:
            typeof pRow.notes === 'string' && pRow.notes
              ? `${pRow.notes} (Pesanan dibatalkan oleh pembeli)`.slice(0, 300)
              : 'Pesanan dibatalkan oleh pembeli',
          updated_at: nowIso,
        })
        .eq('id', String(pRow.id));
    }
  }
}

export async function sbDeleteCancelledOrder(
  orderId: string,
  isAdmin: boolean,
): Promise<void> {
  const uid = await requireAuthenticatedUid();
  const client = requireSupabaseClient();

  const { data: ordRow, error: getErr } = await client
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'orders.get');
  if (!ordRow) throw new Error('Pesanan tidak ditemukan.');
  const target = mapOrder(ordRow as DbRow);

  if (!isAdmin && target.buyerId !== uid) {
    throw new Error('Anda tidak berhak menghapus pesanan ini.');
  }
  if (target.status !== 'dibatalkan') {
    throw new Error('Hanya pesanan berstatus Dibatalkan yang dapat dihapus.');
  }

  await client
    .from('payments')
    .delete()
    .eq('related_code', target.orderCode)
    .neq('status', 'terkonfirmasi');

  const { error: delErr } = await client.from('orders').delete().eq('id', orderId);
  if (delErr) unwrapError(delErr, 'orders.delete');
}

const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pesan: ['proses', 'dibatalkan'],
  proses: ['antar', 'selesai', 'dibatalkan'],
  antar: ['selesai', 'dibatalkan'],
  selesai: [],
  dibatalkan: [],
};

export async function sbUpdateOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  notes: string | undefined,
  recordedBy: string,
): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: ordRow, error: getErr } = await client
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'orders.get');
  if (!ordRow) throw new Error('Pesanan tidak ditemukan.');
  const liveOrder = mapOrder(ordRow as DbRow);

  if (liveOrder.status === nextStatus) return;
  const allowed = VALID_ORDER_TRANSITIONS[liveOrder.status] ?? [];
  if (!allowed.includes(nextStatus)) {
    throw new Error(
      `Transisi status pesanan dari "${liveOrder.status}" ke "${nextStatus}" tidak valid.`,
    );
  }

  if (nextStatus === 'dibatalkan') {
    for (const item of liveOrder.items) {
      const { data: pRow } = await client
        .from('products')
        .select('stock')
        .eq('id', item.productId)
        .maybeSingle();
      if (pRow) {
        await client
          .from('products')
          .update({
            stock: Number((pRow as DbRow).stock ?? 0) + item.quantity,
            updated_at: nowIso,
          })
          .eq('id', item.productId);
      }
    }
  }

  const { data: existingLedger } =
    nextStatus === 'selesai' || nextStatus === 'dibatalkan'
      ? await client
          .from('ledger_entries')
          .select('*')
          .in('reference_code', [liveOrder.orderCode, `${liveOrder.orderCode}-REFUND`])
      : { data: [] };

  const ledgerList = (existingLedger ?? []) as DbRow[];

  if (nextStatus === 'dibatalkan' && liveOrder.totalAmount > 0) {
    const refundRef = `${liveOrder.orderCode}-REFUND`;
    const hadIncome =
      liveOrder.paymentStatus === 'terkonfirmasi' ||
      ledgerList.some(
        (l) => l.reference_code === liveOrder.orderCode && l.type === 'pemasukan',
      );
    const alreadyRefunded = ledgerList.some((l) => l.reference_code === refundRef);
    if (hadIncome && !alreadyRefunded) {
      await client.from('ledger_entries').insert({
        id: createId('led'),
        type: 'pengeluaran',
        category: 'Pengembalian Dana Pesanan',
        description: `Pembatalan & pengembalian dana pesanan ${liveOrder.buyerName} (${liveOrder.orderCode})`.slice(
          0,
          250,
        ),
        amount: liveOrder.totalAmount,
        reference_code: refundRef.slice(0, 60),
        entry_date: getDateISO(0),
        recorded_by: reqStr(recordedBy, 'Admin BSB', 2, 120),
        created_at: nowIso,
      });
    }
  }

  if (nextStatus === 'selesai' && liveOrder.totalAmount > 0) {
    const alreadyPosted = ledgerList.some(
      (l) => l.reference_code === liveOrder.orderCode,
    );
    if (!alreadyPosted) {
      const hasFaspol = liveOrder.items.some((i) =>
        i.productName.toLowerCase().includes('faspol'),
      );
      const hasPetasol = liveOrder.items.some((i) =>
        i.productName.toLowerCase().includes('petasol'),
      );
      const payLabel = PAYMENT_METHOD_LABEL[liveOrder.paymentMethod ?? 'cod'];
      await client.from('ledger_entries').insert({
        id: createId('led'),
        type: 'pemasukan',
        category: hasFaspol
          ? 'Penjualan Mesin FASPOL'
          : hasPetasol
            ? 'Penjualan Petasol'
            : 'Penjualan Produk Daur Ulang',
        description: `Pelunasan pesanan ${liveOrder.buyerName} [${payLabel}] (${liveOrder.items
          .map((i) => `${i.quantity} ${i.unit}`)
          .join(', ')})`.slice(0, 250),
        amount: liveOrder.totalAmount,
        reference_code: liveOrder.orderCode.slice(0, 60),
        entry_date: getDateISO(0),
        recorded_by: reqStr(recordedBy, 'Admin BSB', 2, 120),
        created_at: nowIso,
      });
    }
  }

  const orderPatch: DbRow = {
    status: nextStatus,
    notes: safeStr(notes ?? liveOrder.notes, 300),
    updated_at: nowIso,
  };
  if (nextStatus === 'selesai') {
    orderPatch.payment_status = 'terkonfirmasi';
    orderPatch.payment_confirmed_at = liveOrder.paymentConfirmedAt ?? nowIso;
    orderPatch.payment_confirmed_by =
      liveOrder.paymentConfirmedBy ?? reqStr(recordedBy, 'Admin BSB', 2, 120);
  } else if (nextStatus === 'dibatalkan') {
    orderPatch.payment_status = 'ditolak';
    orderPatch.payment_confirmed_at = null;
  }
  const { error: updErr } = await client
    .from('orders')
    .update(orderPatch)
    .eq('id', orderId);
  if (updErr) unwrapError(updErr, 'orders.updateStatus');

  if (nextStatus === 'selesai' || nextStatus === 'dibatalkan') {
    const { data: payRows } = await client
      .from('payments')
      .select('*')
      .eq('related_code', liveOrder.orderCode);

    for (const pRow of (payRows ?? []) as DbRow[]) {
      if (nextStatus === 'selesai' && pRow.status !== 'terkonfirmasi') {
        await client
          .from('payments')
          .update({
            status: 'terkonfirmasi',
            confirmed_at: nowIso,
            confirmed_by: reqStr(recordedBy, 'Admin BSB', 2, 120),
            updated_at: nowIso,
          })
          .eq('id', String(pRow.id));
      } else if (nextStatus === 'dibatalkan' && pRow.related_type === 'order') {
        await client
          .from('payments')
          .update({
            status: 'ditolak',
            notes:
              pRow.status === 'terkonfirmasi'
                ? safeStr(notes, 300) ??
                  'Pesanan dibatalkan staf BSB — dana dikembalikan di Buku Kas'
                : safeStr(
                    notes ??
                      (typeof pRow.notes === 'string' ? pRow.notes : undefined),
                    300,
                  ) ?? 'Pesanan dibatalkan oleh staf BSB',
            updated_at: nowIso,
          })
          .eq('id', String(pRow.id));
      }
    }
  }
}

/* ==================== ORDER & BILL PAYMENTS ==================== */

export async function sbSubmitOrderPayment(
  orderId: string,
  isStaff: boolean,
  payload: {
    method: PaymentMethod;
    referenceNumber?: string;
    detail?: string;
    proofImageUrl?: string;
  },
): Promise<void> {
  const uid = await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: ordRow, error: getErr } = await client
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'orders.get');
  if (!ordRow) throw new Error('Pesanan tidak ditemukan.');
  const order = mapOrder(ordRow as DbRow);

  if (!isStaff && order.buyerId !== uid) {
    throw new Error('Anda tidak berhak mengirim bukti pembayaran untuk pesanan ini.');
  }
  if (order.status === 'dibatalkan') {
    throw new Error('Pesanan sudah dibatalkan sehingga pembayaran tidak dapat dikirim.');
  }
  if (order.paymentStatus === 'terkonfirmasi') {
    throw new Error('Pembayaran pesanan ini sudah terkonfirmasi lunas.');
  }

  const resolvedProof = safeStr(payload.proofImageUrl ?? order.paymentProofUrl, 750_000);
  const resolvedDetail = safeStr(payload.detail ?? order.paymentDetail, 160);
  const resolvedRef = safeStr(payload.referenceNumber ?? order.paymentReference, 100);

  const { error: updErr } = await client
    .from('orders')
    .update({
      payment_method: payload.method,
      payment_detail: resolvedDetail,
      payment_reference: resolvedRef,
      payment_proof_url: resolvedProof,
      payment_status: 'menunggu_verifikasi',
      paid_at: nowIso,
      updated_at: nowIso,
    })
    .eq('id', orderId);
  if (updErr) unwrapError(updErr, 'orders.submitPayment');

  const { data: payRows } = await client
    .from('payments')
    .select('*')
    .eq('payer_id', order.buyerId)
    .eq('related_code', order.orderCode)
    .limit(1);

  if (payRows && payRows.length > 0) {
    const pRow = payRows[0] as DbRow;
    await client
      .from('payments')
      .update({
        method: payload.method,
        account_info: safeStr(
          resolvedDetail ??
            (typeof pRow.account_info === 'string' ? pRow.account_info : undefined),
          180,
        ),
        reference_number: safeStr(
          resolvedRef ??
            (typeof pRow.reference_number === 'string'
              ? pRow.reference_number
              : undefined),
          100,
        ),
        proof_image_url: safeStr(
          resolvedProof ??
            (typeof pRow.proof_image_url === 'string'
              ? pRow.proof_image_url
              : undefined),
          750_000,
        ),
        status: 'menunggu_konfirmasi',
        paid_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', String(pRow.id));
  } else if (order.totalAmount > 0) {
    await client.from('payments').insert({
      id: createId('pay'),
      payment_code: generateCode('BSB-PAY'),
      direction: 'pembeli_ke_bsb',
      payer_id: order.buyerId,
      payer_name: reqStr(order.buyerName, 'Pembeli BSB', 2, 140),
      recipient_id: 'bsb-kasilib',
      recipient_name: 'Bank Sampah Banjarnegara (BSB Kasilib)',
      related_type: 'order',
      related_id: order.id,
      related_code: order.orderCode,
      description: `Pembayaran pesanan ${order.orderCode}`.slice(0, 250),
      amount: order.totalAmount,
      method: payload.method,
      account_info: resolvedDetail,
      reference_number: resolvedRef,
      proof_image_url: resolvedProof,
      status: 'menunggu_konfirmasi',
      paid_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    });
  }
}

export async function sbConfirmOrderPayment(
  orderId: string,
  decision: 'terkonfirmasi' | 'ditolak',
  confirmedBy: string,
  notes?: string,
): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();
  const safeConfirmer = reqStr(confirmedBy, 'Admin BSB', 2, 120);

  const { data: ordRow, error: getErr } = await client
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'orders.get');
  if (!ordRow) throw new Error('Pesanan tidak ditemukan.');
  const order = mapOrder(ordRow as DbRow);

  if (order.status === 'dibatalkan' && decision === 'terkonfirmasi') {
    throw new Error(
      'Tidak dapat mengonfirmasi pembayaran untuk pesanan yang sudah dibatalkan.',
    );
  }

  const { error: updErr } = await client
    .from('orders')
    .update({
      payment_status: decision,
      payment_confirmed_at: decision === 'terkonfirmasi' ? nowIso : null,
      payment_confirmed_by: safeConfirmer,
      updated_at: nowIso,
    })
    .eq('id', orderId);
  if (updErr) unwrapError(updErr, 'orders.confirmPayment');

  const [{ data: payRows }, { data: ledgerRows }] = await Promise.all([
    client.from('payments').select('*').eq('related_code', order.orderCode).limit(5),
    client
      .from('ledger_entries')
      .select('*')
      .eq('reference_code', order.orderCode)
      .limit(5),
  ]);

  if (payRows && payRows.length > 0) {
    const pRow = payRows[0] as DbRow;
    await client
      .from('payments')
      .update({
        status: decision,
        confirmed_at: decision === 'terkonfirmasi' ? nowIso : null,
        confirmed_by: safeConfirmer,
        notes: safeStr(
          notes ?? (typeof pRow.notes === 'string' ? pRow.notes : undefined),
          300,
        ),
        updated_at: nowIso,
      })
      .eq('id', String(pRow.id));
  } else if (order.totalAmount > 0) {
    await client.from('payments').insert({
      id: createId('pay'),
      payment_code: generateCode('BSB-PAY'),
      direction: 'pembeli_ke_bsb',
      payer_id: order.buyerId,
      payer_name: reqStr(order.buyerName, 'Pembeli BSB', 2, 140),
      recipient_id: 'bsb-kasilib',
      recipient_name: 'Bank Sampah Banjarnegara (BSB Kasilib)',
      related_type: 'order',
      related_id: order.id,
      related_code: order.orderCode,
      description: `Pembayaran pesanan ${order.orderCode}`.slice(0, 250),
      amount: order.totalAmount,
      method: order.paymentMethod ?? 'cod',
      account_info: safeStr(order.paymentDetail, 180),
      reference_number: safeStr(order.paymentReference, 100),
      proof_image_url: safeStr(order.paymentProofUrl, 750_000),
      status: decision,
      paid_at: order.paidAt ?? nowIso,
      confirmed_at: decision === 'terkonfirmasi' ? nowIso : null,
      confirmed_by: safeConfirmer,
      notes: safeStr(notes, 300),
      created_at: nowIso,
      updated_at: nowIso,
    });
  }

  if (
    decision === 'terkonfirmasi' &&
    order.totalAmount > 0 &&
    (!ledgerRows || ledgerRows.length === 0)
  ) {
    const hasFaspol = order.items.some((i) =>
      i.productName.toLowerCase().includes('faspol'),
    );
    const hasPetasol = order.items.some((i) =>
      i.productName.toLowerCase().includes('petasol'),
    );
    const payLabel = PAYMENT_METHOD_LABEL[order.paymentMethod ?? 'cod'];
    await client.from('ledger_entries').insert({
      id: createId('led'),
      type: 'pemasukan',
      category: hasFaspol
        ? 'Penjualan Mesin FASPOL'
        : hasPetasol
          ? 'Penjualan Petasol'
          : 'Penjualan Produk Daur Ulang',
      description: `Penerimaan pembayaran ${order.buyerName} [${payLabel}]`.slice(
        0,
        250,
      ),
      amount: order.totalAmount,
      reference_code: order.orderCode.slice(0, 60),
      entry_date: getDateISO(0),
      recorded_by: safeConfirmer,
      created_at: nowIso,
    });
  }
}

export async function sbCreatePaymentTransaction(payload: {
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
  confirmedBy?: string;
}): Promise<PaymentTransaction> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const id = createId('pay');
  const paymentCode = generateCode('BSB-PAY');
  const nowIso = new Date().toISOString();
  const paidAt = payload.status !== 'menunggu_pembayaran' ? nowIso : undefined;
  const confirmedAt = payload.status === 'terkonfirmasi' ? nowIso : undefined;

  const payerName = reqStr(payload.payerName, 'Pengguna BSB', 2, 140);
  const recipientName = reqStr(payload.recipientName, 'Penerima BSB', 2, 140);
  const description = reqStr(payload.description, 'Transaksi Pembayaran BSB', 3, 250);
  const amount = Math.max(1, Number(payload.amount) || 1);

  const { error: payErr } = await client.from('payments').insert({
    id,
    payment_code: paymentCode,
    direction: payload.direction,
    payer_id: payload.payerId,
    payer_name: payerName,
    recipient_id: payload.recipientId,
    recipient_name: recipientName,
    related_type: payload.relatedType,
    related_id: safeStr(payload.relatedId, 128),
    related_code: safeStr(payload.relatedCode, 60),
    description,
    amount,
    method: payload.method,
    account_info: safeStr(payload.accountInfo, 180),
    reference_number: safeStr(payload.referenceNumber, 100),
    proof_image_url: safeStr(payload.proofImageUrl, 750_000),
    status: payload.status,
    paid_at: paidAt ?? null,
    confirmed_at: confirmedAt ?? null,
    confirmed_by: safeStr(payload.confirmedBy, 120),
    notes: safeStr(payload.notes, 300),
    created_at: nowIso,
    updated_at: nowIso,
  });
  if (payErr) unwrapError(payErr, 'payments.create');

  if (payload.status === 'terkonfirmasi' && amount > 0) {
    const refKey =
      (payload.relatedType === 'order' ||
        payload.relatedType === 'housing_deposit') &&
      payload.relatedCode
        ? payload.relatedCode
        : paymentCode;
    const { data: existingLedger } = await client
      .from('ledger_entries')
      .select('id')
      .eq('reference_code', refKey)
      .limit(2);
    if (!existingLedger || existingLedger.length === 0) {
      const isIncome =
        payload.direction === 'pembeli_ke_bsb' ||
        payload.direction === 'perumahan_ke_bsb';
      const refNote =
        payload.relatedCode && refKey !== payload.relatedCode
          ? ` [${payload.relatedCode}]`
          : '';
      await client.from('ledger_entries').insert({
        id: createId('led'),
        type: isIncome ? 'pemasukan' : 'pengeluaran',
        category:
          payload.direction === 'bsb_ke_perumahan'
            ? 'Pembayaran Insentif Perumahan'
            : payload.direction === 'perumahan_ke_bsb'
              ? 'Penerimaan Pembayaran Perumahan'
              : 'Penjualan & Pembayaran Langsung',
        description: `${description}${refNote} (${
          isIncome ? payerName : recipientName
        })`.slice(0, 250),
        amount,
        reference_code: refKey.slice(0, 60),
        entry_date: getDateISO(0),
        recorded_by: reqStr(payload.confirmedBy, 'Sistem Pembayaran BSB', 2, 120),
        created_at: nowIso,
      });
    }
  }

  return {
    id,
    paymentCode,
    direction: payload.direction,
    payerId: payload.payerId,
    payerName,
    recipientId: payload.recipientId,
    recipientName,
    relatedType: payload.relatedType,
    relatedId: payload.relatedId,
    relatedCode: payload.relatedCode,
    description,
    amount,
    method: payload.method,
    accountInfo: payload.accountInfo,
    referenceNumber: payload.referenceNumber,
    proofImageUrl: payload.proofImageUrl,
    status: payload.status,
    createdAt: nowIso,
    updatedAt: nowIso,
    paidAt,
    confirmedAt,
    confirmedBy: payload.confirmedBy,
    notes: payload.notes,
  };
}

export async function sbPayBillTransaction(
  paymentId: string,
  isAdmin: boolean,
  payload: {
    method: PaymentMethod;
    accountInfo?: string;
    referenceNumber?: string;
    proofImageUrl?: string;
    notes?: string;
  },
): Promise<void> {
  const uid = await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: pRow, error: getErr } = await client
    .from('payments')
    .select('*')
    .eq('id', paymentId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'payments.get');
  if (!pRow) throw new Error('Data tagihan pembayaran tidak ditemukan.');
  const target = mapPayment(pRow as DbRow);

  if (!isAdmin && target.payerId !== uid) {
    throw new Error('Anda hanya dapat membayar tagihan milik akun Anda sendiri.');
  }
  if (target.status === 'terkonfirmasi') {
    throw new Error('Tagihan pembayaran ini sudah lunas dan terkonfirmasi.');
  }

  const { error: updErr } = await client
    .from('payments')
    .update({
      method: payload.method,
      account_info: safeStr(payload.accountInfo ?? target.accountInfo, 180),
      reference_number: safeStr(
        payload.referenceNumber ?? target.referenceNumber,
        100,
      ),
      proof_image_url: safeStr(
        payload.proofImageUrl ?? target.proofImageUrl,
        750_000,
      ),
      notes: safeStr(payload.notes ?? target.notes, 300),
      status: 'menunggu_konfirmasi',
      paid_at: nowIso,
      updated_at: nowIso,
    })
    .eq('id', paymentId);
  if (updErr) unwrapError(updErr, 'payments.payBill');
}

export async function sbConfirmPaymentTransaction(
  paymentId: string,
  isAdmin: boolean,
  decision: 'terkonfirmasi' | 'ditolak',
  confirmedBy: string,
  notes?: string,
): Promise<void> {
  const uid = await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();
  const safeConfirmer = reqStr(confirmedBy, 'Admin BSB', 2, 120);

  const { data: pRow, error: getErr } = await client
    .from('payments')
    .select('*')
    .eq('id', paymentId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'payments.get');
  if (!pRow) throw new Error('Data transaksi pembayaran tidak ditemukan.');
  const current = mapPayment(pRow as DbRow);

  if (!isAdmin && current.recipientId !== uid) {
    throw new Error('Anda tidak berhak mengonfirmasi transaksi pembayaran ini.');
  }
  if (current.status === decision) return;
  if (current.status === 'terkonfirmasi' && decision === 'ditolak') {
    throw new Error(
      'Transaksi yang sudah terkonfirmasi tidak dapat langsung ditolak. Catat penyesuaian melalui Buku Kas jika perlu koreksi.',
    );
  }

  const { error: updErr } = await client
    .from('payments')
    .update({
      status: decision,
      confirmed_at: decision === 'terkonfirmasi' ? nowIso : null,
      confirmed_by: safeConfirmer,
      notes: safeStr(notes ?? current.notes, 300),
      updated_at: nowIso,
    })
    .eq('id', paymentId);
  if (updErr) unwrapError(updErr, 'payments.confirm');

  if (current.relatedType === 'order' && current.relatedId) {
    const { data: ordRow } = await client
      .from('orders')
      .select('status,order_code')
      .eq('id', current.relatedId)
      .maybeSingle();
    if (ordRow) {
      if (
        (ordRow as DbRow).status === 'dibatalkan' &&
        decision === 'terkonfirmasi'
      ) {
        throw new Error(
          `Pesanan ${String((ordRow as DbRow).order_code)} sudah dibatalkan sehingga pembayarannya tidak dapat dikonfirmasi.`,
        );
      }
      await client
        .from('orders')
        .update({
          payment_status: decision,
          payment_confirmed_at: decision === 'terkonfirmasi' ? nowIso : null,
          payment_confirmed_by: safeConfirmer,
          updated_at: nowIso,
        })
        .eq('id', current.relatedId);
    }
  }

  if (current.relatedType === 'housing_deposit' && current.relatedId) {
    const { data: depRow } = await client
      .from('housing_deposits')
      .select('incentive_paid_at')
      .eq('id', current.relatedId)
      .maybeSingle();
    if (depRow) {
      const depUpdate: DbRow = {
        incentive_payment_status:
          decision === 'terkonfirmasi' ? 'terbayar' : 'menunggu_pembayaran',
        incentive_confirmed_by_housing: decision === 'terkonfirmasi',
        incentive_confirmed_at: decision === 'terkonfirmasi' ? nowIso : null,
        updated_at: nowIso,
      };
      if (isAdmin) {
        depUpdate.incentive_paid_at =
          decision === 'terkonfirmasi'
            ? (depRow as DbRow).incentive_paid_at ?? nowIso
            : null;
      }
      await client
        .from('housing_deposits')
        .update(depUpdate)
        .eq('id', current.relatedId);
    }
  }

  if (isAdmin) {
    const refKey =
      (current.relatedType === 'order' ||
        current.relatedType === 'housing_deposit') &&
      current.relatedCode
        ? current.relatedCode
        : current.paymentCode;
    const { data: ledgerRows } = await client
      .from('ledger_entries')
      .select('id')
      .eq('reference_code', refKey)
      .limit(2);
    if (
      decision === 'terkonfirmasi' &&
      current.amount > 0 &&
      (!ledgerRows || ledgerRows.length === 0)
    ) {
      const isIncome =
        current.direction === 'pembeli_ke_bsb' ||
        current.direction === 'perumahan_ke_bsb';
      const refNote =
        current.relatedCode && refKey !== current.relatedCode
          ? ` [${current.relatedCode}]`
          : '';
      await client.from('ledger_entries').insert({
        id: createId('led'),
        type: isIncome ? 'pemasukan' : 'pengeluaran',
        category:
          current.direction === 'bsb_ke_perumahan'
            ? 'Pembayaran Insentif Perumahan'
            : current.direction === 'perumahan_ke_bsb'
              ? 'Penerimaan Pembayaran Perumahan'
              : 'Penjualan Produk BSB',
        description: `${current.description}${refNote} (${
          isIncome ? current.payerName : current.recipientName
        })`.slice(0, 250),
        amount: current.amount,
        reference_code: refKey.slice(0, 60),
        entry_date: getDateISO(0),
        recorded_by: safeConfirmer,
        created_at: nowIso,
      });
    }
  }
}

/* ==================== HOUSING DEPOSITS & INCENTIVES ==================== */

export async function sbCreateHousingDeposit(
  depositInput: Omit<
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
): Promise<HousingDeposit> {
  const uid = await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const id = createId('prh');
  const nowIso = new Date().toISOString();
  const clamped = depositInput.coordinates
    ? clampToBanjarnegara(depositInput.coordinates.lat, depositInput.coordinates.lng)
    : undefined;

  const depositCode = reqStr(depositInput.depositCode, generateCode('BSB-PRH'), 4, 40);
  const housingName = reqStr(depositInput.housingName, 'Unit Perumahan BSU', 2, 140);
  const picName = reqStr(depositInput.picName, 'Pengurus BSU', 2, 100);
  const phone = reqStr(depositInput.phone, '081200000000', 10, 20);
  const estimatedWeightKg = Math.max(0.1, Number(depositInput.estimatedWeightKg) || 1);
  const estimatedUnitPriceRp = Math.max(
    0,
    Number(depositInput.estimatedUnitPriceRp) || 0,
  );
  const estimatedValueRp = Math.max(0, Number(depositInput.estimatedValueRp) || 0);
  const address = reqStr(depositInput.address, 'Kab. Banjarnegara', 5, 300);

  const { error } = await client.from('housing_deposits').insert({
    id,
    deposit_code: depositCode,
    housing_unit_id: uid,
    housing_name: housingName,
    pic_name: picName,
    phone,
    material_type: depositInput.materialType,
    is_faspol: Boolean(depositInput.isFaspol),
    estimated_weight_kg: estimatedWeightKg,
    is_actual_weight: false,
    estimated_unit_price_rp: estimatedUnitPriceRp,
    estimated_value_rp: estimatedValueRp,
    pickup_method: depositInput.pickupMethod,
    planned_date: depositInput.plannedDate,
    address,
    coordinates: clamped ?? null,
    notes: safeStr(depositInput.notes, 300),
    status: 'diajukan',
    created_at: nowIso,
    updated_at: nowIso,
  });
  if (error) unwrapError(error, 'housing_deposits.insert');

  return {
    ...depositInput,
    id,
    depositCode,
    housingUnitId: uid,
    coordinates: clamped,
    status: 'diajukan',
    isActualWeight: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function sbDeleteHousingDeposit(
  depositId: string,
  isAdmin: boolean,
): Promise<void> {
  const uid = await requireAuthenticatedUid();
  const client = requireSupabaseClient();

  const { data: depRow, error: getErr } = await client
    .from('housing_deposits')
    .select('*')
    .eq('id', depositId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'housing_deposits.get');
  if (!depRow) throw new Error('Data setoran perumahan tidak ditemukan.');
  const target = mapHousingDeposit(depRow as DbRow);

  if (!isAdmin && target.housingUnitId !== uid) {
    throw new Error('Anda hanya dapat menghapus pengajuan setoran milik unit Anda sendiri.');
  }
  if (target.status !== 'diajukan') {
    throw new Error(
      'Pengajuan setoran hanya dapat dibatalkan/dihapus saat status masih Diajukan.',
    );
  }
  const { error: delErr } = await client
    .from('housing_deposits')
    .delete()
    .eq('id', depositId);
  if (delErr) unwrapError(delErr, 'housing_deposits.delete');
}

export async function sbVerifyHousingDeposit(
  depositId: string,
  input: VerifyHousingDepositInput,
  recorderName: string,
): Promise<{ alreadyVerified?: boolean }> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const safeRecorder = reqStr(recorderName, 'Staf BSB', 2, 120);
  const nowIso = new Date().toISOString();

  const { data: depRow, error: getErr } = await client
    .from('housing_deposits')
    .select('*')
    .eq('id', depositId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'housing_deposits.get');
  if (!depRow) throw new Error('Data setoran perumahan tidak ditemukan.');
  const liveDeposit = mapHousingDeposit(depRow as DbRow);

  if (input.nextStatus === 'dijemput_diterima') {
    if (liveDeposit.status === 'tertimbang_tercatat') {
      return { alreadyVerified: true };
    }
    const { error: updErr } = await client
      .from('housing_deposits')
      .update({
        status: 'dijemput_diterima',
        admin_notes: safeStr(input.adminNotes ?? liveDeposit.adminNotes, 300),
        updated_at: nowIso,
      })
      .eq('id', depositId);
    if (updErr) unwrapError(updErr, 'housing_deposits.pickup');
    return {};
  }

  if (liveDeposit.status === 'tertimbang_tercatat') {
    return { alreadyVerified: true };
  }

  const finalWeight =
    input.verifiedWeightKg && input.verifiedWeightKg > 0
      ? input.verifiedWeightKg
      : liveDeposit.estimatedWeightKg;
  const fallbackRate =
    HOUSING_MATERIAL_RATES[liveDeposit.materialType]?.ratePerKg ?? 2800;
  const finalRate =
    input.actualUnitPriceRp !== undefined
      ? input.actualUnitPriceRp
      : liveDeposit.estimatedUnitPriceRp ?? fallbackRate;
  const finalValue =
    input.actualValueRp !== undefined
      ? input.actualValueRp
      : Math.round(finalWeight * finalRate);
  const paymentStatus: IncentivePaymentStatus =
    input.incentivePaymentStatus ?? 'menunggu_pembayaran';

  const [{ data: metricsRow }, { data: ledgerRows }, { data: payRows }] =
    await Promise.all([
      client.from('site_metrics').select('*').eq('id', 'metrics').maybeSingle(),
      client
        .from('ledger_entries')
        .select('id')
        .eq('reference_code', liveDeposit.depositCode)
        .limit(2),
      client
        .from('payments')
        .select('id')
        .eq('related_code', liveDeposit.depositCode)
        .limit(2),
    ]);

  const { error: updErr } = await client
    .from('housing_deposits')
    .update({
      status: 'tertimbang_tercatat',
      verified_weight_kg: finalWeight,
      is_actual_weight: true,
      actual_unit_price_rp: finalRate,
      actual_value_rp: finalValue,
      incentive_payment_status: paymentStatus,
      admin_notes: reqStr(input.adminNotes, 'Terverifikasi petugas BSB', 3, 300),
      updated_at: nowIso,
    })
    .eq('id', depositId);
  if (updErr) unwrapError(updErr, 'housing_deposits.verify');

  if (liveDeposit.isFaspol) {
    const mappedMaterial: MaterialType =
      liveDeposit.materialType === 'PP' ||
      liveDeposit.materialType === 'HDPE' ||
      liveDeposit.materialType === 'PE'
        ? liveDeposit.materialType
        : 'Campuran';
    await client.from('raw_stocks').insert({
      id: createId('raw'),
      material_type: mappedMaterial,
      source_name: `Perumahan: ${liveDeposit.housingName} (${liveDeposit.depositCode})`.slice(
        0,
        140,
      ),
      weight_kg: finalWeight,
      notes: `Verifikasi aktual BSB · ${input.adminNotes}`.slice(0, 300),
      recorded_by: safeRecorder,
      created_at: nowIso,
    });
  }

  if (
    paymentStatus === 'terbayar' &&
    finalValue > 0 &&
    (!ledgerRows || ledgerRows.length === 0)
  ) {
    await client.from('ledger_entries').insert({
      id: createId('led'),
      type: 'pengeluaran',
      category: 'Pembelian Bahan Baku Perumahan',
      description: `Pembayaran insentif ${liveDeposit.housingName} — ${finalWeight} kg ${liveDeposit.materialType} (${
        liveDeposit.isFaspol ? 'FASPOL' : 'Non-FASPOL'
      })`.slice(0, 250),
      amount: finalValue,
      reference_code: liveDeposit.depositCode.slice(0, 60),
      entry_date: getDateISO(0),
      recorded_by: safeRecorder,
      created_at: nowIso,
    });
  }

  if (finalValue > 0 && (!payRows || payRows.length === 0)) {
    await client.from('payments').insert({
      id: createId('pay'),
      payment_code: generateCode('BSB-PAY'),
      direction: 'bsb_ke_perumahan',
      payer_id: 'bsb-kasilib',
      payer_name: 'Bank Sampah Banjarnegara (BSB Kasilib)',
      recipient_id: liveDeposit.housingUnitId,
      recipient_name: reqStr(liveDeposit.housingName, 'Unit Perumahan', 2, 140),
      related_type: 'housing_deposit',
      related_id: liveDeposit.id,
      related_code: liveDeposit.depositCode,
      description: `Insentif setoran ${liveDeposit.depositCode} (${finalWeight} kg ${liveDeposit.materialType})`.slice(
        0,
        250,
      ),
      amount: finalValue,
      method: 'transfer_bank',
      status:
        paymentStatus === 'terbayar' ? 'menunggu_konfirmasi' : 'menunggu_pembayaran',
      paid_at: paymentStatus === 'terbayar' ? nowIso : null,
      created_at: nowIso,
      updated_at: nowIso,
    });
  }

  if (metricsRow) {
    const m = metricsRow as DbRow;
    await client
      .from('site_metrics')
      .update({
        plastic_processed_tons:
          Math.round(
            (Number(m.plastic_processed_tons ?? 0) + finalWeight / 1000) * 100,
          ) / 100,
        updated_at: nowIso,
      })
      .eq('id', 'metrics');
  }

  return {};
}

export async function sbUpdateHousingIncentiveStatus(
  depositId: string,
  paymentStatus: IncentivePaymentStatus,
  recorderName: string,
): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const safeRecorder = reqStr(recorderName, 'Admin BSB', 2, 120);
  const nowIso = new Date().toISOString();

  const { data: depRow, error: getErr } = await client
    .from('housing_deposits')
    .select('*')
    .eq('id', depositId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'housing_deposits.get');
  if (!depRow) throw new Error('Data setoran perumahan tidak ditemukan.');
  const target = mapHousingDeposit(depRow as DbRow);
  const amount =
    target.isActualWeight && target.actualValueRp !== undefined
      ? target.actualValueRp
      : target.estimatedValueRp;

  const [{ data: ledgerRows }, { data: payRows }] = await Promise.all([
    client
      .from('ledger_entries')
      .select('*')
      .eq('reference_code', target.depositCode)
      .limit(5),
    client
      .from('payments')
      .select('*')
      .eq('related_code', target.depositCode)
      .limit(5),
  ]);

  if (paymentStatus === 'terbayar') {
    if (amount > 0 && (!ledgerRows || ledgerRows.length === 0)) {
      await client.from('ledger_entries').insert({
        id: createId('led'),
        type: 'pengeluaran',
        category: 'Pembelian Bahan Baku Perumahan',
        description: `Pembayaran insentif ${target.housingName} (${target.depositCode})`.slice(
          0,
          250,
        ),
        amount,
        reference_code: target.depositCode.slice(0, 60),
        entry_date: getDateISO(0),
        recorded_by: safeRecorder,
        created_at: nowIso,
      });
    }
  } else {
    await client
      .from('ledger_entries')
      .delete()
      .eq('reference_code', target.depositCode)
      .eq('type', 'pengeluaran');
  }

  if (payRows && payRows.length > 0) {
    for (const pRow of payRows as DbRow[]) {
      await client
        .from('payments')
        .update({
          status:
            paymentStatus === 'terbayar' ? 'terkonfirmasi' : 'menunggu_pembayaran',
          paid_at: paymentStatus === 'terbayar' ? pRow.paid_at ?? nowIso : null,
          confirmed_at:
            paymentStatus === 'terbayar' ? pRow.confirmed_at ?? nowIso : null,
          confirmed_by:
            paymentStatus === 'terbayar'
              ? pRow.confirmed_by ?? safeRecorder
              : null,
          updated_at: nowIso,
        })
        .eq('id', String(pRow.id));
    }
  } else if (paymentStatus === 'terbayar' && amount > 0) {
    await client.from('payments').insert({
      id: createId('pay'),
      payment_code: generateCode('BSB-PAY'),
      direction: 'bsb_ke_perumahan',
      payer_id: 'bsb-kasilib',
      payer_name: 'Bank Sampah Banjarnegara (BSB Kasilib)',
      recipient_id: target.housingUnitId,
      recipient_name: reqStr(target.housingName, 'Unit Perumahan', 2, 140),
      related_type: 'housing_deposit',
      related_id: target.id,
      related_code: target.depositCode,
      description: `Pembayaran insentif setoran ${target.depositCode} (${
        target.verifiedWeightKg ?? target.estimatedWeightKg
      } kg ${target.materialType})`.slice(0, 250),
      amount,
      method: target.incentivePaymentMethod ?? 'transfer_bank',
      account_info: safeStr(target.incentivePaymentAccount, 180),
      status: 'terkonfirmasi',
      paid_at: nowIso,
      confirmed_at: nowIso,
      confirmed_by: safeRecorder,
      created_at: nowIso,
      updated_at: nowIso,
    });
  }

  const { error: updErr } = await client
    .from('housing_deposits')
    .update({
      incentive_payment_status: paymentStatus,
      incentive_paid_at:
        paymentStatus === 'terbayar' ? target.incentivePaidAt ?? nowIso : null,
      incentive_confirmed_by_housing:
        paymentStatus === 'terbayar'
          ? target.incentiveConfirmedByHousing ?? false
          : false,
      incentive_confirmed_at:
        paymentStatus === 'terbayar' ? target.incentiveConfirmedAt ?? null : null,
      updated_at: nowIso,
    })
    .eq('id', depositId);
  if (updErr) unwrapError(updErr, 'housing_deposits.incentiveStatus');
}

export async function sbPayHousingIncentive(
  depositId: string,
  payload: {
    method: PaymentMethod;
    accountInfo?: string;
    referenceNumber?: string;
    proofImageUrl?: string;
    notes?: string;
  },
  paidBy: string,
): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const safePaidBy = reqStr(paidBy, 'Admin BSB', 2, 120);
  const nowIso = new Date().toISOString();

  const { data: depRow, error: getErr } = await client
    .from('housing_deposits')
    .select('*')
    .eq('id', depositId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'housing_deposits.get');
  if (!depRow) throw new Error('Data setoran perumahan tidak ditemukan.');
  const dep = mapHousingDeposit(depRow as DbRow);

  const amount =
    dep.isActualWeight && dep.actualValueRp !== undefined
      ? dep.actualValueRp
      : dep.estimatedValueRp;
  const resolvedProof = safeStr(
    payload.proofImageUrl ?? dep.incentivePaymentProofUrl,
    750_000,
  );

  const [{ data: payRows }, { data: ledgerRows }] = await Promise.all([
    client.from('payments').select('*').eq('related_code', dep.depositCode).limit(5),
    client
      .from('ledger_entries')
      .select('id')
      .eq('reference_code', dep.depositCode)
      .limit(5),
  ]);

  const { error: updErr } = await client
    .from('housing_deposits')
    .update({
      incentive_payment_status: 'terbayar',
      incentive_payment_method: payload.method,
      incentive_payment_account: safeStr(payload.accountInfo, 180),
      incentive_payment_ref: safeStr(payload.referenceNumber, 100),
      incentive_payment_proof_url: resolvedProof,
      incentive_paid_at: nowIso,
      incentive_confirmed_by_housing: false,
      updated_at: nowIso,
    })
    .eq('id', depositId);
  if (updErr) unwrapError(updErr, 'housing_deposits.payIncentive');

  if (payRows && payRows.length > 0) {
    const pRow = payRows[0] as DbRow;
    await client
      .from('payments')
      .update({
        method: payload.method,
        account_info: safeStr(payload.accountInfo, 180),
        reference_number: safeStr(payload.referenceNumber, 100),
        proof_image_url: safeStr(
          resolvedProof ??
            (typeof pRow.proof_image_url === 'string'
              ? pRow.proof_image_url
              : undefined),
          750_000,
        ),
        status: 'menunggu_konfirmasi',
        paid_at: nowIso,
        notes: safeStr(payload.notes, 300),
        updated_at: nowIso,
      })
      .eq('id', String(pRow.id));
  } else if (amount > 0) {
    await client.from('payments').insert({
      id: createId('pay'),
      payment_code: generateCode('BSB-PAY'),
      direction: 'bsb_ke_perumahan',
      payer_id: 'bsb-kasilib',
      payer_name: 'Bank Sampah Banjarnegara (BSB Kasilib)',
      recipient_id: dep.housingUnitId,
      recipient_name: reqStr(dep.housingName, 'Unit Perumahan', 2, 140),
      related_type: 'housing_deposit',
      related_id: dep.id,
      related_code: dep.depositCode,
      description: `Pembayaran insentif setoran ${dep.depositCode} (${
        dep.verifiedWeightKg ?? dep.estimatedWeightKg
      } kg ${dep.materialType})`.slice(0, 250),
      amount,
      method: payload.method,
      account_info: safeStr(payload.accountInfo, 180),
      reference_number: safeStr(payload.referenceNumber, 100),
      proof_image_url: resolvedProof,
      status: 'menunggu_konfirmasi',
      paid_at: nowIso,
      notes: safeStr(payload.notes, 300),
      created_at: nowIso,
      updated_at: nowIso,
    });
  }

  if (amount > 0 && (!ledgerRows || ledgerRows.length === 0)) {
    await client.from('ledger_entries').insert({
      id: createId('led'),
      type: 'pengeluaran',
      category: 'Pembelian Bahan Baku Perumahan',
      description: `Pembayaran insentif ${dep.housingName} (${dep.depositCode})`.slice(
        0,
        250,
      ),
      amount,
      reference_code: dep.depositCode.slice(0, 60),
      entry_date: getDateISO(0),
      recorded_by: safePaidBy,
      created_at: nowIso,
    });
  }
}

/* ==================== CATALOG, STOCK, PRODUCTION, DISTRIBUTIONS, LEDGER ==================== */

export async function sbSaveProduct(product: Product): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const id = product.id?.trim() || createId('prod');
  const { error } = await client.from('products').upsert({
    id,
    name: reqStr(product.name, 'Produk BSB', 2, 120),
    category: reqStr(product.category, 'petasol', 2, 60),
    description: reqStr(
      product.description,
      'Produk Bank Sampah Banjarnegara.',
      5,
      600,
    ),
    price: Math.max(0, Number(product.price) || 0),
    unit: reqStr(product.unit, 'unit', 1, 30),
    stock: Math.max(0, Number(product.stock) || 0),
    is_active: Boolean(product.isActive),
    lkpp_info: safeStr(product.lkppInfo, 200),
    image_url: safeStr(product.imageUrl, 750_000),
    updated_at: new Date().toISOString(),
  });
  if (error) unwrapError(error, 'products.upsert');
}

export async function sbDeleteProduct(productId: string): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const { error } = await client.from('products').delete().eq('id', productId);
  if (error) unwrapError(error, 'products.delete');
}

export async function sbAddRawStock(
  entry: Omit<RawMaterialStock, 'id' | 'createdAt'>,
): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const { error } = await client.from('raw_stocks').insert({
    id: createId('raw'),
    material_type: entry.materialType,
    source_name: reqStr(entry.sourceName, 'Pemasok BSB', 2, 140),
    weight_kg: Math.max(0.1, Number(entry.weightKg) || 1),
    notes: safeStr(entry.notes, 300),
    recorded_by: reqStr(entry.recordedBy, 'Staf BSB', 2, 120),
    created_at: new Date().toISOString(),
  });
  if (error) unwrapError(error, 'raw_stocks.insert');
}

export async function sbAddProductionBatch(
  batchInput: Omit<ProductionBatch, 'id' | 'createdAt'>,
): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const [{ data: prodRow }, { data: metricsRow }] = await Promise.all([
    client.from('products').select('stock,unit').eq('id', batchInput.productId).maybeSingle(),
    client.from('site_metrics').select('*').eq('id', 'metrics').maybeSingle(),
  ]);

  const { error: batchErr } = await client.from('production_batches').insert({
    id: createId('batch'),
    batch_code: reqStr(batchInput.batchCode, generateCode('FSP'), 4, 40),
    material_type: batchInput.materialType,
    input_weight_kg: Math.max(0.1, Number(batchInput.inputWeightKg) || 1),
    output_petasol_liters: Math.max(0, Number(batchInput.outputPetasolLiters) || 0),
    output_residue_kg: Math.max(0, Number(batchInput.outputResidueKg) || 0),
    product_id: batchInput.productId,
    operator_name: reqStr(batchInput.operatorName, 'Operator FASPOL', 2, 100),
    notes: safeStr(batchInput.notes, 300),
    created_at: nowIso,
  });
  if (batchErr) unwrapError(batchErr, 'production_batches.insert');

  if (prodRow) {
    const unitStr = String((prodRow as DbRow).unit ?? '').toLowerCase();
    const addedQty = unitStr.includes('20l')
      ? Math.floor(batchInput.outputPetasolLiters / 20)
      : Math.round(batchInput.outputPetasolLiters);
    if (addedQty > 0) {
      await client
        .from('products')
        .update({
          stock: Number((prodRow as DbRow).stock ?? 0) + addedQty,
          updated_at: nowIso,
        })
        .eq('id', batchInput.productId);
    }
  }

  if (metricsRow) {
    const m = metricsRow as DbRow;
    await client
      .from('site_metrics')
      .update({
        plastic_processed_tons:
          Math.round(
            (Number(m.plastic_processed_tons ?? 0) +
              batchInput.inputWeightKg / 1000) *
              100,
          ) / 100,
        petasol_produced_liters: Math.round(
          Number(m.petasol_produced_liters ?? 0) + batchInput.outputPetasolLiters,
        ),
        updated_at: nowIso,
      })
      .eq('id', 'metrics');
  }
}

export async function sbAddDistribution(
  dist: Omit<Distribution, 'id' | 'createdAt'>,
): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const { error } = await client.from('distributions').insert({
    id: createId('dist'),
    product_id: safeStr(dist.productId, 128),
    product_name: reqStr(dist.productName, 'Petasol', 2, 120),
    recipient_name: reqStr(dist.recipientName, 'Penerima BSB', 2, 140),
    recipient_type: dist.recipientType,
    quantity: Math.max(0.1, Number(dist.quantity) || 1),
    unit: reqStr(dist.unit, 'liter', 1, 30),
    destination_address: reqStr(
      dist.destinationAddress,
      'Kab. Banjarnegara',
      3,
      250,
    ),
    lat: typeof dist.lat === 'number' ? dist.lat : null,
    lng: typeof dist.lng === 'number' ? dist.lng : null,
    notes: safeStr(dist.notes, 300),
    recorded_by: reqStr(dist.recordedBy, 'Staf BSB', 2, 120),
    created_at: nowIso,
  });
  if (error) unwrapError(error, 'distributions.insert');

  if (dist.productId) {
    const { data: pRow } = await client
      .from('products')
      .select('stock')
      .eq('id', dist.productId)
      .maybeSingle();
    if (pRow) {
      await client
        .from('products')
        .update({
          stock: Math.max(0, Number((pRow as DbRow).stock ?? 0) - dist.quantity),
          updated_at: nowIso,
        })
        .eq('id', dist.productId);
    }
  }
}

export async function sbAddLedgerEntry(
  entry: Omit<FinancialLedgerEntry, 'id' | 'createdAt'>,
): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const { error } = await client.from('ledger_entries').insert({
    id: createId('led'),
    type: entry.type,
    category: reqStr(entry.category, 'Operasional BSB', 2, 80),
    description: reqStr(entry.description, 'Transaksi kas BSB', 3, 250),
    amount: Math.max(1, Number(entry.amount) || 1),
    reference_code: safeStr(entry.referenceCode, 60),
    entry_date: entry.entryDate || getDateISO(0),
    recorded_by: reqStr(entry.recordedBy, 'Staf BSB', 2, 120),
    created_at: new Date().toISOString(),
  });
  if (error) unwrapError(error, 'ledger_entries.insert');
}

/* ==================== SITE CONFIG & HERO SLIDES ==================== */

export async function sbSaveHeroSlides(slides: HeroSlide[]): Promise<HeroSlide[]> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const normalized: HeroSlide[] = slides.map((s, idx) => ({
    id: s.id || createId('hero'),
    title: reqStr(s.title, `Slide Beranda ${idx + 1}`, 1, 140),
    caption: (s.caption ?? '').trim().slice(0, 260),
    imageUrl: reqStr(s.imageUrl, INITIAL_HERO_SLIDES[0].imageUrl, 1, 750_000),
    isActive: Boolean(s.isActive),
    order: idx + 1,
    updatedAt: nowIso,
  }));

  const { data: existing } = await client.from('hero_slides').select('id');
  const nextIds = new Set(normalized.map((s) => s.id));
  const toDelete = ((existing ?? []) as DbRow[])
    .map((r) => String(r.id))
    .filter((id) => !nextIds.has(id));
  if (toDelete.length > 0) {
    await client.from('hero_slides').delete().in('id', toDelete);
  }

  const { error } = await client.from('hero_slides').upsert(
    normalized.map((slide) => ({
      id: slide.id,
      title: slide.title,
      caption: slide.caption,
      image_url: slide.imageUrl,
      is_active: slide.isActive,
      sort_order: slide.order,
      updated_at: nowIso,
    })),
  );
  if (error) unwrapError(error, 'hero_slides.upsert');
  return normalized;
}

export async function sbResetHeroSlides(): Promise<HeroSlide[]> {
  return sbSaveHeroSlides(INITIAL_HERO_SLIDES.map((s) => ({ ...s })));
}

export async function sbUpdatePaymentConfig(
  patch: Partial<PaymentChannelSettings>,
  updatedBy: string,
): Promise<PaymentChannelSettings> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: existing } = await client
    .from('payment_config')
    .select('*')
    .eq('id', 'paymentConfig')
    .maybeSingle();
  const cur = existing
    ? mapPaymentConfig(existing as DbRow)
    : BSB_PAYMENT_CHANNELS;
  const merged: PaymentChannelSettings = {
    ...cur,
    ...patch,
    updatedAt: nowIso,
    updatedBy: reqStr(updatedBy, 'Admin BSB', 2, 120),
  };

  const { error } = await client.from('payment_config').upsert({
    id: 'paymentConfig',
    bank_name: reqStr(merged.bankName, BSB_PAYMENT_CHANNELS.bankName, 2, 120),
    account_number: reqStr(
      merged.accountNumber,
      BSB_PAYMENT_CHANNELS.accountNumber,
      3,
      60,
    ),
    account_holder: reqStr(
      merged.accountHolder,
      BSB_PAYMENT_CHANNELS.accountHolder,
      2,
      120,
    ),
    secondary_bank: reqStr(
      merged.secondaryBank,
      BSB_PAYMENT_CHANNELS.secondaryBank,
      2,
      140,
    ),
    qris_merchant_name: reqStr(
      merged.qrisMerchantName,
      BSB_PAYMENT_CHANNELS.qrisMerchantName,
      2,
      60,
    ),
    qris_merchant_city: reqStr(
      merged.qrisMerchantCity,
      BSB_PAYMENT_CHANNELS.qrisMerchantCity,
      2,
      40,
    ),
    qris_nmid: reqStr(merged.qrisNmid, BSB_PAYMENT_CHANNELS.qrisNmid, 4, 40),
    qris_payload: reqStr(
      merged.qrisPayload,
      BSB_PAYMENT_CHANNELS.qrisPayload,
      10,
      1000,
    ),
    qris_allow_custom_amount: merged.qrisAllowCustomAmount ?? true,
    qris_custom_image_url: safeStr(merged.qrisCustomImageUrl, 750_000),
    qris_notes: safeStr(merged.qrisNotes, 300),
    cod_note: reqStr(merged.codNote, BSB_PAYMENT_CHANNELS.codNote, 4, 300),
    updated_by: merged.updatedBy ?? null,
    updated_at: nowIso,
  });
  if (error) unwrapError(error, 'payment_config.upsert');
  return merged;
}

export async function sbResetPaymentConfig(
  updatedBy: string,
): Promise<PaymentChannelSettings> {
  return sbUpdatePaymentConfig(
    { ...BSB_PAYMENT_CHANNELS, qrisCustomImageUrl: undefined },
    updatedBy,
  );
}

/* ==================== IOT DEVICES & CHECKS ==================== */

export async function sbRecordEquipmentCheck(
  input: RecordEquipmentCheckInput,
  checkedBy: string,
): Promise<ProductionEquipmentCheck> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const safeChecker = reqStr(checkedBy, 'Operator BSB', 2, 120);
  const id = createId('chk');
  const checkCode = generateCode('BSB-IOT');
  const nowIso = new Date().toISOString();

  const { data: devRow, error: devErr } = await client
    .from('iot_devices')
    .select('*')
    .eq('id', input.deviceId)
    .maybeSingle();
  if (devErr) unwrapError(devErr, 'iot_devices.get');
  if (!devRow) throw new Error('Unit alat produksi FASPOL tidak ditemukan.');
  const dev = mapIotDevice(devRow as DbRow);

  const alertLevel = evaluateEquipmentAlert({
    reactorTempC: input.reactorTempC,
    condenserTempC: input.condenserTempC,
    burnerTempC: input.burnerTempC,
    machineStatus: input.machineStatus,
  });

  const { error: chkErr } = await client.from('equipment_checks').insert({
    id,
    check_code: checkCode,
    device_id: dev.id,
    device_code: dev.deviceCode,
    device_name: dev.deviceName,
    batch_code: safeStr(input.batchCode, 40),
    material_type: input.materialType,
    input_weight_kg: Math.max(0.1, Number(input.inputWeightKg) || 1),
    reactor_temp_c: input.reactorTempC,
    condenser_temp_c: input.condenserTempC,
    burner_temp_c: input.burnerTempC,
    machine_status: input.machineStatus,
    alert_level: alertLevel,
    clean_output_liters: input.cleanOutputLiters,
    dirty_output_liters: input.dirtyOutputLiters,
    reprocess_output_liters: input.reprocessOutputLiters,
    residue_kg: input.residueKg,
    source: input.source,
    notes: safeStr(input.notes, 300),
    checked_by: safeChecker,
    checked_at: nowIso,
  });
  if (chkErr) unwrapError(chkErr, 'equipment_checks.insert');

  await client
    .from('iot_devices')
    .update({
      status: input.machineStatus,
      reactor_temp_c: input.reactorTempC,
      condenser_temp_c: input.condenserTempC,
      burner_temp_c: input.burnerTempC,
      current_material_type: input.materialType,
      current_input_weight_kg: input.inputWeightKg,
      clean_output_liters: input.cleanOutputLiters,
      dirty_output_liters: input.dirtyOutputLiters,
      reprocess_output_liters: input.reprocessOutputLiters,
      residue_kg: input.residueKg,
      operator_name: safeChecker,
      last_payload_source:
        input.source === 'iot_sensor' ? 'hardware_api' : 'inspeksi_manual',
      last_heartbeat_at: nowIso,
    })
    .eq('id', dev.id);

  return {
    id,
    checkCode,
    deviceId: dev.id,
    deviceCode: dev.deviceCode,
    deviceName: dev.deviceName,
    batchCode: input.batchCode?.trim() || undefined,
    materialType: input.materialType,
    inputWeightKg: input.inputWeightKg,
    reactorTempC: input.reactorTempC,
    condenserTempC: input.condenserTempC,
    burnerTempC: input.burnerTempC,
    machineStatus: input.machineStatus,
    alertLevel,
    cleanOutputLiters: input.cleanOutputLiters,
    dirtyOutputLiters: input.dirtyOutputLiters,
    reprocessOutputLiters: input.reprocessOutputLiters,
    residueKg: input.residueKg,
    source: input.source,
    notes: input.notes?.trim() || undefined,
    checkedBy: safeChecker,
    checkedAt: nowIso,
  };
}

export async function sbPollIotDeviceTelemetry(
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
): Promise<IoTDeviceTelemetry> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: devRow, error: devErr } = await client
    .from('iot_devices')
    .select('*')
    .eq('id', deviceId)
    .maybeSingle();
  if (devErr) unwrapError(devErr, 'iot_devices.get');
  if (!devRow) throw new Error('Perangkat IoT FASPOL tidak ditemukan.');
  const current = mapIotDevice(devRow as DbRow);

  const nextStatus = patch?.status ?? current.status;
  const jitter = (range: number) =>
    Math.round((Math.random() * range * 2 - range) * 10) / 10;

  let nextReactor = current.reactorTempC;
  let nextCondenser = current.condenserTempC;
  let nextBurner = current.burnerTempC;
  let nextClean = current.cleanOutputLiters;
  let nextDirty = current.dirtyOutputLiters;
  let nextReprocess = current.reprocessOutputLiters;
  let nextPressure = current.pressureBar;

  if (!patch) {
    if (nextStatus === 'pirolisis_aktif') {
      nextReactor = Math.min(495, Math.max(415, Math.round(current.reactorTempC + jitter(6))));
      nextCondenser = Math.min(95, Math.max(52, Math.round(current.condenserTempC + jitter(3))));
      nextBurner = Math.min(585, Math.max(480, Math.round(current.burnerTempC + jitter(7))));
      nextPressure =
        Math.round(Math.min(1.25, Math.max(1.01, current.pressureBar + jitter(0.03))) * 100) /
        100;
      const maxCapLiters = current.currentInputWeightKg * 0.85;
      if (nextClean + nextDirty + nextReprocess < maxCapLiters) {
        nextClean = Math.round((nextClean + 0.6) * 10) / 10;
        if (Math.random() > 0.55) nextDirty = Math.round((nextDirty + 0.2) * 10) / 10;
        if (Math.random() > 0.72) nextReprocess = Math.round((nextReprocess + 0.1) * 10) / 10;
      }
    } else if (nextStatus === 'pemanasan') {
      nextReactor = Math.min(420, Math.round(current.reactorTempC + 14));
      nextCondenser = Math.min(62, Math.round(current.condenserTempC + 2));
      nextBurner = Math.min(510, Math.round(current.burnerTempC + 18));
      nextPressure = 1.03;
    } else if (nextStatus === 'pendinginan') {
      nextReactor = Math.max(34, Math.round(current.reactorTempC - 16));
      nextCondenser = Math.max(30, Math.round(current.condenserTempC - 3));
      nextBurner = Math.max(32, Math.round(current.burnerTempC - 22));
      nextPressure = 1.0;
    } else {
      nextReactor = Math.max(28, Math.round(30 + Math.abs(jitter(2))));
      nextCondenser = Math.max(27, Math.round(28 + Math.abs(jitter(1))));
      nextBurner = Math.max(28, Math.round(30 + Math.abs(jitter(2))));
      nextPressure = 1.0;
    }
  }

  const updated: IoTDeviceTelemetry = {
    ...current,
    ...patch,
    status: nextStatus,
    connectionStatus: 'terhubung',
    lastPayloadSource: patch ? current.lastPayloadSource : 'simulasi',
    reactorTempC: patch?.reactorTempC ?? nextReactor,
    condenserTempC: patch?.condenserTempC ?? nextCondenser,
    burnerTempC: patch?.burnerTempC ?? nextBurner,
    pressureBar: patch?.pressureBar ?? nextPressure,
    cleanOutputLiters: patch?.cleanOutputLiters ?? nextClean,
    dirtyOutputLiters: patch?.dirtyOutputLiters ?? nextDirty,
    reprocessOutputLiters: patch?.reprocessOutputLiters ?? nextReprocess,
    lastHeartbeatAt: nowIso,
  };

  const { error: updErr } = await client
    .from('iot_devices')
    .update({
      status: updated.status,
      is_online: updated.isOnline,
      connection_status: updated.connectionStatus,
      last_payload_source: updated.lastPayloadSource ?? 'simulasi',
      reactor_temp_c: updated.reactorTempC,
      condenser_temp_c: updated.condenserTempC,
      burner_temp_c: updated.burnerTempC,
      pressure_bar: updated.pressureBar,
      current_material_type: updated.currentMaterialType,
      current_input_weight_kg: updated.currentInputWeightKg,
      clean_output_liters: updated.cleanOutputLiters,
      dirty_output_liters: updated.dirtyOutputLiters,
      reprocess_output_liters: updated.reprocessOutputLiters,
      residue_kg: updated.residueKg,
      last_heartbeat_at: nowIso,
    })
    .eq('id', deviceId);
  if (updErr) unwrapError(updErr, 'iot_devices.poll');

  return updated;
}

export async function sbRegisterIotDevice(
  input: RegisterIotDeviceInput,
  operatorName: string,
): Promise<IoTDeviceTelemetry> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const id = createId('dev');
  const normalizedCode = input.deviceCode.trim().toUpperCase();
  const nowIso = new Date().toISOString();

  const { data: dup } = await client
    .from('iot_devices')
    .select('id')
    .eq('device_code', normalizedCode)
    .maybeSingle();
  if (dup) {
    throw new Error(`Kode unit ${normalizedCode} sudah terdaftar.`);
  }

  const created: IoTDeviceTelemetry = {
    id,
    deviceCode: normalizedCode,
    deviceName: reqStr(input.deviceName, 'Unit Reaktor FASPOL', 3, 120),
    location: reqStr(input.location, 'Workshop BSB Kasilib', 3, 160),
    capacityKg: Math.max(1, Number(input.capacityKg) || 50),
    status: 'siaga',
    isOnline: input.connectionMode === 'simulasi',
    connectionMode: input.connectionMode,
    connectionStatus:
      input.connectionMode === 'simulasi' ? 'terhubung' : 'menunggu_data',
    deviceToken: generateIotDeviceToken(normalizedCode),
    externalEndpointUrl: input.externalEndpointUrl?.trim() || undefined,
    pollIntervalSec: 4,
    lastPayloadSource:
      input.connectionMode === 'simulasi' ? 'simulasi' : 'hardware_api',
    reactorTempC: 30,
    condenserTempC: 28,
    burnerTempC: 30,
    pressureBar: 1.0,
    currentMaterialType: 'PP',
    currentInputWeightKg: Math.max(1, Number(input.capacityKg) || 50),
    cleanOutputLiters: 0,
    dirtyOutputLiters: 0,
    reprocessOutputLiters: 0,
    residueKg: 0,
    operatorName: reqStr(operatorName, 'Admin BSB', 2, 120),
    lastHeartbeatAt: nowIso,
  };

  const { error } = await client.from('iot_devices').insert({
    id: created.id,
    device_code: created.deviceCode,
    device_name: created.deviceName,
    location: created.location,
    capacity_kg: created.capacityKg,
    status: created.status,
    is_online: created.isOnline,
    connection_mode: created.connectionMode,
    connection_status: created.connectionStatus,
    device_token: created.deviceToken,
    external_endpoint_url: safeStr(created.externalEndpointUrl, 400),
    poll_interval_sec: created.pollIntervalSec ?? 4,
    last_payload_source: created.lastPayloadSource,
    reactor_temp_c: created.reactorTempC,
    condenser_temp_c: created.condenserTempC,
    burner_temp_c: created.burnerTempC,
    pressure_bar: created.pressureBar,
    current_material_type: created.currentMaterialType,
    current_input_weight_kg: created.currentInputWeightKg,
    clean_output_liters: created.cleanOutputLiters,
    dirty_output_liters: created.dirtyOutputLiters,
    reprocess_output_liters: created.reprocessOutputLiters,
    residue_kg: created.residueKg,
    operator_name: created.operatorName,
    last_heartbeat_at: nowIso,
  });
  if (error) unwrapError(error, 'iot_devices.register');

  return created;
}

export async function sbUpdateIotDeviceConnection(
  deviceId: string,
  patch: UpdateIotDeviceConnectionPatch,
): Promise<IoTDeviceTelemetry> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: devRow, error: getErr } = await client
    .from('iot_devices')
    .select('*')
    .eq('id', deviceId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'iot_devices.get');
  if (!devRow) throw new Error('Unit alat IoT tidak ditemukan.');
  const current = mapIotDevice(devRow as DbRow);

  const nextMode = patch.connectionMode ?? current.connectionMode;
  const nextExtUrl =
    patch.externalEndpointUrl !== undefined
      ? safeStr(patch.externalEndpointUrl, 400)
      : current.externalEndpointUrl ?? null;

  const updated: IoTDeviceTelemetry = {
    ...current,
    connectionMode: nextMode,
    connectionStatus:
      patch.connectionStatus ??
      (nextMode === 'simulasi' ? 'terhubung' : current.connectionStatus),
    externalEndpointUrl: nextExtUrl ?? undefined,
    pollIntervalSec: patch.pollIntervalSec ?? current.pollIntervalSec ?? 4,
    deviceToken: patch.rotateToken
      ? generateIotDeviceToken(current.deviceCode)
      : current.deviceToken,
    lastHeartbeatAt: nowIso,
  };

  const { error: updErr } = await client
    .from('iot_devices')
    .update({
      connection_mode: updated.connectionMode,
      connection_status: updated.connectionStatus,
      external_endpoint_url: nextExtUrl,
      poll_interval_sec: updated.pollIntervalSec ?? 4,
      device_token: updated.deviceToken,
      last_heartbeat_at: nowIso,
    })
    .eq('id', deviceId);
  if (updErr) unwrapError(updErr, 'iot_devices.updateConnection');

  return updated;
}

export async function sbApplyHardwareTelemetry(
  deviceCode: string,
  payload: HardwareTelemetryPayload,
): Promise<{ device: IoTDeviceTelemetry; createdCheck?: ProductionEquipmentCheck }> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const code = deviceCode.trim().toUpperCase();
  const nowIso = payload.receivedAt ?? new Date().toISOString();

  const { data: devRow, error: getErr } = await client
    .from('iot_devices')
    .select('*')
    .eq('device_code', code)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'iot_devices.findByCode');
  if (!devRow) throw new Error(`Unit ${code} tidak ditemukan.`);
  const current = mapIotDevice(devRow as DbRow);

  const nextStatus = payload.machineStatus ?? current.status;
  const nextMat = payload.materialType ?? current.currentMaterialType;
  const nextWeight = payload.inputWeightKg ?? current.currentInputWeightKg;
  const nextClean = payload.cleanOutputLiters ?? current.cleanOutputLiters;
  const nextDirty = payload.dirtyOutputLiters ?? current.dirtyOutputLiters;
  const nextReprocess =
    payload.reprocessOutputLiters ?? current.reprocessOutputLiters;
  const nextResidue = payload.residueKg ?? current.residueKg;

  const updated: IoTDeviceTelemetry = {
    ...current,
    status: nextStatus,
    isOnline: true,
    connectionStatus: 'terhubung',
    lastPayloadSource: 'hardware_api',
    reactorTempC: payload.reactorTempC,
    condenserTempC: payload.condenserTempC,
    burnerTempC: payload.burnerTempC,
    pressureBar: payload.pressureBar ?? current.pressureBar,
    currentMaterialType: nextMat,
    currentInputWeightKg: nextWeight,
    cleanOutputLiters: nextClean,
    dirtyOutputLiters: nextDirty,
    reprocessOutputLiters: nextReprocess,
    residueKg: nextResidue,
    lastHeartbeatAt: nowIso,
  };

  await client
    .from('iot_devices')
    .update({
      status: updated.status,
      is_online: true,
      connection_status: 'terhubung',
      last_payload_source: 'hardware_api',
      reactor_temp_c: updated.reactorTempC,
      condenser_temp_c: updated.condenserTempC,
      burner_temp_c: updated.burnerTempC,
      pressure_bar: updated.pressureBar,
      current_material_type: updated.currentMaterialType,
      current_input_weight_kg: updated.currentInputWeightKg,
      clean_output_liters: updated.cleanOutputLiters,
      dirty_output_liters: updated.dirtyOutputLiters,
      reprocess_output_liters: updated.reprocessOutputLiters,
      residue_kg: updated.residueKg,
      last_heartbeat_at: nowIso,
    })
    .eq('id', current.id);

  const alertLevel = evaluateEquipmentAlert({
    reactorTempC: updated.reactorTempC,
    condenserTempC: updated.condenserTempC,
    burnerTempC: updated.burnerTempC,
    machineStatus: updated.status,
  });
  const shouldSaveCheck = Boolean(payload.saveCheckLog || alertLevel !== 'normal');
  let createdCheck: ProductionEquipmentCheck | undefined;

  if (shouldSaveCheck) {
    const checkId =
      payload.eventId && /^[a-zA-Z0-9_-]{1,128}$/.test(payload.eventId)
        ? payload.eventId
        : createId('chk');
    const { data: existingChk } = await client
      .from('equipment_checks')
      .select('id')
      .eq('id', checkId)
      .maybeSingle();
    if (!existingChk) {
      createdCheck = {
        id: checkId,
        checkCode: generateCode('BSB-IOT'),
        deviceId: updated.id,
        deviceCode: updated.deviceCode,
        deviceName: updated.deviceName,
        batchCode: safeStr(payload.batchCode, 40) ?? undefined,
        materialType: nextMat,
        inputWeightKg: Math.max(0.1, Number(nextWeight) || 1),
        reactorTempC: updated.reactorTempC,
        condenserTempC: updated.condenserTempC,
        burnerTempC: updated.burnerTempC,
        machineStatus: updated.status,
        alertLevel,
        cleanOutputLiters: nextClean,
        dirtyOutputLiters: nextDirty,
        reprocessOutputLiters: nextReprocess,
        residueKg: nextResidue,
        source: 'iot_sensor',
        notes:
          safeStr(
            payload.notes ??
              `Data masuk otomatis dari perangkat lapangan (${payload.sourceLabel ?? 'API Hardware'}).`,
            300,
          ) ?? undefined,
        checkedBy: `Sensor ${updated.deviceCode} (${
          payload.sourceLabel === 'http_pull' ? 'Gateway Pull' : 'HTTP Push'
        })`.slice(0, 120),
        checkedAt: nowIso,
      };
      await client.from('equipment_checks').insert({
        id: createdCheck.id,
        check_code: createdCheck.checkCode,
        device_id: createdCheck.deviceId,
        device_code: createdCheck.deviceCode,
        device_name: createdCheck.deviceName,
        batch_code: createdCheck.batchCode ?? null,
        material_type: createdCheck.materialType,
        input_weight_kg: createdCheck.inputWeightKg,
        reactor_temp_c: createdCheck.reactorTempC,
        condenser_temp_c: createdCheck.condenserTempC,
        burner_temp_c: createdCheck.burnerTempC,
        machine_status: createdCheck.machineStatus,
        alert_level: createdCheck.alertLevel,
        clean_output_liters: createdCheck.cleanOutputLiters,
        dirty_output_liters: createdCheck.dirtyOutputLiters,
        reprocess_output_liters: createdCheck.reprocessOutputLiters,
        residue_kg: createdCheck.residueKg,
        source: createdCheck.source,
        notes: createdCheck.notes ?? null,
        checked_by: createdCheck.checkedBy,
        checked_at: nowIso,
      });
    }
  }

  return { device: updated, createdCheck };
}

/* ==================== WORKERS MANAGEMENT ==================== */

export async function sbSubmitPublicWorker(
  input: WorkerInputPayload,
): Promise<BsbWorker> {
  const client = requireSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  const id = createId('wrk');
  const workerCode = generateCode('BSB-PKJ');
  const nowIso = new Date().toISOString();

  const fullName = reqStr(input.fullName, 'Pekerja BSB', 2, 120);
  const position = reqStr(input.position, 'Operator BSB', 2, 80);
  const phone = reqStr(input.phone, '081200000000', 10, 20);
  const address = reqStr(input.address, 'Kab. Banjarnegara', 4, 250);
  const joinDate = input.joinDate || getDateISO(0);
  const emergencyContactName = reqStr(
    input.emergencyContactName,
    'Keluarga',
    2,
    100,
  );
  const emergencyContactPhone = reqStr(
    input.emergencyContactPhone,
    '081200000000',
    9,
    20,
  );

  const { error } = await client.from('workers').insert({
    id,
    worker_code: workerCode,
    submitter_uid: user?.id ?? null,
    full_name: fullName,
    position,
    phone,
    address,
    join_date: joinDate,
    work_status: 'aktif',
    verification_status: 'menunggu_verifikasi',
    emergency_contact_name: emergencyContactName,
    emergency_contact_phone: emergencyContactPhone,
    photo_url: safeStr(input.photoUrl, 750_000),
    notes: safeStr(input.notes, 300),
    submission_source: 'form_mandiri',
    created_at: nowIso,
    updated_at: nowIso,
  });
  if (error) unwrapError(error, 'workers.submitPublic');

  return {
    id,
    workerCode,
    fullName,
    position,
    phone,
    address,
    joinDate,
    workStatus: 'aktif',
    verificationStatus: 'menunggu_verifikasi',
    emergencyContactName,
    emergencyContactPhone,
    photoUrl: input.photoUrl?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    submissionSource: 'form_mandiri',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function sbCreateWorkerStaff(
  input: WorkerInputPayload,
  staffName: string,
): Promise<BsbWorker> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const id = createId('wrk');
  const workerCode = generateCode('BSB-PKJ');
  const nowIso = new Date().toISOString();
  const verificationStatus: WorkerVerificationStatus =
    input.verificationStatus ?? 'terverifikasi';

  const { data: existingWorkers } = await client
    .from('workers')
    .select('id,phone,full_name,worker_code')
    .limit(200);
  const targetDigits = normalizePhoneDigits(input.phone);
  const dup = ((existingWorkers ?? []) as DbRow[]).find(
    (d) => normalizePhoneDigits(String(d.phone ?? '')) === targetDigits,
  );
  if (dup) {
    throw new Error(
      `Nomor WhatsApp/HP "${input.phone}" sudah terdaftar atas nama ${String(
        dup.full_name,
      )} (${String(dup.worker_code)}).`,
    );
  }

  const safeStaff = reqStr(staffName, 'Staf BSB', 2, 120);
  const fullName = reqStr(input.fullName, 'Pekerja BSB', 2, 120);
  const position = reqStr(input.position, 'Operator BSB', 2, 80);
  const phone = reqStr(input.phone, '081200000000', 10, 20);
  const address = reqStr(input.address, 'Kab. Banjarnegara', 4, 250);
  const joinDate = input.joinDate || getDateISO(0);
  const workStatus = input.workStatus ?? ('aktif' as WorkerWorkStatus);
  const emergencyContactName = reqStr(
    input.emergencyContactName,
    'Keluarga',
    2,
    100,
  );
  const emergencyContactPhone = reqStr(
    input.emergencyContactPhone,
    '081200000000',
    9,
    20,
  );

  const { error } = await client.from('workers').insert({
    id,
    worker_code: workerCode,
    full_name: fullName,
    position,
    phone,
    address,
    join_date: joinDate,
    work_status: workStatus,
    verification_status: verificationStatus,
    emergency_contact_name: emergencyContactName,
    emergency_contact_phone: emergencyContactPhone,
    photo_url: safeStr(input.photoUrl, 750_000),
    notes: safeStr(input.notes, 300),
    submission_source: 'manual_staf',
    verified_by: verificationStatus === 'terverifikasi' ? safeStaff : null,
    verified_at: verificationStatus === 'terverifikasi' ? nowIso : null,
    created_at: nowIso,
    updated_at: nowIso,
  });
  if (error) unwrapError(error, 'workers.createStaff');

  return {
    id,
    workerCode,
    fullName,
    position,
    phone,
    address,
    joinDate,
    workStatus,
    verificationStatus,
    emergencyContactName,
    emergencyContactPhone,
    photoUrl: input.photoUrl?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    submissionSource: 'manual_staf',
    verifiedBy: verificationStatus === 'terverifikasi' ? safeStaff : undefined,
    verifiedAt: verificationStatus === 'terverifikasi' ? nowIso : undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function sbUpdateWorkerStaff(
  workerId: string,
  patch: Partial<WorkerInputPayload>,
  staffName: string,
): Promise<BsbWorker> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();
  const safeStaff = reqStr(staffName, 'Staf BSB', 2, 120);

  const { data: curRow, error: getErr } = await client
    .from('workers')
    .select('*')
    .eq('id', workerId)
    .maybeSingle();
  if (getErr) unwrapError(getErr, 'workers.get');
  if (!curRow) throw new Error('Data pekerja tidak ditemukan.');
  const current = mapWorker(curRow as DbRow);

  if (patch.phone !== undefined) {
    const { data: allWorkers } = await client
      .from('workers')
      .select('id,phone,full_name')
      .limit(200);
    const targetDigits = normalizePhoneDigits(patch.phone);
    const dup = ((allWorkers ?? []) as DbRow[]).find(
      (d) =>
        String(d.id) !== workerId &&
        normalizePhoneDigits(String(d.phone ?? '')) === targetDigits,
    );
    if (dup) {
      throw new Error(
        `Nomor WhatsApp/HP "${patch.phone}" sudah digunakan oleh pekerja lain (${String(
          dup.full_name,
        )}).`,
      );
    }
  }

  const nextVerification = patch.verificationStatus ?? current.verificationStatus;
  const nextPhoto =
    patch.photoUrl !== undefined
      ? safeStr(patch.photoUrl, 750_000) ?? undefined
      : current.photoUrl;
  const nextNotes =
    patch.notes !== undefined
      ? safeStr(patch.notes, 300) ?? undefined
      : current.notes;
  const nextVerifiedBy =
    nextVerification === 'terverifikasi'
      ? current.verifiedBy ?? safeStaff
      : undefined;
  const nextVerifiedAt =
    nextVerification === 'terverifikasi'
      ? current.verifiedAt ?? nowIso
      : undefined;

  const updated: BsbWorker = {
    ...current,
    fullName:
      patch.fullName !== undefined
        ? reqStr(patch.fullName, current.fullName, 2, 120)
        : current.fullName,
    position:
      patch.position !== undefined
        ? reqStr(patch.position, current.position, 2, 80)
        : current.position,
    phone:
      patch.phone !== undefined
        ? reqStr(patch.phone, current.phone, 10, 20)
        : current.phone,
    address:
      patch.address !== undefined
        ? reqStr(patch.address, current.address, 4, 250)
        : current.address,
    joinDate: patch.joinDate !== undefined ? patch.joinDate : current.joinDate,
    workStatus: patch.workStatus ?? current.workStatus,
    verificationStatus: nextVerification,
    emergencyContactName:
      patch.emergencyContactName !== undefined
        ? reqStr(patch.emergencyContactName, current.emergencyContactName, 2, 100)
        : current.emergencyContactName,
    emergencyContactPhone:
      patch.emergencyContactPhone !== undefined
        ? reqStr(patch.emergencyContactPhone, current.emergencyContactPhone, 9, 20)
        : current.emergencyContactPhone,
    photoUrl: nextPhoto,
    notes: nextNotes,
    verifiedBy: nextVerifiedBy,
    verifiedAt: nextVerifiedAt,
    updatedAt: nowIso,
  };

  const { error: updErr } = await client
    .from('workers')
    .update({
      full_name: updated.fullName,
      position: updated.position,
      phone: updated.phone,
      address: updated.address,
      join_date: updated.joinDate,
      work_status: updated.workStatus,
      verification_status: updated.verificationStatus,
      emergency_contact_name: updated.emergencyContactName,
      emergency_contact_phone: updated.emergencyContactPhone,
      photo_url: nextPhoto ?? null,
      notes: nextNotes ?? null,
      verified_by: nextVerifiedBy ?? null,
      verified_at: nextVerifiedAt ?? null,
      updated_at: nowIso,
    })
    .eq('id', workerId);
  if (updErr) unwrapError(updErr, 'workers.update');

  return updated;
}

export async function sbDeleteWorkerAdmin(workerId: string): Promise<void> {
  await requireAuthenticatedUid();
  const client = requireSupabaseClient();
  const { error } = await client.from('workers').delete().eq('id', workerId);
  if (error) unwrapError(error, 'workers.delete');
}

/* ==================== EXPLICIT ADMIN DEMO SEEDING ==================== */

const SEED_VISITS: VisitBooking[] = [
  {
    id: 'visit-seed-1',
    ticketCode: 'BSB-VIS-8812SM',
    picName: 'Drs. Hendra Wijaya',
    institutionName: 'SMKN 1 Wanadadi Banjarnegara',
    institutionEmail: 'humas@smkn1wanadadi.sch.id',
    whatsapp: '081327788990',
    visitDate: getDateISO(5),
    participantCount: 40,
    purpose: 'Kunjungan edukasi pemilahan plastik PP/HDPE dan pengamatan reaktor FASPOL.',
    status: 'menunggu',
  },
  {
    id: 'visit-seed-2',
    ticketCode: 'BSB-VIS-7720UN',
    picName: 'Dr. Rini Kusumawati, M.Si.',
    institutionName: 'Universitas Jenderal Soedirman (Jurusan Teknik Kimia)',
    institutionEmail: 'riset.tk@unsoed.ac.id',
    whatsapp: '081126889911',
    visitDate: getDateISO(8),
    participantCount: 28,
    purpose: 'Studi lapangan karakterisasi fraksi Petasol CN 54 & pengendalian suhu kondensor FASPOL.',
    status: 'disetujui',
    adminNotes: 'Dijadwalkan sesi workshop pukul 09.00 WIB bersama operator H. Ahmad Fauzi.',
  },
  {
    id: 'visit-seed-3',
    ticketCode: 'BSB-VIS-6410SD',
    picName: 'Ibu Ningsih, S.Pd.',
    institutionName: 'SMPN 2 Banjarnegara',
    institutionEmail: 'adiwiyata@smpn2bna.sch.id',
    whatsapp: '085227441234',
    visitDate: getDateISO(-4),
    participantCount: 55,
    purpose: 'Praktik pilah sampah Adiwiyata dan pengenalan ekonomi sirkular bank sampah.',
    status: 'selesai',
    adminNotes: 'Kunjungan terlaksana lancar dengan 55 siswa dan 4 guru pendamping.',
  },
  {
    id: 'visit-seed-4',
    ticketCode: 'BSB-VIS-5091KM',
    picName: 'Bapak Darto',
    institutionName: 'Karang Taruna Desa Tapen',
    institutionEmail: 'kartar.tapen@gmail.com',
    whatsapp: '081902334455',
    visitDate: getDateISO(4),
    participantCount: 18,
    purpose: 'Pelatihan manajemen bank sampah unit desa.',
    status: 'ditolak',
    adminNotes: 'Jadwal bentrok dengan perawatan berkala reaktor, mohon ajukan ulang pekan depan.',
  },
];

const SEED_DISTRIBUTIONS: Distribution[] = [
  {
    id: 'dist-seed-1',
    productId: 'prod-petasol-liter',
    productName: 'Petasol Curah Pertanian & Nelayan (Per Liter)',
    recipientName: 'Poktan Subur Makmur Banjarmangu',
    recipientType: 'petani',
    quantity: 120,
    unit: 'liter',
    destinationAddress: 'Desa Banjarmangu RT 03/01, Kec. Banjarmangu, Banjarnegara',
    lat: -7.352,
    lng: 109.687,
    notes: 'Penyaluran subsidi program irigasi pompa air petani.',
    recordedBy: 'Sekretaris Operasional BSB',
  },
  {
    id: 'dist-seed-2',
    productId: 'prod-petasol-20l',
    productName: 'Petasol Bahan Bakar Alternatif (Jerigen 20 Liter)',
    recipientName: 'Poktan Karya Makmur Wanadadi',
    recipientType: 'petani',
    quantity: 6,
    unit: 'jerigen (20L)',
    destinationAddress: 'Dusun Krajan RT 02/03, Kec. Wanadadi, Banjarnegara',
    lat: -7.386,
    lng: 109.633,
    notes: 'Penyaluran operasional traktor sawah musim tanam.',
    recordedBy: 'Admin Utama BSB Kasilib',
  },
  {
    id: 'dist-seed-3',
    productId: 'prod-briket-karbon',
    productName: 'Briket Karbon Residu Pirolisis & Eco-Paving',
    recipientName: 'UMKM Gula Semut Purwareja Klampok',
    recipientType: 'mitra',
    quantity: 25,
    unit: 'paket (5 kg)',
    destinationAddress: 'Desa Klampok RT 02/05, Kec. Purwareja Klampok, Banjarnegara',
    lat: -7.477,
    lng: 109.439,
    notes: 'Bahan bakar tungku pengeringan gula kelapa bebas asap.',
    recordedBy: 'Sekretaris Operasional BSB',
  },
];

const SEED_WORKERS: BsbWorker[] = [
  {
    id: 'wrk-seed-1',
    workerCode: 'BSB-PKJ-4102AB',
    fullName: 'Teguh Santoso',
    position: 'Operator Reaktor FASPOL',
    phone: '081227441100',
    address: 'Desa Kasilib RT 03/02, Kec. Wanadadi, Kab. Banjarnegara',
    joinDate: '2024-03-12',
    workStatus: 'aktif',
    verificationStatus: 'terverifikasi',
    emergencyContactName: 'Siti Rahayu (Istri)',
    emergencyContactPhone: '081327449988',
    notes: 'Penanggung jawab shift pagi unit FASPOL-01.',
    submissionSource: 'manual_staf',
    verifiedBy: 'Admin Utama BSB Kasilib',
    verifiedAt: '2026-11-01T08:00:00.000Z',
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  {
    id: 'wrk-seed-2',
    workerCode: 'BSB-PKJ-5209CD',
    fullName: 'Rina Kusuma',
    position: 'Pemilahan & Sortir Plastik',
    phone: '085226778812',
    address: 'Desa Tapen RT 01/04, Kec. Wanadadi, Kab. Banjarnegara',
    joinDate: '2024-08-05',
    workStatus: 'aktif',
    verificationStatus: 'terverifikasi',
    emergencyContactName: 'Bambang Kusuma (Ayah)',
    emergencyContactPhone: '085226778801',
    notes: 'Koordinator sortir plastik PP/HDPE dari unit perumahan.',
    submissionSource: 'manual_staf',
    verifiedBy: 'Sekretaris Operasional BSB',
    verifiedAt: '2026-11-15T08:00:00.000Z',
    createdAt: '2026-11-15T08:00:00.000Z',
  },
  {
    id: 'wrk-seed-3',
    workerCode: 'BSB-PKJ-7731EF',
    fullName: 'Bagas Pratama',
    position: 'Logistik & Kurir Armada',
    phone: '081903445566',
    address: 'Kelurahan Kutabanjarnegara, Kec. Banjarnegara',
    joinDate: getDateISO(0),
    workStatus: 'aktif',
    verificationStatus: 'menunggu_verifikasi',
    emergencyContactName: 'Yulianti (Ibu)',
    emergencyContactPhone: '081903445500',
    notes: 'Mengisi data mandiri untuk driver armada jemput BSU.',
    submissionSource: 'form_mandiri',
    createdAt: '2026-12-14T08:00:00.000Z',
  },
  {
    id: 'wrk-seed-4',
    workerCode: 'BSB-PKJ-8914GH',
    fullName: 'Wahyu Hidayat',
    position: 'Teknisi Pencacahan & Pengeringan',
    phone: '085328110099',
    address: 'Desa Linggasari RT 02/01, Kec. Wanadadi, Kab. Banjarnegara',
    joinDate: '2025-01-15',
    workStatus: 'aktif',
    verificationStatus: 'terverifikasi',
    emergencyContactName: 'Sudarno (Ayah)',
    emergencyContactPhone: '085328110011',
    notes: 'Pengoperasian mesin pencacah plastik dan pengayakan briket karbon.',
    submissionSource: 'manual_staf',
    verifiedBy: 'Admin Utama BSB Kasilib',
    verifiedAt: '2026-11-20T08:00:00.000Z',
    createdAt: '2026-11-20T08:00:00.000Z',
  },
];

export async function sbSeedDemoData(adminProfile: UserProfile): Promise<void> {
  const uid = await requireAuthenticatedUid();
  if (adminProfile.role !== 'admin') {
    throw new Error(
      'Hanya Admin Utama BSB yang berwenang memuat atau mereset data demo Supabase.',
    );
  }
  const client = requireSupabaseClient();
  const nowIso = new Date().toISOString();

  await Promise.all([
    client.from('products').upsert(
      INITIAL_PRODUCTS.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        description: p.description,
        price: p.price,
        unit: p.unit,
        stock: p.stock,
        is_active: p.isActive,
        lkpp_info: p.lkppInfo ?? null,
        image_url: p.imageUrl ?? null,
        updated_at: nowIso,
      })),
    ),
    client.from('partners').upsert(
      INITIAL_PARTNERS.map((p) => ({
        id: p.id,
        name: p.name,
        region: p.region,
        partner_type: p.partnerType,
        capacity_info: p.capacityInfo,
        year_joined: p.yearJoined,
      })),
    ),
    client.from('hero_slides').upsert(
      INITIAL_HERO_SLIDES.map((s) => ({
        id: s.id,
        title: s.title,
        caption: s.caption,
        image_url: s.imageUrl,
        is_active: s.isActive,
        sort_order: s.order,
        updated_at: nowIso,
      })),
    ),
    client.from('site_metrics').upsert({
      id: 'metrics',
      plastic_processed_tons: INITIAL_SITE_METRICS.plasticProcessedTons,
      petasol_produced_liters: INITIAL_SITE_METRICS.petasolProducedLiters,
      replication_partners_count: INITIAL_SITE_METRICS.replicationPartnersCount,
      updated_at: nowIso,
    }),
    client.from('payment_config').upsert({
      id: 'paymentConfig',
      bank_name: BSB_PAYMENT_CHANNELS.bankName,
      account_number: BSB_PAYMENT_CHANNELS.accountNumber,
      account_holder: BSB_PAYMENT_CHANNELS.accountHolder,
      secondary_bank: BSB_PAYMENT_CHANNELS.secondaryBank,
      qris_merchant_name: BSB_PAYMENT_CHANNELS.qrisMerchantName,
      qris_merchant_city: BSB_PAYMENT_CHANNELS.qrisMerchantCity,
      qris_nmid: BSB_PAYMENT_CHANNELS.qrisNmid,
      qris_payload: BSB_PAYMENT_CHANNELS.qrisPayload,
      qris_allow_custom_amount: BSB_PAYMENT_CHANNELS.qrisAllowCustomAmount ?? true,
      qris_custom_image_url: null,
      qris_notes: BSB_PAYMENT_CHANNELS.qrisNotes ?? null,
      cod_note: BSB_PAYMENT_CHANNELS.codNote,
      updated_by: reqStr(adminProfile.displayName, 'Admin BSB', 2, 120),
      updated_at: nowIso,
    }),
    client.from('raw_stocks').upsert(
      INITIAL_RAW_STOCKS.map((r) => ({
        id: r.id,
        material_type: r.materialType,
        source_name: r.sourceName,
        weight_kg: r.weightKg,
        notes: r.notes ?? null,
        recorded_by: r.recordedBy,
        created_at: nowIso,
      })),
    ),
    client.from('production_batches').upsert(
      INITIAL_PRODUCTION_BATCHES.map((b) => ({
        id: b.id,
        batch_code: b.batchCode,
        material_type: b.materialType,
        input_weight_kg: b.inputWeightKg,
        output_petasol_liters: b.outputPetasolLiters,
        output_residue_kg: b.outputResidueKg,
        product_id: b.productId,
        operator_name: b.operatorName,
        notes: b.notes ?? null,
        created_at: nowIso,
      })),
    ),
    client.from('distributions').upsert(
      SEED_DISTRIBUTIONS.map((d) => ({
        id: d.id,
        product_id: d.productId ?? null,
        product_name: d.productName,
        recipient_name: d.recipientName,
        recipient_type: d.recipientType,
        quantity: d.quantity,
        unit: d.unit,
        destination_address: d.destinationAddress,
        lat: d.lat ?? null,
        lng: d.lng ?? null,
        notes: d.notes ?? null,
        recorded_by: d.recordedBy,
        created_at: nowIso,
      })),
    ),
    client.from('ledger_entries').upsert(
      INITIAL_LEDGER_ENTRIES.map((l) => ({
        id: l.id,
        type: l.type,
        category: l.category,
        description: l.description,
        amount: l.amount,
        reference_code: l.referenceCode ?? null,
        entry_date: l.entryDate,
        recorded_by: l.recordedBy,
        created_at: nowIso,
      })),
    ),
    client.from('visit_tickets').upsert(
      SEED_VISITS.map((v) => ({
        ticket_code: v.ticketCode,
        institution_name: v.institutionName,
        visit_date: v.visitDate,
        participant_count: v.participantCount,
        status: v.status,
        admin_notes: v.adminNotes ?? null,
        updated_at: nowIso,
      })),
    ),
    client.from('visits').upsert(
      SEED_VISITS.map((v) => ({
        id: v.id,
        ticket_code: v.ticketCode,
        submitter_uid: uid,
        pic_name: v.picName,
        institution_name: v.institutionName,
        institution_email: v.institutionEmail,
        whatsapp: v.whatsapp,
        visit_date: v.visitDate,
        participant_count: v.participantCount,
        purpose: v.purpose,
        status: v.status,
        admin_notes: v.adminNotes ?? null,
        created_at: nowIso,
        updated_at: nowIso,
      })),
    ),
    client.from('orders').upsert(
      DEMO_BUYER_INITIAL_ORDERS.map((o) => ({
        id: o.id,
        order_code: o.orderCode,
        buyer_id: o.buyerId,
        buyer_name: o.buyerName,
        buyer_phone: o.buyerPhone,
        buyer_email: o.buyerEmail ?? null,
        delivery_address: o.deliveryAddress,
        delivery_lat: o.deliveryLat,
        delivery_lng: o.deliveryLng,
        distance_km: o.distanceKm,
        items: o.items,
        total_amount: o.totalAmount,
        payment_method: o.paymentMethod,
        payment_detail: o.paymentDetail ?? null,
        payment_reference: o.paymentReference ?? null,
        payment_proof_url: o.paymentProofUrl ?? null,
        payment_status: o.paymentStatus ?? 'menunggu_verifikasi',
        paid_at: o.paidAt ?? null,
        payment_confirmed_at: o.paymentConfirmedAt ?? null,
        payment_confirmed_by: o.paymentConfirmedBy ?? null,
        status: o.status,
        notes: o.notes ?? null,
        created_at: nowIso,
        updated_at: nowIso,
      })),
    ),
    client.from('housing_deposits').upsert(
      INITIAL_HOUSING_DEPOSITS.map((hd) => ({
        id: hd.id,
        deposit_code: hd.depositCode,
        housing_unit_id: hd.housingUnitId,
        housing_name: hd.housingName,
        pic_name: hd.picName,
        phone: hd.phone,
        material_type: hd.materialType,
        is_faspol: hd.isFaspol,
        estimated_weight_kg: hd.estimatedWeightKg,
        verified_weight_kg: hd.verifiedWeightKg ?? null,
        is_actual_weight: hd.isActualWeight,
        estimated_unit_price_rp: hd.estimatedUnitPriceRp,
        estimated_value_rp: hd.estimatedValueRp,
        actual_unit_price_rp: hd.actualUnitPriceRp ?? null,
        actual_value_rp: hd.actualValueRp ?? null,
        incentive_payment_status: hd.incentivePaymentStatus ?? null,
        incentive_payment_method: hd.incentivePaymentMethod ?? null,
        incentive_payment_account: hd.incentivePaymentAccount ?? null,
        incentive_payment_ref: hd.incentivePaymentRef ?? null,
        incentive_payment_proof_url: hd.incentivePaymentProofUrl ?? null,
        incentive_paid_at: hd.incentivePaidAt ?? null,
        incentive_confirmed_by_housing: hd.incentiveConfirmedByHousing ?? null,
        incentive_confirmed_at: hd.incentiveConfirmedAt ?? null,
        pickup_method: hd.pickupMethod,
        planned_date: hd.plannedDate,
        address: hd.address,
        coordinates: hd.coordinates ?? null,
        notes: hd.notes ?? null,
        status: hd.status,
        admin_notes: hd.adminNotes ?? null,
        created_at: nowIso,
        updated_at: nowIso,
      })),
    ),
    client.from('payments').upsert(
      INITIAL_PAYMENT_TRANSACTIONS.map((pay) => ({
        id: pay.id,
        payment_code: pay.paymentCode,
        direction: pay.direction,
        payer_id: pay.payerId,
        payer_name: pay.payerName,
        recipient_id: pay.recipientId,
        recipient_name: pay.recipientName,
        related_type: pay.relatedType,
        related_id: pay.relatedId ?? null,
        related_code: pay.relatedCode ?? null,
        description: pay.description,
        amount: pay.amount,
        method: pay.method,
        account_info: pay.accountInfo ?? null,
        reference_number: pay.referenceNumber ?? null,
        proof_image_url: pay.proofImageUrl ?? null,
        status: pay.status,
        paid_at: pay.paidAt ?? null,
        confirmed_at: pay.confirmedAt ?? null,
        confirmed_by: pay.confirmedBy ?? null,
        notes: pay.notes ?? null,
        created_at: nowIso,
        updated_at: nowIso,
      })),
    ),
    client.from('iot_devices').upsert(
      INITIAL_IOT_DEVICES.map((dev) => ({
        id: dev.id,
        device_code: dev.deviceCode,
        device_name: dev.deviceName,
        location: dev.location,
        capacity_kg: dev.capacityKg,
        status: dev.status,
        is_online: dev.isOnline,
        connection_mode: dev.connectionMode,
        connection_status: dev.connectionStatus,
        device_token: dev.deviceToken,
        external_endpoint_url: dev.externalEndpointUrl ?? null,
        poll_interval_sec: dev.pollIntervalSec ?? 4,
        last_payload_source: dev.lastPayloadSource ?? 'simulasi',
        reactor_temp_c: dev.reactorTempC,
        condenser_temp_c: dev.condenserTempC,
        burner_temp_c: dev.burnerTempC,
        pressure_bar: dev.pressureBar,
        current_material_type: dev.currentMaterialType,
        current_input_weight_kg: dev.currentInputWeightKg,
        clean_output_liters: dev.cleanOutputLiters,
        dirty_output_liters: dev.dirtyOutputLiters,
        reprocess_output_liters: dev.reprocessOutputLiters,
        residue_kg: dev.residueKg,
        operator_name: dev.operatorName,
        last_heartbeat_at: nowIso,
      })),
    ),
    client.from('equipment_checks').upsert(
      INITIAL_EQUIPMENT_CHECKS.map((chk) => ({
        id: chk.id,
        check_code: chk.checkCode,
        device_id: chk.deviceId,
        device_code: chk.deviceCode,
        device_name: chk.deviceName,
        batch_code: chk.batchCode ?? null,
        material_type: chk.materialType,
        input_weight_kg: chk.inputWeightKg,
        reactor_temp_c: chk.reactorTempC,
        condenser_temp_c: chk.condenserTempC,
        burner_temp_c: chk.burnerTempC,
        machine_status: chk.machineStatus,
        alert_level: chk.alertLevel,
        clean_output_liters: chk.cleanOutputLiters,
        dirty_output_liters: chk.dirtyOutputLiters,
        reprocess_output_liters: chk.reprocessOutputLiters,
        residue_kg: chk.residueKg,
        source: chk.source,
        notes: chk.notes ?? null,
        checked_by: chk.checkedBy,
        checked_at: nowIso,
      })),
    ),
    client.from('workers').upsert(
      SEED_WORKERS.map((w) => ({
        id: w.id,
        worker_code: w.workerCode,
        full_name: w.fullName,
        position: w.position,
        phone: w.phone,
        address: w.address,
        join_date: w.joinDate,
        work_status: w.workStatus,
        verification_status: w.verificationStatus,
        emergency_contact_name: w.emergencyContactName,
        emergency_contact_phone: w.emergencyContactPhone,
        photo_url: w.photoUrl ?? null,
        notes: w.notes ?? null,
        submission_source: w.submissionSource,
        verified_by: w.verifiedBy ?? null,
        verified_at: w.verifiedAt ?? null,
        created_at: nowIso,
        updated_at: nowIso,
      })),
    ),
  ]);
}
