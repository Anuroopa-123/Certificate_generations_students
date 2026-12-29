export interface User {
  id: string | number;
  name: string;
  email: string;
  role: 'superadmin' | 'admin';
  designation: string;
  phone?: string;
  signature_title?: string;
  signature_image?: string;
  created_at?: string;
}

export interface Instructor {
  id: string | number;
  name: string;
  designation?: string;
}

export interface ProgramDuration {
  id: string | number;
  label: string;
  sort_order: number;
  is_active: boolean;
}

export type LetterType = 'offer_training' | 'offer_stipend' | 'experience';

export interface Letter {
  id: string | number;
  letter_number: string;
  verification_token: string;
  letter_type: LetterType;
  student_name: string;
  student_email?: string;
  college_name?: string;
  program_name: string;
  duration_label: string;
  start_date: string;
  end_date?: string;
  issue_date: string;
  stipend_amount?: string;
  stipend_cycle?: string;
  instructor_name?: string;
  performance_summary?: string;
  status: 'valid' | 'revoked';
  issued_by: string | number;
  issued_by_name?: string;
  issued_by_role?: string;
  created_at: string;
  updated_at?: string;
}

export interface LetterStats {
  total: number;
  offer_training: number;
  offer_stipend: number;
  experience: number;
}

export interface Certificate {
  id: string | number;
  certificate_number: string;
  verification_token: string;
  student_name: string;
  student_email?: string;
  program_name: string;
  certificate_type: '1 Week Internship' | '2 Weeks Internship' | '1 Month Internship' | '6 Months Internship' | string;
  instructor_name?: string;
  issue_date: string;
  completion_date: string;
  status: 'valid' | 'revoked' | 'expired';
  pdf_path?: string;
  issued_by: string | number;
  issued_by_name?: string;
  issued_by_role?: string;
  download_count: number;
  max_downloads: number;
  notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface VerificationResult {
  verified: boolean;
  document_kind?: 'certificate' | 'letter';
  certificate?: Certificate;
  letter?: Letter;
  signatories: Array<{
    name: string;
    email?: string;
    system_role?: string;
    role: string;
    signature_title?: string;
    signature_image?: string | null;
    organization: string;
    status: string;
  }>;
  contacts?: Array<{
    name: string;
    role: string;
    system_role?: string;
    email: string;
  }>;
  download_status?: {
    current_count: number;
    max_allowed: number;
    remaining_downloads: number;
    is_limit_reached: boolean;
  };
  issuer: {
    organization: string;
    tagline: string;
    verification_seal: string;
  };
}

export interface DashboardStats {
  total: number;
  valid: number;
  totalDownloads: number;
  limitReached: number;
  pendingRequests: number;
  typeBreakdown: Array<{ certificate_type: string; count: string | number }>;
  recentActivity: Certificate[];
}

export interface ResetRequest {
  id: string | number;
  certificate_id: string | number;
  student_name: string;
  student_email?: string;
  certificate_number: string;
  program_name?: string;
  certificate_type?: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  download_count?: number;
  max_downloads?: number;
  resolved_by_name?: string;
  created_at: string;
}
