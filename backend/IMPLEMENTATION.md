# IMPLEMENTATION.md
## Master Implementation Blueprint — Dementia AI Clinical Intelligence Platform

**Document type:** Authoritative build specification for the Antigravity coding agent
**Target backend framework:** FastAPI (Python 3.11+)
**Target database:** PostgreSQL 15+
**Existing AI asset:** Pre-trained EfficientNet-B3 4-class dementia classifier (`model/`) — REUSED, NEVER RETRAINED
**Legacy asset:** Old Flask application — REFERENCE-ONLY, ZERO CODE REUSE
**Status convention:** Every feature in this document starts at status `PLANNED` (see Part I, Feature Completeness Matrix)

---

## 0. HOW TO READ THIS DOCUMENT

This document is organized into eleven parts:

| Part | Contents |
|---|---|
| A | Foundations — scope, constraints, model contract, roles, architecture, folder structure |
| B | Data Layer — full PostgreSQL schema |
| C | Domain Modules — one subsection per functional capability (21 modules) |
| D | Cross-Cutting Concerns — security, audit, storage, jobs, errors, observability, provider abstraction, safety |
| E | API Specification — full route surface, grouped by router |
| F | Testing Strategy |
| G | Implementation Phases (0–25), dependency-ordered |
| H | Frontend Contract Summary |
| I | Feature Completeness Matrix |
| J | Requirement Traceability Matrix |
| K | Appendices — environment variables, configuration keys, glossary |

Every module in Part C follows the same fixed template so Antigravity can implement it without ambiguity:
`What / Why / Where (files) / Depends On / Database Models / Services / Routers & Endpoints / Schemas / Permissions / Validation Rules / Error Handling / Background Jobs / External Integrations / Tests / Acceptance Criteria`.

---

# PART A — FOUNDATIONS

## A1. Purpose & Scope

The platform is a unified **healthcare intelligence system**, not a standalone classifier. It combines patient management, MRI/DICOM handling, the existing trained dementia classifier, explainable AI, 3D/slice brain visualization, clinical reporting, a medical RAG knowledge base, a scope-aware universal AI assistant, a patient medical vault, doctor/hospital discovery via live map APIs, appointment and follow-up management, analytics, multilingual UI/AI, voice I/O, role-based dashboards, notifications, and full security/audit coverage, as enumerated in the project brief §1–§55. No item listed there may be silently dropped; every one is tracked to closure in Part I and Part J.

## A2. Non-Negotiable Constraints

1. **Model reuse only.** The EfficientNet-B3 checkpoint in `model/` is the sole prediction engine. No retraining, no architecture change, no second model. See A3.
2. **Preprocessing fidelity.** `preprocessing_config.json` is the single source of truth for the inference input contract. It must be inspected, not assumed. See A3.4.
3. **No Flask code reuse.** The old Flask app (routes, blueprints, JWT middleware, service classes, ORM models) is documentation only. The new backend is FastAPI, built from a clean architecture with its own auth, services, and repositories.
4. **Roles are exactly four:** `PATIENT`, `DOCTOR`, `RADIOLOGIST`, `LAB_TECHNICIAN`. No `RECEPTIONIST`, no user-facing `ADMIN` dashboard. Internal system/operator capabilities (e.g., a superuser CLI/service account for data corrections) may exist but must never surface as a receptionist or admin UI requirement.
5. **The LLM never classifies dementia.** Classification is EfficientNet-B3 → deterministic pipeline only. The LLM explains, summarizes, retrieves, and orchestrates — it does not diagnose.
6. **The LLM never determines medical risk.** Risk level/score comes from the deterministic Risk Engine (Part C6), not from free-form LLM output.
7. **The LLM never fabricates location/provider data.** Doctor/hospital discovery and maps use live external Places/Geocoding APIs; the LLM may only summarize retrieved results.
8. **RBAC is enforced everywhere, including inside the AI assistant.** Every retrieval the assistant performs is filtered through the same permission engine used by the REST API — there is no separate, weaker path for AI context assembly.
9. **No placeholders in the final built system.** Any interim development stub (e.g. an in-memory notification sender before a provider is wired up) must be explicitly named as a "Development Provider" with a fully specified "Production Provider" replacement — never left silently unfinished. See D7.

## A3. Existing Model Integration Contract

### A3.1 Artifact Inventory (input to Phase 0/7, must be inspected before any code is written)

| File | Purpose | Required inspection |
|---|---|---|
| `model.pth` | Checkpoint: `model_state_dict`, `architecture`, `classes` | Load with `torch.load(..., map_location="cpu")`; enumerate keys; confirm `architecture == "efficientnet_b3"`; confirm `classes` order matches `class_labels.json` |
| `class_labels.json` | Canonical class→index mapping | Must be the single source of truth for `PredictionProbabilities` ordering; never hardcode class order elsewhere |
| `model_info.json` | Model metadata (version, training date, metrics if present) | Persisted verbatim into `ModelVersion` DB row at startup (see B1 §ModelVersion) |
| `preprocessing_config.json` | Exact inference preprocessing contract | Parsed by `PreprocessingService`; every field below MUST be read from this file, not assumed |
| `init_model.py` | Reference architecture reconstruction code | Used only to confirm the classifier head defined in §2 of the brief; not imported/executed in production, its logic is reproduced in `ModelLoader` |

### A3.2 Architecture Reconstruction (fixed, from brief §2 — do not alter)

```python
import torchvision, torch.nn as nn

model = torchvision.models.efficientnet_b3(weights=None)
in_features = model.classifier[1].in_features
model.classifier = nn.Sequential(
    nn.Dropout(p=0.4, inplace=True),
    nn.Linear(in_features, 256),
    nn.ReLU(),
    nn.Dropout(p=0.3),
    nn.Linear(256, 4),
)
```

Class order (authoritative, cross-checked against `class_labels.json` at load time):
`["NonDemented", "VeryMildDemented", "MildDemented", "ModerateDemented"]`

### A3.3 ModelLoader — Design Contract

**File:** `app/ml/model_loader.py`

- Singleton, instantiated once at FastAPI startup (`app/main.py` lifespan handler), stored on `app.state.model_bundle`.
- Steps: reconstruct architecture (A3.2) → `torch.load(model.pth)` → validate `checkpoint["classes"] == class_labels.json` order → `model.load_state_dict(checkpoint["model_state_dict"])` → `model.eval()` → move to selected device.
- **Device selection:** `torch.cuda.is_available()` → `cuda`; else CPU. Device is configurable via `INFERENCE_DEVICE=auto|cpu|cuda` env var, `auto` triggers the above detection.
- **Thread/process safety:** the loaded `nn.Module` is read-only at inference time (`eval()`, `torch.no_grad()`); FastAPI's default worker model (Uvicorn workers, each with its own process) means each process loads the model once at startup — no cross-process shared memory is required. Within a process, `InferenceService.predict()` acquires an `asyncio.Lock` (or runs in a bounded `ThreadPoolExecutor` via `run_in_executor`) so concurrent requests do not race on the same CUDA context if GPU is used; CPU inference is naturally thread-safe for read-only forward passes but the executor bound (`INFERENCE_MAX_CONCURRENCY`, default 4) still applies to bound memory use.
- **Model versioning:** on load, compute a SHA-256 hash of `model.pth`; combine with `model_info.json` contents into a `ModelVersion` row (create if hash not already present, else reuse). Every `Prediction` row stores `model_version_id` (FK), never a bare string, so historical predictions remain attributable even if the checkpoint is later updated.
- **Error handling:** if any inspection/validation step fails (missing file, class mismatch, state-dict shape mismatch), the app must fail startup with a clear `ModelLoadError` (not start in a degraded "predictions silently fail" mode) — this is a fatal boot error, not a per-request error, because an uninspectable model must never serve traffic.

### A3.4 PreprocessingService — Design Contract

**File:** `app/ml/preprocessing_service.py`

Antigravity must parse `preprocessing_config.json` at startup and populate a typed `PreprocessingConfig` object covering (fields below are the required *categories* to extract — actual keys/values come from the file, not from assumption):

| Category | What must be read from `preprocessing_config.json` | Fallback policy |
|---|---|---|
| Input format | Expected color mode (RGB vs grayscale) | If absent, `ModelLoadError` — must not guess |
| Input dimensions | Target H×W the model was trained on | If absent, `ModelLoadError` |
| Resize strategy | Exact resize (and interpolation mode if specified) | If absent, `ModelLoadError` |
| Crop | Center-crop or none, and crop size if present | Default: none, only if config confirms no cropping was used |
| Tensor conversion | `ToTensor` scaling (0–1 float) | Standard PyTorch convention unless overridden |
| Normalization | Per-channel mean/std (commonly ImageNet stats, but MUST be read from the config file, not assumed to be ImageNet) | If absent, `ModelLoadError` |
| Intensity handling | Any windowing/clipping specific to MRI intensity ranges | If absent, none applied |
| Disallowed augmentation | Any train-time-only augmentation (random flip/rotation/jitter) explicitly marked as inference-excluded | `PreprocessingService` must apply **zero** stochastic augmentation regardless of config — this is enforced in code, not just documented |

`PreprocessingService.transform(image: PIL.Image) -> torch.Tensor` is the single function all inference call sites use — no code path may build its own `torchvision.transforms.Compose` independently.

### A3.5 PredictionService Output Contract

```json
{
  "predicted_class": "MildDemented",
  "predicted_class_index": 2,
  "confidence": 0.8734,
  "probabilities": {
    "NonDemented": 0.021,
    "VeryMildDemented": 0.084,
    "MildDemented": 0.8734,
    "ModerateDemented": 0.0216
  },
  "model_version_id": "uuid",
  "model_name": "efficientnet_b3_dementia_v1",
  "inference_timestamp": "2026-08-17T10:22:31Z",
  "input_metadata": {
    "source_image_id": "uuid",
    "original_dimensions": [512, 512],
    "color_mode": "L",
    "preprocessing_config_hash": "sha256:..."
  }
}
```

### A3.6 2D vs DICOM Series Distinction (brief §13)

The EfficientNet-B3 model is a **2D single-slice classifier**. The platform must not pretend it is a volumetric model. Concretely:

- **Single 2D image (PNG/JPG or a single DICOM instance):** goes directly through `PreprocessingService` → `InferenceService` → one `Prediction` row linked to one `MRIImage`.
- **DICOM series/volume (multiple `SOPInstanceUID`s under one `SeriesInstanceUID`):** stored and represented in full as an `MRIStudy` → many `MRIImage` rows (one per slice), but classification runs **per selected representative slice(s)**, not as a fused 3D forward pass. `MRIStudy.classification_strategy` (enum: `SINGLE_SLICE`, `MULTI_SLICE_AGGREGATE`) records which was used. `MULTI_SLICE_AGGREGATE` (optional, phase 7+) runs inference on N clinician-selected or automatically-selected mid-axial slices and aggregates probabilities (mean of softmax vectors) purely as a deterministic post-hoc combination — this is not a new model, only an aggregation policy over repeated calls to the same 2D classifier, and is documented as such everywhere in reports/UI so clinicians are never told the model "saw" the whole volume at once.
- The 3D Brain Visualization (Part C9) is therefore explicitly a **visualization/registration layer**, not evidence that the classifier is volumetric — this distinction is repeated in the Clinical Report template (Part C10) and Anatomical Region Analysis module (Part C8) to prevent overclaiming.

## A4. Roles & Permission Model

### A4.1 Roles

`PATIENT`, `DOCTOR`, `RADIOLOGIST`, `LAB_TECHNICIAN` — stored on `User.role` (enum, single role per user account; a person who is both e.g. a doctor and a patient of the system holds two separate `User` accounts, never a mixed-role account, to keep authorization simple and auditable).

### A4.2 Permission Engine Design

**File:** `app/security/permissions.py`

A capability-based permission engine, not a flat role check, because most rules are resource-scoped (e.g. "a doctor may read this patient's record only if a `DoctorPatientRelationship` exists").

```
PermissionContext = { user_id, role, requested_resource_type, requested_resource_id, action }
PermissionEngine.check(context) -> bool | raises AuthorizationError
```

Core resolvers (each implemented as a small composable predicate function registered in a `PERMISSION_RULES` table keyed by `(role, resource_type, action)`):

| Rule ID | Role | Resource | Rule |
|---|---|---|---|
| PAT-OWN | PATIENT | Patient*, MRIStudy, Prediction, ClinicalReport, MedicalVaultItem, Appointment, FollowUp, AIConversation | Allowed only if `resource.patient_id == current_user.patient_profile_id` |
| DOC-REL | DOCTOR | Patient*, MRIStudy, Prediction, ClinicalReport, ClinicalNote, MedicalVaultItem (doctor-shared only) | Allowed only if an active `DoctorPatientRelationship(doctor_id=current_user, patient_id=resource.patient_id, status=ACTIVE)` exists |
| RAD-ASSIGN | RADIOLOGIST | MRIStudy, Prediction, XAIResult, ClinicalReport (imaging section) | Allowed only if `MRIStudy.assigned_radiologist_id == current_user` OR study is `UNASSIGNED` and being claimed |
| LAB-ASSIGN | LAB_TECHNICIAN | MRIStudy (upload/status only), ScanOrder | Allowed only if `ScanOrder.assigned_technician_id == current_user` OR order is `UNASSIGNED` and being claimed; explicitly excludes ClinicalNote, full MedicalHistory, ClinicalReport read |
| VAULT-GRANT | DOCTOR/RADIOLOGIST/LAB_TECHNICIAN | MedicalVaultItem | Allowed only if a `VaultShareGrant(vault_item_id, grantee_user_id, expires_at)` row exists and is unexpired — the patient explicitly grants access per-document, default is private |
| SELF | any | User (own profile), Notification (own), AIConversation (own) | Allowed only if `resource.user_id == current_user.id` |

All resolvers raise `AuthorizationError` (→ HTTP 403) with a machine-readable `reason` code (never a stack trace) and emit an `AuditLog` entry with `event_type=PERMISSION_DENIED` (brief §37).

### A4.3 Assistant Scope Resolver

**File:** `app/ai/scope_resolver.py`

Before any RAG/context assembly for the Universal AI Assistant, `ScopeResolver.resolve(user)` returns an explicit `AccessScope` object:

```python
AccessScope = {
  "user_id": ...,
  "role": ...,
  "patient_ids": [...],      # patients this user may read (self for PATIENT; active relationships for DOCTOR; N/A for RADIOLOGIST/LAB — see below)
  "study_ids": [...],        # for RADIOLOGIST/LAB: only assigned studies
  "vault_item_ids": [...],   # only items owned by self (PATIENT) or explicitly shared via VaultShareGrant
  "document_scope": "PUBLIC_KNOWLEDGE_ONLY" | "PUBLIC_KNOWLEDGE_PLUS_PATIENT_RECORDS",
}
```

Every retrieval call the assistant's tool layer makes (patient history lookup, vault search, RAG query, prediction lookup) is parameterized by this `AccessScope` and re-validated against `PermissionEngine` — the scope object is a performance/ergonomics optimization, not a substitute for the authorization check (defense in depth, brief §21, §44).

## A5. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Clients (future FE)                         │
│  Patient / Doctor / Radiologist / Lab Technician Web/Mobile Apps     │
└───────────────────────────────┬───────────────────────────────────┘
                                 │ HTTPS / JSON / JWT
┌───────────────────────────────▼───────────────────────────────────┐
│                        API Layer (FastAPI routers)                  │
│  auth · users · patients · doctors · radiologists · lab · mri       │
│  predictions · xai · brain · reports · documents · medical-vault    │
│  rag · assistant · appointments · providers · hospitals · maps      │
│  followups · reminders · notifications · analytics                  │
└───────────────────────────────┬───────────────────────────────────┘
                                 │ DI (FastAPI Depends)
┌───────────────────────────────▼───────────────────────────────────┐
│                    Domain / Service Layer                           │
│  AuthService · PatientService · VaultService · MRIService           │
│  PredictionService · RiskEngine · XAIService · BrainVizService      │
│  ReportService · RAGService · AssistantService · DiscoveryService   │
│  MapService · AppointmentService · FollowUpService                  │
│  NotificationService · AnalyticsService                              │
└───────┬───────────────┬───────────────┬───────────────┬────────────┘
        │               │               │                │
┌───────▼──────┐ ┌──────▼──────┐ ┌──────▼───────┐ ┌──────▼─────────┐
│ Repository/   │ │ ML/XAI Layer │ │ Integration   │ │ Storage/Job    │
│ Data Layer    │ │ ModelLoader  │ │ Layer         │ │ Layer          │
│ (SQLAlchemy   │ │ Preprocess   │ │ LLM Provider  │ │ FileStorage    │
│  async ORM +  │ │ InferenceSvc │ │ Embeddings    │ │ (local/S3)     │
│  repositories)│ │ GradCAM      │ │ Reranker      │ │ Background Job │
│               │ │ RiskRules    │ │ STT/TTS       │ │ Queue (Celery/ │
│               │ │              │ │ Maps/Places   │ │  RQ + Redis)   │
│               │ │              │ │ Notification  │ │                │
│               │ │              │ │  providers    │ │                │
└───────┬───────┘ └──────────────┘ └───────────────┘ └────────────────┘
        │
