-- Test-only structure, no production records. Load only into a disposable local database.
CREATE TABLE public.business_company_links (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id text NOT NULL,
    company_id uuid NOT NULL,
    company_location_id uuid,
    relation_role text DEFAULT 'owner'::text NOT NULL,
    is_primary boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_business_company_role CHECK ((relation_role = ANY (ARRAY['owner'::text, 'operator'::text, 'agency'::text])))
);
CREATE TABLE public.businesses (
    id text NOT NULL,
    owner_id text NOT NULL,
    name text,
    business_type text,
    address text,
    working_hours text,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    network_id text,
    description text,
    industry text,
    phone text,
    email text,
    website text,
    rating numeric,
    reviews_count integer,
    categories jsonb,
    hours jsonb,
    hours_full jsonb,
    geo jsonb,
    external_ids jsonb,
    last_parsed_at timestamp without time zone,
    subscription_tier text DEFAULT 'trial'::text,
    subscription_status text DEFAULT 'active'::text,
    site text,
    city text,
    geo_lat double precision,
    geo_lon double precision,
    yandex_url text,
    ai_agent_language text DEFAULT 'ru'::text,
    country text,
    waba_phone_id text,
    waba_access_token text,
    telegram_bot_token text,
    whatsapp_phone text,
    whatsapp_verified boolean DEFAULT false,
    ai_agents_config text,
    subscription_ends_at timestamp without time zone,
    telegram_chat_id text,
    entity_group text DEFAULT 'lead'::text NOT NULL
);
CREATE TABLE public.businessmaplinks (
    id text NOT NULL,
    user_id text,
    business_id text,
    url text,
    map_type text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE public.businessprofiles (
    business_id text NOT NULL,
    contact_name text,
    contact_phone text,
    contact_email text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE public.companies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    canonical_name text NOT NULL,
    legal_name text,
    primary_category text,
    status text DEFAULT 'observed'::text NOT NULL,
    first_seen_source text DEFAULT 'unknown'::text NOT NULL,
    merged_into_company_id uuid,
    metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_companies_merge_target CHECK (((merged_into_company_id IS NULL) OR (merged_into_company_id <> id))),
    CONSTRAINT ck_companies_status CHECK ((status = ANY (ARRAY['observed'::text, 'active'::text, 'merged'::text, 'archived'::text])))
);
CREATE TABLE public.company_external_profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    company_location_id uuid NOT NULL,
    provider text NOT NULL,
    external_id text,
    canonical_url text,
    status text DEFAULT 'active'::text NOT NULL,
    sync_status text DEFAULT 'idle'::text NOT NULL,
    last_collected_at timestamp with time zone,
    next_sync_at timestamp with time zone,
    last_sync_error text,
    metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_company_external_profiles_identity CHECK (((NULLIF(TRIM(BOTH FROM COALESCE(external_id, ''::text)), ''::text) IS NOT NULL) OR (NULLIF(TRIM(BOTH FROM COALESCE(canonical_url, ''::text)), ''::text) IS NOT NULL))),
    CONSTRAINT ck_company_external_profiles_status CHECK ((status = ANY (ARRAY['active'::text, 'paused'::text, 'archived'::text])))
);
CREATE TABLE public.company_locations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    company_id uuid NOT NULL,
    display_name text,
    address text,
    city text,
    region text,
    country text,
    latitude double precision,
    longitude double precision,
    timezone text,
    is_primary boolean DEFAULT false NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_company_locations_status CHECK ((status = ANY (ARRAY['active'::text, 'merged'::text, 'archived'::text])))
);
CREATE TABLE public.contentplanitems (
    id text NOT NULL,
    plan_id text NOT NULL,
    business_id text NOT NULL,
    scheduled_for date NOT NULL,
    content_type text DEFAULT 'news'::text NOT NULL,
    theme text NOT NULL,
    goal text,
    source_kind text,
    source_ref text,
    seo_keyword text,
    service_id text,
    transaction_id text,
    location_scope text,
    draft_text text,
    status text DEFAULT 'planned'::text NOT NULL,
    usernews_id text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    seo_views integer DEFAULT 0 NOT NULL,
    metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT chk_contentplanitems_status CHECK ((status = ANY (ARRAY['planned'::text, 'draft_generated'::text, 'edited'::text, 'approved'::text, 'published'::text, 'skipped'::text])))
);
CREATE TABLE public.contentplans (
    id text NOT NULL,
    business_id text NOT NULL,
    network_id text,
    scope_type text DEFAULT 'single_business'::text NOT NULL,
    scope_target_id text,
    title text NOT NULL,
    period_days integer NOT NULL,
    period_start date NOT NULL,
    period_end date NOT NULL,
    plan_status text DEFAULT 'generated'::text NOT NULL,
    generation_mode text DEFAULT 'manual'::text NOT NULL,
    input_snapshot_json jsonb,
    generated_plan_json jsonb,
    edited_plan_json jsonb,
    published_plan_json jsonb,
    created_by text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_contentplans_period_days CHECK ((period_days = ANY (ARRAY[14, 30, 60, 90]))),
    CONSTRAINT chk_contentplans_plan_status CHECK ((plan_status = ANY (ARRAY['draft'::text, 'generated'::text, 'published'::text, 'archived'::text]))),
    CONSTRAINT chk_contentplans_scope_type CHECK ((scope_type = ANY (ARRAY['single_business'::text, 'network_parent'::text, 'network_location'::text])))
);
CREATE TABLE public.externalbusinessreviews (
    id text NOT NULL,
    business_id text NOT NULL,
    account_id text,
    source text NOT NULL,
    external_review_id text,
    rating integer,
    author_name text,
    author_profile_url text,
    text text,
    response_text text,
    response_at timestamp without time zone,
    published_at timestamp without time zone,
    lang text,
    raw_payload text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    company_location_id uuid,
    external_profile_id uuid,
    is_current boolean DEFAULT true NOT NULL,
    last_seen_at timestamp without time zone,
    last_complete_snapshot_id uuid
);
CREATE TABLE public.initial_business_setups (
    business_id text NOT NULL,
    lead_id text,
    origin text NOT NULL,
    provisional boolean DEFAULT false NOT NULL,
    revision integer DEFAULT 1 NOT NULL,
    data jsonb DEFAULT '{}'::jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT initial_business_setups_origin_check CHECK ((origin = ANY (ARRAY['registration'::text, 'staff'::text, 'owner'::text])))
);
CREATE TABLE public.lead_workstreams (
    id uuid NOT NULL,
    lead_id text NOT NULL,
    workstream_type text NOT NULL,
    client_business_id text,
    status text DEFAULT 'unprocessed'::text NOT NULL,
    selected_channel text,
    next_action_at timestamp with time zone,
    last_contact_at timestamp with time zone,
    last_contact_channel text,
    last_contact_comment text,
    created_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    selected_contact_point_id uuid,
    lifecycle_status text DEFAULT 'discovered'::text NOT NULL,
    status_reason text,
    next_step text,
    state_changed_at timestamp with time zone DEFAULT now() NOT NULL,
    partnership_outcome_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    partnership_launched_at timestamp with time zone,
    agreement_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT ck_lead_workstreams_client CHECK ((((workstream_type = 'localos_sales'::text) AND (client_business_id IS NULL)) OR ((workstream_type = ANY (ARRAY['client_partnership'::text, 'creator_collaboration'::text])) AND (client_business_id IS NOT NULL)))),
    CONSTRAINT ck_lead_workstreams_lifecycle_status CHECK ((lifecycle_status = ANY (ARRAY['discovered'::text, 'qualifying'::text, 'not_relevant'::text, 'qualified'::text, 'enriching'::text, 'needs_contact'::text, 'needs_evidence'::text, 'ready_for_draft'::text, 'draft'::text, 'needs_review'::text, 'approved'::text, 'campaign_active'::text, 'waiting_reply'::text, 'replied'::text, 'converted'::text, 'closed_lost'::text, 'suppressed'::text, 'needs_attention'::text]))),
    CONSTRAINT ck_lead_workstreams_type CHECK ((workstream_type = ANY (ARRAY['localos_sales'::text, 'client_partnership'::text, 'creator_collaboration'::text])))
);
CREATE TABLE public.social_posts (
    id text NOT NULL,
    business_id text NOT NULL,
    content_plan_id text NOT NULL,
    content_plan_item_id text NOT NULL,
    platform text NOT NULL,
    publish_mode text NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    scheduled_for timestamp with time zone,
    approved_at timestamp with time zone,
    published_at timestamp with time zone,
    base_text text,
    platform_text text,
    media_json jsonb DEFAULT '[]'::jsonb NOT NULL,
    external_account_id text,
    provider_post_id text,
    provider_post_url text,
    approval_id text,
    automation_task_id text,
    last_error text,
    metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_social_posts_platform CHECK ((platform = ANY (ARRAY['yandex_maps'::text, 'two_gis'::text, 'google_business'::text, 'telegram'::text, 'vk'::text, 'max'::text, 'instagram'::text, 'facebook'::text]))),
    CONSTRAINT chk_social_posts_publish_mode CHECK ((publish_mode = ANY (ARRAY['api'::text, 'openclaw_browser'::text, 'local_supervised_browser'::text, 'manual'::text]))),
    CONSTRAINT chk_social_posts_status CHECK ((status = ANY (ARRAY['draft'::text, 'needs_review'::text, 'approved'::text, 'queued'::text, 'publishing'::text, 'published'::text, 'failed'::text, 'needs_manual_publish'::text, 'needs_supervised_publish'::text])))
);
CREATE TABLE public.operator_async_jobs (
    id text NOT NULL,
    action_id text,
    user_id text NOT NULL,
    business_id text,
    kind text NOT NULL,
    status text DEFAULT 'queued'::text NOT NULL,
    progress integer DEFAULT 0 NOT NULL,
    stage text DEFAULT ''::text NOT NULL,
    payload_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    result_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    error_text text,
    idempotency_key text NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    max_attempts integer DEFAULT 3 NOT NULL,
    heartbeat_at timestamp with time zone,
    next_attempt_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    lease_token text,
    CONSTRAINT ck_operator_async_jobs_progress CHECK (((progress >= 0) AND (progress <= 100))),
    CONSTRAINT ck_operator_async_jobs_status CHECK ((status = ANY (ARRAY['queued'::text, 'running'::text, 'waiting_for_review'::text, 'completed'::text, 'failed'::text, 'cancelled'::text])))
);
CREATE TABLE public.partnershipleadartifacts (
    lead_id text NOT NULL,
    audit_json jsonb,
    match_json jsonb,
    offer_draft_json jsonb,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.photo_assets (
    id text NOT NULL,
    business_id text NOT NULL,
    source text DEFAULT 'manual'::text NOT NULL,
    original_url text,
    storage_key text,
    versions_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    category text,
    quality_score integer DEFAULT 0 NOT NULL,
    freshness_score integer DEFAULT 0 NOT NULL,
    orientation text,
    people_count integer DEFAULT 0 NOT NULL,
    service_tags jsonb DEFAULT '[]'::jsonb NOT NULL,
    suitable_platforms jsonb DEFAULT '[]'::jsonb NOT NULL,
    asset_version integer DEFAULT 1 NOT NULL,
    last_used_at timestamp with time zone,
    created_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    analysis_status text DEFAULT 'not_analyzed'::text NOT NULL,
    analysis_error text,
    analysis_attempts integer DEFAULT 0 NOT NULL,
    last_analyzed_at timestamp with time zone,
    content_hash text,
    meta_storage_key text
);
CREATE TABLE public.prospectingleads (
    id text NOT NULL,
    name text NOT NULL,
    address text,
    city text,
    phone text,
    website text,
    email text,
    telegram_url text,
    whatsapp_url text,
    messenger_links_json jsonb,
    rating double precision,
    reviews_count integer,
    source_url text,
    google_id text,
    source text DEFAULT 'apify_yandex'::text,
    source_external_id text,
    category text,
    location jsonb,
    status text DEFAULT 'new'::text NOT NULL,
    selected_channel text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    business_id text,
    intent text DEFAULT 'client_outreach'::text,
    partnership_stage text DEFAULT 'imported'::text,
    created_by uuid,
    pilot_cohort text DEFAULT 'backlog'::text,
    source_kind text,
    source_provider text,
    external_place_id text,
    external_source_id text,
    dedupe_key text,
    lat double precision,
    lon double precision,
    search_payload_json jsonb,
    enrich_payload_json jsonb,
    matched_sources_json jsonb,
    logo_url text,
    description text,
    photos_json jsonb,
    services_json jsonb,
    reviews_json jsonb,
    raw_payload_json jsonb,
    parse_business_id text,
    deferred_reason text,
    deferred_until date,
    preferred_language text,
    enabled_languages jsonb,
    pipeline_status text DEFAULT 'unprocessed'::text NOT NULL,
    disqualification_reason text,
    disqualification_comment text,
    postponed_comment text,
    next_action_at timestamp with time zone,
    last_contact_at timestamp with time zone,
    last_contact_channel text,
    last_contact_comment text,
    qualified_at timestamp with time zone,
    qualified_by text,
    last_manual_action_at timestamp with time zone,
    last_manual_action_by text,
    partner_source_company_id text,
    partner_source_company_name text,
    partner_source_partner_id text,
    company_id uuid,
    company_location_id uuid
);
CREATE TABLE public.reviewreplydrafts (
    id text NOT NULL,
    business_id text NOT NULL,
    review_id text NOT NULL,
    user_id text,
    source text,
    rating integer,
    author_name text,
    review_text text,
    generated_text text NOT NULL,
    edited_text text,
    status text DEFAULT 'draft'::text NOT NULL,
    tone text,
    prompt_key text,
    prompt_version text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.users (
    id text NOT NULL,
    email text,
    name text,
    phone text,
    password_hash text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    is_active boolean DEFAULT true NOT NULL,
    is_verified boolean DEFAULT false NOT NULL,
    is_superadmin boolean DEFAULT false NOT NULL,
    reset_token text,
    reset_token_expires timestamp without time zone,
    verification_token text,
    credits_balance integer DEFAULT 0 NOT NULL,
    telegram_id text,
    email_verified_at timestamp without time zone,
    personal_data_consent_at timestamp without time zone,
    personal_data_consent_version text,
    privacy_accepted_at timestamp without time zone,
    terms_accepted_at timestamp without time zone,
    consent_ip text,
    consent_user_agent text,
    map_hint_preferences jsonb DEFAULT '{}'::jsonb NOT NULL
);
CREATE TABLE public.userservices (
    id text NOT NULL,
    business_id text NOT NULL,
    user_id text,
    name text NOT NULL,
    description text,
    category text,
    keywords jsonb,
    price text,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    source text,
    external_id text,
    price_from numeric,
    price_to numeric,
    currency text,
    unit text,
    duration_minutes integer,
    raw jsonb,
    optimized_name text,
    optimized_description text,
    fallback_used boolean DEFAULT false,
    fallback_reason text,
    guardrail_reasons jsonb DEFAULT '[]'::jsonb,
    pattern_version_ids jsonb DEFAULT '[]'::jsonb
);
ALTER TABLE ONLY public.business_company_links
    ADD CONSTRAINT business_company_links_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.businesses
    ADD CONSTRAINT businesses_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.businessmaplinks
    ADD CONSTRAINT businessmaplinks_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.businessprofiles
    ADD CONSTRAINT businessprofiles_pkey PRIMARY KEY (business_id);
ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.company_external_profiles
    ADD CONSTRAINT company_external_profiles_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.company_locations
    ADD CONSTRAINT company_locations_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.contentplanitems
    ADD CONSTRAINT contentplanitems_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.contentplans
    ADD CONSTRAINT contentplans_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.externalbusinessreviews
    ADD CONSTRAINT externalbusinessreviews_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.initial_business_setups
    ADD CONSTRAINT initial_business_setups_lead_id_key UNIQUE (lead_id);
ALTER TABLE ONLY public.initial_business_setups
    ADD CONSTRAINT initial_business_setups_pkey PRIMARY KEY (business_id);
ALTER TABLE ONLY public.lead_workstreams
    ADD CONSTRAINT lead_workstreams_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.operator_async_jobs
    ADD CONSTRAINT operator_async_jobs_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.partnershipleadartifacts
    ADD CONSTRAINT partnershipleadartifacts_pkey PRIMARY KEY (lead_id);
ALTER TABLE ONLY public.photo_assets
    ADD CONSTRAINT photo_assets_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.prospectingleads
    ADD CONSTRAINT prospectingleads_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.reviewreplydrafts
    ADD CONSTRAINT reviewreplydrafts_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.social_posts
    ADD CONSTRAINT social_posts_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.operator_async_jobs
    ADD CONSTRAINT uq_operator_async_jobs_user_idempotency UNIQUE (user_id, idempotency_key);
ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.userservices
    ADD CONSTRAINT userservices_pkey PRIMARY KEY (id);
