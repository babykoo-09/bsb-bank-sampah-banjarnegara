-- Bank Sampah Banjarnegara (BSB) — Supabase PostgreSQL Schema & RLS Policies
-- Jalankan script ini di Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- ==================== 1. PROFILES & PII ISOLATION ====================

create table if not exists public.profiles (
  uid uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 120),
  role text not null default 'pembeli' check (role in ('pembeli', 'perumahan', 'sekretaris', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profile_private (
  uid uuid primary key references public.profiles(uid) on delete cascade,
  email text not null check (char_length(email) between 3 and 160),
  pic_name text,
  phone text,
  address text,
  bank_account_info text,
  coordinates jsonb,
  updated_at timestamptz not null default now()
);

-- Helper role functions (security definer so RLS never recurses)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where uid = auth.uid() limit 1;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('admin', 'sekretaris'), false);
$$;

-- Trigger otomatis saat user baru mendaftar / login via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_name text;
  v_meta_role text;
  v_role text;
begin
  v_email := lower(coalesce(new.email, new.id::text || '@supabase.local'));
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    split_part(v_email, '@', 1),
    'Pengguna BSB'
  );
  v_name := left(v_name, 120);
  if char_length(v_name) < 2 then
    v_name := 'Pengguna BSB';
  end if;

  v_meta_role := coalesce(new.raw_user_meta_data->>'role', 'pembeli');

  if v_email in ('fdntyone@gmail.com', 'admin@bsb.id') and new.email_confirmed_at is not null then
    v_role := 'admin';
  elsif v_email = 'sekretaris@bsb.id' and new.email_confirmed_at is not null then
    v_role := 'sekretaris';
  elsif v_meta_role = 'perumahan' then
    v_role := 'perumahan';
  else
    v_role := 'pembeli';
  end if;

  insert into public.profiles (uid, display_name, role)
  values (new.id, v_name, v_role)
  on conflict (uid) do nothing;

  insert into public.profile_private (
    uid,
    email,
    phone,
    address,
    coordinates
  )
  values (
    new.id,
    left(v_email, 160),
    nullif(trim(new.raw_user_meta_data->>'phone'), ''),
    coalesce(nullif(trim(new.raw_user_meta_data->>'address'), ''), 'Kab. Banjarnegara, Jawa Tengah'),
    '{"lat": -7.3886, "lng": 109.6345}'::jsonb
  )
  on conflict (uid) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==================== 2. CATALOG & SITE CONFIG ====================

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null,
  description text not null,
  price numeric not null default 0,
  unit text not null default 'unit',
  stock numeric not null default 0,
  is_active boolean not null default true,
  lkpp_info text,
  image_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.partners (
  id text primary key,
  name text not null,
  region text not null,
  partner_type text not null check (partner_type in ('replikasi_faspol', 'riset', 'komunitas', 'pemerintah')),
  capacity_info text not null default '',
  year_joined integer not null default 2024
);