┌───────▼───────────────────────────────────────────────────────────┐
│                     PostgreSQL (+ pgvector for RAG)                 │
└──────────────────────────────────────────────────────────────────┘
```

Cross-cutting: Security (JWT/RBAC), Audit Logging, Structured Logging/Observability, Error Handling — all implemented as FastAPI middleware/dependencies applied uniformly (Part D).

## A6. Backend Folder Structure

```
backend/
├── app/
│   ├── main.py                       # app factory, lifespan (model load, DB pool, job queue)
│   ├── config.py                     # pydantic-settings, env-driven configuration
│   ├── api/
│   │   └── v1/
│   │       ├── router.py             # aggregates all routers under /api/v1
│   │       ├── auth.py
│   │       ├── users.py
│   │       ├── patients.py
│   │       ├── doctors.py
│   │       ├── radiologists.py
│   │       ├── lab.py
│   │       ├── mri.py
│   │       ├── predictions.py
│   │       ├── xai.py
│   │       ├── brain.py
│   │       ├── reports.py
│   │       ├── documents.py
│   │       ├── medical_vault.py
│   │       ├── rag.py
│   │       ├── assistant.py
│   │       ├── appointments.py
│   │       ├── providers.py
│   │       ├── hospitals.py
│   │       ├── maps.py
│   │       ├── followups.py
│   │       ├── reminders.py
│   │       ├── notifications.py
│   │       └── analytics.py
│   ├── domain/                       # pure business rules, framework-agnostic
│   │   ├── risk_rules.py
│   │   ├── permission_rules.py
│   │   └── clinical_thresholds.py
│   ├── services/
│   │   ├── auth_service.py
│   │   ├── patient_service.py
│   │   ├── doctor_service.py
│   │   ├── radiologist_service.py
│   │   ├── lab_service.py
│   │   ├── mri_service.py
│   │   ├── prediction_service.py
│   │   ├── risk_engine.py
│   │   ├── xai_service.py
│   │   ├── brain_viz_service.py
│   │   ├── report_service.py
│   │   ├── vault_service.py
│   │   ├── rag_service.py
│   │   ├── assistant_service.py
│   │   ├── discovery_service.py
│   │   ├── map_service.py
│   │   ├── appointment_service.py
│   │   ├── followup_service.py
│   │   ├── notification_service.py
│   │   └── analytics_service.py
│   ├── ml/
│   │   ├── model_loader.py
│   │   ├── preprocessing_service.py
│   │   ├── inference_service.py
│   │   ├── gradcam_service.py
│   │   ├── anatomical_mapping_service.py
│   │   └── model_metadata_service.py
│   ├── integrations/
│   │   ├── llm/
│   │   │   ├── base.py                # LLMProvider ABC
│   │   │   ├── provider_registry.py
│   │   │   └── providers/             # concrete implementations
│   │   ├── embeddings/
│   │   │   ├── base.py
│   │   │   └── providers/
│   │   ├── reranker/
│   │   │   ├── base.py
│   │   │   └── providers/
│   │   ├── speech/
│   │   │   ├── stt_base.py
│   │   │   ├── tts_base.py
│   │   │   └── providers/
│   │   ├── maps/
│   │   │   ├── base.py                # Geocoding + Places ABC
│   │   │   └── providers/
│   │   └── notifications/
│   │       ├── base.py
│   │       └── providers/             # email, sms, push
│   ├── repositories/                  # one per aggregate root, SQLAlchemy async
│   ├── models/                        # SQLAlchemy ORM models (see Part B)
│   ├── schemas/                       # Pydantic request/response schemas
│   ├── security/
│   │   ├── jwt.py
│   │   ├── password.py
│   │   ├── permissions.py
│   │   ├── rate_limit.py
│   │   └── dependencies.py            # get_current_user, require_role, require_permission
│   ├── ai/
│   │   ├── scope_resolver.py
│   │   ├── assistant_orchestrator.py
│   │   ├── tools/                     # per-role tool functions the assistant may call
│   │   └── prompts/
│   ├── storage/
│   │   ├── base.py                    # FileStorage ABC
│   │   └── providers/                 # local_disk.py, s3_storage.py
│   ├── jobs/
│   │   ├── worker.py
│   │   ├── queue.py
│   │   └── tasks/                     # rag_ingest, embedding, pdf_gen, gradcam, notifications, reminders
│   ├── core/
│   │   ├── logging.py
│   │   ├── exceptions.py
│   │   ├── middleware.py
│   │   ├── audit.py
│   │   └── request_context.py
│   └── db/
│       ├── session.py
│       └── base.py
├── alembic/                          # migrations
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── api/
│   └── e2e/
├── model/                            # existing trained artifacts (read-only input)
├── pyproject.toml
└── .env.example
```


---

# PART B — DATA LAYER (PostgreSQL Schema)

General conventions applied to every table below: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`; `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`; `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` (trigger-maintained); soft-deletable tables carry `deleted_at TIMESTAMPTZ NULL` plus a partial index `WHERE deleted_at IS NULL`; all FKs are indexed; enums are native Postgres `ENUM` types (or `VARCHAR` + `CHECK` where the app needs runtime-extensible values, e.g. notification categories). `pgvector` extension is enabled for RAG embedding columns.

## B1. Entity Reference

### Identity & Access

**users** — `id, email (unique), phone, password_hash, role (ENUM: PATIENT|DOCTOR|RADIOLOGIST|LAB_TECHNICIAN), is_active, is_email_verified, preferred_language (ENUM: en|hi|mr), mfa_enabled, last_login_at, created_at, updated_at, deleted_at`

**refresh_tokens** — `id, user_id FK, token_hash, issued_at, expires_at, revoked_at, device_info, ip_address`

**patient_profiles** — `id, user_id FK unique, date_of_birth, sex, blood_group, height_cm, weight_kg, emergency_contact_name, emergency_contact_phone, address, city, state, country, postal_code, latitude, longitude, insurance_provider, insurance_id`

**doctor_profiles** — `id, user_id FK unique, full_name, specialization, qualifications, registration_number, years_experience, hospital_affiliation_id FK -> hospitals nullable, consultation_fee, languages_spoken (text[]), bio, is_verified`

**radiologist_profiles** — `id, user_id FK unique, full_name, registration_number, hospital_affiliation_id FK, years_experience, specialization_area`

**lab_technician_profiles** — `id, user_id FK unique, full_name, lab_affiliation_id FK -> hospitals, certification, years_experience`

**doctor_patient_relationships** — `id, doctor_id FK->doctor_profiles, patient_id FK->patient_profiles, status (ENUM: PENDING|ACTIVE|ENDED), initiated_by (ENUM: PATIENT|DOCTOR|SYSTEM), started_at, ended_at`

### Clinical History

**medical_history** — `id, patient_id FK, condition_name, diagnosis_date, status (ENUM: ACTIVE|RESOLVED|CHRONIC), notes, recorded_by_user_id FK->users`

**family_history** — `id, patient_id FK, relation (ENUM: PARENT|SIBLING|GRANDPARENT|OTHER), condition_name, age_of_onset, notes`

**lifestyle_information** — `id, patient_id FK unique, smoking_status, alcohol_use, physical_activity_level, diet_type, sleep_hours_avg, occupation, stress_level, updated_at`

**medications** — `id, patient_id FK, name, dosage, frequency, prescribing_doctor_id FK->doctor_profiles nullable, start_date, end_date nullable, is_active, notes`

**cognitive_assessments** — `id, patient_id FK, assessment_type (ENUM: MMSE|MOCA|CDR|OTHER), score, max_score, administered_by_user_id FK, administered_at, interpretation, raw_data JSONB`

**clinical_notes** — `id, patient_id FK, author_user_id FK (must be DOCTOR), note_type (ENUM: CONSULTATION|FOLLOW_UP|GENERAL|REFERRAL), content, related_appointment_id FK nullable, is_finalized, created_at, updated_at`

### Imaging & AI

**model_versions** — `id, model_name, architecture, checkpoint_sha256, class_labels JSONB, preprocessing_config JSONB, model_info JSONB, loaded_at, is_active`

**mri_studies** — `id, patient_id FK, uploaded_by_user_id FK, study_type (ENUM: DICOM_SERIES|SINGLE_IMAGE), modality (ENUM: MRI), classification_strategy (ENUM: SINGLE_SLICE|MULTI_SLICE_AGGREGATE), study_date, source (ENUM: PATIENT_UPLOAD|LAB_UPLOAD|RADIOLOGIST_UPLOAD), status (ENUM: UPLOADED|VALIDATING|PROCESSING|PROCESSED|FAILED|NEEDS_RESCAN), assigned_radiologist_id FK->radiologist_profiles nullable, dicom_series_instance_uid nullable, notes`

**mri_images** — `id, study_id FK, sop_instance_uid nullable, sequence_index, plane (ENUM: AXIAL|CORONAL|SAGITTAL|UNKNOWN), file_format (ENUM: DICOM|PNG|JPEG), storage_path, thumbnail_path, width_px, height_px, dicom_metadata JSONB nullable, quality_check_status (ENUM: PENDING|PASSED|FAILED), quality_issues JSONB nullable, checksum_sha256`

**scan_orders** — `id, patient_id FK, ordered_by_user_id FK (DOCTOR), assigned_technician_id FK->lab_technician_profiles nullable, order_type (ENUM: MRI|OTHER), status (ENUM: UNASSIGNED|ASSIGNED|IN_PROGRESS|COMPLETED|FAILED|RESCAN_REQUIRED), resulting_study_id FK->mri_studies nullable, priority (ENUM: ROUTINE|URGENT), notes`

**predictions** — `id, mri_image_id FK (nullable if multi-slice aggregate), study_id FK, model_version_id FK, predicted_class (ENUM: NonDemented|VeryMildDemented|MildDemented|ModerateDemented), predicted_class_index, confidence NUMERIC(5,4), inference_timestamp, input_metadata JSONB, aggregation_strategy nullable, generated_by_user_id FK`

**prediction_probabilities** — `id, prediction_id FK, class_label, probability NUMERIC(5,4)` (4 rows per prediction, unique on `(prediction_id, class_label)`)

**risk_assessments** — `id, prediction_id FK unique, risk_level (ENUM: LOW|MODERATE|HIGH|CRITICAL), risk_score NUMERIC(5,2), reason TEXT, follow_up_recommendation TEXT, urgency_recommendation (ENUM: ROUTINE|SCHEDULE_SOON|URGENT|IMMEDIATE), rule_set_version, computed_at`

**xai_results** — `id, prediction_id FK unique, method (ENUM: GRAD_CAM), target_layer, target_class, heatmap_storage_path, overlay_storage_path, confidence_of_explanation NUMERIC(5,4) nullable, generated_at, generation_duration_ms`

**xai_regions** — `id, xai_result_id FK, region_label, importance_score NUMERIC(5,4), bounding_box JSONB nullable, atlas_reference nullable, is_estimated BOOLEAN default true` (see C8 — anatomical claims are flagged `is_estimated` when volumetric registration is unavailable)

**brain_visualizations** — `id, study_id FK, prediction_id FK nullable, viz_type (ENUM: TEMPLATE_3D_OVERLAY), model_asset_path, overlay_data JSONB, generated_at, generation_status (ENUM: PENDING|READY|FAILED)`

### Reporting

**clinical_reports** — `id, patient_id FK, study_id FK nullable, prediction_id FK nullable, author_user_id FK, status (ENUM: DRAFT|PENDING_REVIEW|FINALIZED), report_body JSONB (structured sections per C10), pdf_storage_path nullable, reviewed_by_user_id FK nullable, finalized_at nullable, version_number`

### Medical Vault & Documents

**medical_vault_items** — `id, patient_id FK, category (ENUM: MRI|CT|XRAY|LAB_REPORT|BLOOD_REPORT|PRESCRIPTION|DOCTOR_REPORT|DISCHARGE_SUMMARY|COGNITIVE_ASSESSMENT|MEDICAL_CERTIFICATE|OTHER), name, description, document_date, upload_date, doctor_name, hospital_name, tags (text[]), file_type, file_size_bytes, storage_path, is_archived, deleted_at`

**vault_share_grants** — `id, vault_item_id FK, grantee_user_id FK, granted_by_user_id FK (must be the owning patient), expires_at nullable, created_at, revoked_at nullable`

### RAG Knowledge Base

**rag_documents** — `id, source_type (ENUM: WHO|ALZHEIMERS_ASSOCIATION|RESEARCH_PAPER|CLINICAL_GUIDELINE|HOSPITAL_PROTOCOL|CASE_STUDY|OTHER), title, source_url nullable, original_storage_path, ingestion_status (ENUM: PENDING|PARSING|CHUNKING|EMBEDDING|READY|FAILED), language, uploaded_by_user_id FK nullable, is_public_knowledge BOOLEAN`

**rag_chunks** — `id, document_id FK, chunk_index, content TEXT, embedding VECTOR(dim) [pgvector], token_count, metadata JSONB`

**patient_document_chunks** — `id, vault_item_id FK, chunk_index, content TEXT, embedding VECTOR(dim), token_count` (separate table from `rag_chunks` so patient-private vault content is never queried by the public-knowledge retrieval path by accident — different repository, different permission gate)

### Scheduling

**hospitals** — `id, name, type (ENUM: HOSPITAL|CLINIC|DIAGNOSTIC_CENTER), address, city, state, country, postal_code, latitude, longitude, phone, website, specialties (text[]), source (ENUM: EXTERNAL_PLACES_API|MANUAL_VERIFIED), external_place_id nullable, last_synced_at`

**doctor_availability** — `id, doctor_id FK, day_of_week nullable, specific_date nullable, start_time, end_time, slot_duration_minutes, is_recurring, is_active`

**appointments** — `id, patient_id FK, doctor_id FK, slot_start, slot_end, status (ENUM: REQUESTED|CONFIRMED|CANCELLED|RESCHEDULED|COMPLETED|NO_SHOW), reason, related_study_id FK nullable, related_report_id FK nullable, cancelled_by_user_id FK nullable, cancellation_reason nullable, created_via (ENUM: PATIENT_SELF_BOOK|DOCTOR_SCHEDULED|SYSTEM_FOLLOW_UP)`

**follow_ups** — `id, patient_id FK, doctor_id FK nullable, follow_up_type (ENUM: APPOINTMENT|MEDICATION|MRI_RESCAN|COGNITIVE_ASSESSMENT), recommended_date, interval_description, status (ENUM: PENDING|SCHEDULED|COMPLETED|MISSED|CANCELLED), related_prediction_id FK nullable, source (ENUM: RISK_ENGINE|DOCTOR_MANUAL), created_at`

**reminders** — `id, patient_id FK, reminder_type (ENUM: APPOINTMENT|MEDICATION|MRI|COGNITIVE_ASSESSMENT|FOLLOW_UP), related_entity_type, related_entity_id, remind_at, status (ENUM: PENDING|SENT|ACKNOWLEDGED|CANCELLED), channel (ENUM: PUSH|EMAIL|SMS)`

### Communication

**ai_conversations** — `id, user_id FK, role_at_time, title, scope_snapshot JSONB, created_at, updated_at, archived_at nullable`

**ai_chat_messages** — `id, conversation_id FK, sender (ENUM: USER|ASSISTANT|SYSTEM), content TEXT, tool_calls JSONB nullable, retrieved_sources JSONB nullable, tokens_used, created_at`

**notifications** — `id, user_id FK, category (ENUM: APPOINTMENT|FOLLOW_UP|MEDICATION|MRI_REMINDER|COGNITIVE_REMINDER|RISK_ALERT|SYSTEM), title, body, is_read, priority (ENUM: NORMAL|HIGH|CRITICAL), related_entity_type, related_entity_id, created_at, read_at nullable`

### Security & Audit

**audit_logs** — `id, user_id FK nullable, event_type (ENUM: LOGIN|LOGOUT|RECORD_ACCESS|DOCUMENT_ACCESS|MRI_UPLOAD|PREDICTION_GENERATED|REPORT_GENERATED|REPORT_EDITED|REPORT_FINALIZED|VAULT_ACCESS|ASSISTANT_QUERY|APPOINTMENT_CHANGE|PERMISSION_DENIED), resource_type, resource_id, ip_address, user_agent, metadata JSONB, occurred_at` — append-only, no update/delete permitted at the application layer (DB role for the app user has no `UPDATE`/`DELETE` grant on this table; only `INSERT`/`SELECT`).

**risk_alerts** — `id, patient_id FK, risk_assessment_id FK, alert_level (ENUM: HIGH|CRITICAL), notified_patient_at nullable, notified_doctor_at nullable, doctor_id_notified FK nullable, acknowledged_at nullable, follow_up_id FK nullable`

## B2. Relationship Summary (key FKs)

`users 1—1 {patient_profiles|doctor_profiles|radiologist_profiles|lab_technician_profiles}`; `patient_profiles 1—N {medical_history, family_history, medications, cognitive_assessments, mri_studies, medical_vault_items, appointments, follow_ups, reminders, clinical_reports}`; `doctor_profiles N—N patient_profiles via doctor_patient_relationships`; `mri_studies 1—N mri_images`; `mri_images 1—N predictions` (or `mri_studies 1—1 predictions` for `MULTI_SLICE_AGGREGATE`); `predictions 1—4 prediction_probabilities`; `predictions 1—1 risk_assessments`; `predictions 1—1 xai_results`; `xai_results 1—N xai_regions`; `mri_studies 1—N brain_visualizations`; `medical_vault_items 1—N vault_share_grants`; `medical_vault_items 1—N patient_document_chunks`; `rag_documents 1—N rag_chunks`.

## B3. Indexing Strategy

B-tree on every FK; composite `(patient_id, created_at DESC)` on `mri_studies`, `predictions`, `clinical_reports`, `appointments`, `follow_ups`, `notifications` for dashboard timeline queries; `ivfflat` (or `hnsw`) index on `rag_chunks.embedding` and `patient_document_chunks.embedding` for vector similarity search; partial index `WHERE deleted_at IS NULL` on all soft-deletable tables; unique composite `(doctor_id, patient_id)` filtered `WHERE status='ACTIVE'` on `doctor_patient_relationships` to prevent duplicate active relationships; GIN index on `medical_vault_items.tags` and `hospitals.specialties`.

## B4. Migration Strategy

Alembic, one migration per schema-affecting phase (Part G). Every migration is reversible (`downgrade()` implemented, not `pass`). Seed data (e.g., `model_versions` initial row from `model_info.json`, default `doctor_availability` templates) lives in idempotent seed scripts under `alembic/seeds/`, never inline in migrations.


---

# PART C — DOMAIN MODULES

Each module follows: **What / Why / Where / Depends On / Database Models / Services / Routers & Endpoints / Schemas / Permissions / Validation / Error Handling / Background Jobs / External Integrations / Tests / Acceptance Criteria**.

## C1. Authentication & User Management

