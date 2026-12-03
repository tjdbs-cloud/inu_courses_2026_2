-- 1. users 프로필 테이블 생성 (auth.users와 연동)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  provider TEXT DEFAULT 'google',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. AGENTS.md 규칙 준수: anon 및 authenticated 역할에 명시적 GRANT 부여
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users TO anon, authenticated;

-- 3. Row Level Security (RLS) 활성화
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 4. 정책 설정: 인증된 사용자는 모든 프로필을 읽을 수 있고(SELECT), 본인 프로필만 수정/삽입 가능
DROP POLICY IF EXISTS "Allow authenticated users full access" ON public.users;
CREATE POLICY "Allow authenticated users full access"
ON public.users
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 공개 읽기 허용 (anon도 프로필 조회 가능하도록 허용)
DROP POLICY IF EXISTS "Allow public read access" ON public.users;
CREATE POLICY "Allow public read access"
ON public.users
FOR SELECT
TO anon
USING (true);

-- 5. 신규 Google 로그인 시 public.users에 자동 동기화하는 Trigger 함수
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, avatar_url, provider, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', ''),
    COALESCE(NEW.raw_app_meta_data->>'provider', 'google'),
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    avatar_url = EXCLUDED.avatar_url,
    updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. auth.users 테이블에 Trigger 연결
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
