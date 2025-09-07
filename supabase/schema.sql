-- Supabase schema for Blockchain‑Based Digital Government License & Registration System
-- Run this in the Supabase SQL editor for your project: https://app.supabase.com/project/ifcggoijotcxbtwetgul/sql
-- Assumes default 'public' schema

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;

-- USERS TABLE (mirrors auth.users with app-specific fields)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null default '',
  password_hash text not null default '',
  role text not null default 'citizen',
  must_change_password boolean not null default false,
  created_at timestamptz default now()
);

-- APPLICATIONS
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  license_type text not null,
  status text default 'pending',
  submission_date timestamptz default now(),
  ipfs_hash text,
  blockchain_tx_hash text
);

-- DOCUMENTS
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.applications(id) on delete cascade,
  doc_type text not null,
  file_url text not null,
  uploaded_at timestamptz default now()
);

-- APPROVALS
create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.applications(id) on delete cascade,
  department_name text not null,
  approved_by uuid references public.users(id) on delete set null,
  approval_date timestamptz default now(),
  remarks text
);

-- AUDIT LOGS
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  action text not null,
  details jsonb,
  created_at timestamptz default now()
);

-- SERVICES TABLE (for available government services)
create table if not exists public.services (
  id text primary key,
  title text not null,
  description text,
  category text not null,
  department text not null,
  fees text not null,
  processing_time text not null,
  required_documents jsonb,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- PAYMENTS TABLE
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.applications(id) on delete cascade,
  amount decimal(10,2) not null,
  payment_method text not null,
  transaction_id text,
  status text default 'pending',
  payment_date timestamptz default now(),
  gateway_response jsonb
);

-- RLS
alter table public.users enable row level security;
alter table public.applications enable row level security;
alter table public.documents enable row level security;
alter table public.approvals enable row level security;
alter table public.audit_logs enable row level security;
alter table public.services enable row level security;
alter table public.payments enable row level security;

-- Helper: check if current user is admin/officer/department
create or replace view public._current_user_role as
  select u.id as user_id, u.role from public.users u where u.id = auth.uid();

-- USERS policies
drop policy if exists "Users can view their own row" on public.users;
create policy "Users can view their own row"
  on public.users for select
  using (id = auth.uid() or exists (
    select 1 from public._current_user_role r where r.user_id = auth.uid() and r.role in ('admin','officer','department')
  ));

drop policy if exists "Users can update their own row" on public.users;
create policy "Users can update their own row"
  on public.users for update
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "Admins can manage users" on public.users;
create policy "Admins can manage users"
  on public.users for all
  using (exists (select 1 from public._current_user_role r where r.role = 'admin'))
  with check (exists (select 1 from public._current_user_role r where r.role = 'admin'));

-- APPLICATIONS policies
drop policy if exists "Users can manage their applications" on public.applications;
create policy "Users can manage their applications"
  on public.applications for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Staff can view all applications" on public.applications;
create policy "Staff can view all applications"
  on public.applications for select
  using (exists (select 1 from public._current_user_role r where r.role in ('admin','officer','department')));

drop policy if exists "Admins/Officers can modify applications" on public.applications;
create policy "Admins/Officers can modify applications"
  on public.applications for update using (exists (select 1 from public._current_user_role r where r.role in ('admin','officer')))
  with check (exists (select 1 from public._current_user_role r where r.role in ('admin','officer')));

-- DOCUMENTS policies
drop policy if exists "Users can manage their documents" on public.documents;
create policy "Users can manage their documents"
  on public.documents for all
  using (exists (
    select 1 from public.applications a where a.id = documents.application_id and a.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.applications a where a.id = documents.application_id and a.user_id = auth.uid()
  ));

drop policy if exists "Staff can view all documents" on public.documents;
create policy "Staff can view all documents"
  on public.documents for select
  using (exists (select 1 from public._current_user_role r where r.role in ('admin','officer','department')));