**What:** Registration, login, token issuance/refresh, logout, password reset, role assignment at signup, profile CRUD for all four roles.
**Why:** Foundation for every RBAC decision in the platform (brief §5, §6, §36).
**Where:** `app/api/v1/auth.py`, `app/api/v1/users.py`, `app/services/auth_service.py`, `app/security/jwt.py`, `app/security/password.py`.
**Depends On:** None (Phase 1).
**Database Models:** `users`, `refresh_tokens`, `{patient|doctor|radiologist|lab_technician}_profiles`.
**Services:** `AuthService.register(role, payload)`, `.login(email, password)`, `.refresh(refresh_token)`, `.logout(refresh_token)`, `.request_password_reset(email)`, `.reset_password(token, new_password)`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/api/v1/auth/register` | public | body includes `role`; creates `users` row + corresponding profile row in one transaction |
| POST | `/api/v1/auth/login` | public | returns access JWT (15 min) + refresh token (7 days, rotated) |
| POST | `/api/v1/auth/refresh` | public (valid refresh token) | rotates refresh token, invalidates old one |
| POST | `/api/v1/auth/logout` | authenticated | revokes refresh token |
| POST | `/api/v1/auth/password-reset/request` | public | rate-limited, sends reset email via Notification provider |
| POST | `/api/v1/auth/password-reset/confirm` | public | validates single-use token |
| GET | `/api/v1/users/me` | authenticated | returns role-appropriate profile |
| PATCH | `/api/v1/users/me` | authenticated | updates own profile fields only |
| POST | `/api/v1/users/me/change-password` | authenticated | requires current password |
**Schemas:** `UserRegisterRequest` (discriminated union on `role`), `TokenPairResponse`, `UserProfileResponse` (role-specific subclass), `PasswordResetRequest/Confirm`.
**Permissions:** SELF only for profile read/write; registration is public but role-gated field validation (e.g. `registration_number` required for DOCTOR/RADIOLOGIST).
**Validation:** email format/uniqueness, password complexity (min 10 chars, mixed case, digit), role-specific required fields, phone format.
**Error Handling:** `EmailAlreadyExistsError` (409), `InvalidCredentialsError` (401, generic message — no user-enumeration), `TokenExpiredError` (401), `WeakPasswordError` (422).
**Background Jobs:** password-reset email send, welcome notification.
**External Integrations:** Notification provider (email).
**Tests:** registration for each role, duplicate email rejection, login success/failure, token refresh/rotation, expired-token rejection, password reset end-to-end, role-specific field validation.
**Acceptance Criteria:** a user of each role can register, log in, refresh, and log out; tokens cannot be reused after rotation/revocation; no endpoint leaks whether an email exists.

## C2. Patient Management

**What:** Patient profile, medical history, family history, lifestyle info, medications, cognitive assessments, patient list/search for doctors, patient-doctor relationship lifecycle.
**Why:** Core clinical data backbone referenced by nearly every other module (brief §8, §10).
**Where:** `app/api/v1/patients.py`, `app/services/patient_service.py`.
**Depends On:** C1 (Phase 4).
**Database Models:** `patient_profiles`, `medical_history`, `family_history`, `lifestyle_information`, `medications`, `cognitive_assessments`, `doctor_patient_relationships`.
**Services:** `PatientService.get_dashboard_summary(patient_id)`, `.update_profile(...)`, `.add_medical_history(...)`, `.add_family_history(...)`, `.update_lifestyle(...)`, `.add_medication(...)`, `.record_cognitive_assessment(...)`, `.search_patients(doctor_id, query)`, `.request_relationship(...)`, `.accept_relationship(...)`, `.end_relationship(...)`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| GET | `/api/v1/patients/me/dashboard` | PATIENT | aggregated summary (C-8 style) |
| GET | `/api/v1/patients/{patient_id}` | PATIENT(self)/DOCTOR(rel) | full profile |
| PATCH | `/api/v1/patients/{patient_id}` | PATIENT(self) | |
| GET/POST | `/api/v1/patients/{patient_id}/medical-history` | PATIENT(self)/DOCTOR(rel) | |
| GET/POST | `/api/v1/patients/{patient_id}/family-history` | PATIENT(self)/DOCTOR(rel) | |
| GET/PUT | `/api/v1/patients/{patient_id}/lifestyle` | PATIENT(self)/DOCTOR(rel) | |
| GET/POST | `/api/v1/patients/{patient_id}/medications` | PATIENT(self)/DOCTOR(rel) | POST restricted to DOCTOR |
| GET/POST | `/api/v1/patients/{patient_id}/cognitive-assessments` | DOCTOR(rel) write, both read | |
| GET | `/api/v1/doctors/me/patients` | DOCTOR | list + search query param |
| POST | `/api/v1/patients/{patient_id}/relationships` | DOCTOR or PATIENT | request a relationship |
| POST | `/api/v1/relationships/{id}/accept` \| `/end` | PATIENT or DOCTOR | |
**Schemas:** `PatientProfileResponse`, `MedicalHistoryCreate/Response`, `FamilyHistoryCreate/Response`, `LifestyleUpdate/Response`, `MedicationCreate/Response`, `CognitiveAssessmentCreate/Response`, `RelationshipRequest/Response`.
**Permissions:** PAT-OWN, DOC-REL (A4.2).
**Validation:** date sanity (no future diagnosis dates), medication dosage format, assessment score within `max_score`.
**Error Handling:** `PatientNotFoundError`, `NoActiveRelationshipError` (403), `RelationshipAlreadyExistsError`.
**Background Jobs:** none required synchronously; relationship-accepted notification is async.
**External Integrations:** none.
**Tests:** patient isolation (Patient A cannot GET Patient B via any route), doctor without relationship gets 403, medication write restricted to doctor, relationship lifecycle transitions.
**Acceptance Criteria:** a doctor sees only patients with an ACTIVE relationship; a patient sees only their own data; every write is attributed (`recorded_by_user_id`) and audit-logged.

## C3. Medical Vault

**What:** Patient-owned secure document/image storage across categories (MRI, CT, X-ray, lab report, blood report, prescription, doctor report, discharge summary, cognitive assessment, medical certificate, other), with metadata, search/filter, per-item sharing grants to clinicians, and RAG-queryable content.
**Why:** Brief §9 — patient's private medical archive plus the substrate for personalized RAG answers.
**Where:** `app/api/v1/medical_vault.py`, `app/services/vault_service.py`.
**Depends On:** C1, C1's storage abstraction D3 (Phase 5).
**Database Models:** `medical_vault_items`, `vault_share_grants`, `patient_document_chunks`.
**Services:** `VaultService.upload(patient_id, file, metadata)`, `.list(patient_id, filters)`, `.get(item_id)`, `.update_metadata(...)`, `.archive(...)`, `.delete(...)` (soft), `.generate_download_url(...)`, `.share(item_id, grantee_user_id, expires_at)`, `.revoke_share(...)`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/api/v1/medical-vault/items` | PATIENT | multipart upload + metadata |
| GET | `/api/v1/medical-vault/items` | PATIENT(self)/DOCTOR(shared)/RADIOLOGIST(shared)/LAB(shared) | filters: category, tags, date range, search text |
| GET | `/api/v1/medical-vault/items/{id}` | owner or grantee | |
| GET | `/api/v1/medical-vault/items/{id}/download` | owner or grantee | signed, time-limited URL via storage abstraction, never a public static path |
| GET | `/api/v1/medical-vault/items/{id}/preview` | owner or grantee | rendered preview (image/PDF thumbnail) |
| PATCH | `/api/v1/medical-vault/items/{id}` | owner | metadata edit |
| DELETE | `/api/v1/medical-vault/items/{id}` | owner | soft delete/archive |
| POST | `/api/v1/medical-vault/items/{id}/share` | owner | grant clinician access |
| DELETE | `/api/v1/medical-vault/items/{id}/share/{grant_id}` | owner | revoke |
**Schemas:** `VaultItemUploadRequest`, `VaultItemResponse`, `VaultItemMetadataUpdate`, `VaultShareGrantCreate/Response`.
**Permissions:** PAT-OWN for full CRUD; VAULT-GRANT for read-only clinician access to explicitly shared items only — default visibility is private-to-patient.
**Validation:** file type whitelist per category (D1 file validation), max size (configurable, default 50MB for images/PDF, larger for DICOM), virus/malware scan hook (pluggable, see D1), document_date not in the future.
**Error Handling:** `UnsupportedFileTypeError`, `FileTooLargeError`, `VaultItemNotFoundError`, `ShareGrantExpiredError`.
**Background Jobs:** async chunking + embedding into `patient_document_chunks` after upload (`jobs/tasks/vault_ingest.py`), thumbnail generation.
**External Integrations:** Embeddings provider, Storage provider.
**Tests:** upload each category, unauthorized clinician cannot read unshared item, expired share grant denies access, delete/archive hides from listings but retains audit trail, RAG answer only uses chunks the requester is authorized for.
**Acceptance Criteria:** patients fully control visibility; clinicians see only explicitly shared items; assistant answers vault questions using only authorized chunks (cross-referenced with C12).

## C4. MRI Pipeline & Storage

**What:** End-to-end MRI ingestion: upload → validation → secure storage → preprocessing → inference trigger → persistence, supporting DICOM series, single DICOM instance, PNG, JPEG, with explicit 2D-vs-volume handling (A3.6).
**Why:** Brief §13 — the ingestion backbone for prediction, XAI, and visualization.
**Where:** `app/api/v1/mri.py`, `app/services/mri_service.py`.
**Depends On:** C1, D3 storage (Phase 6).
**Database Models:** `mri_studies`, `mri_images`, `scan_orders`.
**Services:** `MRIService.create_study(...)`, `.upload_image(study_id, file)`, `.validate_file(file)`, `.run_quality_check(image_id)`, `.get_study(study_id)`, `.list_studies(patient_id)`, `.mark_rescan_required(image_id, reason)`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/api/v1/mri/studies` | PATIENT/LAB_TECHNICIAN/RADIOLOGIST | creates study shell |
| POST | `/api/v1/mri/studies/{id}/images` | PATIENT/LAB_TECHNICIAN/RADIOLOGIST | multipart, one or many files (series) |
| GET | `/api/v1/mri/studies/{id}` | PAT-OWN/DOC-REL/RAD-ASSIGN/LAB-ASSIGN | includes image list, status |
| GET | `/api/v1/mri/studies` | role-scoped list | patients: own; doctors: patients' studies; radiologists: assigned worklist; lab: assigned orders |
| GET | `/api/v1/mri/images/{id}/file` | same as study | signed URL, never public |
| GET | `/api/v1/mri/images/{id}/thumbnail` | same as study | |
| POST | `/api/v1/mri/studies/{id}/rescan-request` | RADIOLOGIST/LAB_TECHNICIAN | |
**Schemas:** `MRIStudyCreate/Response`, `MRIImageResponse`, `QualityCheckResult`, `RescanRequest`.
**Permissions:** PAT-OWN, DOC-REL, RAD-ASSIGN, LAB-ASSIGN.
**Validation:** file type (DICOM magic-number check via `pydicom`, PNG/JPEG via Pillow verify), max size (configurable, default 200MB for DICOM series bundle), image dimension sanity, path traversal-safe filename generation (UUID-based storage keys, original filename kept only as metadata), quality checks (blank/corrupt image detection, minimum resolution threshold).
**Error Handling:** `UnsupportedImagingFormatError`, `CorruptFileError`, `QualityCheckFailedError` (routes to `NEEDS_RESCAN` status, not a hard failure), `StudyNotFoundError`.
**Background Jobs:** DICOM metadata extraction, thumbnail generation, quality check (`jobs/tasks/mri_quality_check.py`), auto-trigger of `PredictionService` for `PATIENT_UPLOAD`/`LAB_UPLOAD` studies (configurable `AUTO_PREDICT_ON_UPLOAD=true`).
**External Integrations:** none required (local DICOM parsing via `pydicom`).
**Tests:** each supported format upload, oversized/corrupt file rejection, path traversal attempt rejection, series vs single-image classification-strategy assignment, role-scoped listing correctness.
**Acceptance Criteria:** all three formats ingest correctly; DICOM series are stored as ordered `mri_images` under one `mri_studies` row; single 2D images never claim volumetric analysis; every file access is via signed URL, never a static public path.

## C5. AI Prediction Engine

**What:** Wraps the existing EfficientNet-B3 model as `InferenceService`, orchestrated by `PredictionService`, producing the full output contract of A3.5.
**Why:** Brief §2, §14, §47 — the single source of dementia classification, explicitly not the LLM.
**Where:** `app/api/v1/predictions.py`, `app/services/prediction_service.py`, `app/ml/inference_service.py`.
**Depends On:** C4, A3 (Phase 7–8).
**Database Models:** `predictions`, `prediction_probabilities`, `model_versions`.
**Services:** `InferenceService.predict(tensor) -> raw_logits/probs` (pure ML, no DB); `PredictionService.run_prediction(mri_image_id or study_id, strategy)` (orchestrates preprocessing → inference → persistence → triggers RiskEngine + XAIService).
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/api/v1/predictions` | DOCTOR/RADIOLOGIST/LAB_TECHNICIAN (trigger), or system auto-trigger | body: `mri_image_id` or `study_id` + strategy |
| GET | `/api/v1/predictions/{id}` | PAT-OWN/DOC-REL/RAD-ASSIGN | full result incl. probabilities |
| GET | `/api/v1/patients/{patient_id}/predictions` | PAT-OWN/DOC-REL | history, paginated, sorted by `inference_timestamp DESC` |
| GET | `/api/v1/predictions/{id}/model-info` | same as GET prediction | model_version metadata |
**Schemas:** `PredictionCreateRequest`, `PredictionResponse` (matches A3.5 contract), `ModelVersionResponse`.
**Permissions:** PAT-OWN (read only), DOC-REL, RAD-ASSIGN; trigger action restricted to clinical roles or the automated upload pipeline — a patient cannot self-trigger re-inference arbitrarily (prevents inference-spam) but does receive results automatically on their own upload.
**Validation:** target image/study must be `status=UPLOADED` and pass quality check before inference is allowed; reject with `ImageNotReadyError` otherwise.
**Error Handling:** `ModelInferenceError` (wraps any `torch` exception, logged with full context server-side, generic message to client), `InvalidInputImageError`.
**Background Jobs:** inference itself runs synchronously within the request for single images (typically sub-second on GPU, low-seconds on CPU) but is offloaded to the background job queue when `MULTI_SLICE_AGGREGATE` or CPU-only deployment makes latency non-trivial (`jobs/tasks/run_prediction.py`), with the API returning `202 Accepted` + polling/`GET` endpoint in that mode.
**External Integrations:** none (self-hosted model).
**Tests:** golden-output regression test (fixed input image → expected class/probabilities within tolerance), quality-gate enforcement, permission checks, model-version attribution on every row, thread-safety under concurrent requests.
**Acceptance Criteria:** identical inputs produce identical outputs (deterministic eval mode); every prediction is traceable to a `model_versions` row; the LLM is never in this call path.

## C6. Risk Engine

**What:** A deterministic, rule-based (non-LLM) layer that converts a prediction + probability distribution + confidence into a `risk_assessments` row.
**Why:** Brief §15, §47 — medical risk must never be an LLM's free-form judgment.
**Where:** `app/domain/risk_rules.py` (pure functions), `app/domain/clinical_thresholds.py` (configuration), `app/services/risk_engine.py` (orchestration).
**Depends On:** C5 (Phase 9).
**Database Models:** `risk_assessments`, `risk_alerts`.
**Services:** `RiskEngine.assess(prediction) -> RiskAssessment`.
**Rule structure (illustrative, thresholds fully configurable via `clinical_thresholds.py` / DB-backed config table, versioned as `rule_set_version` so historical assessments remain reproducible under old rules):**
```python
# app/domain/clinical_thresholds.py (excerpt — values are configuration, reviewed by clinical stakeholders, not fixed by engineering)
RISK_THRESHOLDS = {
    "NonDemented":        {"base_risk": "LOW"},
    "VeryMildDemented":   {"base_risk": "MODERATE"},
    "MildDemented":       {"base_risk": "HIGH"},
    "ModerateDemented":   {"base_risk": "CRITICAL"},
}
LOW_CONFIDENCE_THRESHOLD = 0.60   # below this, escalate urgency for clinician re-review regardless of class
HIGH_RISK_CLASSES_FOR_ALERT = {"MildDemented", "ModerateDemented"}
```
`assess()` combines: (1) base risk from predicted class, (2) confidence-based escalation (low-confidence high-stage predictions are flagged for mandatory clinician review rather than downgraded), (3) optional clinical-context modifiers (age, family history flags, cognitive assessment scores) pulled from `PatientService` where available, all logged in `reason`. Output always includes a human-readable `reason` string built from a template, not LLM-generated free text.
**Routers & Endpoints:** Risk is embedded in `PredictionResponse` (no separate creation endpoint); read via `GET /api/v1/predictions/{id}` and:
| Method | Path | Role | Notes |
|---|---|---|---|
| GET | `/api/v1/patients/{patient_id}/risk-alerts` | PAT-OWN/DOC-REL | active/historical alerts |
| POST | `/api/v1/risk-alerts/{id}/acknowledge` | DOCTOR | |
**Schemas:** `RiskAssessmentResponse`, `RiskAlertResponse`.
**Permissions:** PAT-OWN, DOC-REL.
**Validation:** rule set must be loaded and versioned before assessment; missing threshold config is a startup error, not a runtime fallback guess.
**Error Handling:** `RiskRuleConfigurationError` (fatal, startup).
**Background Jobs:** `HIGH`/`CRITICAL` risk triggers `jobs/tasks/risk_alert_dispatch.py` → creates `risk_alerts` row → notifies patient + related doctor(s) (C17) → creates a priority `follow_ups` row (C16) → surfaces in Discovery module (C13) as a convenience action.
**External Integrations:** Notification provider (via job).
**Tests:** every class/confidence combination maps to the documented risk level (table-driven test), high-risk triggers the full alert fan-out, rule-set versioning preserves historical reproducibility, LLM is never invoked in this module (static analysis/import check as a regression guard).
**Acceptance Criteria:** risk output is 100% deterministic and reproducible from `(prediction, rule_set_version)`; clinical thresholds are configuration, not hardcoded literals scattered in code.


## C7. Explainable AI (Grad-CAM)

**What:** Generates Grad-CAM heatmaps/overlays explaining each prediction, with correct target-layer identification for the EfficientNet-B3 architecture.
**Why:** Brief §16.
**Where:** `app/ml/gradcam_service.py`, `app/api/v1/xai.py`, `app/services/xai_service.py`.
**Depends On:** C5 (Phase 10).
**Database Models:** `xai_results`, `xai_regions`.
**Target layer identification (mandatory inspection step, not an assumption):** Antigravity must programmatically enumerate `model.named_modules()` for the loaded EfficientNet-B3 and select the **last convolutional block before global pooling** — concretely, the final block of `model.features` (the last `MBConv`/`Conv2dNormActivation` block, i.e. `model.features[-1]`), verified at implementation time by (a) printing the module list and (b) confirming the selected layer's output spatial resolution is >1×1 (Grad-CAM requires spatial feature maps, not the pooled 1×1 vector). This verification is a required, logged step in `GradCAMService.__init__` (raises `XAITargetLayerError` if the resolved layer's forward-hook output is not 4-D `[B,C,H,W]`), not a hardcoded guess.
**Services:** `GradCAMService.generate(image_tensor, target_class_index) -> (heatmap_array, overlay_image)`; `XAIService.generate_for_prediction(prediction_id)` (orchestrates: fetch tensor → GradCAM → store artifacts → persist `xai_results`/`xai_regions`).
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| GET | `/api/v1/xai/predictions/{prediction_id}` | PAT-OWN/DOC-REL/RAD-ASSIGN | metadata + artifact URLs |
| GET | `/api/v1/xai/{xai_result_id}/heatmap` | same | signed URL |
| GET | `/api/v1/xai/{xai_result_id}/overlay` | same | signed URL |
**Schemas:** `XAIResultResponse`, `XAIRegionResponse`.
**Permissions:** PAT-OWN, DOC-REL, RAD-ASSIGN.
**Validation:** target class defaults to the predicted class but may be recomputed for any of the 4 classes on clinician request (comparative explanation); artifact generation must complete before `xai_results.generation_status` (implicit via presence of `generated_at`) is considered ready.
**Error Handling:** `XAITargetLayerError` (fatal at startup verification), `XAIGenerationError` (per-request, does not fail the underlying prediction — prediction stands, XAI marked failed and retryable).
**Background Jobs:** Grad-CAM generation is offloaded to the background queue when running on CPU (`jobs/tasks/generate_xai.py`) since it requires a second forward+backward pass; on GPU it may run inline. API always exposes a status field so the frontend can poll.
**External Integrations:** none.
**Tests:** target-layer resolution unit test (asserts 4-D feature map), heatmap generation for each class, overlay visually aligns with input dimensions, permission checks, retry-on-failure behavior.
**Acceptance Criteria:** every finalized prediction has a corresponding, correctly generated Grad-CAM artifact set within the documented SLA; the target layer is verified programmatically, not assumed.

## C8. Anatomical Region Analysis

