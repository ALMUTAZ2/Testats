
export interface ApiResponse {
  message: string;
  timestamp: string;
  status: 'success' | 'error';
}

export interface RawExtraction {
  meta_data: {
    detected_language: string;
    candidate_name: string;
    inferred_target_role: string;
    years_experience_estimated: number;
  };
  raw_metrics: {
    has_columns_tables: boolean;
    has_photo_graphics: boolean;
    has_creative_headers: boolean;
    total_bullet_points: number;
    bullets_with_numbers: number;
    weak_verbs_count: number;
    soft_skills_stuffing: boolean;
    missing_location_linkedin: boolean;
  };
  summary_verdict: {
    headline: string;
    executive_summary: string;
  };
  line_by_line_analysis: {
    section: string;
    original_text: string;
    issue_type: string;
    severity: string;
    explanation: string;
    suggested_rewrite: string;
  }[];
  structural_audit: {
    issues_found: string[];
    is_parsable: boolean;
  };
  keyword_analysis: {
    hard_skills_found: string[];
    missing_critical_skills: string[];
    buzzwords_to_remove: string[];
  };
  action_plan: string[];
}

export interface ProphetAuditResponse {
  overall_score: number;
  ats_compatibility: number;
  content_impact: number;
  details: RawExtraction;
  meta_data: {
    candidate_name: string;
    inferred_role: string;
  };
}

// Added ScanResponse interface to fix 'exported member' errors in ScanSimulator.tsx
export interface ScanResponse {
  match_score: number;
  missing_skills: {
    hard_skills: string[];
    soft_skills: string[];
    tools: string[];
    certifications: string[];
  };
  recommendations: string[];
  tier: string;
}
