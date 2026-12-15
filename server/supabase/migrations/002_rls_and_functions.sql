-- DwiScript Portfolio — Row Level Security & SQL Helper Functions
-- All privileged database operations run exclusively from the Express backend via SUPABASE_SERVICE_ROLE_KEY.
-- Enabling RLS without permissive anon/authenticated policies blocks direct browser/PostgREST access by default.

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.works ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creative_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_docs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets_3d ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracks ENABLE ROW LEVEL SECURITY;

-- Explicitly deny public anon/authenticated reads/writes on sensitive tables (defense in depth)
DROP POLICY IF EXISTS "deny_all_users" ON public.users;
CREATE POLICY "deny_all_users" ON public.users FOR ALL USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_bookings" ON public.bookings;
CREATE POLICY "deny_all_bookings" ON public.bookings FOR ALL USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_chat_sessions" ON public.chat_sessions;
CREATE POLICY "deny_all_chat_sessions" ON public.chat_sessions FOR ALL USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "deny_all_chat_messages" ON public.chat_messages;
CREATE POLICY "deny_all_chat_messages" ON public.chat_messages FOR ALL USING (false) WITH CHECK (false);

-- Helper function: remove a deleted media UUID from projects.gallery_media_ids
CREATE OR REPLACE FUNCTION public.remove_gallery_media_ref(target_media_id UUID)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
AS $$
  UPDATE public.projects
  SET gallery_media_ids = array_remove(gallery_media_ids, target_media_id)
  WHERE target_media_id = ANY(gallery_media_ids);
$$;

-- Helper function: aggregate chat message stats per session_id
CREATE OR REPLACE FUNCTION public.get_chat_session_stats(session_ids TEXT[])
RETURNS TABLE (
  session_id TEXT,
  message_count BIGINT,
  kb_count BIGINT,
  assistant_count BIGINT,
  last_user_message TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    m.session_id,
    COUNT(*)::BIGINT AS message_count,
    COUNT(*) FILTER (WHERE m.role = 'assistant' AND m.used_knowledge = TRUE)::BIGINT AS kb_count,
    COUNT(*) FILTER (WHERE m.role = 'assistant')::BIGINT AS assistant_count,
    (
      SELECT m2.content
      FROM public.chat_messages m2
      WHERE m2.session_id = m.session_id AND m2.role = 'user'
      ORDER BY m2.created_at DESC
      LIMIT 1
    ) AS last_user_message
  FROM public.chat_messages m
  WHERE m.session_id = ANY(session_ids)
  GROUP BY m.session_id;
$$;

-- Helper function: distinct chat session countries
CREATE OR REPLACE FUNCTION public.get_chat_session_countries()
RETURNS TABLE (country TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT DISTINCT country
  FROM public.chat_sessions
  WHERE country IS NOT NULL AND country <> ''
  ORDER BY country ASC;
$$;