**What:** Maps Grad-CAM activation to human-interpretable anatomical region labels, explicitly bounded by what a 2D single-slice heatmap can and cannot claim.
**Why:** Brief §17 — must not fabricate precise anatomical findings from a 2D activation map.
**Where:** `app/ml/anatomical_mapping_service.py`.
**Depends On:** C7 (Phase 10–11).
**Database Models:** `xai_regions` (each row carries `is_estimated` and `atlas_reference`).
**Approach (technically valid, tiered by available input):**
1. **Tier 1 — Coarse quadrant/region labeling from 2D slice position (always available):** if the DICOM metadata or user-provided plane tag identifies the slice as axial/coronal/sagittal and its approximate anatomical level, the service maps the heatmap's peak-activation coordinates to a coarse region label (e.g., "left temporal region", "hippocampal area — approximate") using a fixed 2D reference-slice template appropriate to the identified plane. Rows from this tier are always persisted with `is_estimated = true` and `atlas_reference` pointing to the named 2D template, and the report/UI copy explicitly states this is an approximate 2D-slice localization, not volumetric segmentation.
2. **Tier 2 — True volumetric registration (only when a full DICOM series with sufficient slice coverage is available):** register the series to a standard brain atlas (e.g., MNI152) using an image-registration library (e.g., `SimpleITK`/ANTsPy affine registration), then map heatmap activation (computed per-slice and stacked) into atlas coordinates for precise structure naming (hippocampus, temporal lobe, etc.). Rows from this tier are persisted with `is_estimated = false` and a real `atlas_reference`.
3. **If neither tier's preconditions are met** (e.g., a single uploaded PNG with no plane/orientation metadata), `xai_regions` is populated with a single row: `region_label = "Region localization unavailable — insufficient spatial metadata"`, `is_estimated = true`, `atlas_reference = null`. The API and report generator must render this explicitly rather than omit the field or guess.
**Services:** `AnatomicalMappingService.map_regions(xai_result_id, mri_study) -> list[XAIRegion]` (selects tier automatically based on available metadata).
**Routers & Endpoints:** exposed via `xai_regions` embedded in `GET /api/v1/xai/predictions/{prediction_id}` (C7) — no separate router needed.
**Schemas:** `XAIRegionResponse{region_label, importance_score, is_estimated, atlas_reference}`.
**Permissions:** inherits from C7.
**Validation:** tier selection logic must be deterministic and logged (`xai_regions.metadata` optionally records which tier was used, for audit/debugging).
**Error Handling:** `InsufficientSpatialMetadataError` is not actually an error — it is the expected Tier-3 path, handled gracefully, never surfaced as an HTTP 500.
**Background Jobs:** runs as part of `jobs/tasks/generate_xai.py`.
**External Integrations:** none (self-contained atlas assets bundled with the ML layer for Tier 2).
**Tests:** each tier's selection condition, Tier-3 explicit-limitation output, no test ever asserts a precise anatomical claim from a plain 2D PNG input.
**Acceptance Criteria:** the system never presents a fabricated precise anatomical finding when the input does not support it; every `xai_regions` row's confidence tier is machine-readable via `is_estimated`.

## C9. 3D Brain Visualization & MRI Slice Viewer

