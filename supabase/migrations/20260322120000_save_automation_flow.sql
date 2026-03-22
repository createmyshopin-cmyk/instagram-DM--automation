-- Atomic save for automation graph (nodes + edges) in one transaction.
CREATE OR REPLACE FUNCTION public.save_automation_flow(
  p_automation_id uuid,
  p_org_id text,
  p_nodes jsonb,
  p_edges jsonb
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.automations
    WHERE id = p_automation_id
      AND organization_id = p_org_id
  ) THEN
    RAISE EXCEPTION 'automation_not_found';
  END IF;

  DELETE FROM public.automation_edges WHERE automation_id = p_automation_id;
  DELETE FROM public.automation_nodes WHERE automation_id = p_automation_id;

  IF p_nodes IS NOT NULL AND jsonb_array_length(p_nodes) > 0 THEN
    INSERT INTO public.automation_nodes (
      id,
      automation_id,
      organization_id,
      type,
      config_json,
      position_x,
      position_y
    )
    SELECT
      (n->>'id')::uuid,
      p_automation_id,
      p_org_id,
      COALESCE(n->>'type', 'action'),
      COALESCE(n->'data', '{}'::jsonb),
      COALESCE((n->'position'->>'x')::double precision, 0),
      COALESCE((n->'position'->>'y')::double precision, 0)
    FROM jsonb_array_elements(p_nodes) AS n;
  END IF;

  IF p_edges IS NOT NULL AND jsonb_array_length(p_edges) > 0 THEN
    INSERT INTO public.automation_edges (
      id,
      automation_id,
      organization_id,
      source_node_id,
      target_node_id,
      source_handle,
      target_handle
    )
    SELECT
      (e->>'id')::uuid,
      p_automation_id,
      p_org_id,
      (e->>'source')::uuid,
      (e->>'target')::uuid,
      CASE
        WHEN e->'sourceHandle' IS NULL OR jsonb_typeof(e->'sourceHandle') = 'null' THEN NULL
        ELSE e->>'sourceHandle'
      END,
      CASE
        WHEN e->'targetHandle' IS NULL OR jsonb_typeof(e->'targetHandle') = 'null' THEN NULL
        ELSE e->>'targetHandle'
      END
    FROM jsonb_array_elements(p_edges) AS e;
  END IF;

  UPDATE public.automations
  SET updated_at = now()
  WHERE id = p_automation_id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_automation_flow(uuid, text, jsonb, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_automation_flow(uuid, text, jsonb, jsonb) TO service_role;