-- APPROVALS policies
drop policy if exists "Staff manage approvals" on public.approvals;
create policy "Staff manage approvals"
  on public.approvals for all
  using (exists (select 1 from public._current_user_role r where r.role in ('admin','officer','department')))
  with check (exists (select 1 from public._current_user_role r where r.role in ('admin','officer','department')));

drop policy if exists "Users can view approvals for their apps" on public.approvals;
create policy "Users can view approvals for their apps"
  on public.approvals for select
  using (exists (
    select 1 from public.applications a where a.id = approvals.application_id and a.user_id = auth.uid()
  ));

-- AUDIT LOGS policies
drop policy if exists "Staff manage audit logs" on public.audit_logs;
create policy "Staff manage audit logs"
  on public.audit_logs for all
  using (exists (select 1 from public._current_user_role r where r.role in ('admin','officer','department')))
  with check (exists (select 1 from public._current_user_role r where r.role in ('admin','officer','department')));

-- SERVICES policies (public read access)
drop policy if exists "Public can view active services" on public.services;
create policy "Public can view active services"
  on public.services for select
  using (is_active = true);

-- PAYMENTS policies
drop policy if exists "Users can view their payments" on public.payments;
create policy "Users can view their payments"
  on public.payments for select
  using (exists (
    select 1 from public.applications a where a.id = payments.application_id and a.user_id = auth.uid()
  ));

drop policy if exists "Users can create payments" on public.payments;
create policy "Users can create payments"
  on public.payments for insert
  with check (exists (
    select 1 from public.applications a where a.id = payments.application_id and a.user_id = auth.uid()
  ));

drop policy if exists "Staff can manage payments" on public.payments;
create policy "Staff can manage payments"
  on public.payments for all
  using (exists (select 1 from public._current_user_role r where r.role in ('admin','officer','department')))
  with check (exists (select 1 from public._current_user_role r where r.role in ('admin','officer','department')));

-- Triggers to sync auth.users -> public.users
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)), 'citizen')
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_email_change()
returns trigger as $$
begin
  update public.users set email = new.email where id = new.id;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- Indexes for performance
create index if not exists idx_applications_user_id on public.applications(user_id);
create index if not exists idx_applications_status on public.applications(status);
create index if not exists idx_documents_application_id on public.documents(application_id);
create index if not exists idx_approvals_application_id on public.approvals(application_id);
create index if not exists idx_approvals_approved_by on public.approvals(approved_by);
create index if not exists idx_audit_logs_user_id on public.audit_logs(user_id);
create index if not exists idx_payments_application_id on public.payments(application_id);
create index if not exists idx_payments_status on public.payments(status);

-- APPLICATION PROGRESS (Officer-editable stages)
create table if not exists public.application_progress (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  stage text not null check (stage in ('waiting','information_check','document_verification','payment_check','document_generation')),
  updated_at timestamptz not null default now()
);

alter table public.application_progress enable row level security;

drop policy if exists "Officers manage application_progress" on public.application_progress;
create policy "Officers manage application_progress"
  on public.application_progress for all
  using (exists (select 1 from public._current_user_role r where r.role in ('admin','officer')))
  with check (exists (select 1 from public._current_user_role r where r.role in ('admin','officer')));

-- Public RPC to track application by short code or full UUID (SECURITY DEFINER)
create or replace function public.track_application(app_code text, phone text default null)
returns table (
  id uuid,
  license_type text,
  submission_date timestamptz,
  status text,
  stage text,
  applicant_phone text
) as $$
  select a.id,
         a.license_type,
         a.submission_date,
         a.status,
         coalesce(
           (select p.stage from public.application_progress p where p.application_id = a.id order by p.updated_at desc limit 1),
           'waiting'
         ) as stage,
         a.application_data->>'phone' as applicant_phone
  from public.applications a
  where replace(a.id::text, '-', '') ilike (regexp_replace(app_code, '[^a-zA-Z0-9]', '', 'g')) || '%'
    and (phone is null or a.application_data->>'phone' ilike '%' || phone || '%')
  limit 1;
