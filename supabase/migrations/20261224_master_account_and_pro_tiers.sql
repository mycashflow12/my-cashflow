-- ============================================================================
-- GrowFlow — Master Account (`mycashflow121206@gmail.com`), Free vs PRO Tiers,
-- Dynamic AI Quota Settings, Strict Anti-Self-Upgrade RLS & Master RPCs
-- Jalankan file ini di Supabase Dashboard -> SQL Editor (idempotent / aman
-- dijalankan ulang).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Pastikan tabel public.ai_chat_usage tersedia (idempotent)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ai_chat_usage (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  last_request_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);

-- ----------------------------------------------------------------------------
-- 1. Tabel public.user_profiles
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'master')),
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  pro_expires_at TIMESTAMPTZ,
  ai_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  admin_note TEXT NOT NULL DEFAULT '',
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON public.user_profiles (role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_plan ON public.user_profiles (plan);
CREATE INDEX IF NOT EXISTS idx_user_profiles_last_active_at ON public.user_profiles (last_active_at DESC);

-- Auto-trigger saat user baru terdaftar di auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := COALESCE(NEW.email, '');
  v_full_name TEXT := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
    split_part(v_email, '@', 1)
  );
  v_is_master BOOLEAN := (lower(TRIM(v_email)) = 'mycashflow121206@gmail.com');
