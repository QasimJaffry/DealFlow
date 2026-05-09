-- Screenshot-ready demo seed
-- ------------------------------------------------------------
-- Usage:
-- 1) Sign in once, then run: select id, email from auth.users;
-- 2) Replace USER_ID below with your auth user UUID.
-- 3) Run this whole script in Supabase SQL editor.
--
-- Safe to re-run: this script first removes old demo rows by slug.

do $$
declare
  v_user_id_text text := 'YOUR_USER_UUID_HERE';
  v_user_id uuid;
  v_workspace_id uuid := '7f111111-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_client_1 uuid := '7f222201-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_client_2 uuid := '7f222202-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_client_3 uuid := '7f222203-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_client_4 uuid := '7f222204-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_deal_1 uuid := '7f333301-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_deal_2 uuid := '7f333302-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_deal_3 uuid := '7f333303-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_deal_4 uuid := '7f333304-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_deal_5 uuid := '7f333305-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_deal_6 uuid := '7f333306-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_task_1 uuid := '7f444401-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_task_2 uuid := '7f444402-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_task_3 uuid := '7f444403-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_task_4 uuid := '7f444404-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_task_5 uuid := '7f444405-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_task_6 uuid := '7f444406-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_activity_1 uuid := '7f555501-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_activity_2 uuid := '7f555502-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_activity_3 uuid := '7f555503-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
  v_activity_4 uuid := '7f555504-aaaa-4d3a-bbbb-9a9a9a9a9a9a';