$$ language sql security definer;

grant execute on function public.track_application(text, text) to anon;

-- OFFICER REGISTRATIONS (pending verification by super admin)
create table if not exists public.officer_registrations (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  department text not null,
  government_id text not null,
  id_card_url text,
  phone text,
  notes text,
  status text not null default 'pending', -- pending | approved | rejected
  access_code text, -- generated by system upon approval
  temp_password text, -- generated by system upon approval
  approved_by uuid references public.users(id) on delete set null,
  created_at timestamptz default now(),
  approved_at timestamptz
);

alter table public.officer_registrations enable row level security;

drop policy if exists "Officers can create registration" on public.officer_registrations;
create policy "Officers can create registration"
  on public.officer_registrations for insert
  with check (true);

drop policy if exists "Admins can manage registrations" on public.officer_registrations;
create policy "Admins can manage registrations"
  on public.officer_registrations for all
  using (exists (select 1 from public._current_user_role r where r.role = 'admin'))
  with check (exists (select 1 from public._current_user_role r where r.role = 'admin'));

-- STORAGE: bucket for officer ID cards
insert into storage.buckets (id, name, public)
select 'officer-ids', 'officer-ids', false
where not exists (select 1 from storage.buckets where id = 'officer-ids');

-- Allow unauthenticated (anon) uploads so officers can submit without account
drop policy if exists "Anyone can upload officer IDs (anon)" on storage.objects;
create policy "Anyone can upload officer IDs (anon)"
on storage.objects for insert to anon
with check (bucket_id = 'officer-ids');

-- Allow authenticated users to upload their own ID images
create policy if not exists "Authenticated can upload officer IDs"
on storage.objects for insert to authenticated
with check (bucket_id = 'officer-ids');

-- Allow admins to read officer IDs
create policy if not exists "Admins can read officer IDs"
on storage.objects for select
using (bucket_id = 'officer-ids' and exists (select 1 from public._current_user_role r where r.role = 'admin'));

-- Insert sample services data
insert into public.services (id, title, description, category, department, fees, processing_time, required_documents) values
('shop-establishment', 'Shop & Establishment License', 'Required for all commercial establishments including shops, offices, and restaurants', 'business', 'Municipal Corporation', '₹500 - ₹2000', '2-3 Days', '["Identity Proof (Aadhaar/PAN)", "Address Proof", "Property Documents", "Partnership Deed (if applicable)"]'),
('vehicle-registration', 'New Vehicle Registration', 'Register your new vehicle and get RC book with digital certificate', 'vehicle', 'Regional Transport Office', '₹300 - ₹1500', '1-2 Days', '["Invoice/Bill of Sale", "Insurance Certificate", "PUC Certificate", "Identity Proof"]'),
('fssai-license', 'FSSAI Food Safety License', 'Food Safety and Standards Authority of India license for food businesses', 'food', 'Food & Drug Administration', '₹100 - ₹7500', '3-5 Days', '["Identity Proof", "Address Proof", "Medical Certificate", "Water Test Report"]'),
('building-permit', 'Building Construction Permit', 'Permission for new construction or major renovation of buildings', 'property', 'Urban Development', '₹1000 - ₹10000', '5-7 Days', '["Plot Documents", "Building Plans", "NOC from Fire Department", "Architect Certificate"]'),
('income-certificate', 'Income Certificate', 'Official document stating annual income for various government schemes', 'legal', 'Revenue Department', '₹50', '1 Day', '["Income Proof", "Identity Proof", "Address Proof", "Bank Statements"]'),
('police-verification', 'Police Verification Certificate', 'Character verification certificate from local police station', 'security', 'Police Department', '₹200', '7-10 Days', '["Identity Proof", "Address Proof", "Passport Photos"]')
on conflict (id) do nothing;


 