BEGIN
  INSERT INTO public.user_profiles (
    user_id,
    email,
    full_name,
    role,
    plan,
    pro_expires_at,
    ai_suspended,
    admin_note,
    last_active_at,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    v_email,
    v_full_name,
    CASE WHEN v_is_master THEN 'master' ELSE 'user' END,
    CASE WHEN v_is_master THEN 'pro' ELSE 'free' END,
    NULL,
    FALSE,
    '',
    now(),
    COALESCE(NEW.created_at, now()),
    now()
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_profile();

-- Backfill seluruh user yang sudah ada di auth.users
INSERT INTO public.user_profiles (
  user_id,
  email,
  full_name,
  role,
  plan,
  pro_expires_at,
  ai_suspended,
  admin_note,
  last_active_at,
  created_at,
  updated_at
)
SELECT
  u.id,
  COALESCE(u.email, ''),
  COALESCE(
    NULLIF(TRIM(u.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(u.raw_user_meta_data->>'name'), ''),
    split_part(COALESCE(u.email, ''), '@', 1)
  ),
  CASE WHEN lower(TRIM(COALESCE(u.email, ''))) = 'mycashflow121206@gmail.com' THEN 'master' ELSE 'user' END,
  CASE WHEN lower(TRIM(COALESCE(u.email, ''))) = 'mycashflow121206@gmail.com' THEN 'pro' ELSE 'free' END,
  NULL,
  FALSE,
  '',
  COALESCE(u.last_sign_in_at, u.created_at, now()),
  COALESCE(u.created_at, now()),
  now()
FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;

-- Pastikan akun Master selalu memiliki role = 'master', plan = 'pro', Lifetime (pro_expires_at = NULL)
UPDATE public.user_profiles
   SET role = 'master',
       plan = 'pro',
       pro_expires_at = NULL,
       ai_suspended = FALSE,
       updated_at = now()
 WHERE lower(TRIM(email)) = 'mycashflow121206@gmail.com';

-- ----------------------------------------------------------------------------
-- 2. Tabel public.app_settings (Pengaturan dinamis aplikasi)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.app_settings (key, value, updated_at)
VALUES ('pro_daily_ai_limit', to_jsonb(20), now())
ON CONFLICT (key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Keamanan RLS Ketat (Anti Self-Upgrade)
-- ----------------------------------------------------------------------------

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Cabut hak tulis langsung dari client (anon/authenticated) pada user_profiles & app_settings
REVOKE INSERT, UPDATE, DELETE ON public.user_profiles FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.app_settings FROM anon, authenticated;

-- User biasa HANYA boleh SELECT baris miliknya sendiri
DROP POLICY IF EXISTS "owner_select_user_profiles" ON public.user_profiles;
CREATE POLICY "owner_select_user_profiles"
  ON public.user_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- app_settings tidak perlu ditulis langsung; hanya dibaca lewat RPC / service_role
DROP POLICY IF EXISTS "authenticated_select_app_settings" ON public.app_settings;
CREATE POLICY "authenticated_select_app_settings"
  ON public.app_settings
  FOR SELECT
  TO authenticated
  USING (key IN ('pro_daily_ai_limit'));

-- Helper function: cek apakah user saat ini adalah Master
CREATE OR REPLACE FUNCTION public.is_master()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.user_profiles
     WHERE user_id = auth.uid()
       AND role = 'master'
  );
$$;

REVOKE ALL ON FUNCTION public.is_master() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_master() TO authenticated;

-- Helper internal untuk membaca pro_daily_ai_limit dari app_settings
CREATE OR REPLACE FUNCTION public.get_pro_daily_ai_limit()
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_raw JSONB;
  v_val INTEGER := 20;
BEGIN
  SELECT value INTO v_raw
    FROM public.app_settings
   WHERE key = 'pro_daily_ai_limit';

  IF v_raw IS NOT NULL THEN
    BEGIN
      v_val := (v_raw #>> '{}')::INTEGER;
    EXCEPTION WHEN OTHERS THEN
      v_val := 20;
    END;
  END IF;

  RETURN GREATEST(1, LEAST(COALESCE(v_val, 20), 500));
END;
$$;

REVOKE ALL ON FUNCTION public.get_pro_daily_ai_limit() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_pro_daily_ai_limit() TO authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 4. Supabase RPC Functions (SECURITY DEFINER)
-- ----------------------------------------------------------------------------

-- 4.1 get_my_access_profile(): profil akses & kuota AI user yang sedang login
CREATE OR REPLACE FUNCTION public.get_my_access_profile()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_today_wib DATE := (timezone('Asia/Jakarta', now()))::DATE;
  v_profile public.user_profiles%ROWTYPE;
  v_daily_limit INTEGER := 20;
  v_used_today INTEGER := 0;
  v_effective_plan TEXT := 'free';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Self-heal: jika baris profil belum ada, buat otomatis dari auth.users
  SELECT * INTO v_profile
    FROM public.user_profiles
   WHERE user_id = v_uid;

  IF NOT FOUND THEN
    INSERT INTO public.user_profiles (
      user_id, email, full_name, role, plan, pro_expires_at, ai_suspended, admin_note, last_active_at, created_at, updated_at
    )
    SELECT
      u.id,
      COALESCE(u.email, ''),
      COALESCE(
        NULLIF(TRIM(u.raw_user_meta_data->>'full_name'), ''),
        NULLIF(TRIM(u.raw_user_meta_data->>'name'), ''),
        split_part(COALESCE(u.email, ''), '@', 1)
      ),
      CASE WHEN lower(TRIM(COALESCE(u.email, ''))) = 'mycashflow121206@gmail.com' THEN 'master' ELSE 'user' END,
      CASE WHEN lower(TRIM(COALESCE(u.email, ''))) = 'mycashflow121206@gmail.com' THEN 'pro' ELSE 'free' END,
      NULL,
      FALSE,
      '',
      now(),
      COALESCE(u.created_at, now()),
      now()
    FROM auth.users u
    WHERE u.id = v_uid
    ON CONFLICT (user_id) DO NOTHING;

    SELECT * INTO v_profile
      FROM public.user_profiles
     WHERE user_id = v_uid;
  END IF;

  v_daily_limit := public.get_pro_daily_ai_limit();

  SELECT COALESCE(request_count, 0)
    INTO v_used_today
    FROM public.ai_chat_usage
   WHERE user_id = v_uid
     AND usage_date = v_today_wib;

  v_used_today := COALESCE(v_used_today, 0);

  IF v_profile.role = 'master' THEN
    v_effective_plan := 'pro';
  ELSIF v_profile.plan = 'pro' AND (v_profile.pro_expires_at IS NULL OR v_profile.pro_expires_at > now()) THEN
    v_effective_plan := 'pro';
  ELSE
    v_effective_plan := 'free';
  END IF;

  RETURN jsonb_build_object(
    'user_id', v_profile.user_id,
    'email', v_profile.email,
    'full_name', v_profile.full_name,
    'role', v_profile.role,
    'plan', v_profile.plan,
    'effective_plan', v_effective_plan,
    'pro_expires_at', v_profile.pro_expires_at,
    'ai_suspended', v_profile.ai_suspended,
    'pro_daily_ai_limit', v_daily_limit,
    'ai_used_today', v_used_today,
    'ai_remaining_today', CASE
      WHEN v_profile.role = 'master' THEN NULL
      ELSE GREATEST(0, v_daily_limit - v_used_today)
    END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_access_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_access_profile() TO authenticated;

-- 4.2 touch_user_activity(): perbarui last_active_at hanya untuk auth.uid()
CREATE OR REPLACE FUNCTION public.touch_user_activity()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_now TIMESTAMPTZ := now();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  UPDATE public.user_profiles
     SET last_active_at = v_now
   WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'last_active_at', v_now
  );
END;
$$;

REVOKE ALL ON FUNCTION public.touch_user_activity() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.touch_user_activity() TO authenticated;

-- 4.3 master_get_dashboard_summary(): ringkasan statistik untuk Panel Master
CREATE OR REPLACE FUNCTION public.master_get_dashboard_summary()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today_wib DATE := (timezone('Asia/Jakarta', now()))::DATE;
  v_today_start_utc TIMESTAMPTZ := ((timezone('Asia/Jakarta', now()))::DATE::TIMESTAMP AT TIME ZONE 'Asia/Jakarta');
  v_total_users BIGINT := 0;
  v_active_today BIGINT := 0;
  v_active_7d BIGINT := 0;
  v_total_pro_active BIGINT := 0;
  v_ai_requests_today BIGINT := 0;
  v_daily_limit INTEGER := 20;
BEGIN
  IF NOT public.is_master() THEN
    RAISE EXCEPTION 'Forbidden: Master access required';
  END IF;

  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE last_active_at >= v_today_start_utc),
    COUNT(*) FILTER (WHERE last_active_at >= now() - INTERVAL '7 days'),
    COUNT(*) FILTER (WHERE role = 'master' OR (plan = 'pro' AND (pro_expires_at IS NULL OR pro_expires_at > now())))
  INTO
    v_total_users,
    v_active_today,
    v_active_7d,
    v_total_pro_active
  FROM public.user_profiles;

  SELECT COALESCE(SUM(request_count), 0)
    INTO v_ai_requests_today
    FROM public.ai_chat_usage
   WHERE usage_date = v_today_wib;

  v_daily_limit := public.get_pro_daily_ai_limit();

  RETURN jsonb_build_object(
    'total_users', v_total_users,
    'active_today', v_active_today,
    'active_7d', v_active_7d,
    'total_pro_active', v_total_pro_active,
    'ai_requests_today', v_ai_requests_today,
    'pro_daily_ai_limit', v_daily_limit
  );
END;
$$;

REVOKE ALL ON FUNCTION public.master_get_dashboard_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.master_get_dashboard_summary() TO authenticated;

-- 4.4 master_list_users(): daftar metadata user saja (TANPA data finansial)
CREATE OR REPLACE FUNCTION public.master_list_users()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today_wib DATE := (timezone('Asia/Jakarta', now()))::DATE;
  v_result JSONB;
BEGIN
  IF NOT public.is_master() THEN
    RAISE EXCEPTION 'Forbidden: Master access required';
  END IF;

  SELECT COALESCE(
    jsonb_agg(row_data ORDER BY sort_role ASC, sort_active DESC),
    '[]'::JSONB
  )
  INTO v_result
  FROM (
    SELECT
      CASE WHEN up.role = 'master' THEN 0 ELSE 1 END AS sort_role,
      up.last_active_at AS sort_active,
      jsonb_build_object(
        'user_id', up.user_id,
        'email', up.email,
        'full_name', up.full_name,
        'role', up.role,
        'plan', up.plan,
        'effective_plan', CASE
          WHEN up.role = 'master' THEN 'pro'
          WHEN up.plan = 'pro' AND (up.pro_expires_at IS NULL OR up.pro_expires_at > now()) THEN 'pro'
          ELSE 'free'
        END,
        'pro_expires_at', up.pro_expires_at,
        'ai_suspended', up.ai_suspended,
        'admin_note', up.admin_note,
        'created_at', up.created_at,
        'last_active_at', up.last_active_at,
        'ai_used_today', COALESCE(ai_today.request_count, 0),
        'ai_used_total', COALESCE(ai_total.total_count, 0)
      ) AS row_data
    FROM public.user_profiles up
    LEFT JOIN public.ai_chat_usage ai_today
      ON ai_today.user_id = up.user_id
     AND ai_today.usage_date = v_today_wib
    LEFT JOIN (
      SELECT user_id, SUM(request_count)::BIGINT AS total_count
        FROM public.ai_chat_usage
       GROUP BY user_id
    ) ai_total
      ON ai_total.user_id = up.user_id
  ) sub;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.master_list_users() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.master_list_users() TO authenticated;

-- 4.5 master_update_user_access(): ubah paket, masa aktif, suspend AI, catatan admin
CREATE OR REPLACE FUNCTION public.master_update_user_access(
  target_user_id UUID,
  new_plan TEXT,
  new_pro_expires_at TIMESTAMPTZ DEFAULT NULL,
  new_ai_suspended BOOLEAN DEFAULT FALSE,
  new_admin_note TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target public.user_profiles%ROWTYPE;
  v_clean_plan TEXT := lower(TRIM(COALESCE(new_plan, 'free')));
  v_clean_note TEXT := COALESCE(new_admin_note, '');
BEGIN
  IF NOT public.is_master() THEN
    RAISE EXCEPTION 'Forbidden: Master access required';
  END IF;

  IF v_clean_plan NOT IN ('free', 'pro') THEN
    RAISE EXCEPTION 'Invalid plan value. Must be free or pro.';
  END IF;

  SELECT * INTO v_target
    FROM public.user_profiles
   WHERE user_id = target_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user not found';
  END IF;

  -- Proteksi akun Master: tidak boleh diturunkan ke Free atau di-suspend
  IF v_target.role = 'master' THEN
    IF v_clean_plan <> 'pro' OR COALESCE(new_ai_suspended, FALSE) = TRUE THEN
      RAISE EXCEPTION 'Tidak dapat menurunkan paket atau membatasi akun Master.';
    END IF;

    UPDATE public.user_profiles
       SET admin_note = v_clean_note,
           updated_at = now()
     WHERE user_id = target_user_id
    RETURNING * INTO v_target;
  ELSE
    UPDATE public.user_profiles
       SET plan = v_clean_plan,
           pro_expires_at = CASE WHEN v_clean_plan = 'pro' THEN new_pro_expires_at ELSE NULL END,
           ai_suspended = COALESCE(new_ai_suspended, FALSE),
           admin_note = v_clean_note,
           updated_at = now()
     WHERE user_id = target_user_id
    RETURNING * INTO v_target;
  END IF;

  RETURN jsonb_build_object(
    'user_id', v_target.user_id,
    'email', v_target.email,
    'full_name', v_target.full_name,
    'role', v_target.role,
    'plan', v_target.plan,
    'effective_plan', CASE
      WHEN v_target.role = 'master' THEN 'pro'
      WHEN v_target.plan = 'pro' AND (v_target.pro_expires_at IS NULL OR v_target.pro_expires_at > now()) THEN 'pro'
      ELSE 'free'
    END,
    'pro_expires_at', v_target.pro_expires_at,
    'ai_suspended', v_target.ai_suspended,
    'admin_note', v_target.admin_note,
    'updated_at', v_target.updated_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.master_update_user_access(UUID, TEXT, TIMESTAMPTZ, BOOLEAN, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.master_update_user_access(UUID, TEXT, TIMESTAMPTZ, BOOLEAN, TEXT) TO authenticated;

-- 4.6 master_update_ai_limit(): perbarui batas kuota harian PRO
CREATE OR REPLACE FUNCTION public.master_update_ai_limit(
  new_limit INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_limit INTEGER;
BEGIN
  IF NOT public.is_master() THEN
    RAISE EXCEPTION 'Forbidden: Master access required';
  END IF;

  IF new_limit IS NULL OR new_limit < 1 OR new_limit > 500 THEN
    RAISE EXCEPTION 'Batas kuota harian PRO harus antara 1 hingga 500.';
  END IF;

  v_clean_limit := new_limit;

  INSERT INTO public.app_settings (key, value, updated_at)
  VALUES ('pro_daily_ai_limit', to_jsonb(v_clean_limit), now())
  ON CONFLICT (key) DO UPDATE
    SET value = EXCLUDED.value,
        updated_at = now();

  RETURN jsonb_build_object(
    'pro_daily_ai_limit', v_clean_limit
  );
END;
$$;

REVOKE ALL ON FUNCTION public.master_update_ai_limit(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.master_update_ai_limit(INTEGER) TO authenticated;

-- 4.7 Server-side atomic AI usage recorder (dipanggil Edge Function via service_role)
CREATE OR REPLACE FUNCTION public.record_ai_usage_for_user(
  p_user_id UUID,
  p_daily_limit INTEGER DEFAULT 20,
  p_unlimited BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today_wib DATE := (timezone('Asia/Jakarta', now()))::DATE;
  v_limit INTEGER := GREATEST(1, LEAST(COALESCE(p_daily_limit, 20), 500));
  v_current_count INTEGER := 0;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'User ID is required';
  END IF;

  INSERT INTO public.ai_chat_usage (user_id, usage_date, request_count, last_request_at)
  VALUES (p_user_id, v_today_wib, 0, now())
  ON CONFLICT (user_id, usage_date) DO NOTHING;

  SELECT request_count
    INTO v_current_count
    FROM public.ai_chat_usage
   WHERE user_id = p_user_id
     AND usage_date = v_today_wib
     FOR UPDATE;

  IF NOT COALESCE(p_unlimited, FALSE) AND v_current_count >= v_limit THEN
    RETURN jsonb_build_object(
      'allowed', FALSE,
      'unlimited', FALSE,
      'used_today', v_current_count,
      'remaining_today', 0,
      'daily_limit', v_limit,
      'usage_date_wib', v_today_wib
    );
  END IF;

  UPDATE public.ai_chat_usage
     SET request_count = request_count + 1,
         last_request_at = now()
   WHERE user_id = p_user_id
     AND usage_date = v_today_wib
  RETURNING request_count INTO v_current_count;

  -- Perbarui juga last_active_at user
  UPDATE public.user_profiles
     SET last_active_at = now()
   WHERE user_id = p_user_id;

  IF COALESCE(p_unlimited, FALSE) THEN
    RETURN jsonb_build_object(
      'allowed', TRUE,
      'unlimited', TRUE,
      'used_today', v_current_count,
      'remaining_today', NULL,
      'daily_limit', NULL,
      'usage_date_wib', v_today_wib
    );
  END IF;

  RETURN jsonb_build_object(
    'allowed', TRUE,
    'unlimited', FALSE,
    'used_today', v_current_count,
    'remaining_today', GREATEST(0, v_limit - v_current_count),
    'daily_limit', v_limit,
    'usage_date_wib', v_today_wib
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_ai_usage_for_user(UUID, INTEGER, BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_ai_usage_for_user(UUID, INTEGER, BOOLEAN) TO service_role;

-- Paksa PostgREST memperbarui schema cache agar RPC langsung terbaca
NOTIFY pgrst, 'reload schema';