create table if not exists public.hero_slides (
  id text primary key,
  title text not null,
  caption text not null default '',
  image_url text not null,
  is_active boolean not null default true,
  sort_order integer not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_metrics (
  id text primary key default 'metrics',
  plastic_processed_tons numeric not null default 0,
  petasol_produced_liters numeric not null default 0,
  replication_partners_count integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_config (
  id text primary key default 'paymentConfig',
  bank_name text not null,
  account_number text not null,
  account_holder text not null,
  secondary_bank text not null,
  qris_merchant_name text not null,
  qris_merchant_city text not null,
  qris_nmid text not null,
  qris_payload text not null,
  qris_allow_custom_amount boolean not null default true,
  qris_custom_image_url text,
  qris_notes text,
  cod_note text not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- ==================== 3. VISITS & PUBLIC TICKET LOOKUP ====================

create table if not exists public.visits (
  id text primary key,
  ticket_code text not null unique,
  submitter_uid text,
  pic_name text not null,
  institution_name text not null,
  institution_email text not null,
  whatsapp text not null,
  visit_date text not null,
  participant_count integer not null default 1,
  purpose text not null,
  status text not null default 'menunggu' check (status in ('menunggu', 'disetujui', 'ditolak', 'selesai')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.visit_tickets (
  ticket_code text primary key,
  institution_name text not null,
  visit_date text not null,
  participant_count integer not null default 1,
  status text not null default 'menunggu' check (status in ('menunggu', 'disetujui', 'ditolak', 'selesai')),
  admin_notes text,
  updated_at timestamptz not null default now()
);

-- ==================== 4. ORDERS, HOUSING, PAYMENTS ====================

create table if not exists public.orders (
  id text primary key,
  order_code text not null unique,
  buyer_id text not null,
  buyer_name text not null,
  buyer_phone text not null,
  buyer_email text,
  delivery_address text not null,
  delivery_lat numeric not null,
  delivery_lng numeric not null,
  distance_km numeric not null default 0,
  items jsonb not null default '[]'::jsonb,
  total_amount numeric not null default 0,
  payment_method text not null check (payment_method in ('transfer_bank', 'qris', 'cod')),
  payment_detail text,
  payment_reference text,
  payment_proof_url text,
  payment_status text check (payment_status in ('menunggu_verifikasi', 'terkonfirmasi', 'ditolak')),
  paid_at timestamptz,
  payment_confirmed_at timestamptz,
  payment_confirmed_by text,
  status text not null default 'pesan' check (status in ('pesan', 'proses', 'antar', 'selesai', 'dibatalkan')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_buyer_id on public.orders(buyer_id);

create table if not exists public.housing_deposits (
  id text primary key,
  deposit_code text not null unique,
  housing_unit_id text not null,
  housing_name text not null,
  pic_name text not null,
  phone text not null,
  material_type text not null check (material_type in ('PP', 'HDPE', 'PE', 'PET_NonFaspol', 'PVC_NonFaspol', 'Campuran_Terpilah')),
  is_faspol boolean not null default true,
  estimated_weight_kg numeric not null default 0,
  verified_weight_kg numeric,
  is_actual_weight boolean not null default false,
  estimated_unit_price_rp numeric not null default 0,
  estimated_value_rp numeric not null default 0,
  actual_unit_price_rp numeric,
  actual_value_rp numeric,
  incentive_payment_status text check (incentive_payment_status in ('menunggu_pembayaran', 'terbayar')),
  incentive_payment_method text check (incentive_payment_method in ('transfer_bank', 'qris', 'cod')),
  incentive_payment_account text,
  incentive_payment_ref text,
  incentive_payment_proof_url text,
  incentive_paid_at timestamptz,
  incentive_confirmed_by_housing boolean,
  incentive_confirmed_at timestamptz,
  pickup_method text not null check (pickup_method in ('antar_bsb', 'jemput_bsb')),
  planned_date text not null,
  address text not null,
  coordinates jsonb,
  notes text,
  status text not null default 'diajukan' check (status in ('diajukan', 'dijemput_diterima', 'tertimbang_tercatat')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_housing_deposits_unit on public.housing_deposits(housing_unit_id);

create table if not exists public.payments (
  id text primary key,
  payment_code text not null unique,
  direction text not null check (direction in ('pembeli_ke_bsb', 'perumahan_ke_bsb', 'bsb_ke_perumahan')),
  payer_id text not null,
  payer_name text not null,
  recipient_id text not null,
  recipient_name text not null,
  related_type text not null check (related_type in ('order', 'housing_deposit', 'tagihan_perumahan', 'pembelian_langsung')),
  related_id text,
  related_code text,
  description text not null,
  amount numeric not null default 0,
  method text not null check (method in ('transfer_bank', 'qris', 'cod')),
  account_info text,
  reference_number text,
  proof_image_url text,
  status text not null default 'menunggu_pembayaran' check (status in ('menunggu_pembayaran', 'menunggu_konfirmasi', 'terkonfirmasi', 'ditolak')),
  paid_at timestamptz,
  confirmed_at timestamptz,
  confirmed_by text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_payer on public.payments(payer_id);
create index if not exists idx_payments_recipient on public.payments(recipient_id);
create index if not exists idx_payments_related_code on public.payments(related_code);

-- ==================== 5. OPERATIONS, LEDGER, IOT, WORKERS ====================

create table if not exists public.raw_stocks (
  id text primary key,
  material_type text not null check (material_type in ('PP', 'HDPE', 'PE', 'Campuran')),
  source_name text not null,
  weight_kg numeric not null default 0,
  notes text,
  recorded_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.production_batches (
  id text primary key,
  batch_code text not null,
  material_type text not null check (material_type in ('PP', 'HDPE', 'PE', 'Campuran')),
  input_weight_kg numeric not null default 0,
  output_petasol_liters numeric not null default 0,
  output_residue_kg numeric not null default 0,
  product_id text not null,
  operator_name text not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.distributions (
  id text primary key,
  product_id text,
  product_name text not null,
  recipient_name text not null,
  recipient_type text not null check (recipient_type in ('petani', 'nelayan', 'masyarakat', 'mitra', 'instansi')),
  quantity numeric not null default 0,
  unit text not null,
  destination_address text not null,
  lat numeric,
  lng numeric,
  notes text,
  recorded_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.ledger_entries (
  id text primary key,
  type text not null check (type in ('pemasukan', 'pengeluaran')),
  category text not null,
  description text not null,
  amount numeric not null default 0,
  reference_code text,
  entry_date text not null,
  recorded_by text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ledger_reference_code on public.ledger_entries(reference_code);

create table if not exists public.iot_devices (
  id text primary key,
  device_code text not null unique,
  device_name text not null,
  location text not null,
  capacity_kg numeric not null default 50,
  status text not null default 'siaga' check (status in ('siaga', 'pemanasan', 'pirolisis_aktif', 'pendinginan', 'perawatan')),
  is_online boolean not null default false,
  connection_mode text not null default 'simulasi' check (connection_mode in ('http_push', 'http_pull', 'simulasi')),
  connection_status text not null default 'menunggu_data' check (connection_status in ('terhubung', 'menunggu_data', 'terputus')),
  device_token text not null,
  external_endpoint_url text,
  poll_interval_sec integer default 4,
  last_payload_source text check (last_payload_source in ('hardware_api', 'simulasi', 'inspeksi_manual')),
  reactor_temp_c numeric not null default 30,
  condenser_temp_c numeric not null default 28,
  burner_temp_c numeric not null default 30,
  pressure_bar numeric not null default 1.0,
  current_material_type text not null default 'PP' check (current_material_type in ('PP', 'HDPE', 'PE', 'Campuran')),
  current_input_weight_kg numeric not null default 0,
  clean_output_liters numeric not null default 0,
  dirty_output_liters numeric not null default 0,
  reprocess_output_liters numeric not null default 0,
  residue_kg numeric not null default 0,
  operator_name text not null default 'Operator BSB',
  last_heartbeat_at timestamptz not null default now()
);

create table if not exists public.equipment_checks (
  id text primary key,
  check_code text not null,
  device_id text not null,
  device_code text not null,
  device_name text not null,
  batch_code text,
  material_type text not null check (material_type in ('PP', 'HDPE', 'PE', 'Campuran')),
  input_weight_kg numeric not null default 1,
  reactor_temp_c numeric not null default 30,
  condenser_temp_c numeric not null default 28,
  burner_temp_c numeric not null default 30,
  machine_status text not null check (machine_status in ('siaga', 'pemanasan', 'pirolisis_aktif', 'pendinginan', 'perawatan')),
  alert_level text not null check (alert_level in ('normal', 'waspada', 'kritis')),
  clean_output_liters numeric not null default 0,
  dirty_output_liters numeric not null default 0,
  reprocess_output_liters numeric not null default 0,
  residue_kg numeric not null default 0,
  source text not null check (source in ('iot_sensor', 'inspeksi_lapangan')),
  notes text,
  checked_by text not null,
  checked_at timestamptz not null default now()
);

create table if not exists public.workers (
  id text primary key,
  worker_code text not null unique,
  submitter_uid text,
  full_name text not null,
  position text not null,
  phone text not null,
  address text not null,
  join_date text not null,
  work_status text not null default 'aktif' check (work_status in ('aktif', 'nonaktif')),
  verification_status text not null default 'menunggu_verifikasi' check (verification_status in ('terverifikasi', 'menunggu_verifikasi')),
  emergency_contact_name text not null,
  emergency_contact_phone text not null,
  photo_url text,
  notes text,
  submission_source text not null default 'form_mandiri' check (submission_source in ('manual_staf', 'form_mandiri')),
  verified_by text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==================== 6. ROW LEVEL SECURITY (RLS) ====================

alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.products enable row level security;
alter table public.partners enable row level security;
alter table public.hero_slides enable row level security;
alter table public.site_metrics enable row level security;
alter table public.payment_config enable row level security;
alter table public.visits enable row level security;
alter table public.visit_tickets enable row level security;
alter table public.orders enable row level security;
alter table public.housing_deposits enable row level security;
alter table public.payments enable row level security;
alter table public.raw_stocks enable row level security;
alter table public.production_batches enable row level security;
alter table public.distributions enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.iot_devices enable row level security;
alter table public.equipment_checks enable row level security;
alter table public.workers enable row level security;

-- Profiles
drop policy if exists "profiles_select_self_or_staff" on public.profiles;
create policy "profiles_select_self_or_staff" on public.profiles
  for select using (uid = auth.uid() or public.is_staff());

drop policy if exists "profiles_insert_self_non_staff" on public.profiles;
create policy "profiles_insert_self_non_staff" on public.profiles
  for insert with check (
    public.is_admin()
    or (uid = auth.uid() and role in ('pembeli', 'perumahan'))
  );

drop policy if exists "profiles_update_self_no_escalation" on public.profiles;
create policy "profiles_update_self_no_escalation" on public.profiles
  for update using (uid = auth.uid() or public.is_admin())
  with check (
    public.is_admin()
    or (uid = auth.uid() and role = public.current_user_role())
  );

-- Profile Private (PII isolated to owner or admin only)
drop policy if exists "profile_private_select_owner_or_admin" on public.profile_private;
create policy "profile_private_select_owner_or_admin" on public.profile_private
  for select using (uid = auth.uid() or public.is_admin());

drop policy if exists "profile_private_upsert_owner_or_admin" on public.profile_private;
create policy "profile_private_upsert_owner_or_admin" on public.profile_private
  for all using (uid = auth.uid() or public.is_admin())
  with check (uid = auth.uid() or public.is_admin());

-- Public catalog & config
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products for select using (true);
drop policy if exists "products_staff_write" on public.products;
create policy "products_staff_write" on public.products
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "partners_public_read" on public.partners;
create policy "partners_public_read" on public.partners for select using (true);
drop policy if exists "partners_admin_write" on public.partners;
create policy "partners_admin_write" on public.partners
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "hero_slides_public_read" on public.hero_slides;
create policy "hero_slides_public_read" on public.hero_slides for select using (true);
drop policy if exists "hero_slides_staff_write" on public.hero_slides;
create policy "hero_slides_staff_write" on public.hero_slides
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "site_metrics_public_read" on public.site_metrics;
create policy "site_metrics_public_read" on public.site_metrics for select using (true);
drop policy if exists "site_metrics_staff_write" on public.site_metrics;
create policy "site_metrics_staff_write" on public.site_metrics
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "payment_config_public_read" on public.payment_config;
create policy "payment_config_public_read" on public.payment_config for select using (true);
drop policy if exists "payment_config_admin_write" on public.payment_config;
create policy "payment_config_admin_write" on public.payment_config
  for all using (public.is_admin()) with check (public.is_admin());

-- Visits & Visit Tickets
drop policy if exists "visit_tickets_public_read" on public.visit_tickets;
create policy "visit_tickets_public_read" on public.visit_tickets for select using (true);
drop policy if exists "visit_tickets_insert_any" on public.visit_tickets;
create policy "visit_tickets_insert_any" on public.visit_tickets
  for insert with check (status = 'menunggu');
drop policy if exists "visit_tickets_staff_update" on public.visit_tickets;
create policy "visit_tickets_staff_update" on public.visit_tickets
  for update using (public.is_staff()) with check (public.is_staff());

drop policy if exists "visits_select_staff_or_owner" on public.visits;
create policy "visits_select_staff_or_owner" on public.visits
  for select using (public.is_staff() or submitter_uid = auth.uid()::text);
drop policy if exists "visits_insert_public_or_auth" on public.visits;
create policy "visits_insert_public_or_auth" on public.visits
  for insert with check (status = 'menunggu');
drop policy if exists "visits_staff_update" on public.visits;
create policy "visits_staff_update" on public.visits
  for update using (public.is_staff()) with check (public.is_staff());

-- Orders
drop policy if exists "orders_select_owner_or_staff" on public.orders;
create policy "orders_select_owner_or_staff" on public.orders
  for select using (buyer_id = auth.uid()::text or public.is_staff());
drop policy if exists "orders_insert_owner_or_admin" on public.orders;
create policy "orders_insert_owner_or_admin" on public.orders
  for insert with check (
    (buyer_id = auth.uid()::text and status = 'pesan' and coalesce(payment_status, 'menunggu_verifikasi') = 'menunggu_verifikasi')
    or public.is_admin()
  );
drop policy if exists "orders_update_owner_or_staff" on public.orders;
create policy "orders_update_owner_or_staff" on public.orders
  for update using (buyer_id = auth.uid()::text or public.is_staff())
  with check (
    public.is_staff()
    or (buyer_id = auth.uid()::text and status in ('pesan', 'dibatalkan'))
  );
drop policy if exists "orders_delete_owner_or_admin" on public.orders;
create policy "orders_delete_owner_or_admin" on public.orders
  for delete using (
    public.is_admin()
    or (buyer_id = auth.uid()::text and status = 'dibatalkan')
  );

-- Housing Deposits
drop policy if exists "housing_deposits_select_owner_or_staff" on public.housing_deposits;
create policy "housing_deposits_select_owner_or_staff" on public.housing_deposits
  for select using (housing_unit_id = auth.uid()::text or public.is_staff());
drop policy if exists "housing_deposits_insert_owner_or_admin" on public.housing_deposits;
create policy "housing_deposits_insert_owner_or_admin" on public.housing_deposits
  for insert with check (
    (housing_unit_id = auth.uid()::text and status = 'diajukan' and is_actual_weight = false)
    or public.is_admin()
  );
drop policy if exists "housing_deposits_update_owner_or_staff" on public.housing_deposits;
create policy "housing_deposits_update_owner_or_staff" on public.housing_deposits
  for update using (housing_unit_id = auth.uid()::text or public.is_staff())
  with check (public.is_staff() or housing_unit_id = auth.uid()::text);
drop policy if exists "housing_deposits_delete_owner_or_admin" on public.housing_deposits;
create policy "housing_deposits_delete_owner_or_admin" on public.housing_deposits
  for delete using (
    public.is_admin()
    or (housing_unit_id = auth.uid()::text and status = 'diajukan')
  );

-- Payments
drop policy if exists "payments_select_party_or_staff" on public.payments;
create policy "payments_select_party_or_staff" on public.payments
  for select using (
    payer_id = auth.uid()::text
    or recipient_id = auth.uid()::text
    or public.is_staff()
  );
drop policy if exists "payments_insert_party_or_admin" on public.payments;
create policy "payments_insert_party_or_admin" on public.payments
  for insert with check (
    public.is_admin()
    or (
      payer_id = auth.uid()::text
      and direction in ('pembeli_ke_bsb', 'perumahan_ke_bsb')
      and status in ('menunggu_pembayaran', 'menunggu_konfirmasi')
    )
  );
drop policy if exists "payments_update_party_or_staff" on public.payments;
create policy "payments_update_party_or_staff" on public.payments
  for update using (
    payer_id = auth.uid()::text
    or recipient_id = auth.uid()::text
    or public.is_staff()
  )
  with check (
    public.is_staff()
    or (payer_id = auth.uid()::text and status in ('menunggu_pembayaran', 'menunggu_konfirmasi', 'ditolak'))
    or (recipient_id = auth.uid()::text and direction = 'bsb_ke_perumahan')
  );
drop policy if exists "payments_delete_owner_or_admin" on public.payments;
create policy "payments_delete_owner_or_admin" on public.payments
  for delete using (
    public.is_admin()
    or (payer_id = auth.uid()::text and status <> 'terkonfirmasi')
  );

-- Operations & IoT
drop policy if exists "raw_stocks_staff_all" on public.raw_stocks;
create policy "raw_stocks_staff_all" on public.raw_stocks
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "production_batches_staff_all" on public.production_batches;
create policy "production_batches_staff_all" on public.production_batches
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "distributions_staff_all" on public.distributions;
create policy "distributions_staff_all" on public.distributions
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "ledger_entries_staff_all" on public.ledger_entries;
create policy "ledger_entries_staff_all" on public.ledger_entries
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "iot_devices_staff_all" on public.iot_devices;
create policy "iot_devices_staff_all" on public.iot_devices
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "equipment_checks_staff_all" on public.equipment_checks;
create policy "equipment_checks_staff_all" on public.equipment_checks
  for all using (public.is_staff()) with check (public.is_staff());

-- Workers
drop policy if exists "workers_staff_select" on public.workers;
create policy "workers_staff_select" on public.workers
  for select using (public.is_staff());
drop policy if exists "workers_public_insert" on public.workers;
create policy "workers_public_insert" on public.workers
  for insert with check (
    public.is_staff()
    or (submission_source = 'form_mandiri' and verification_status = 'menunggu_verifikasi')
  );
drop policy if exists "workers_staff_update" on public.workers;
create policy "workers_staff_update" on public.workers
  for update using (public.is_staff()) with check (public.is_staff());
drop policy if exists "workers_admin_delete" on public.workers;
create policy "workers_admin_delete" on public.workers
  for delete using (public.is_admin());
