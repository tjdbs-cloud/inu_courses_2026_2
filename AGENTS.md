<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Supabase Database & Security Rules

테이블을 생성(CREATE TABLE)하거나 접근 권한을 설정할 때는 항상 다음 규칙을 준수해야 합니다:

1. **명시적 권한 부여 (Explicit GRANTs)**
   - `anon` 및 `authenticated` 역할(Role)이 PostgREST API를 통해 해당 테이블에 접근할 수 있도록 명시적인 `GRANT` SQL 문을 반드시 포함합니다.
   ```sql
   GRANT SELECT, INSERT, UPDATE, DELETE ON <table_name> TO anon, authenticated;
   -- 시퀀스가 있는 경우 시퀀스 권한도 부여
   -- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
   ```

2. **Row Level Security (RLS) 및 정책(Policy)**
   - 테이블 생성 시 반드시 RLS를 활성화(`ENABLE ROW LEVEL SECURITY`)합니다.
   - 기본적으로 인증된 사용자(`authenticated`)만 데이터를 읽고 쓸 수 있도록 Policy를 함께 작성합니다.
   ```sql
   ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;

   CREATE POLICY "Allow authenticated users full access"
   ON <table_name>
   FOR ALL
   TO authenticated
   USING (true)
   WITH CHECK (true);
   ```

