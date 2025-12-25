
import React, { useState } from 'react';

const BACKEND_CODE = `from fastapi import FastAPI, UploadFile, File
import google.generativeai as genai
import json

app = FastAPI(title="ATS-Beater Prophet API")

# --- STEP 1: AI FACT EXTRACTION PROMPT ---
# Gemini acts as a forensic inspector extracting raw facts and identifying gaps.
STRICT_SYSTEM_PROMPT = """
# Role & Persona
You are "Prophet," a forensic Resume Parser. Your role is NOT to be a career coach. 
You act as a strict, objective data extraction engine for a cynical ATS auditing algorithm.

# Output Schema (Strict JSON)
{
  "meta_data": {
    "detected_language": "ar/en",
    "candidate_name": "String",
    "inferred_target_role": "String",
    "years_experience_estimated": Number
  },
  "raw_metrics": {
    "has_columns_tables": Boolean,
    "has_photo_graphics": Boolean,
    "has_creative_headers": Boolean,
    "total_bullet_points": Integer,
    "bullets_with_numbers": Integer,
    "weak_verbs_count": Integer,
    "missing_location_linkedin": Boolean
  },
  "keyword_analysis": {
    "hard_skills_found": ["String"],
    "missing_critical_skills": ["String list of 3-5 standard tools/skills expected for this role but NOT found"],
    "buzzwords_to_remove": ["String"]
  },
  "qualitative_feedback": {
    "executive_summary_critique": "String",
    "top_3_critical_errors": ["String"],
    "line_analysis": [{"original": "str", "issue": "str", "fix": "str"}]
  }
}
"""

# --- STEP 2: DETERMINISTIC CALCULATION (The Evil Executioner) ---
def calculate_deterministic_scores(data):
    # Initialize base scores
    overall = 100
    ats_health = 100
    impact = 100
    
    metrics = data.get("raw_metrics", {})
    keywords = data.get("keyword_analysis", {})

    # 1. Structural Penalties (ATS Parsing)
    if metrics.get("has_columns_tables"):
        ats_health -= 25
        overall -= 15
    if metrics.get("has_photo_graphics"):
        ats_health -= 20
        overall -= 10
    if metrics.get("has_creative_headers"):
        ats_health -= 15
        overall -= 5
    if metrics.get("missing_location_linkedin"):
        ats_health -= 10
        overall -= 5

    # 2. Keyword Gap Penalties (The Score Killer)
    missing_skills = keywords.get("missing_critical_skills", [])
    skill_penalty = min(24, len(missing_skills) * 4)
    impact -= skill_penalty
    overall -= skill_penalty

    # 3. Content Penalties
    total_bullets = metrics.get("total_bullet_points", 1)
    numbered_bullets = metrics.get("bullets_with_numbers", 0)
    
    if total_bullets > 0:
        ratio = numbered_bullets / total_bullets
        if ratio == 0:
            impact -= 25
            overall -= 15
        elif ratio < 0.3:
            impact -= 10
            overall -= 5

    weak_count = metrics.get("weak_verbs_count", 0)
    impact -= min(15, weak_count * 3)
    overall -= min(10, weak_count * 2)

    return {
        "overall_score": max(0, min(100, int(overall))),
        "ats_compatibility_score": max(0, min(100, int(ats_health))),
        "impact_score": max(0, min(100, int(impact))),
        "style_score": max(0, min(100, 100 - (weak_count * 5))),
        "brevity_score": 90 
    }

@app.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    # 1. Gemini extracts facts with Temperature 0.0
    # 2. Python executes the calculation logic
    # result = calculate_deterministic_scores(extracted_json)
    return {"status": "Evil Deterministic Engine Active"}
`;

export const CodeViewer: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(BACKEND_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700 overflow-hidden mt-12 shadow-2xl">
      <div className="flex items-center justify-between px-4 py-3 bg-slate-800/50 border-b border-slate-700">
        <div className="flex items-center space-x-2">
          <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
          <span className="text-sm font-semibold text-slate-300">FastAPI Deterministic Protocol (main.py)</span>
        </div>
        <button
          onClick={copyToClipboard}
          className="text-xs font-medium px-4 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 transition-all border border-slate-600"
        >
          {copied ? 'تم النسخ!' : 'نسخ كود الجلاد (Python)'}
        </button>
      </div>
      <div className="p-4 overflow-x-auto max-h-[600px] bg-[#0d1117] code-font">
        <pre className="text-[11px] text-slate-400 whitespace-pre leading-relaxed">
          <code>{BACKEND_CODE}</code>
        </pre>
      </div>
    </div>
  );
};
