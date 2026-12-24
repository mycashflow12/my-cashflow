-- ============================================================================
-- My Cashflow — Security Hardening: Row Level Security (RLS) & AI Daily Quota
-- Jalankan file ini di Supabase Dashboard -> SQL Editor (idempotent / aman
-- dijalankan ulang).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Pastikan RLS aktif dan ketat (auth.uid() = user_id) pada semua tabel data
-- ----------------------------------------------------------------------------

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_cashflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_journal ENABLE ROW LEVEL SECURITY;

-- Hapus policy lama jika ingin mengganti dengan policy owner-only yang seragam
DROP POLICY IF EXISTS "owner_all_user_settings" ON public.user_settings;
CREATE POLICY "owner_all_user_settings"
  ON public.user_settings
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "owner_all_monthly_cashflows" ON public.monthly_cashflows;
CREATE POLICY "owner_all_monthly_cashflows"
  ON public.monthly_cashflows
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "owner_all_asset_journal" ON public.asset_journal;
CREATE POLICY "owner_all_asset_journal"
  ON public.asset_journal
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 2. Tabel & RPC Kuota Harian Asisten AI (maksimal 20x / hari WIB per akun)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ai_chat_usage (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  last_request_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);

ALTER TABLE public.ai_chat_usage ENABLE ROW LEVEL SECURITY;

-- User hanya boleh membaca catatan kuotanya sendiri; tidak boleh INSERT/UPDATE/DELETE langsung
DROP POLICY IF EXISTS "owner_select_ai_chat_usage" ON public.ai_chat_usage;
CREATE POLICY "owner_select_ai_chat_usage"
  ON public.ai_chat_usage
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Atomic RPC untuk cek & tambah kuota harian (reset setiap 00:00 WIB / Asia/Jakarta)
CREATE OR REPLACE FUNCTION public.check_and_increment_ai_quota(
  p_daily_limit INTEGER DEFAULT 20
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_today_wib DATE := (timezone('Asia/Jakarta', now()))::DATE;
  v_limit INTEGER := GREATEST(1, LEAST(COALESCE(p_daily_limit, 20), 100));
  v_current_count INTEGER := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Pastikan baris hari ini tersedia lalu kunci baris untuk atomisitas
  INSERT INTO public.ai_chat_usage (user_id, usage_date, request_count, last_request_at)
  VALUES (v_user_id, v_today_wib, 0, now())
  ON CONFLICT (user_id, usage_date) DO NOTHING;

  SELECT request_count
    INTO v_current_count
    FROM public.ai_chat_usage
   WHERE user_id = v_user_id
     AND usage_date = v_today_wib
     FOR UPDATE;

  IF v_current_count >= v_limit THEN
    RETURN jsonb_build_object(
      'allowed', FALSE,
      'used_today', v_current_count,
      'remaining_today', 0,
      'daily_limit', v_limit,
      'usage_date_wib', v_today_wib
    );
  END IF;

  UPDATE public.ai_chat_usage
     SET request_count = request_count + 1,
         last_request_at = now()
   WHERE user_id = v_user_id
     AND usage_date = v_today_wib
  RETURNING request_count INTO v_current_count;

  RETURN jsonb_build_object(
    'allowed', TRUE,
    'used_today', v_current_count,
    'remaining_today', GREATEST(0, v_limit - v_current_count),
    'daily_limit', v_limit,
    'usage_date_wib', v_today_wib
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_increment_ai_quota(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_and_increment_ai_quota(INTEGER) TO authenticated;