begin
  if v_user_id_text = 'YOUR_USER_UUID_HERE' then
    raise exception 'Replace YOUR_USER_UUID_HERE before running the demo seed.';
  end if;
  v_user_id := v_user_id_text::uuid;

  delete from public.workspaces where slug = 'dealflow-demo-premium';

  insert into public.workspaces (id, name, slug, owner_id)
  values (
    v_workspace_id,
    'Dealflow Advisory Group',
    'dealflow-demo-premium',
    v_user_id
  );

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace_id, v_user_id, 'owner')
  on conflict (workspace_id, user_id) do update
    set role = excluded.role;

  update public.profiles
  set workspace_id = v_workspace_id,
      full_name = coalesce(nullif(full_name, ''), 'Demo Owner')
  where id = v_user_id;

  insert into public.clients (id, workspace_id, name, company, email, phone, notes, tags, created_by)
  values
    (v_client_1, v_workspace_id, 'Amina Rahman', 'Northwind Ventures', 'amina@northwindventures.com', '+1 (415) 555-0142', 'Executive sponsor for premium growth retainer.', '["enterprise","premium","north-america"]'::jsonb, v_user_id),
    (v_client_2, v_workspace_id, 'Jordan Lee', 'Riverstone Hospitality Group', 'jordan.lee@riverstonehg.com', '+1 (646) 555-0198', 'Needs rapid rollout before board review.', '["hospitality","multi-location"]'::jsonb, v_user_id),
    (v_client_3, v_workspace_id, 'Priya Desai', 'Harbor Capital Partners', 'priya.desai@harborcap.com', '+44 20 7946 0955', 'Security and compliance heavy buyer.', '["finance","compliance"]'::jsonb, v_user_id),
    (v_client_4, v_workspace_id, 'Fatima Noor', 'Skyline Education Network', 'fatima.noor@skylineedu.org', '+971 4 555 0180', 'Piloting AI and transcript workflows across regional teams.', '["education","ai-pilot"]'::jsonb, v_user_id);

  insert into public.deals (id, workspace_id, client_id, owner_id, title, description, stage, status, priority, value, currency, source, last_activity_at)
  values
    (v_deal_1, v_workspace_id, v_client_1, v_user_id, 'Premium Growth Retainer (12-month)', 'Full-funnel advisory, weekly leadership cadence, and KPI instrumentation.', 'negotiation', 'open', 'urgent', 240000, 'USD', 'Referral', now() - interval '3 hours'),
    (v_deal_2, v_workspace_id, v_client_2, v_user_id, 'Executive Content Engine + Podcast Launch', 'Thought leadership strategy with premium editorial workflow.', 'proposal_sent', 'open', 'high', 78000, 'USD', 'Inbound', now() - interval '9 hours'),
    (v_deal_3, v_workspace_id, v_client_3, v_user_id, 'Security and Compliance Premium Package', 'Policy mapping, control documentation, and audit preparation support.', 'contacted', 'open', 'urgent', 132000, 'USD', 'Partner', now() - interval '1 day'),
    (v_deal_4, v_workspace_id, v_client_4, v_user_id, 'Partner Portal Integration + SSO', 'Portal modernization with role-based access and SSO rollout.', 'negotiation', 'open', 'high', 165000, 'USD', 'Outbound', now() - interval '2 days'),
    (v_deal_5, v_workspace_id, v_client_1, v_user_id, 'Global Summit Activation Package', 'Paid media, speaking ops, and conversion analytics.', 'won', 'open', 'high', 56000, 'USD', 'Upsell', now() - interval '5 days'),
    (v_deal_6, v_workspace_id, v_client_2, v_user_id, 'Legacy Platform Migration (RFP)', 'Migration proposal declined due to internal freeze.', 'lost', 'archived', 'high', 190000, 'USD', 'RFP', now() - interval '21 days');

  insert into public.tasks (id, workspace_id, deal_id, assignee_id, created_by, title, description, status, priority, due_at, completed_at)
  values
    (v_task_1, v_workspace_id, v_deal_1, v_user_id, v_user_id, 'Send premium retainer SOW v4 for signature', 'Final legal language added with phased rollout dates.', 'todo', 'urgent', now() - interval '1 day', null),
    (v_task_2, v_workspace_id, v_deal_1, v_user_id, v_user_id, 'Schedule legal + procurement alignment call', 'Include security annex and DPIA review owner.', 'in_progress', 'high', now() + interval '1 day', null),
    (v_task_3, v_workspace_id, v_deal_2, v_user_id, v_user_id, 'Draft statement of work for AI + Whisper pilot', 'Show how transcript summaries map to action tasks.', 'todo', 'high', now() + interval '3 days', null),
    (v_task_4, v_workspace_id, v_deal_3, v_user_id, v_user_id, 'Upload signed MSA and DPA addendum', 'Waiting on final counter-signature.', 'todo', 'urgent', now() - interval '6 hours', null),
    (v_task_5, v_workspace_id, v_deal_5, v_user_id, v_user_id, 'Approve premium onboarding checklist with delivery lead', 'Checklist finalized and approved.', 'done', 'medium', now() - interval '2 days', now() - interval '1 day'),
    (v_task_6, v_workspace_id, null, v_user_id, v_user_id, 'CRM cleanup - merge duplicate enterprise contacts', 'Remove duplicate buying-committee records.', 'todo', 'medium', now() + interval '2 days', null);

  insert into public.activities (id, workspace_id, deal_id, actor_id, type, title, body, metadata, created_at)
  values
    (v_activity_1, v_workspace_id, v_deal_1, v_user_id, 'ai_summary', 'AI summary generated from Whisper transcript', 'Highlights: budget approved, legal blockers identified, launch target next quarter.', '{"provider":"mock","source":"whisper_transcript"}'::jsonb, now() - interval '2 hours'),
    (v_activity_2, v_workspace_id, v_deal_1, v_user_id, 'status_change', 'Stage moved to Negotiation', 'Moved after premium package and SLA terms were accepted in principle.', '{}'::jsonb, now() - interval '1 day'),
    (v_activity_3, v_workspace_id, v_deal_2, v_user_id, 'meeting', 'Executive strategy session complete', 'Committee requested one final pricing breakdown before approval.', '{}'::jsonb, now() - interval '2 days'),
    (v_activity_4, v_workspace_id, v_deal_3, v_user_id, 'file_upload', 'Security review workbook uploaded', 'Shared updated control matrix and evidence tracker.', '{"file":"security_review_responses.xlsx"}'::jsonb, now() - interval '3 days');

  insert into public.reminders (workspace_id, deal_id, task_id, user_id, title, due_at, status, channel)
  values
    (v_workspace_id, v_deal_1, v_task_1, v_user_id, 'Follow up on legal redlines and procurement checklist', now() + interval '2 days', 'pending', 'email'),
    (v_workspace_id, v_deal_2, v_task_3, v_user_id, 'Send implementation timeline for executive sign-off', now() + interval '5 days', 'pending', 'in_app'),
    (v_workspace_id, v_deal_4, null, v_user_id, 'Confirm kickoff date and attendee list', now() + interval '7 days', 'sent', 'email');

  insert into public.files (workspace_id, deal_id, activity_id, uploaded_by, file_name, mime_type, storage_path, size_bytes, created_at)
  values
    (v_workspace_id, v_deal_1, v_activity_1, v_user_id, 'whisper_transcript_enterprise_call.txt', 'text/plain', 'demo/premium/whisper_transcript_enterprise_call.txt', 54128, now() - interval '2 hours'),
    (v_workspace_id, v_deal_1, null, v_user_id, 'premium_scope_and_pricing.pdf', 'application/pdf', 'demo/premium/premium_scope_and_pricing.pdf', 384220, now() - interval '1 day'),
    (v_workspace_id, v_deal_3, v_activity_4, v_user_id, 'security_review_responses.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'demo/premium/security_review_responses.xlsx', 226744, now() - interval '3 days');

  insert into public.ai_generations (workspace_id, deal_id, activity_id, kind, provider, model, input_snapshot, output_text, output_json, status, created_at)
  values
    (
      v_workspace_id,
      v_deal_1,
      v_activity_1,
      'summary',
      'mock',
      'demo-whisper-summary',
      '{"source":"whisper","duration_minutes":42}'::jsonb,
      'Sample AI output: buying committee aligned on premium scope, pending legal redlines.',
      '{"risks":["legal review","security questionnaire"],"next_steps":["send sow","book kickoff"]}'::jsonb,
      'completed',
      now() - interval '2 hours'
    );
end $$;
