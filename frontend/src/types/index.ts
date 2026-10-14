// ─── Authentication ────────────────────────────────────────────────────────
export type UserRole = 'PATIENT' | 'DOCTOR' | 'RADIOLOGIST' | 'LAB_TECHNICIAN';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  preferred_language: string;
  is_verified: boolean;
  patient_profile?: PatientProfile;
  doctor_profile?: DoctorProfile;
  radiologist_profile?: RadiologistProfile;
  lab_technician_profile?: LabTechnicianProfile;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

// ─── Profiles ─────────────────────────────────────────────────────────────
export interface PatientProfile {
  id: string;
  date_of_birth?: string;
  gender?: string;
  phone?: string;
  blood_type?: string;
  height_cm?: number;
  weight_kg?: number;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  address?: string;
}

export interface DoctorProfile {
  id: string;
  license_number: string;
  specialty: string;
  hospital_affiliation?: string;
  years_of_experience?: number;
  designation?: string;
  phone?: string;
}

export interface RadiologistProfile {
  id: string;
  license_number: string;
  specialty: string;
  hospital_affiliation?: string;
  phone?: string;
}

export interface LabTechnicianProfile {
  id: string;
  employee_id: string;
  department?: string;
  lab_name?: string;
  phone?: string;
}

// ─── MRI ──────────────────────────────────────────────────────────────────
export type MRIStudyType = 'T1' | 'T2' | 'FLAIR' | 'DWI' | 'OTHER';
export type MRIStatus = 'PENDING' | 'UPLOADED' | 'PREPROCESSING' | 'READY' | 'FAILED';

export interface MRIStudy {
  id: string;
  patient_id: string;
  study_date: string;
  study_type: MRIStudyType;
  status: MRIStatus;
  notes?: string;
  image_count?: number;
  images?: MRIImage[];
}

export interface MRIImage {
  id: string;
  study_id: string;
  filename: string;
  sequence_index: number;
  file_url?: string;
  width?: number;
  height?: number;
}

// ─── Prediction ───────────────────────────────────────────────────────────
export type DementiaClass = 'NonDemented' | 'VeryMildDemented' | 'MildDemented' | 'ModerateDemented';
export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export interface PredictionProbabilities {
  NonDemented: number;
  VeryMildDemented: number;
  MildDemented: number;
  ModerateDemented: number;
}

export interface Prediction {
  id: string;
  study_id: string;
  mri_image_id: string;
  predicted_class: DementiaClass;
  predicted_class_index: number;
  confidence: number;
  probabilities?: PredictionProbabilities;
  inference_timestamp: string;
  risk_assessment?: RiskAssessment;
}

export interface RiskAssessment {
  id?: string;
  risk_level: RiskLevel;
  risk_score: number;
  reason?: string;
  follow_up_recommendation?: string;
  urgency_recommendation?: string;
}

// ─── XAI ──────────────────────────────────────────────────────────────────
export interface XAIResult {
  id: string;
  prediction_id: string;
  method: string;
  target_class: string;
  overlay_url?: string;
  heatmap_url?: string;
  confidence_of_explanation?: number;
  regions?: AnatomicalRegion[];
}

export interface AnatomicalRegion {
  id: string;
  region_name: string;
  importance_score: number;
  description?: string;
  is_estimated: boolean;
  laterality?: string;
}

// ─── Brain Visualization ──────────────────────────────────────────────────
export interface BrainVisualization {
  study_id: string;
  prediction_id?: string;
  visualization_data?: Record<string, unknown>;
  regions?: AnatomicalRegion[];
}

export interface BrainSlice {
  sequence_index: number;
  slice_url: string;
  overlay_url?: string;
}

// ─── Report ───────────────────────────────────────────────────────────────
export type ReportStatus = 'DRAFT' | 'PENDING_REVIEW' | 'FINALIZED';

export interface ClinicalReport {
  id: string;
  patient_id: string;
  study_id?: string;
  prediction_id?: string;
  status: ReportStatus;
  report_body?: string;
  ai_generated_summary?: string;
  created_at: string;
  finalized_at?: string;
}

// ─── Medical Vault ────────────────────────────────────────────────────────
export type VaultCategory = 'MRI_SCAN' | 'CT_SCAN' | 'XRAY' | 'BLOOD_REPORT' | 'LAB_REPORT' | 'PRESCRIPTION' | 'DOCTOR_REPORT' | 'DISCHARGE_SUMMARY' | 'COGNITIVE_ASSESSMENT' | 'INSURANCE' | 'OTHER';

