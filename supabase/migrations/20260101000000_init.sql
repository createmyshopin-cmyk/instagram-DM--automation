-- Organizations mirror Clerk org ids (text PK)
CREATE TABLE IF NOT EXISTS public.organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT,
  image_url TEXT,
  plan_tier TEXT NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.users (
  clerk_user_id TEXT PRIMARY KEY,
  email TEXT,
  first_name TEXT,
  last_name TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  clerk_user_id TEXT NOT NULL REFERENCES public.users (clerk_user_id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'org:member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, clerk_user_id)
);

CREATE INDEX IF NOT EXISTS idx_org_members_org ON public.organization_members (organization_id);

CREATE TABLE IF NOT EXISTS public.automations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  trigger_type TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'draft',
  viewport_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_automations_org ON public.automations (organization_id);

CREATE TABLE IF NOT EXISTS public.automation_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  automation_id UUID NOT NULL REFERENCES public.automations (id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  config_json JSONB NOT NULL DEFAULT '{}',
  position_x DOUBLE PRECISION NOT NULL DEFAULT 0,
  position_y DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_automation_nodes_automation ON public.automation_nodes (automation_id);

CREATE TABLE IF NOT EXISTS public.automation_edges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  automation_id UUID NOT NULL REFERENCES public.automations (id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  source_node_id UUID NOT NULL REFERENCES public.automation_nodes (id) ON DELETE CASCADE,
  target_node_id UUID NOT NULL REFERENCES public.automation_nodes (id) ON DELETE CASCADE,
  source_handle TEXT,
  target_handle TEXT,
  metadata_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_automation_edges_automation ON public.automation_edges (automation_id);

CREATE TABLE IF NOT EXISTS public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  username TEXT,
  instagram_id TEXT,
  first_interaction_at TIMESTAMPTZ,
  tags JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contacts_org ON public.contacts (organization_id);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  direction TEXT NOT NULL,
  body TEXT,
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_org_created ON public.messages (organization_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  metric_type TEXT NOT NULL,
  metric_date DATE NOT NULL,
  value NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, metric_type, metric_date)
);

CREATE TABLE IF NOT EXISTS public.instagram_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  instagram_user_id TEXT,
  page_id TEXT,
  access_token TEXT,
  token_expiry TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'disconnected',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ig_org ON public.instagram_accounts (organization_id);

CREATE TABLE IF NOT EXISTS public.webhook_events (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  organization_id TEXT,
  payload JSONB,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_edges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instagram_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- Claim: auth.jwt() ->> 'org_id' must match organization_id (Clerk JWT template "supabase")
CREATE POLICY "org_select" ON public.organizations FOR SELECT
  USING (id = (auth.jwt() ->> 'org_id'));

CREATE POLICY "org_update" ON public.organizations FOR UPDATE
  USING (id = (auth.jwt() ->> 'org_id'));

CREATE POLICY "users_self" ON public.users FOR SELECT
  USING (clerk_user_id = (auth.jwt() ->> 'sub'));

CREATE POLICY "users_self_update" ON public.users FOR UPDATE
  USING (clerk_user_id = (auth.jwt() ->> 'sub'));

CREATE POLICY "members_org" ON public.organization_members FOR SELECT
  USING (organization_id = (auth.jwt() ->> 'org_id'));

CREATE POLICY "automations_org_all" ON public.automations FOR ALL
  USING (organization_id = (auth.jwt() ->> 'org_id'))
  WITH CHECK (organization_id = (auth.jwt() ->> 'org_id'));

CREATE POLICY "automation_nodes_org_all" ON public.automation_nodes FOR ALL
  USING (organization_id = (auth.jwt() ->> 'org_id'))
  WITH CHECK (organization_id = (auth.jwt() ->> 'org_id'));

CREATE POLICY "automation_edges_org_all" ON public.automation_edges FOR ALL
  USING (organization_id = (auth.jwt() ->> 'org_id'))
  WITH CHECK (organization_id = (auth.jwt() ->> 'org_id'));

CREATE POLICY "contacts_org_all" ON public.contacts FOR ALL
  USING (organization_id = (auth.jwt() ->> 'org_id'))
  WITH CHECK (organization_id = (auth.jwt() ->> 'org_id'));

CREATE POLICY "messages_org_all" ON public.messages FOR ALL
  USING (organization_id = (auth.jwt() ->> 'org_id'))
  WITH CHECK (organization_id = (auth.jwt() ->> 'org_id'));

CREATE POLICY "analytics_org_all" ON public.analytics FOR ALL
  USING (organization_id = (auth.jwt() ->> 'org_id'))
  WITH CHECK (organization_id = (auth.jwt() ->> 'org_id'));

CREATE POLICY "instagram_org_all" ON public.instagram_accounts FOR ALL
  USING (organization_id = (auth.jwt() ->> 'org_id'))
  WITH CHECK (organization_id = (auth.jwt() ->> 'org_id'));