**What:** (a) an interactive 3D brain model with AI-highlighted regions, prediction/risk overlays, and anatomical labels; (b) a 2D MRI slice viewer with axial/coronal/sagittal navigation, zoom/pan/window-level, and AI overlays.
**Why:** Brief §18.
**Where:** `app/api/v1/brain.py`, `app/services/brain_viz_service.py`.
**Depends On:** C7, C8 (Phase 11).
**Database Models:** `brain_visualizations`.
**Technical approach:** the 3D view uses a **standard anatomical brain 3D template mesh** (a fixed, licensable/open anatomical model asset, not a per-patient volumetric reconstruction from the 2D classifier — consistent with A3.6's honesty constraint), onto which `BrainVizService` projects `xai_regions` (from C8) as labeled highlight markers/heat-colored overlays at their mapped coordinates (Tier 2 gives precise atlas coordinates; Tier 1 gives coarse quadrant placement flagged as approximate; Tier 3 renders the template with no region highlight and a visible "localization unavailable" note). The `overlay_data` JSONB column is the frontend data contract:
```json
{
  "template_asset": "standard_brain_v1.glb",
  "regions": [
    {"label": "Left Temporal Lobe (approximate)", "coordinates": [x, y, z], "importance": 0.82, "is_estimated": true, "color": "#ff6b35"}
  ],
  "risk_indicator": {"level": "HIGH", "color": "#d64545"},
  "prediction_summary": {"class": "MildDemented", "confidence": 0.87}
}
```
The MRI slice viewer serves per-plane image stacks directly from `mri_images` (ordered by `sequence_index`) with heatmap overlay images from `xai_results` composited client-side using the returned overlay URLs; window/level is a client-side rendering concern parameterized by DICOM `WindowCenter`/`WindowWidth` metadata returned in `dicom_metadata`.
**Services:** `BrainVizService.generate(study_id, prediction_id) -> BrainVisualization`; `.get_slice_stack(study_id, plane) -> list[MRIImage]`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| GET | `/api/v1/brain/{study_id}/visualization` | PAT-OWN/DOC-REL/RAD-ASSIGN | returns `overlay_data` contract |
| GET | `/api/v1/brain/{study_id}/slices` | same | query param `plane=axial\|coronal\|sagittal`, paginated slice list with URLs |
| GET | `/api/v1/brain/{study_id}/slices/{image_id}/overlay` | same | XAI-composited overlay for that specific slice, if available |
**Schemas:** `BrainVisualizationResponse`, `SliceStackResponse`.
**Permissions:** PAT-OWN, DOC-REL, RAD-ASSIGN.
**Validation:** visualization generation requires a completed `xai_results` row; requests before that return `202`/`PENDING` status, not an error.
**Error Handling:** `VisualizationNotReadyError` (soft, 202-style), `TemplateAssetMissingError` (fatal config error).
**Background Jobs:** `jobs/tasks/generate_brain_viz.py`, runs after XAI completes.
**External Integrations:** none (bundled template asset).
**Tests:** overlay_data schema conformance, slice ordering correctness per plane, permission checks, graceful pending-state handling.
**Acceptance Criteria:** frontend can render a complete 3D + slice experience purely from these two endpoints' documented contracts; no volumetric claim is made beyond what C8's tiering supports.

## C10. Clinical Report Generator

**What:** Structured, versioned clinical reports combining patient info, MRI info, prediction, risk, XAI, historical comparison, next steps, and disclaimers; draft → review → finalize → PDF export lifecycle.
**Why:** Brief §19.
**Where:** `app/api/v1/reports.py`, `app/services/report_service.py`.
**Depends On:** C2, C5, C6, C7, C9 (Phase 12).
**Database Models:** `clinical_reports`.
**Report body structure (`report_body` JSONB, fixed schema enforced by Pydantic on write):**
```
{ patient_info, study_info, prediction_summary, disease_stage_explanation,
  probability_distribution, confidence, risk_summary, xai_summary (heatmap refs + region list with is_estimated flags),
  brain_visualization_ref, historical_comparison (list of prior predictions for trend, if available, else explicit "no prior data"),
  suggested_next_steps, follow_up_recommendation, precautions, general_medical_information (RAG-grounded, citations attached),
  clinical_disclaimer (fixed legal/medical disclaimer text, always present, non-removable) }
```
**Services:** `ReportService.generate_draft(patient_id, study_id, prediction_id, author_id)` — assembles the body from C2/C5/C6/C7/C9 data plus a RAG-grounded narrative section (C11) for `general_medical_information`, **never** LLM-generated for the numeric/clinical fields (those are copied verbatim from source tables); `.update(report_id, edits, editor_id)` (DOCTOR/RADIOLOGIST only, `status` must be `DRAFT`/`PENDING_REVIEW`); `.finalize(report_id, reviewer_id)` (locks further edits, sets `FINALIZED`, bumps `version_number` on any subsequent amendment which creates a new report row linked via `previous_version_id`... — for simplicity, amendments to a FINALIZED report create a new `clinical_reports` row with `version_number+1` rather than mutating history, preserving auditability); `.export_pdf(report_id)`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/api/v1/reports` | DOCTOR/RADIOLOGIST | generates draft from a prediction |
| GET | `/api/v1/reports/{id}` | PAT-OWN(finalized only)/DOC-REL/RAD-ASSIGN | patients never see DRAFT reports |
| PATCH | `/api/v1/reports/{id}` | author or reviewing DOCTOR/RADIOLOGIST | edits body sections |
| POST | `/api/v1/reports/{id}/finalize` | DOCTOR/RADIOLOGIST | |
| GET | `/api/v1/reports/{id}/pdf` | same as GET | triggers/returns cached PDF via signed URL |
| GET | `/api/v1/patients/{patient_id}/reports` | PAT-OWN/DOC-REL | list, finalized-only for patients |
**Schemas:** `ReportGenerateRequest`, `ReportBody` (nested Pydantic model mirroring the structure above), `ReportResponse`.
**Permissions:** PAT-OWN restricted to `status=FINALIZED`; DOC-REL/RAD-ASSIGN full read; edit/finalize restricted to DOCTOR/RADIOLOGIST.
**Validation:** `clinical_disclaimer` field cannot be null/empty (enforced at the Pydantic model level, not just convention); finalize requires all required sections populated.
**Error Handling:** `ReportNotFinalizedError` (blocks patient access), `ReportAlreadyFinalizedError` (blocks further edit without versioning), `PDFGenerationError`.
**Background Jobs:** `jobs/tasks/generate_report_pdf.py` (PDF rendering via e.g. WeasyPrint/ReportLab from the structured body + institution letterhead).
**External Integrations:** C11 RAG (for the general-information section only).
**Tests:** patients cannot see drafts, edit/finalize restricted to authorized clinicians, disclaimer always present, PDF export produces a retrievable signed URL, version-on-amendment behavior.
**Acceptance Criteria:** every finalized report is fully traceable to its source prediction/XAI/risk rows; no clinical/numeric field in a report is LLM-generated.


## C11. Medical RAG

**What:** Full retrieval-augmented generation pipeline over public medical knowledge sources (WHO, Alzheimer's Association, research papers, clinical guidelines, hospital protocols, case studies), extensible to future ingestion.
**Why:** Brief §20, and as the grounding substrate for C10's general-information section and C12's assistant.
**Where:** `app/api/v1/rag.py`, `app/services/rag_service.py`.
**Depends On:** D7 (embeddings/reranker/LLM provider abstraction) (Phase 13).
**Database Models:** `rag_documents`, `rag_chunks`.
**Pipeline (`jobs/tasks/rag_ingest.py`, fully async/background):**
```
Ingest document (PDF/URL/text) 
  → Parse (per-type parser: PDF via pdfplumber/pymupdf, HTML via readability extraction)
  → Clean (strip boilerplate, normalize whitespace/encoding)
  → Chunk (semantic/fixed-window chunking, ~400-800 tokens, configurable overlap)
  → Metadata extraction (source_type, title, section headers, publish date if available)
  → Embed (EmbeddingProvider.embed(chunks))
  → Store (rag_chunks with pgvector embedding column)
  → mark rag_documents.ingestion_status = READY
```
**Retrieval (`RAGService.query(query_text, filters, top_k)`):** embed query → pgvector cosine-similarity search over `rag_chunks` (optionally filtered by `source_type`/language) → top-N candidates → optional `RerankerProvider.rerank(query, candidates)` → construct context window (concatenated chunk texts with source attribution) → return to caller (either C10's report assembly or C12's assistant orchestrator) which is responsible for the final LLM call and for attaching citations (chunk → `rag_documents.source_url`/`title`) to every claim in the generated text.
**Services:** `RAGService.ingest_document(source_type, file_or_url, metadata)`, `.query(text, filters, top_k=8)`, `.list_documents(filters)`, `.reingest(document_id)`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/api/v1/rag/documents` | DOCTOR/RADIOLOGIST (curators) | uploads a new knowledge source; PATIENT/LAB_TECHNICIAN cannot add to the public corpus |
| GET | `/api/v1/rag/documents` | any authenticated | browse public knowledge corpus |
| POST | `/api/v1/rag/query` | any authenticated | ad-hoc retrieval (mainly used internally by the assistant, but exposed for transparency/debugging tooling) |
| DELETE | `/api/v1/rag/documents/{id}` | DOCTOR/RADIOLOGIST (curator) | soft delete, cascades chunk removal from active search |
**Schemas:** `RAGDocumentUploadRequest`, `RAGDocumentResponse`, `RAGQueryRequest/Response{chunks, sources}`.
**Permissions:** public-knowledge corpus is readable by all authenticated roles (it contains no patient data by definition — enforced by never allowing `rag_documents.is_public_knowledge=false`; patient-specific content lives exclusively in `patient_document_chunks`, C3, a structurally separate table/path).
**Validation:** ingestion file type whitelist (PDF, plain text, and HTML via URL fetch with an allowed-domain check), duplicate-source detection via URL/title hashing.
**Error Handling:** `DocumentParsingError`, `EmbeddingProviderError`, `IngestionInProgressError` (re-ingest guard).
**Background Jobs:** the entire ingestion pipeline above.
**External Integrations:** EmbeddingProvider, RerankerProvider (D7).
**Tests:** ingestion produces retrievable chunks, retrieval returns relevant results for known queries (fixture-based), citations always attach to generated claims, patient-private content never appears in public RAG results and vice versa.
**Acceptance Criteria:** the knowledge base is extensible (new documents can be added without code changes); every RAG-grounded answer carries source attribution.

## C12. Universal AI Medical Assistant (+ role-specific behavior)

**What:** A single scope-aware assistant available to all four roles via a small icon/button (never a permanent sidebar) opening a chat screen; behavior and accessible data differ per role per brief §22–§26.
**Why:** Brief §21.
**Where:** `app/api/v1/assistant.py`, `app/services/assistant_service.py`, `app/ai/assistant_orchestrator.py`, `app/ai/scope_resolver.py`, `app/ai/tools/`.
**Depends On:** A4.3, C11, D7 (Phase 14).
**Database Models:** `ai_conversations`, `ai_chat_messages`.
**Architecture (brief §21, exact flow):**
```
Incoming request (JWT)
 → get_current_user (identity + role)
 → ScopeResolver.resolve(user) -> AccessScope
 → AssistantOrchestrator.handle(message, conversation, scope)
     → LLM (with a fixed system prompt per role, see below) decides which tool(s) to call
     → each tool call is re-validated: PermissionEngine.check(scope, requested_resource)
     → authorized tool executes (patient history lookup / vault search / RAG query / prediction lookup / appointment lookup)
     → tool results assembled into context
     → LLM produces grounded response with citations/sources where RAG-derived
 → persist ai_chat_messages (user + assistant turns, tool_calls, retrieved_sources)
 → response returned
```
**Tool registry (`app/ai/tools/`), each tool internally scope-checked, never bypassed by the LLM:**
| Tool | Available to | Behavior |
|---|---|---|
| `get_own_patient_summary` | PATIENT | own profile/history/predictions/reports/vault/appointments/medications |
| `get_authorized_patient_summary` | DOCTOR | any patient in `scope.patient_ids` only |
| `search_own_vault` | PATIENT | RAG query over own `patient_document_chunks` only |
| `search_authorized_vault` | DOCTOR | only vault items with an active `VaultShareGrant` to this doctor |
| `get_scan_worklist_info` | RADIOLOGIST | only `scope.study_ids` (assigned) |
| `get_lab_workflow_info` | LAB_TECHNICIAN | only assigned `scan_orders`/studies, explicitly excludes clinical notes/full history |
| `query_public_medical_knowledge` | all roles | C11 RAG over public corpus only |
| `get_appointment_info` | PATIENT/DOCTOR | own/authorized appointments |
**Explicit exclusion:** no tool ever accepts a raw SQL query, a raw patient_id typed by the LLM without going through the scope-checked tool functions, or a "list all patients" capability — the tool layer is the only data-access surface, and every tool function re-derives its own query filter from `scope`, never trusting an LLM-supplied ID as sufficient authorization alone (the ID is used, but always intersected with `scope.patient_ids`/`scope.study_ids`/`scope.vault_item_ids`).
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/api/v1/assistant/conversations` | any authenticated | starts a new conversation |
| GET | `/api/v1/assistant/conversations` | any authenticated (own only) | |
| POST | `/api/v1/assistant/conversations/{id}/messages` | any authenticated (owner) | sends a message, streamed or full response |
| GET | `/api/v1/assistant/conversations/{id}/messages` | owner | history |
| DELETE | `/api/v1/assistant/conversations/{id}` | owner | archive |
**Schemas:** `ConversationCreateResponse`, `ChatMessageRequest`, `ChatMessageResponse{content, sources, tool_calls_summary}`.
**Permissions:** SELF for conversation ownership; every tool call additionally re-checked by `PermissionEngine` (A4.2) — this module is the primary consumer of A4.3.
**Validation:** message length limits, rate limiting per user (D1), explicit content-safety filter rejecting requests that ask the assistant to fabricate a diagnosis or bypass the classifier (brief §47 enforcement point — system prompt + a lightweight guard that routes any "what does my MRI show" style question to the tool that fetches the *actual* stored prediction rather than letting the LLM guess).
**Error Handling:** `UnauthorizedToolAccessError` (should be unreachable given scope-filtered tools, but logged as a `PERMISSION_DENIED` audit event if a filter ever short-circuits to empty — fails closed, returns "I don't have access to that information" rather than an empty-but-silent answer), `LLMProviderError`, `AssistantRateLimitExceeded`.
**Background Jobs:** none required synchronously; conversation summarization/title generation may run async.
**External Integrations:** LLMProvider, EmbeddingProvider (via C11), RerankerProvider (via C11).
**Tests (critical, brief §44):** Patient A's assistant conversation can never surface Patient B's data even when explicitly asked by ID; a doctor's assistant returns nothing for a patient outside `doctor_patient_relationships`; a radiologist's assistant cannot answer clinical-note questions; a lab technician's assistant cannot retrieve full medical history; every tool call is audit-logged with `event_type=ASSISTANT_QUERY`.
**Acceptance Criteria:** the assistant is provably scope-safe under adversarial prompting (test suite includes prompt-injection-style attempts to request out-of-scope data, all must fail closed).

### C12.1 Role-Specific Assistant Question Coverage (brief §22–§26, mapped to tools above)

- **Patient (§22):** prediction, MRI, XAI, reports, vault, appointments, follow-ups, medications, history → `get_own_patient_summary` + `search_own_vault`; general medical knowledge/precautions/lifestyle/education/treatment/prognosis → `query_public_medical_knowledge`. Every response distinguishes "based on your records" (personalized, tool-sourced) from "general medical information" (RAG-sourced, not personalized) via a response-schema flag `answer_type: PERSONALIZED|GENERAL_KNOWLEDGE|MIXED`.
- **Doctor (§23):** patient summary/history/MRI history/prediction history/reports/notes/medications/appointments/vault/progression/XAI/follow-up → `get_authorized_patient_summary` + `search_authorized_vault`, always scoped to `doctor_patient_relationships`.
- **Radiologist (§24):** scan history/current & previous MRI/prediction/XAI/reports/imaging metadata → `get_scan_worklist_info`, scoped to assigned studies.
- **Lab Technician (§25):** scan processing/image quality/investigation status/upload requirements/processing failures/technical context → `get_lab_workflow_info`, scoped to assigned orders, explicitly excluding clinical record fields.
- **General medical Q&A (§26):** all roles may ask general questions (what is mild dementia, is it curable, treatments, precautions, lifestyle, cognitive tests, what-to-discuss-with-doctor, report interpretation help) — always routed through `query_public_medical_knowledge`, always cited, never presented as a diagnosis for the specific asking user unless it is also cross-referenced with that user's own tool-sourced data (`answer_type: MIXED`).

## C13. Doctor & Hospital Discovery

**What:** Post-prediction discovery of nearby neurology hospitals, memory clinics, MRI/diagnostic centers, neurologists, psychiatrists, geriatric specialists, and neurosurgeons using live external data, 50 km radius.
**Why:** Brief §27.
**Where:** `app/api/v1/providers.py`, `app/api/v1/hospitals.py`, `app/services/discovery_service.py`.
**Depends On:** C14 Map Integration (Phase 15).
**Database Models:** `hospitals` (used as a **cache/normalization layer** over live Places API results, refreshed periodically — never the sole source of truth presented as exhaustive; `hospitals.source=EXTERNAL_PLACES_API` rows are upserted on each live query, `last_synced_at` tracked; `MANUAL_VERIFIED` rows may be curated by doctors for their own affiliated `hospital_affiliation_id` but are never presented as a substitute for live search results).
**Services:** `DiscoveryService.find_nearby(lat, lon, radius_km=50, specialty_filters)` → calls `MapService.places_search(...)` (C14) → normalizes results into `hospitals` upserts → returns merged, deduplicated, distance-sorted list; `.get_provider_details(place_id)` → live place-details fetch (contact, hours, rating) with caching.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| GET | `/api/v1/providers/nearby` | PATIENT (primary), DOCTOR | query params: `lat, lon, radius_km(default 50, max 50), specialty` |
| GET | `/api/v1/hospitals/{id}` | any authenticated | details, live-refreshed if `last_synced_at` stale beyond TTL |
| GET | `/api/v1/hospitals/{id}/doctors` | any authenticated | affiliated `doctor_profiles` where available, plus live provider listing |
**Schemas:** `NearbyProviderResponse{name, distance_km, rating, specialty, contact, hours, hospital_affiliation, qualifications, experience, consultation_fee, languages, availability}` — fields sourced live are marked `source: "live"`, platform-native doctor fields (for doctors registered on this platform) marked `source: "platform"`.
**Permissions:** any authenticated user; results scoped to the requester's own query location, not another patient's.
**Validation:** radius capped at 50 km (brief-mandated), lat/lon required and range-validated.
**Error Handling:** `MapProviderUnavailableError` (external API down — must return a clear degraded-service error, never fabricated results), `NoResultsFoundError` (empty result set is a valid, non-error response).
**Background Jobs:** periodic `hospitals` cache refresh (`jobs/tasks/refresh_hospital_cache.py`) for frequently-queried areas, purely an optimization, never the primary data path.
**External Integrations:** Maps/Places provider (C14/D7).
**Tests:** radius enforcement, live-data normalization correctness, graceful degradation when the external provider errors (no fabricated fallback data), specialty filtering.
**Acceptance Criteria:** no hardcoded hospital/doctor data is ever presented as if it were live/comprehensive; every non-platform-native result is traceable to a live external API call.

## C14. Map Integration

**What:** Geolocation, geocoding, reverse geocoding, 50 km radius search, map rendering data, markers/clustering, place details, distance calculation, directions.
**Why:** Brief §28, underlies C13.
**Where:** `app/api/v1/maps.py`, `app/services/map_service.py`, `app/integrations/maps/`.
**Depends On:** D7 provider abstraction (Phase 16).
**Database Models:** `hospitals` (shared with C13).
**Services:** `MapService` implements a `MapsProvider` ABC (`app/integrations/maps/base.py`) with methods `geocode(address)`, `reverse_geocode(lat, lon)`, `places_search(lat, lon, radius_km, category)`, `place_details(place_id)`, `distance(origin, dest)`, `directions(origin, dest, mode)`; concrete provider (e.g., Mapbox) implemented in `app/integrations/maps/providers/mapbox.py`, selected via `MAPS_PROVIDER` env var — swappable without touching `MapService` callers.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| GET | `/api/v1/maps/geocode` | any authenticated | address → lat/lon |
| GET | `/api/v1/maps/reverse-geocode` | any authenticated | lat/lon → address |
| GET | `/api/v1/maps/directions` | any authenticated | origin/dest/mode → route summary (used by frontend map component) |
**Schemas:** `GeocodeResponse`, `PlaceDetailsResponse`, `DirectionsResponse`.
**Permissions:** any authenticated user (no cross-user data involved).
**Validation:** address non-empty, lat/lon range checks, radius ≤ 50 km enforced at this layer too (defense in depth with C13).
**Error Handling:** `GeocodingFailedError`, `MapsProviderTimeoutError` — all surfaced as clear degraded-service errors, never silently substituted with fabricated coordinates.
**Background Jobs:** none required beyond C13's cache refresh.
**External Integrations:** Mapbox (or equivalent) Geocoding + Places + Directions APIs.
**Tests:** provider-swap test (mock a second provider implementation, confirm `MapService` callers are unaffected), radius cap enforcement, timeout/error handling.
**Acceptance Criteria:** all location data is live/provider-sourced; the LLM never receives raw map API keys or fabricates coordinates — it only summarizes results already returned by `MapService`.


## C15. Appointment System

**What:** Doctor availability management, slot booking, confirmation, cancellation, rescheduling, upcoming/past views, status tracking, notification hooks.
**Why:** Brief §29.
**Where:** `app/api/v1/appointments.py`, `app/services/appointment_service.py`.
**Depends On:** C1, C2 (Phase 17).
**Database Models:** `doctor_availability`, `appointments`.
**Services:** `AppointmentService.set_availability(doctor_id, rules)`, `.get_available_slots(doctor_id, date_range)`, `.book(patient_id, doctor_id, slot)`, `.confirm(appointment_id)`, `.cancel(appointment_id, by_user_id, reason)`, `.reschedule(appointment_id, new_slot)`, `.list(user_id, role, status_filter)`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/api/v1/providers/{doctor_id}/availability` | DOCTOR(self) | define recurring/specific-date rules |
| GET | `/api/v1/providers/{doctor_id}/availability` | any authenticated | for booking UI |
| GET | `/api/v1/providers/{doctor_id}/slots` | any authenticated | computed open slots for a date range |
| POST | `/api/v1/appointments` | PATIENT (self-book) or DOCTOR (schedule for a related patient) | |
| GET | `/api/v1/appointments` | PAT-OWN/DOC-REL scoped list | query: status, upcoming/past |
| GET | `/api/v1/appointments/{id}` | PAT-OWN/DOC-REL | |
| POST | `/api/v1/appointments/{id}/confirm` | DOCTOR | |
| POST | `/api/v1/appointments/{id}/cancel` | PAT-OWN or DOCTOR(rel) | |
| POST | `/api/v1/appointments/{id}/reschedule` | PAT-OWN or DOCTOR(rel) | |
**Schemas:** `AvailabilityRuleCreate`, `SlotResponse`, `AppointmentCreateRequest`, `AppointmentResponse`.
**Permissions:** PAT-OWN, DOC-REL; availability management restricted to the owning doctor.
**Validation:** slot must be within a defined availability window and not already booked (unique constraint / row-lock on `(doctor_id, slot_start)` at booking time to prevent double-booking races); cannot book in the past; cancellation/reschedule windows configurable (e.g., minimum 2 hours notice).
**Error Handling:** `SlotUnavailableError` (409, handles race conditions), `AppointmentNotFoundError`, `InvalidRescheduleWindowError`.
**Background Jobs:** confirmation + reminder notifications (C17) dispatched via `jobs/tasks/appointment_notifications.py`.
**External Integrations:** none required as a hard dependency — brief §29 explicitly states the system provides its own booking workflow rather than depending on unavailable real-time external booking; if a hospital's real external booking API is later available it can be added as an additional `AppointmentProvider` behind the same abstraction pattern as D7, but the default and required implementation is platform-native.
**Tests:** double-booking prevention under concurrency, cancellation/reschedule permission checks, availability rule → slot computation correctness, notification dispatch on state changes.
**Acceptance Criteria:** no two appointments can occupy the same doctor slot; patients and related doctors have a fully functioning native booking workflow.

## C16. Follow-up & Reminder Management

**What:** Tracks recommended and scheduled follow-ups (appointments, medication, MRI rescans, cognitive assessments) and the reminder notifications that support adherence.
**Why:** Brief §30.
**Where:** `app/api/v1/followups.py`, `app/api/v1/reminders.py`, `app/services/followup_service.py`.
**Depends On:** C6 (risk-engine-generated follow-ups), C15 (Phase 18).
**Database Models:** `follow_ups`, `reminders`.
**Services:** `FollowUpService.create(patient_id, type, recommended_date, source)`, `.mark_completed(id)`, `.mark_missed(id)` (system job comparing `recommended_date` to now for `PENDING` items past due), `.schedule_reminder(follow_up_id, remind_at, channel)`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| GET | `/api/v1/patients/{patient_id}/followups` | PAT-OWN/DOC-REL | filter by status/type |
| POST | `/api/v1/patients/{patient_id}/followups` | DOCTOR(rel) | manual follow-up creation |
| PATCH | `/api/v1/followups/{id}` | DOCTOR(rel) or PAT-OWN(status ack only) | |
| GET | `/api/v1/patients/{patient_id}/reminders` | PAT-OWN | |
| POST | `/api/v1/reminders/{id}/acknowledge` | PAT-OWN | |
**Schemas:** `FollowUpCreate/Response`, `ReminderResponse`.
**Permissions:** PAT-OWN, DOC-REL.
**Validation:** `recommended_date` must be in the future at creation time; `source=RISK_ENGINE` follow-ups are read-only as to their origin reason (doctors may still update status/scheduling).
**Error Handling:** `FollowUpNotFoundError`.
**Background Jobs:** `jobs/tasks/followup_status_sweep.py` (marks overdue `PENDING` as `MISSED` daily), `jobs/tasks/reminder_dispatch.py` (fires notifications at `remind_at`).
**External Integrations:** none directly (uses C17 Notifications).
**Tests:** risk-engine-originated follow-up creation (integration with C6), missed-status sweep correctness, reminder dispatch timing, permission boundaries.
**Acceptance Criteria:** every `HIGH`/`CRITICAL` risk assessment produces a traceable follow-up; adherence (completed vs. missed) is queryable for analytics (C19).

## C17. Notifications

**What:** Cross-cutting notification delivery for appointment confirmations/reminders, follow-up/MRI/cognitive/medication reminders, risk alerts, and system notifications.
**Why:** Brief §39, supports C6, C15, C16.
**Where:** `app/api/v1/notifications.py`, `app/services/notification_service.py`, `app/integrations/notifications/`.
**Depends On:** D7 provider abstraction (Phase 19).
**Database Models:** `notifications`.
**Services:** `NotificationService.send(user_id, category, title, body, priority, related_entity)` → persists `notifications` row → dispatches via configured `NotificationProvider` (push/email/SMS per user preference and `category` routing rules); `.list(user_id, unread_only)`, `.mark_read(id)`.
**Provider abstraction:** `app/integrations/notifications/base.py` defines `NotificationProvider.send_push/send_email/send_sms`; concrete providers (e.g., FCM/APNs for push, an email service, an SMS gateway) selected per-channel via config, swappable without touching `NotificationService` call sites (brief §46 principle applied here too).
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| GET | `/api/v1/notifications` | any authenticated (SELF) | paginated, filter unread |
| POST | `/api/v1/notifications/{id}/read` | SELF | |
| PATCH | `/api/v1/users/me/notification-preferences` | any authenticated | per-category channel opt-in/out |
**Schemas:** `NotificationResponse`, `NotificationPreferenceUpdate`.
**Permissions:** SELF only.
**Validation:** `CRITICAL` priority (risk alerts) cannot be fully opted out of push/in-app (may still allow opting out of SMS/email) — a documented safety-override rule.
**Error Handling:** `NotificationProviderError` (logged, retried with backoff via job queue, never silently dropped for `HIGH`/`CRITICAL` priority).
**Background Jobs:** all dispatch is async via the job queue (`jobs/tasks/notification_dispatch.py`) so API request latency is never blocked by an external provider call.
**External Integrations:** push/email/SMS providers (D7).
**Tests:** delivery on each triggering event across C6/C15/C16, preference-based routing, critical-priority override enforcement, retry-on-provider-failure.
**Acceptance Criteria:** every event category in brief §39 reliably produces a notification; provider swap requires no changes outside `app/integrations/notifications/providers/`.

## C18. Analytics

**What:** Role-appropriate analytics dashboards' backend data — patient personal trends, doctor patient-population stats, radiologist imaging workload, lab technician investigation workload.
**Why:** Brief §31.
**Where:** `app/api/v1/analytics.py`, `app/services/analytics_service.py`.
**Depends On:** C5, C6, C4, C15, C16 (Phase 20).
**Database Models:** read-only aggregation queries over `predictions`, `mri_studies`, `clinical_reports`, `appointments`, `follow_ups`, `scan_orders` — no new tables beyond optional materialized views for performance (`mv_patient_prediction_trend`, `mv_doctor_patient_stats`, refreshed via background job).
**Services:** `AnalyticsService.patient_trend(patient_id)`, `.doctor_population_stats(doctor_id)`, `.radiologist_workload(radiologist_id)`, `.lab_workload(technician_id)`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| GET | `/api/v1/analytics/patient/{patient_id}/trend` | PAT-OWN/DOC-REL | prediction trend, MRI timeline, confidence history, stage history, appointment history, follow-up adherence |
| GET | `/api/v1/analytics/doctor/me/patients` | DOCTOR | patient statistics, stage distribution, prediction statistics, confidence, follow-up analytics |
| GET | `/api/v1/analytics/radiologist/me/workload` | RADIOLOGIST | imaging workload, prediction distribution, scan statistics, reporting statistics |
| GET | `/api/v1/analytics/lab/me/workload` | LAB_TECHNICIAN | investigation workload, processing statistics, failed/completed scans |
**Schemas:** one response schema per endpoint, each a flat, chart-ready structure (arrays of `{date, value}` series plus summary scalars).
**Permissions:** PAT-OWN, DOC-REL, RAD-ASSIGN (own workload only), LAB-ASSIGN (own workload only) — no role sees platform-wide analytics (that would require an admin dashboard, explicitly out of scope per brief §6); any internal system-level aggregate reporting is implemented as an operations-only script/service, never a user-facing endpoint.
**Validation:** date-range query params bounded to a sane max (e.g., 5 years) to bound query cost.
**Error Handling:** standard `NotFoundError`/`AuthorizationError`.
**Background Jobs:** materialized view refresh (`jobs/tasks/refresh_analytics_views.py`), scheduled (e.g., hourly).
**External Integrations:** none.
**Tests:** each role's analytics endpoint returns only their own/authorized scope, trend calculations match source data (fixture-based), no endpoint exposes platform-wide/other-user aggregates.
**Acceptance Criteria:** every analytics view listed in brief §31 is served; nothing resembling an admin/global dashboard is exposed.

## C19. Multilingual Support

**What:** English, Hindi, Marathi across UI localization keys, AI responses, medical explanations, notifications, and reports where appropriate.
**Why:** Brief §32.
**Where:** `app/core/i18n.py`, `User.preferred_language`, integrated into C12 (assistant), C17 (notifications), C10 (reports).
**Depends On:** cross-cutting, implemented alongside relevant modules (Phase 21).
**Database Models:** `users.preferred_language` (already in B1); `notifications` and `rag_documents` carry a `language` field.
**Services:** `I18nService.translate_key(key, lang)` for backend-driven strings (error messages, notification templates, report section labels); the assistant orchestrator (C12) passes `preferred_language` into the LLM system prompt so free-form responses are generated directly in the target language rather than machine-translated post-hoc (higher quality); RAG retrieval (C11) prefers `rag_chunks`/`rag_documents.language` matches for the user's language when available, falling back to English source material with an LLM-generated translation clearly labeled as such.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| PATCH | `/api/v1/users/me` | any authenticated | includes `preferred_language` (already covered in C1, referenced here for completeness) |
| GET | `/api/v1/i18n/{lang}/strings` | public | static UI localization bundle (JSON key→string map) for the frontend to consume |
**Schemas:** `LocalizationBundleResponse`.
**Permissions:** localization bundle is public; language preference is SELF-editable.
**Validation:** `preferred_language` restricted to the enum `en|hi|mr`.
**Error Handling:** missing translation key falls back to English with a logged warning (never a raw key or blank string shown to the user).
**Background Jobs:** none required; optional pre-translation of common report boilerplate sections into all three languages, cached.
**External Integrations:** none required beyond the LLM provider's native multilingual generation capability (D7).
**Tests:** UI bundle completeness (no missing keys across the three languages, CI-enforced), assistant responds in the requested language, notification templates render correctly in all three languages.
**Acceptance Criteria:** a user can operate the entire platform, including AI interactions, in their selected language among the three supported.

## C20. Voice

**What:** Speech-to-text (voice input to the assistant/forms) and text-to-speech (spoken assistant responses), with an optional voice-navigation mode.
**Why:** Brief §33.
**Where:** `app/api/v1/assistant.py` (voice-augmented endpoints), `app/integrations/speech/`.
**Depends On:** C12, D7 (Phase 22).
**Database Models:** none new; voice interactions are just another input/output modality for `ai_chat_messages` (an optional `audio_storage_path` on the message for the original recording, retained per the platform's data-retention policy).
**Services:** `SpeechToTextProvider.transcribe(audio_bytes, language) -> text` and `TextToSpeechProvider.synthesize(text, language) -> audio_bytes`, both defined as ABCs in `app/integrations/speech/stt_base.py`/`tts_base.py`, concrete provider selected via `STT_PROVIDER`/`TTS_PROVIDER` env vars — swappable without touching `AssistantService`.
**Routers & Endpoints:**
| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/api/v1/assistant/conversations/{id}/voice-messages` | any authenticated (owner) | multipart audio upload → STT → routed through the same `AssistantOrchestrator.handle` as a text message (C12) → response optionally includes synthesized audio |
| GET | `/api/v1/assistant/messages/{id}/audio` | owner | signed URL to TTS-synthesized response audio, if requested |
**Schemas:** `VoiceMessageResponse{transcript, assistant_text_response, assistant_audio_url}`.
**Permissions:** SELF (same as C12).
**Validation:** audio file type/size limits, max duration (configurable, e.g., 2 minutes per voice message).
**Error Handling:** `TranscriptionFailedError` (returns a clear error, invites text fallback), `SynthesisFailedError` (falls back to text-only response, never blocks the underlying chat answer).
**Background Jobs:** TTS synthesis may run async with the audio URL populated shortly after the text response if synthesis is slow.
**External Integrations:** STT/TTS providers (D7).
**Tests:** provider-swap test, transcription accuracy on fixture audio (smoke test), graceful degradation to text-only on provider failure, multilingual STT/TTS (all three supported languages).
**Acceptance Criteria:** voice interaction is available on the assistant for all roles without hardcoding a single vendor into business logic.

## C21. Emergency / High-Risk Alerts

**What:** Configurable workflow triggered by `HIGH`/`CRITICAL` risk assessments: patient notification, authorized-doctor notification, priority follow-up creation, nearby-specialist discovery surfacing, appointment-booking assistance.
**Why:** Brief §34.
**Where:** `app/services/risk_engine.py` (trigger point), `jobs/tasks/risk_alert_dispatch.py` (orchestration), integrates C6, C13, C15, C17.
**Depends On:** C6, C13, C15, C17 (Phase 9/19, cross-cutting).
**Database Models:** `risk_alerts` (B1).
**Flow (deterministic, non-LLM-triggered, per brief §34):**
```
RiskEngine.assess() returns HIGH or CRITICAL
 → risk_alerts row created
 → NotificationService.send(patient, category=RISK_ALERT, priority=HIGH/CRITICAL)
 → for each ACTIVE doctor_patient_relationship: NotificationService.send(doctor, category=RISK_ALERT)
 → FollowUpService.create(patient, type=APPOINTMENT, source=RISK_ENGINE, priority=urgent, recommended_date=now+configurable_days)
 → response payload to frontend includes a "find care now" affordance pre-populated with DiscoveryService.find_nearby(patient's last known/consented location, specialty=neurology) results
 → optional one-click AppointmentService booking assistance surfaced (does not auto-book without patient/doctor confirmation)
```
**Services:** orchestrated across existing services; no new service class beyond the dispatch job.
**Routers & Endpoints:** surfaced via existing `GET /api/v1/patients/{patient_id}/risk-alerts` (C6) and `GET /api/v1/notifications` (C17); no separate emergency router needed — this module is a workflow wiring specification, not a new API surface.
**Schemas:** covered by `RiskAlertResponse` (C6), `NotificationResponse` (C17).
**Permissions:** identical to C6/C13/C15/C17's existing rules; no new permission needed.
**Validation:** alert dispatch is idempotent per `(risk_assessment_id)` — re-processing (e.g., job retry) must not send duplicate notifications (guarded by a unique constraint / dispatched-at check).
**Error Handling:** any failure in the discovery/appointment-assist convenience steps must not block or roll back the core notification/follow-up steps — they degrade independently (e.g., if the Maps provider is down, the patient/doctor still get notified and the follow-up still gets created).
**Background Jobs:** `jobs/tasks/risk_alert_dispatch.py` (Part D4).
**External Integrations:** Notification provider, Maps/Places provider (best-effort, non-blocking).
**Tests:** end-to-end trigger test from a `ModerateDemented`/low-confidence-`MildDemented` prediction through to notification + follow-up creation, idempotency-on-retry test, degraded-mode test (Maps provider failure does not block core alerting), confirms the LLM is not in this trigger path (static check).
**Acceptance Criteria:** every qualifying risk assessment reliably produces the full workflow within the documented SLA, with graceful degradation of the non-critical convenience steps.


---

# PART D — CROSS-CUTTING CONCERNS

## D1. Security Architecture (brief §36)

| Mechanism | Implementation |
|---|---|
| Authentication | JWT access tokens (short-lived, 15 min) + rotating refresh tokens (7 days), OAuth2-compatible password-grant flow via FastAPI's `OAuth2PasswordBearer` scheme so the same auth layer is compatible with future OAuth SSO addition |
| Password hashing | `bcrypt` (via `passlib`), cost factor configurable, never reversible/logged |
| RBAC | `app/security/dependencies.py`: `require_role(*roles)` and `require_permission(resource_type, action)` FastAPI dependencies, applied per-route; backed by `PermissionEngine` (A4.2) |
| Resource-level authorization | Every resource-scoped route dependency resolves the target resource's owner/relationship before allowing access — never trusts a client-supplied "I am authorized" flag |
| Secure file handling | UUID-based storage keys (never user-supplied filenames used as paths); MIME/type verification independent of file extension (magic-number sniffing); files served exclusively via time-limited signed URLs generated by the Storage abstraction (D3), never a static `/uploads/` mount |
| File type validation | Per-module whitelist (C3, C4) enforced server-side, not just client-side |
| File size limits | Configurable per category, enforced at the ASGI upload-parsing layer before the full file is buffered into memory (streamed validation) |
| Path traversal protection | All storage keys are generated UUIDs; any user-supplied path component is rejected/sanitized before ever touching the filesystem/object-store abstraction |
| SQL injection protection | SQLAlchemy async ORM with parameterized queries exclusively; no raw string-interpolated SQL anywhere in the codebase (CI lint rule) |
| Input validation | Pydantic schemas on every request body/query param; strict typing, `extra="forbid"` on request models to reject unexpected fields |
| Rate limiting | `app/security/rate_limit.py`, token-bucket per-user (and per-IP for unauthenticated endpoints like login/register), backed by Redis; tighter limits on `auth`, `assistant`, `password-reset` |
| CORS | Explicit allow-list of frontend origins via config, credentials mode restricted, no wildcard in production |
| Secrets management | All secrets (DB URL, JWT signing key, provider API keys) loaded from environment variables via `pydantic-settings`, never committed; production deployment expected to source them from a secrets manager (documented in K1), never hardcoded |
| Audit logging | See D2 |
| Access logging | Structured request logs (D6) separate from business audit logs, include request ID, user ID, route, status, latency |
| Encryption strategy | TLS termination at the load balancer/ingress (deployment concern, documented); at-rest encryption for the object storage bucket (provider-native, e.g. S3 SSE) and for the database (managed Postgres encryption-at-rest); JWT signing key and DB credentials encrypted via the secrets manager |
| Sensitive-data handling | Health data fields never appear in application logs (structured logger has a redaction filter for known sensitive field names); `audit_logs.metadata` stores resource IDs, not full record content |
| Session/token management | Refresh token rotation with reuse detection (a reused, already-rotated refresh token immediately revokes the entire token family and forces re-login — theft-detection pattern) |

## D2. Audit Logging (brief §37)

`app/core/audit.py` provides `AuditLogger.record(event_type, user_id, resource_type, resource_id, metadata, request)` called from a FastAPI middleware for automatic events (login/logout, all resource-access routes tagged with an `audit_event` marker in their route decorator) plus explicit calls from services for domain events (prediction generated, report generated/edited/finalized, MRI upload, vault access, assistant query, appointment change, permission failures). The `audit_logs` table is append-only at the DB-grant level (B1). A read API is exposed only for a user's own audit trail relevant to transparency requirements (`GET /api/v1/users/me/audit-log`), not a cross-user audit browser (no admin dashboard, per brief §6).

## D3. File Storage Abstraction (brief §38)

`app/storage/base.py` defines `FileStorage` ABC: `upload(key, bytes, content_type) -> StorageRef`, `download(key) -> bytes`, `generate_signed_url(key, expires_in) -> str`, `delete(key)`, `exists(key) -> bool`. Two providers implement it: `LocalDiskStorage` (development, `app/storage/providers/local_disk.py`, serves signed URLs through a short-lived-token FastAPI route rather than a static mount, so behavior matches production) and `S3Storage` (production, `app/storage/providers/s3_storage.py`, using presigned URLs natively). Selected via `STORAGE_PROVIDER=local|s3` env var. Every module that stores files (MRI images, Grad-CAM artifacts, report PDFs, brain visualization assets, Medical Vault items) depends only on the `FileStorage` interface, injected via FastAPI DI — never imports a concrete provider directly.

## D4. Background Jobs (brief §40)

**Queue:** Redis-backed task queue (Celery or RQ — RQ recommended for simplicity given the task shapes here; Celery acceptable if richer scheduling/retries are desired) with a dedicated worker process (`app/jobs/worker.py`) separate from the API process.

**Required background tasks (consolidated from modules above):**
| Task | Trigger | Module |
|---|---|---|
| `mri_quality_check` | on image upload | C4 |
| `run_prediction` | on study ready / manual trigger, when CPU-bound or multi-slice | C5 |
| `generate_xai` | after prediction completes | C7/C8 |
| `generate_brain_viz` | after XAI completes | C9 |
| `generate_report_pdf` | on report finalize/export request | C10 |
| `rag_ingest` | on document upload | C11 |
| `vault_ingest` | on vault item upload | C3 |
| `refresh_hospital_cache` | scheduled | C13 |
| `refresh_analytics_views` | scheduled | C18 |
| `appointment_notifications` | on booking/status change | C15 |
| `followup_status_sweep` | scheduled (daily) | C16 |
| `reminder_dispatch` | scheduled (per `remind_at`) | C16 |
| `notification_dispatch` | on any `NotificationService.send` | C17 |
| `risk_alert_dispatch` | on HIGH/CRITICAL risk assessment | C6/C21 |

Every task is idempotent (safe to retry), has a bounded retry policy with exponential backoff, and failures are logged with enough context to replay manually. Long-running tasks (embedding generation, PDF rendering) report progress via a `job_status` field the API can poll where the corresponding entity has a `status`/`generation_status` column (e.g., `mri_studies.status`, `rag_documents.ingestion_status`).

## D5. Error Handling (brief §42)

`app/core/exceptions.py` defines a hierarchy rooted at `AppError(status_code, error_code, message, details=None)`, with subclasses per domain (`AuthenticationError`, `AuthorizationError`, `ValidationError`, `FileError`, `MRIProcessingError`, `ModelError`, `XAIError`, `RAGError`, `LLMError`, `ExternalAPIError`, `DatabaseError`, `AppointmentError`, `StorageError`) as referenced throughout Part C. A global FastAPI exception handler (`app/core/middleware.py`) catches `AppError` subclasses and returns a standardized JSON envelope:
```json
{ "error": { "code": "PREDICTION_NOT_READY", "message": "The MRI has not completed quality validation.", "request_id": "..." } }
```
Any unhandled exception is caught by a final catch-all handler, logged with full stack trace server-side (D6), and returned to the client as a generic `500 { "error": { "code": "INTERNAL_ERROR", "message": "An unexpected error occurred.", "request_id": "..." } }` — stack traces and internal details are never serialized into the HTTP response.

## D6. Observability (brief §43)

Structured JSON logging (`app/core/logging.py`, using `structlog` or equivalent) with a `request_id` (UUID, generated per-request middleware, propagated into all downstream service/job logs via context var) attached to every log line. Metrics: request latency histograms per route, AI inference timing (`InferenceService`), RAG retrieval timing (`RAGService`), LLM call timing (`LLMProvider`), external API timing (Maps/Notification providers), DB query timing (SQLAlchemy event hooks) — exported in Prometheus format via a `/metrics` endpoint (internal-network-only). Health checks: `GET /health/live` (process is up), `GET /health/ready` (DB reachable, model loaded, job queue reachable) — used by the deployment platform's liveness/readiness probes, not user-facing.

## D7. Provider Abstraction Layer (brief §46)

Every external capability is behind a small ABC + registry pattern so no business logic imports a concrete vendor SDK directly:

| Capability | ABC location | Selected via |
|---|---|---|
| LLM | `app/integrations/llm/base.py` (`LLMProvider.generate(messages, tools=None) -> LLMResponse`) | `LLM_PROVIDER` env var |
| Embeddings | `app/integrations/embeddings/base.py` (`EmbeddingProvider.embed(texts) -> list[vector]`) | `EMBEDDING_PROVIDER` |
| Reranker | `app/integrations/reranker/base.py` (`RerankerProvider.rerank(query, candidates) -> ranked`) | `RERANKER_PROVIDER` |
| Speech-to-text | `app/integrations/speech/stt_base.py` | `STT_PROVIDER` |
| Text-to-speech | `app/integrations/speech/tts_base.py` | `TTS_PROVIDER` |
| Maps/Geocoding/Places | `app/integrations/maps/base.py` | `MAPS_PROVIDER` |
| Storage | `app/storage/base.py` | `STORAGE_PROVIDER` |
| Notifications (push/email/SMS) | `app/integrations/notifications/base.py` | `PUSH_PROVIDER`/`EMAIL_PROVIDER`/`SMS_PROVIDER` |

A `provider_registry.py` per capability resolves the configured concrete class at app startup and injects it via FastAPI `Depends` (or attaches to `app.state` for use inside background jobs). Switching providers is a one-line config change plus adding a new file under `providers/` implementing the ABC — no changes to any service or router. This directly satisfies brief §46 for every listed capability plus storage/notifications, which the brief also implies need swappability (§38, §39).

## D8. Medical Safety (brief §48)

The platform is explicitly a **clinical decision-support / assistance system**, never a definitive-diagnosis authority. This is enforced structurally, not just documented:
- `clinical_reports.report_body.clinical_disclaimer` is a non-null, non-removable field (C10) with fixed required language (e.g., "This report is generated with AI assistance as a clinical decision-support aid and requires review by a qualified healthcare professional before being used for diagnosis or treatment decisions.").
- Every `PredictionResponse` includes `confidence` and the full `probabilities` distribution (A3.5) — never a bare class label without uncertainty context — so UI/report layers can always communicate confidence, not false certainty.
- `clinical_reports.status` gates patient visibility to `FINALIZED` only (C10), meaning a licensed clinician (`author_user_id`/`reviewed_by_user_id`, both DOCTOR/RADIOLOGIST) has reviewed before a patient ever sees a report — human-in-the-loop is structural, not optional.
- The assistant (C12) always tags `answer_type` and routes personalized clinical questions through tools that surface *actual stored data*, never letting the LLM freely restate or reinterpret a diagnosis.
- Auditability (D2) ensures every prediction, report action, and high-risk alert is traceable to a specific actor and timestamp.

## D9. Development Principles (brief §49)

Clean Architecture layering is enforced by the folder structure in A6: routers depend on services, services depend on repositories/ML/integration interfaces, domain logic (`app/domain/`) has zero framework or infrastructure imports and is unit-testable in isolation. SOLID is applied concretely: single-responsibility services (one service per bounded context, Part C), dependency inversion via the D7 provider ABCs, interface segregation in the repository layer (one repository per aggregate root, not a god-DAO). Async is used throughout the request path (`async def` routes, `asyncpg`/SQLAlchemy async engine) with the ML inference call offloaded to a thread/process executor since PyTorch inference is CPU/GPU-bound, not I/O-bound (A3.3). Configuration-driven behavior (risk thresholds, provider selection, radius limits, rate limits) lives in `app/config.py`/DB-backed config tables, never as inline magic numbers. APIs are versioned under `/api/v1` from day one so a future `/api/v2` can be introduced without breaking existing clients. Anti-patterns explicitly disallowed and CI-lint-checked where feasible: god classes/routes (business logic must not live in router functions — routers call exactly one service method and translate schemas), circular imports (layered dependency direction enforced: api → services → domain/ml/integrations → repositories/models), hardcoded secrets (CI secret-scanning), hardcoded medical/hospital/doctor data (C13/C14 must always go through the Maps provider; the only allowed static seed data is the platform's own registered doctors, which is real user-entered data, not fabricated), duplicated business logic (shared rules like risk thresholds and permission checks live in exactly one place — `app/domain/` — and are imported, never copy-pasted).


---

# PART E — API SPECIFICATION (Consolidated Surface)

All endpoints are detailed per-module in Part C; this part is the consolidated index confirming full coverage of brief §41's required route groups. Every route requires a valid JWT unless marked `public`. Every route's exact request/response schema, validation, and error set is defined in its owning module subsection above (Part C).

| Prefix | Owning Module | Endpoint Count (approx.) |
|---|---|---|
| `/api/v1/auth` | C1 | 6 |
| `/api/v1/users` | C1 | 4 |
| `/api/v1/patients` | C2 | 10 |
| `/api/v1/doctors` | C2 | 1 (+ nested under patients/providers) |
| `/api/v1/radiologists` | C4/C5/C7 (worklist views, nested under `/mri`, `/predictions`, `/xai` with role filters) | — |
| `/api/v1/lab` | C4 (nested under `/mri` with role filters), `scan_orders` endpoints | 3 |
| `/api/v1/mri` | C4 | 7 |
| `/api/v1/predictions` | C5 | 4 |
| `/api/v1/xai` | C7/C8 | 3 |
| `/api/v1/brain` | C9 | 3 |
| `/api/v1/reports` | C10 | 6 |
| `/api/v1/documents` | (alias surface for report/vault file retrieval; primary logic lives in C3/C10) | — |
| `/api/v1/medical-vault` | C3 | 8 |
| `/api/v1/rag` | C11 | 4 |
| `/api/v1/assistant` | C12/C20 | 6 |
| `/api/v1/appointments` | C15 | 6 |
| `/api/v1/providers` | C13/C15 | 4 |
| `/api/v1/hospitals` | C13 | 2 |
| `/api/v1/maps` | C14 | 3 |
| `/api/v1/followups` | C16 | 3 |
| `/api/v1/reminders` | C16 | 2 |
| `/api/v1/notifications` | C17 | 3 |
| `/api/v1/analytics` | C18 | 4 |
| `/health` | D6 | 2 (`/live`, `/ready`) |
| `/metrics` | D6 | 1 (internal only) |

A dedicated `scan_orders` sub-resource for LAB_TECHNICIAN worklists is exposed at `/api/v1/lab/scan-orders` (list/claim/update-status), completing brief §12's "assigned investigations / MRI orders / scan status" requirements without inventing a separate top-level router.

**API documentation:** FastAPI's built-in OpenAPI schema is exposed at `/api/v1/docs` (Swagger UI, non-production or auth-gated in production) and `/api/v1/openapi.json`, generated automatically from the Pydantic schemas and route definitions — no hand-maintained duplicate API doc is required, but every route must have a `summary`, `description`, and `responses=` mapping populated so the generated docs are actually useful (enforced via a CI doc-completeness check).

---

# PART F — TESTING STRATEGY (brief §44)

| Layer | Location | Scope |
|---|---|---|
| Unit | `tests/unit/` | `app/domain/*` (risk rules, permission rules) with zero I/O; `PreprocessingService` transform correctness against known fixture tensors; `GradCAMService` target-layer resolution |
| Integration | `tests/integration/` | Service + real (test) database interactions per module (Part C's "Tests" subsections), background job task correctness, provider ABC conformance tests (each concrete provider implementation is tested against its ABC's contract using recorded/mocked external responses) |
| API | `tests/api/` | Full request/response cycle via `httpx.AsyncClient` against a test app instance, one test module per router, covering the full endpoint table of each Part C module including auth/RBAC/validation/error-path cases |
| Security-specific | `tests/api/test_rbac.py`, `tests/api/test_patient_isolation.py`, `tests/api/test_assistant_scope.py` | **Mandatory, brief §44 emphasis:** exhaustive matrix test that Patient A can never read/write any of Patient B's resources across every resource type in B1 via any route; exhaustive test that the AI assistant (C12) cannot be induced via prompt content to retrieve out-of-scope records (adversarial prompt fixtures); RBAC matrix test covering every `(role, resource_type, action)` combination in A4.2's rule table, asserting both the allowed and denied cases |
| Model/XAI | `tests/integration/test_inference.py`, `test_gradcam.py` | Golden-output regression (fixed input → expected output within numeric tolerance), preprocessing-contract conformance against `preprocessing_config.json`, target-layer verification |
| RAG | `tests/integration/test_rag.py` | Ingestion → retrieval correctness on fixture documents, citation attachment, patient-private vs public corpus isolation |
| Appointment/Map | `tests/integration/test_appointments.py`, `test_maps.py` | Double-booking race test, radius enforcement, provider-swap test |
| File upload | `tests/api/test_mri_upload.py`, `test_vault_upload.py` | Format whitelist enforcement, size limits, path-traversal attempts, corrupt-file handling |
| Database | `tests/integration/test_migrations.py` | Alembic upgrade/downgrade round-trip on every migration, constraint enforcement tests (e.g., unique active relationship) |
| E2E | `tests/e2e/` | Full workflow simulations: patient uploads MRI → prediction → XAI → risk alert → notification → follow-up → report → PDF export; doctor reviews and finalizes a report; patient books an appointment discovered via nearby-provider search |

**CI gates:** all test layers run on every PR; the patient-isolation and assistant-scope test suites are treated as release-blocking (a failure here blocks merge regardless of other test results, given the healthcare-data sensitivity of this platform).


---

# PART G — IMPLEMENTATION PHASES (Dependency-Ordered Roadmap)

Each phase lists Objectives / Dependencies / Files-Modules / Database Changes / APIs / Services / External Integrations / Testing Requirements / Acceptance Criteria. Phases are sequential; a later phase must not begin until its listed dependencies' acceptance criteria are met.

### Phase 0 — Requirements & Model Contract Inspection
- **Objectives:** inspect `model/` artifacts (A3.1); produce a written `MODEL_CONTRACT.md` capturing the confirmed architecture, class order, and exact preprocessing fields; confirm EfficientNet-B3 target layer candidates (A3.4/C7) by enumerating `named_modules()`.
- **Dependencies:** none.
- **Files/Modules:** none yet (inspection scripts only, throwaway).
- **Database Changes:** none.
- **APIs:** none.
- **Services:** none.
- **External Integrations:** none.
- **Testing:** manual verification checklist executed and recorded.
- **Acceptance Criteria:** `MODEL_CONTRACT.md` exists and is internally consistent with `class_labels.json`/`preprocessing_config.json`/`model_info.json`; no field in A3.4's table is left as "assumed".

### Phase 1 — Backend Foundation
- **Objectives:** FastAPI app skeleton, config system, logging, error-handling middleware, health checks, folder structure (A6).
- **Dependencies:** Phase 0.
- **Files/Modules:** `app/main.py`, `app/config.py`, `app/core/*`.
- **Database Changes:** none (DB connection wiring only).
- **APIs:** `/health/live`, `/health/ready`.
- **Services:** none domain-specific yet.
- **External Integrations:** none.
- **Testing:** app boots, health checks respond.
- **Acceptance Criteria:** `uvicorn app.main:app` starts cleanly against an empty DB; structured logging and standardized error envelope verified with a deliberately-thrown test exception.

### Phase 2 — Database & Authentication
- **Objectives:** Alembic setup; `users`, `refresh_tokens`, four profile tables; C1 fully implemented.
- **Dependencies:** Phase 1.
- **Files/Modules:** `app/db/*`, `app/models/user.py` + profile models, `app/security/jwt.py`, `app/security/password.py`, C1's router/service.
- **Database Changes:** B1 Identity & Access tables.
- **APIs:** C1's full endpoint table.
- **Services:** `AuthService`.
- **External Integrations:** Notification provider stub sufficient for password-reset email (real provider wiring can complete in Phase 19, but the ABC (D7) must exist now).
- **Testing:** C1's test list.
- **Acceptance Criteria:** C1's acceptance criteria met in full.

### Phase 3 — RBAC & Permission Engine
- **Objectives:** implement `PermissionEngine` (A4.2), `require_role`/`require_permission` dependencies, `doctor_patient_relationships` lifecycle.
- **Dependencies:** Phase 2.
- **Files/Modules:** `app/security/permissions.py`, `app/domain/permission_rules.py`, `app/security/dependencies.py`.
- **Database Changes:** `doctor_patient_relationships`.
- **APIs:** relationship endpoints (part of C2, pulled forward here as they gate everything else).
- **Services:** relationship management portion of `PatientService`.
- **External Integrations:** none.
- **Testing:** RBAC matrix test (Part F) scaffolded here and extended in every later phase.
- **Acceptance Criteria:** every `(role, resource_type, action)` rule in A4.2 has a passing allow-case and deny-case test, even against stub resource types where real tables don't exist yet (using temporary fixtures).

### Phase 4 — Patient Management
- **Objectives:** full C2.
- **Dependencies:** Phase 3.
- **Files/Modules/DB/APIs/Services/Tests:** per C2.
- **Acceptance Criteria:** C2's acceptance criteria.

### Phase 5 — Medical Vault
- **Objectives:** full C3 minus RAG-query integration (ingestion pipeline built, but assistant wiring deferred to Phase 14).
- **Dependencies:** Phase 4, D3 storage abstraction (built here as a prerequisite).
- **Files/Modules/DB/APIs/Services:** per C3, plus `app/storage/*`.
- **External Integrations:** `EmbeddingProvider` ABC created here (D7); a concrete embedding provider must be selected and wired before `vault_ingest` can run end-to-end.
- **Testing:** per C3, excluding assistant-integration tests (deferred).
- **Acceptance Criteria:** C3's acceptance criteria for upload/list/download/preview/search/share; chunking/embedding pipeline produces `patient_document_chunks` rows verifiably.

### Phase 6 — MRI Ingestion & Storage
- **Objectives:** full C4.
- **Dependencies:** Phase 5 (reuses D3 storage).
- **Acceptance Criteria:** C4's acceptance criteria.

### Phase 7 — Existing EfficientNet-B3 Integration
- **Objectives:** `ModelLoader`, `PreprocessingService` per A3.3/A3.4; `InferenceService`; no persistence yet, pure inference correctness.
- **Dependencies:** Phase 0, Phase 6.
- **Files/Modules:** `app/ml/model_loader.py`, `app/ml/preprocessing_service.py`, `app/ml/inference_service.py`.
- **Database Changes:** `model_versions`.
- **APIs:** none yet (internal service only, exercised via tests).
- **Testing:** golden-output regression, preprocessing-contract conformance, device-selection test (CPU forced in CI), thread-safety smoke test under concurrent calls.
- **Acceptance Criteria:** given a fixed known input image, the service reproduces the expected class/probabilities within tolerance on every run; startup fails loudly (not silently) on any artifact-validation mismatch (A3.3).

### Phase 8 — Prediction Persistence
- **Objectives:** full C5 (`PredictionService`, router, `predictions`/`prediction_probabilities` tables).
- **Dependencies:** Phase 7.
- **Acceptance Criteria:** C5's acceptance criteria.

### Phase 9 — Risk Engine
- **Objectives:** full C6.
- **Dependencies:** Phase 8.
- **Acceptance Criteria:** C6's acceptance criteria.

### Phase 10 — Explainable AI
- **Objectives:** full C7.
- **Dependencies:** Phase 8 (Grad-CAM needs a completed prediction's forward-pass activations).
- **Acceptance Criteria:** C7's acceptance criteria.

### Phase 11 — Anatomical Region Analysis & Brain/MRI Visualization
- **Objectives:** full C8, full C9.
- **Dependencies:** Phase 10.
- **Acceptance Criteria:** C8 and C9's acceptance criteria.

### Phase 12 — Clinical Reports
- **Objectives:** full C10 (excluding the RAG-grounded general-information section's live wiring, which depends on Phase 13 — build the section as a clearly-labeled pending field until then, populated once Phase 13 lands; this is not a permanent placeholder, it is a sequencing note with a fully specified completion path in the very next phase).
- **Dependencies:** Phase 11.
- **Acceptance Criteria:** C10's acceptance criteria for the structural/numeric sections; general-information section acceptance criteria finalized at end of Phase 13.

### Phase 13 — Medical RAG
- **Objectives:** full C11; complete the deferred report section from Phase 12.
- **Dependencies:** Phase 12, D7 embeddings/reranker/LLM ABCs (created here if not already from Phase 5).
- **Acceptance Criteria:** C11's acceptance criteria; C10's report generator now produces a fully populated, cited general-information section.

### Phase 14 — Universal AI Assistant
- **Objectives:** full C12; complete the deferred Medical Vault RAG-query integration from Phase 5.
- **Dependencies:** Phase 13, Phase 5.
- **Acceptance Criteria:** C12's acceptance criteria, including the critical scope-safety adversarial test suite; C3's "ask the assistant about my documents" acceptance criterion now verified end-to-end.

### Phase 15 — Doctor/Hospital Discovery
- **Objectives:** full C13.
- **Dependencies:** Phase 14 (not strictly required technically, but sequenced after the assistant so discovery results can optionally be summarized by it later; core discovery itself only needs Phase 16's Map integration, so Phases 15/16 may be implemented together).
- **Acceptance Criteria:** C13's acceptance criteria.

### Phase 16 — Map Integration
- **Objectives:** full C14 (implemented alongside/just before Phase 15 in practice).
- **Dependencies:** Phase 4 (needs patient location data).
- **Acceptance Criteria:** C14's acceptance criteria.

### Phase 17 — Appointments
- **Objectives:** full C15.
- **Dependencies:** Phase 4.
- **Acceptance Criteria:** C15's acceptance criteria.

### Phase 18 — Follow-ups & Reminders
- **Objectives:** full C16; wires the Phase 9 Risk Engine's follow-up creation call.
- **Dependencies:** Phase 9, Phase 17.
- **Acceptance Criteria:** C16's acceptance criteria.

### Phase 19 — Notifications
- **Objectives:** full C17, including finalizing real (non-stub) provider wiring for email/push/SMS that earlier phases depended on the ABC for.
- **Dependencies:** Phase 18.
- **Acceptance Criteria:** C17's acceptance criteria; retroactively confirm Phase 2's password-reset email and Phase 9/21's risk-alert notification now use the real provider.

### Phase 20 — Analytics
- **Objectives:** full C18.
- **Dependencies:** Phases 8, 9, 6, 17, 18 (needs data from all of these to aggregate).
- **Acceptance Criteria:** C18's acceptance criteria.

### Phase 21 — Multilingual Support
- **Objectives:** full C19, retrofitted across C1 (preferred_language), C10 (report localization), C12 (assistant language), C17 (notification templates).
- **Dependencies:** Phase 20 (sequenced last among content-bearing phases so all string surfaces exist to localize).
- **Acceptance Criteria:** C19's acceptance criteria.

### Phase 22 — Voice
- **Objectives:** full C20.
- **Dependencies:** Phase 14, Phase 21.
- **Acceptance Criteria:** C20's acceptance criteria.

### Phase 23 — Security Hardening
- **Objectives:** full D1 pass across the entire codebase — rate limiting rollout on every router, CORS lockdown, secrets-management audit, penetration-style review of file upload/path handling, refresh-token reuse detection, encryption-at-rest confirmation in deployment config.
- **Dependencies:** all functional phases (1–22).
- **Acceptance Criteria:** D1's checklist fully implemented and verified; a security-focused test pass added to `tests/api/test_security.py` covering rate-limit triggering, CORS rejection of disallowed origins, path-traversal payloads, oversized-file rejection, SQLi-shaped input rejection (defense-in-depth confirmation even though the ORM already prevents it).

### Phase 24 — Testing Completion
- **Objectives:** fill any coverage gaps against Part F's full matrix; finalize the mandatory patient-isolation and assistant-scope adversarial suites; add E2E workflow tests.
- **Dependencies:** Phase 23.
- **Acceptance Criteria:** Part F's every row has passing, CI-enforced tests; release-blocking suites (patient isolation, assistant scope) are green.

### Phase 25 — Production Readiness
- **Objectives:** deployment configuration (Dockerfiles for API + worker, environment templates), observability dashboards wired to the D6 metrics endpoint, backup/restore runbook for PostgreSQL and object storage, load testing of the inference path, final review of the Feature Completeness Matrix (Part I) confirming every row is no longer `PLANNED` but implemented and tested.
- **Dependencies:** Phase 24.
- **Acceptance Criteria:** the platform can be deployed from a clean environment using only `.env` configuration and documented infra steps; Part I's matrix is fully reviewed with implementation status updated per row.


---

# PART H — FRONTEND CONTRACT SUMMARY (brief §45)

The backend guarantees an API for every listed frontend surface. This table maps each expected frontend area to its backing module(s) and primary endpoints, so frontend work can proceed in parallel without backend ambiguity.

| Frontend Area | Backing Module(s) | Primary Endpoints |
|---|---|---|
| Authentication | C1 | `/auth/*`, `/users/me` |
| Patient Dashboard | C2, C5, C6, C7, C9, C10, C15, C16, C17, C18 | `/patients/me/dashboard`, plus nested resources |
| Doctor Dashboard | C2, C4, C5, C6, C7, C10, C15, C16, C18 | `/doctors/me/patients`, `/patients/{id}`, `/mri`, `/predictions`, `/reports` |
| Radiologist Dashboard | C4, C5, C7, C9, C10, C18 | `/mri/studies` (worklist filter), `/xai`, `/brain`, `/reports`, `/analytics/radiologist/me/workload` |
| Lab Technician Dashboard | C4, C18 | `/lab/scan-orders`, `/mri/studies`, `/analytics/lab/me/workload` |
| Medical Vault | C3 | `/medical-vault/items*` |
| MRI Viewer | C4, C9 | `/mri/images/{id}/file`, `/brain/{study_id}/slices` |
| Prediction Results | C5, C6 | `/predictions/{id}` |
| XAI | C7, C8 | `/xai/*` |
| 3D Brain Viewer | C9 | `/brain/{study_id}/visualization` |
| Clinical Reports | C10 | `/reports/*` |
| Analytics | C18 | `/analytics/*` |
| Appointments | C15 | `/appointments/*`, `/providers/{id}/slots` |
| Doctor Discovery | C13 | `/providers/nearby` |
| Hospital Discovery | C13 | `/hospitals/*` |
| Notifications | C17 | `/notifications/*` |
| Universal AI Assistant | C12, C20 | `/assistant/conversations/*` |
| Profile | C1, C2 | `/users/me`, `/patients/{id}` |
| Settings | C1, C17, C19 | `/users/me`, `/users/me/notification-preferences`, `/i18n/{lang}/strings` |

No frontend-required capability listed in brief §45 lacks a backing API in this document.

---

# PART I — FEATURE COMPLETENESS MATRIX

Status column starts at `PLANNED` for every row per the brief's requirement; updated during Phase 25 review.

| # | Feature | Module | Backend Component | DB Component | API | Frontend Dependency | External Integration | Security Requirement | Test Requirement | Phase | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Registration/Login/Token refresh | C1 | AuthService | users, refresh_tokens | /auth/* | Auth screens | Notification (reset email) | Password hashing, rate limit | Auth flow tests | 2 | PLANNED |
| 2 | Role-specific profiles | C1 | AuthService | *_profiles | /users/me | Profile screens | — | RBAC | Field validation tests | 2 | PLANNED |
| 3 | RBAC permission engine | A4.2/C-all | PermissionEngine | doctor_patient_relationships | (cross-cutting) | (cross-cutting) | — | Resource-level auth | RBAC matrix tests | 3 | PLANNED |
| 4 | Doctor-patient relationship lifecycle | C2 | PatientService | doctor_patient_relationships | /patients/{id}/relationships | Doctor patient list | — | DOC-REL rule | Relationship tests | 3 | PLANNED |
| 5 | Patient profile & medical history | C2 | PatientService | patient_profiles, medical_history | /patients/{id}/medical-history | Patient Dashboard | — | PAT-OWN/DOC-REL | Isolation tests | 4 | PLANNED |
| 6 | Family history | C2 | PatientService | family_history | /patients/{id}/family-history | Patient Dashboard | — | PAT-OWN/DOC-REL | CRUD tests | 4 | PLANNED |
| 7 | Lifestyle information | C2 | PatientService | lifestyle_information | /patients/{id}/lifestyle | Patient Dashboard | — | PAT-OWN/DOC-REL | CRUD tests | 4 | PLANNED |
| 8 | Medications | C2 | PatientService | medications | /patients/{id}/medications | Patient/Doctor Dashboard | — | Doctor-write only | CRUD tests | 4 | PLANNED |
| 9 | Cognitive assessments | C2 | PatientService | cognitive_assessments | /patients/{id}/cognitive-assessments | Both dashboards | — | Doctor-write only | CRUD tests | 4 | PLANNED |
| 10 | Doctor patient search/list | C2 | PatientService | patient_profiles | /doctors/me/patients | Doctor Dashboard | — | DOC-REL | Search tests | 4 | PLANNED |
| 11 | Medical Vault upload/list/download/preview | C3 | VaultService | medical_vault_items | /medical-vault/items* | Vault UI | Storage | PAT-OWN | Upload/permission tests | 5 | PLANNED |
| 12 | Vault metadata/search/filter/tags | C3 | VaultService | medical_vault_items | /medical-vault/items | Vault UI | — | PAT-OWN | Filter tests | 5 | PLANNED |
| 13 | Vault sharing with clinicians | C3 | VaultService | vault_share_grants | /medical-vault/items/{id}/share | Vault UI | — | VAULT-GRANT | Grant/expiry tests | 5 | PLANNED |
| 14 | Vault RAG integration | C3, C11, C12 | VaultService, RAGService | patient_document_chunks | via /assistant | AI Assistant | Embeddings | PAT-OWN scoped retrieval | Vault-Q&A tests | 14 | PLANNED |
| 15 | MRI upload (DICOM/PNG/JPG) | C4 | MRIService | mri_studies, mri_images | /mri/studies*, /mri/images/{id} | MRI upload UI | Storage | File validation | Format/size/traversal tests | 6 | PLANNED |
| 16 | Image quality validation | C4 | MRIService | mri_images | (embedded) | Upload UI feedback | — | — | Quality check tests | 6 | PLANNED |
| 17 | 2D vs series distinction | C4/A3.6 | MRIService | mri_studies.classification_strategy | (embedded) | MRI viewer | — | — | Strategy assignment tests | 6 | PLANNED |
| 18 | ModelLoader (existing EfficientNet-B3) | A3.3 | ModelLoader | model_versions | (internal) | — | — | Startup validation | Golden-output tests | 7 | PLANNED |
| 19 | PreprocessingService (config-driven) | A3.4 | PreprocessingService | — | (internal) | — | — | Config validation | Contract conformance tests | 7 | PLANNED |
| 20 | Inference engine | C5 | InferenceService | — | (internal) | — | — | Thread safety | Concurrency tests | 7 | PLANNED |
| 21 | Prediction persistence & history | C5 | PredictionService | predictions, prediction_probabilities | /predictions/*, /patients/{id}/predictions | Prediction Results UI | — | PAT-OWN/DOC-REL/RAD-ASSIGN | Persistence tests | 8 | PLANNED |
| 22 | Risk engine (deterministic) | C6 | RiskEngine | risk_assessments | (embedded in prediction) | Prediction Results UI | — | Non-LLM enforcement | Table-driven threshold tests | 9 | PLANNED |
| 23 | High-risk alert dispatch | C6/C21 | risk_alert_dispatch job | risk_alerts | /patients/{id}/risk-alerts | Risk Alert UI | Notification, Maps (best-effort) | Idempotency | E2E alert tests | 9/19 | PLANNED |
| 24 | Grad-CAM XAI | C7 | GradCAMService/XAIService | xai_results | /xai/predictions/{id} | XAI UI | — | Target-layer verification | Layer/heatmap tests | 10 | PLANNED |
| 25 | Anatomical region tiered analysis | C8 | AnatomicalMappingService | xai_regions | (embedded in xai) | XAI/Brain UI | — | is_estimated honesty | Tier-selection tests | 11 | PLANNED |
| 26 | 3D brain visualization | C9 | BrainVizService | brain_visualizations | /brain/{id}/visualization | 3D Viewer | — | PAT-OWN/DOC-REL/RAD-ASSIGN | Overlay contract tests | 11 | PLANNED |
| 27 | MRI slice viewer (axial/coronal/sagittal) | C9 | BrainVizService | mri_images | /brain/{id}/slices | Slice Viewer | — | Same as above | Slice ordering tests | 11 | PLANNED |
| 28 | Clinical report generation/edit/finalize/PDF | C10 | ReportService | clinical_reports | /reports/* | Report UI | — | Draft hidden from patient | Lifecycle tests | 12 | PLANNED |
| 29 | Medical RAG ingestion/retrieval | C11 | RAGService | rag_documents, rag_chunks | /rag/* | (internal + Assistant) | Embeddings, Reranker | Public-only corpus | Ingestion/retrieval tests | 13 | PLANNED |
| 30 | Universal AI Assistant (scope-aware) | C12 | AssistantService/Orchestrator | ai_conversations, ai_chat_messages | /assistant/* | Assistant chat UI | LLM | Scope resolver + tool re-checks | Adversarial scope tests | 14 | PLANNED |
| 31 | Patient AI assistant question coverage | C12.1 | (same) | (same) | (same) | (same) | LLM | PAT-OWN | Answer-type tests | 14 | PLANNED |
| 32 | Doctor AI assistant question coverage | C12.1 | (same) | (same) | (same) | (same) | LLM | DOC-REL | Scope tests | 14 | PLANNED |
| 33 | Radiologist AI assistant question coverage | C12.1 | (same) | (same) | (same) | (same) | LLM | RAD-ASSIGN | Scope tests | 14 | PLANNED |
| 34 | Lab Technician AI assistant question coverage | C12.1 | (same) | (same) | (same) | (same) | LLM | LAB-ASSIGN | Scope tests | 14 | PLANNED |
| 35 | Doctor/Hospital discovery (50km, live) | C13 | DiscoveryService | hospitals (cache) | /providers/nearby | Discovery UI | Maps/Places | Radius cap | Live-data/degradation tests | 15 | PLANNED |
| 36 | Map integration (geocode/reverse/places/directions) | C14 | MapService | hospitals | /maps/* | Map component | Mapbox (or equiv.) | Provider swap safety | Provider-swap tests | 16 | PLANNED |
| 37 | Doctor availability & slot booking | C15 | AppointmentService | doctor_availability, appointments | /appointments/*, /providers/{id}/slots | Appointment UI | — | Double-booking prevention | Concurrency tests | 17 | PLANNED |
| 38 | Appointment cancel/reschedule/status | C15 | AppointmentService | appointments | /appointments/{id}/* | Appointment UI | — | PAT-OWN/DOC-REL | Lifecycle tests | 17 | PLANNED |
| 39 | Follow-up tracking | C16 | FollowUpService | follow_ups | /patients/{id}/followups | Follow-up UI | — | PAT-OWN/DOC-REL | Sweep tests | 18 | PLANNED |
| 40 | Reminders (appointment/med/MRI/cognitive) | C16 | FollowUpService | reminders | /patients/{id}/reminders | Reminder UI | Notifications | PAT-OWN | Dispatch timing tests | 18 | PLANNED |
| 41 | Notification delivery (push/email/SMS) | C17 | NotificationService | notifications | /notifications/* | Notification UI | Push/Email/SMS providers | Critical-priority override | Delivery tests | 19 | PLANNED |
| 42 | Patient analytics (trend/timeline) | C18 | AnalyticsService | (aggregate views) | /analytics/patient/{id}/trend | Patient Analytics UI | — | PAT-OWN/DOC-REL | Aggregation tests | 20 | PLANNED |
| 43 | Doctor analytics | C18 | AnalyticsService | (aggregate views) | /analytics/doctor/me/patients | Doctor Analytics UI | — | Own-scope only | Aggregation tests | 20 | PLANNED |
| 44 | Radiologist analytics | C18 | AnalyticsService | (aggregate views) | /analytics/radiologist/me/workload | Radiologist Analytics UI | — | Own-scope only | Aggregation tests | 20 | PLANNED |
| 45 | Lab Technician analytics | C18 | AnalyticsService | (aggregate views) | /analytics/lab/me/workload | Lab Analytics UI | — | Own-scope only | Aggregation tests | 20 | PLANNED |
| 46 | Multilingual UI/AI/notifications (en/hi/mr) | C19 | I18nService | users.preferred_language | /i18n/{lang}/strings | All UI | LLM (native multilingual gen) | — | Bundle completeness tests | 21 | PLANNED |
| 47 | Voice input (STT) | C20 | STT provider | ai_chat_messages.audio_storage_path | /assistant/conversations/{id}/voice-messages | Voice UI | STT provider | SELF | Transcription tests | 22 | PLANNED |
| 48 | Voice output (TTS) | C20 | TTS provider | (same) | /assistant/messages/{id}/audio | Voice UI | TTS provider | SELF | Synthesis tests | 22 | PLANNED |
| 49 | Full security hardening pass | D1 | (cross-cutting) | — | (cross-cutting) | — | — | All of D1 | Security test suite | 23 | PLANNED |
| 50 | Complete test coverage & CI gates | Part F | — | — | — | — | — | — | (self) | 24 | PLANNED |
| 51 | Production deployment readiness | Part K | — | — | — | — | — | — | Load/backup tests | 25 | PLANNED |
| 52 | Audit logging (append-only) | D2 | AuditLogger | audit_logs | /users/me/audit-log | (transparency view) | — | Append-only DB grant | Audit-emission tests | 2 (started), all phases | PLANNED |
| 53 | Provider abstraction (LLM/Embed/Rerank/STT/TTS/Maps/Storage/Notify) | D7 | (per capability) | — | — | — | (per capability) | Swap-without-rewrite | Provider-swap tests | 5/13/16/19/22 | PLANNED |


---

# PART J — REQUIREMENT TRACEABILITY MATRIX

Maps each original brief section to its realization, so no requirement can be silently lost during implementation.

| Brief § | Original Requirement | Feature(s) | Backend Module | API | DB Entity | Service | Frontend Dependency | Test |
|---|---|---|---|---|---|---|---|---|
| §1 | Unified platform, not just a classifier | All modules | All of Part C | All routers | All entities | All services | All dashboards | E2E suite |
| §2 | Reuse existing EfficientNet-B3, no retrain | #18-20 | A3.3, C5 | (internal) | model_versions | ModelLoader, InferenceService | — | Golden-output tests |
| §3 | Preserve exact preprocessing | #19 | A3.4 | (internal) | model_versions.preprocessing_config | PreprocessingService | — | Contract conformance tests |
| §4 | No Flask reuse, new FastAPI | Architectural constraint A2.3 | entire `app/` tree | — | — | — | — | Code-review/CI import-scan for legacy references |
| §5 | Complete FastAPI backend | Architecture | A5, A6, D1-D9 | all | all | all | — | Full test suite |
| §6 | Four roles, no receptionist/admin dashboard | #2 | A4.1 | /users/me | users.role | AuthService | Role-specific dashboards only | RBAC tests confirm absence of admin routes |
| §7 | Role-specific access, strict RBAC | #3 | A4.2 | (cross-cutting) | doctor_patient_relationships, vault_share_grants | PermissionEngine | — | RBAC matrix tests |
| §8 | Patient Dashboard content | #5-10, 21-45 | C2, C3, C5-C10, C13, C15-C18 | /patients/me/dashboard + nested | (many) | (many) | Patient Dashboard | Dashboard aggregation tests |
| §9 | Medical Vault + RAG Q&A | #11-14 | C3, C11, C12 | /medical-vault/*, /assistant/* | medical_vault_items, patient_document_chunks | VaultService, RAGService, AssistantService | Vault UI, Assistant UI | Vault-Q&A tests |
| §10 | Doctor Dashboard content | #4, 15-45 (doctor-scoped) | C2, C4-C10, C15-C18 | (doctor-scoped views) | (many) | (many) | Doctor Dashboard | Doctor workflow tests |
| §11 | Radiologist Dashboard, imaging-centric | #15-27, 44 | C4, C5, C7, C9, C10, C18 | /mri, /predictions, /xai, /brain, /reports, /analytics/radiologist | mri_studies (assigned) | MRIService, XAIService, BrainVizService | Radiologist Dashboard | RAD-ASSIGN scope tests |
| §12 | Lab Technician Dashboard, workflow-focused | #15, 45 | C4, C18 | /lab/scan-orders, /mri | scan_orders | MRIService | Lab Dashboard | LAB-ASSIGN scope tests |
| §13 | Full MRI pipeline, format distinction | #15-17 | C4, A3.6 | /mri/* | mri_studies, mri_images | MRIService | MRI Upload UI | Format/strategy tests |
| §14 | AI prediction engine, LLM never classifies | #18-21 | C5, A3.5 | /predictions/* | predictions, prediction_probabilities | PredictionService | Prediction Results UI | Golden-output + static LLM-absence check |
| §15 | Deterministic risk engine | #22 | C6 | (embedded) | risk_assessments | RiskEngine | Risk UI | Threshold table tests |
| §16 | Explainable AI (Grad-CAM) | #24 | C7 | /xai/* | xai_results | XAIService | XAI UI | Layer/heatmap tests |
| §17 | Anatomical region analysis, no fabrication | #25 | C8 | (embedded) | xai_regions | AnatomicalMappingService | XAI/Brain UI | Tier-selection tests |
| §18 | 3D brain visualization + slice viewer | #26-27 | C9 | /brain/* | brain_visualizations, mri_images | BrainVizService | 3D Viewer, Slice Viewer | Overlay contract tests |
| §19 | Clinical report generator, full lifecycle | #28 | C10 | /reports/* | clinical_reports | ReportService | Report UI | Lifecycle tests |
| §20 | Medical RAG, extensible ingestion | #29 | C11 | /rag/* | rag_documents, rag_chunks | RAGService | (internal) | Ingestion/retrieval tests |
| §21 | Universal scope-aware AI assistant | #30 | C12, A4.3 | /assistant/* | ai_conversations, ai_chat_messages | AssistantService | Assistant chat UI (icon-triggered) | Adversarial scope tests |
| §22 | Patient AI assistant scope | #31 | C12.1 | /assistant/* | (same) | (same) | Assistant UI | PAT-OWN scope tests |
| §23 | Doctor AI assistant scope | #32 | C12.1 | /assistant/* | (same) | (same) | Assistant UI | DOC-REL scope tests |
| §24 | Radiologist AI assistant scope | #33 | C12.1 | /assistant/* | (same) | (same) | Assistant UI | RAD-ASSIGN scope tests |
| §25 | Lab Technician AI assistant scope | #34 | C12.1 | /assistant/* | (same) | (same) | Assistant UI | LAB-ASSIGN scope tests |
| §26 | Grounded general medical Q&A | #29-34 | C11, C12.1 | /assistant/*, /rag/* | rag_chunks | RAGService, AssistantService | Assistant UI | Citation-presence tests |
| §27 | Doctor/hospital discovery, live data, 50km | #35 | C13 | /providers/nearby | hospitals | DiscoveryService | Discovery UI | Live-data/no-fabrication tests |
| §28 | Map integration (Mapbox/equiv) | #36 | C14 | /maps/* | hospitals | MapService | Map component | Provider-swap tests |
| §29 | Appointment system | #37-38 | C15 | /appointments/* | appointments, doctor_availability | AppointmentService | Appointment UI | Double-booking tests |
| §30 | Follow-up management | #39 | C16 | /patients/{id}/followups | follow_ups | FollowUpService | Follow-up UI | Sweep tests |
| §31 | Role-appropriate analytics | #42-45 | C18 | /analytics/* | (aggregate views) | AnalyticsService | Analytics UI (per role) | Aggregation/scope tests |
| §32 | Multilingual (en/hi/mr) | #46 | C19 | /i18n/*, /users/me | users.preferred_language | I18nService | All UI | Bundle completeness tests |
| §33 | Voice (STT/TTS), provider-abstracted | #47-48 | C20, D7 | /assistant/*/voice-messages | (assistant tables) | STT/TTS providers | Voice UI | Provider-swap + transcription tests |
| §34 | Emergency/high-risk alert workflow | #23 | C21, C6, C13, C15, C17 | /patients/{id}/risk-alerts | risk_alerts | risk_alert_dispatch job | Risk Alert UI | E2E alert workflow tests |
| §35 | Complete relational PostgreSQL schema | Part B | Part B | — | all 30+ entities | — | — | Migration round-trip tests |
| §36 | Security (auth, RBAC, file, injection, rate limit, CORS, secrets, encryption) | #49 | D1 | (cross-cutting) | — | — | — | Security test suite |
| §37 | Audit logging | #52 | D2 | /users/me/audit-log | audit_logs | AuditLogger | (transparency view) | Audit-emission tests |
| §38 | File storage abstraction | (supports many) | D3 | (internal) | — | FileStorage providers | — | Provider-swap tests |
| §39 | Notifications, provider-abstracted | #41 | C17, D7 | /notifications/* | notifications | NotificationService | Notification UI | Delivery/provider-swap tests |
| §40 | Background jobs | (supports many) | D4 | (internal) | (job-status fields) | job tasks | (polling UI where relevant) | Job idempotency/retry tests |
| §41 | Full API design, versioned | Part E | all routers | /api/v1/* | — | — | — | OpenAPI completeness check |
| §42 | Standardized error handling | (cross-cutting) | D5 | (cross-cutting) | — | — | — | Error-envelope tests |
| §43 | Observability | (cross-cutting) | D6 | /health/*, /metrics | — | — | — | Health-check tests |
| §44 | Testing, especially patient isolation & assistant scope | Part F | tests/ | — | — | — | — | (self) — release-blocking suites |
| §45 | Frontend contract | Part H | all | all | all | all | all dashboards | (covered by API tests) |
| §46 | LLM/embeddings/reranker/STT/TTS/maps/storage/notifications provider abstraction | #53 | D7 | — | — | provider ABCs | — | Provider-swap tests per capability |
| §47 | LLM never classifies dementia | Architectural constraint A2.5 | C5, C6 | /predictions/*, embedded risk | predictions | PredictionService, RiskEngine | — | Static LLM-absence check in these modules |
| §48 | Medical safety, disclaimers, human review | D8 | C10, C12 | /reports/*, /assistant/* | clinical_reports.report_body | ReportService, AssistantService | Report UI, Assistant UI | Disclaimer-presence tests |
| §49 | Clean Architecture / SOLID / DI | D9 | entire `app/` tree | — | — | — | — | Architectural lint/import-direction CI check |
| §50 | Dependency-aware phased roadmap | Part G | — | — | — | — | — | — |
| §51 | Antigravity-ready, unambiguous spec | entire document | — | — | — | — | — | — |
| §52 | Feature completeness matrix | Part I | — | — | — | — | — | — |
| §53 | Requirement traceability matrix | Part J (this table) | — | — | — | — | — | — |
| §54 | Final file structure | A6 | — | — | — | — | — | — |
| §55 | No omitted feature, full blueprint | entire document | — | — | — | — | — | — |

Every row above resolves to a `PLANNED`-status entry in Part I; no brief section is without a corresponding row.


---

# PART K — APPENDICES

## K1. Environment Variables (`.env.example` contents)

```bash
# Core
ENVIRONMENT=development                 # development|staging|production
APP_SECRET_KEY=                         # JWT signing key, from secrets manager in production
DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/dementia_platform
REDIS_URL=redis://localhost:6379/0

# Auth
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# Model / Inference
MODEL_ARTIFACT_DIR=./model
INFERENCE_DEVICE=auto                   # auto|cpu|cuda
INFERENCE_MAX_CONCURRENCY=4
AUTO_PREDICT_ON_UPLOAD=true

# Storage
STORAGE_PROVIDER=local                  # local|s3
S3_BUCKET=
S3_REGION=
LOCAL_STORAGE_ROOT=./storage

# LLM / RAG stack (provider-abstracted, D7)
LLM_PROVIDER=
EMBEDDING_PROVIDER=
RERANKER_PROVIDER=
VECTOR_DIM=                             # must match EmbeddingProvider output dimension

# Voice
STT_PROVIDER=
TTS_PROVIDER=

# Maps
MAPS_PROVIDER=mapbox
MAPS_API_KEY=
DISCOVERY_RADIUS_KM_DEFAULT=50
DISCOVERY_RADIUS_KM_MAX=50

# Notifications
PUSH_PROVIDER=
EMAIL_PROVIDER=
SMS_PROVIDER=

# Security
CORS_ALLOWED_ORIGINS=
RATE_LIMIT_DEFAULT_PER_MINUTE=60
RATE_LIMIT_AUTH_PER_MINUTE=10
RATE_LIMIT_ASSISTANT_PER_MINUTE=20

# Localization
SUPPORTED_LANGUAGES=en,hi,mr
DEFAULT_LANGUAGE=en
```

## K2. Configuration Keys Requiring Clinical Stakeholder Review (not purely engineering decisions)

- `RISK_THRESHOLDS` (C6) — base risk per class, confidence-escalation cutoffs.
- `HIGH_RISK_CLASSES_FOR_ALERT` (C6/C21) — which classes trigger the alert workflow.
- Follow-up interval defaults (C16) — recommended re-scan/re-assessment cadences per risk level.
- Vault file size/type whitelist (C3) — per medical-document category.
- MRI quality-check thresholds (C4) — minimum resolution, corruption detection sensitivity.

These are represented as configuration (env vars, or a DB-backed `clinical_config` table for values that must change without a redeploy) precisely so they can be revised by clinical stakeholders without an engineering change — per brief §15's explicit requirement that thresholds be "explicitly configurable and documented."

## K3. Glossary

| Term | Meaning in this document |
|---|---|
| ABC | Abstract Base Class — Python's mechanism for defining a provider interface (D7) |
| Antigravity | The downstream AI coding agent that will consume this document to implement the system |
| Grad-CAM | Gradient-weighted Class Activation Mapping, the XAI technique used (C7) |
| RAG | Retrieval-Augmented Generation (C11) |
| RBAC | Role-Based Access Control (A4) |
| Scope-aware | The AI assistant's property of only ever retrieving data the asking user is authorized to see (A4.3, C12) |
| `is_estimated` | Flag on `xai_regions` distinguishing coarse 2D-slice approximation from true volumetric atlas registration (C8) |
| DoD (Definition of Done) for a Phase | The "Acceptance Criteria" line in that phase's entry in Part G |

## K4. Document Maintenance

This `IMPLEMENTATION.md` is the authoritative source of truth for the build. If Antigravity discovers, during implementation, that a requirement in this document is technically infeasible as written (e.g., a specific provider limitation), the correct action is to update this document with the revised approach and rationale — not to silently deviate from it. Any such change must preserve every original feature's presence in Part I and Part J; only the *implementation approach* for a feature may be revised, never the feature's existence.

---

*End of IMPLEMENTATION.md — every section of the original 55-part specification is represented in Parts A–K above, with zero intentionally unimplemented features, zero placeholders without a fully specified production path, and full traceability from requirement to database entity, service, API, and test.*