export interface VaultItem {
  id: string;
  patient_id: string;
  category: VaultCategory;
  name: string;
  description?: string;
  upload_date: string;
  document_date?: string;
  doctor_name?: string;
  hospital_name?: string;
  tags: string[];
  file_type: string;
  file_size_bytes?: number;
  file_url?: string;
}

// ─── AI Assistant ─────────────────────────────────────────────────────────
export interface AIConversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  message_count?: number;
}

export interface AIChatMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  language?: string;
}

// ─── Appointments ─────────────────────────────────────────────────────────
export type AppointmentStatus = 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type AppointmentType = 'CONSULTATION' | 'FOLLOW_UP' | 'MRI_REVIEW' | 'COGNITIVE_TEST';

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_datetime: string;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  notes?: string;
  duration_minutes: number;
  doctor_name?: string;
  patient_name?: string;
}

export interface FollowUp {
  id: string;
  patient_id: string;
  due_date: string;
  type: string;
  notes?: string;
  status: string;
}

// ─── Provider Discovery ───────────────────────────────────────────────────
export interface Provider {
  id: string;
  name: string;
  type: 'hospital' | 'clinic' | 'diagnostic_center';
  specialty?: string;
  specialties?: string[];
  address: string;
  city?: string;
  state?: string;
  phone?: string;
  website?: string;
  opening_hours?: string;
  latitude: number;
  longitude: number;
  distance_km?: number;
  rating?: number;
  source?: string;
  osm_id?: string;
}

// ─── Notifications ────────────────────────────────────────────────────────
export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';
export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'SMS' | 'PUSH';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read: boolean;
  priority: NotificationPriority;
  created_at: string;
  notification_type?: string;
}

// ─── Analytics ────────────────────────────────────────────────────────────
export interface PatientAnalytics {
  total_predictions: number;
  latest_risk_level?: RiskLevel;
  latest_confidence?: number;
  prediction_trend: PredictionTrendPoint[];
  risk_trend: RiskTrendPoint[];
  upcoming_appointments: number;
  vault_item_count: number;
}

export interface PredictionTrendPoint {
  date: string;
  class: DementiaClass;
  confidence: number;
}

export interface RiskTrendPoint {
  date: string;
  risk_score: number;
  risk_level: RiskLevel;
}

export interface DoctorAnalytics {
  total_patients: number;
  active_cases: number;
  high_risk_patients: number;
  predictions_this_month: number;
  patient_risk_distribution: Record<RiskLevel, number>;
}

export interface RadiologistAnalytics {
  studies_assigned: number;
  studies_pending: number;
  studies_completed: number;
  avg_completion_time_hours?: number;
}

export interface LabAnalytics {
  orders_total: number;
  orders_pending: number;
  orders_completed: number;
  orders_failed: number;
}

// ─── API Response Wrappers ─────────────────────────────────────────────────
export interface APIError {
  detail: string;
  code?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

// ─── Registration Forms ────────────────────────────────────────────────────
export interface PatientRegistration {
  email: string;
  password: string;
  confirm_password: string;
  full_name: string;
  role: 'PATIENT';
  date_of_birth?: string;
  gender?: string;
  phone?: string;
  blood_type?: string;
  height_cm?: number;
  weight_kg?: number;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}

export interface DoctorRegistration {
  email: string;
  password: string;
  confirm_password: string;
  full_name: string;
  role: 'DOCTOR';
  license_number: string;
  specialty: string;
  hospital_affiliation?: string;
  years_of_experience?: number;
  designation?: string;
  phone?: string;
}

export interface RadiologistRegistration {
  email: string;
  password: string;
  confirm_password: string;
  full_name: string;
  role: 'RADIOLOGIST';
  license_number: string;
  specialty: string;
  hospital_affiliation?: string;
  phone?: string;
}

export interface LabTechRegistration {
  email: string;
  password: string;
  confirm_password: string;
  full_name: string;
  role: 'LAB_TECHNICIAN';
  employee_id: string;
  department?: string;
  lab_name?: string;
  phone?: string;
}

export type RegistrationForm = PatientRegistration | DoctorRegistration | RadiologistRegistration | LabTechRegistration;

// ─── Patient Clinical Data ─────────────────────────────────────────────────
export interface MedicalHistory {
  id?: string;
  conditions: string[];
  surgeries: string[];
  allergies: string[];
  notes?: string;
}

export interface CognitiveAssessment {
  id: string;
  assessment_type: string;
  score: number;
  max_score: number;
  assessment_date: string;
  notes?: string;
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  start_date?: string;
  end_date?: string;
  prescribed_by?: string;
  is_active: boolean;
}

// ─── Misc UI ──────────────────────────────────────────────────────────────
export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
}

export interface NavItem {
  label: string;
  path: string;
  icon: string;
  badge?: number;
}
