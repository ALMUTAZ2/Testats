
import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { ProphetAuditResponse, RawExtraction } from '../types.ts';

export const ResumeAuditor: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ProphetAuditResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Deterministic Scoring Engine (The Evil Executioner)
  const calculateStrictScore = (data: RawExtraction): Omit<ProphetAuditResponse, 'details'> => {
    let overall = 100;
    let ats_health = 100;
    let impact = 100;

    const metrics = data.raw_metrics;
    const keywords = data.keyword_analysis;

    // 1. Structural Penalties (ATS Parsing)
    if (metrics.has_columns_tables) {
        ats_health -= 25;
        overall -= 15;
    }
    if (metrics.has_photo_graphics) {
        ats_health -= 20;
        overall -= 10;
    }
    if (metrics.has_creative_headers) {
        ats_health -= 15;
        overall -= 5;
    }
    if (metrics.missing_location_linkedin) {
        ats_health -= 10;
        overall -= 5;
    }

    // 2. Keyword Gap Penalties (The Score Killer)
    const missing_skills = keywords.missing_critical_skills || [];
    const skill_penalty = Math.min(24, missing_skills.length * 4);
    impact -= skill_penalty;
    overall -= skill_penalty;

    // 3. Content Penalties
    const total_bullets = metrics.total_bullet_points || 0;
    const numbered_bullets = metrics.bullets_with_numbers || 0;
    
    if (total_bullets > 0) {
        const ratio = numbered_bullets / total_bullets;
        if (ratio === 0) {
            impact -= 25;
            overall -= 15;
        } else if (ratio < 0.3) {
            impact -= 10;
            overall -= 5;
        }
    } else {
        impact -= 30; // Severe penalty for no bullets
        overall -= 20;
    }

    const weak_count = metrics.weak_verbs_count || 0;
    impact -= Math.min(15, weak_count * 3);
    overall -= Math.min(10, weak_count * 2);

    /* Fix: include meta_data to satisfy Omit<ProphetAuditResponse, 'details'> */
    return { 
        overall_score: Math.max(0, Math.floor(overall)), 
        ats_compatibility: Math.max(0, Math.floor(ats_health)), 
        content_impact: Math.max(0, Math.floor(impact)),
        meta_data: {
            candidate_name: data.meta_data.candidate_name,
            inferred_role: data.meta_data.inferred_target_role
        }
    };
  };

  const handleAudit = async () => {
    if (!file) return alert("الرجاء اختيار ملف سيرة ذاتية أولاً");
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
      
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(file);
      });
      const base64Data = await base64Promise;
      const mimeType = file.type || 'application/pdf';

      const systemInstruction = `
# Role & Persona
You are "Prophet," a forensic Resume Parser and Data Extractor. Your role is NOT to be a career coach. Your role is to act as a strict, objective data extraction engine that feeds into a cynical ATS auditing algorithm (like Jobscan or Taleo).

# OBJECTIVE
Analyze the provided resume file and extract raw structural data, quantitative metrics, and content flaws. Do not calculate the final score yourself. Just report the raw boolean flags and counts accurately.

# 1. EXTRACTION RULES (Be Forensic)
- **Parsing Hazards:** Look closely for tables, invisible borders, icons, photos, or multi-column layouts. If found, mark them as TRUE.
- **Metric Counting:** Count the TOTAL number of bullet points in the Experience section. Then, count EXACTLY how many of them contain a specific number, percentage (%), or currency symbol ($).
- **Fluff Detection:** Scan for weak, passive verbs (e.g., "Responsible for", "Helped", "Worked on", "Assisted"). Count them.
- **Keyword Gap Analysis:** Identify at least 3-5 standard tools or skills expected for the candidate's inferred target role but NOT found in the resume. Be very strict.

# 2. OUTPUT SCHEMA (Strict JSON)
Return ONLY a valid JSON object. No markdown formatting. No introduction.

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
    "soft_skills_stuffing": Boolean,
    "missing_location_linkedin": Boolean
  },
  "summary_verdict": {
    "headline": "String",
    "executive_summary": "String"
  },
  "line_by_line_analysis": [
    {
      "section": "String",
      "original_text": "String",
      "issue_type": "String",
      "severity": "High/Medium",
      "explanation": "String",
      "suggested_rewrite": "String"
    }
  ],
  "structural_audit": {
    "issues_found": ["String"],
    "is_parsable": Boolean
  },
  "keyword_analysis": {
    "hard_skills_found": ["String"],
    "missing_critical_skills": ["String list of 3-5 missing critical tools/skills"],
    "buzzwords_to_remove": ["String"]
  },
  "action_plan": ["String"]
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{
          parts: [
            { inlineData: { data: base64Data, mimeType } },
            { text: "Perform forensic fact extraction. Focus on structural traps and missing critical skills. Temperature 0.0." }
          ]
        }],
        config: { 
            systemInstruction, 
            responseMimeType: "application/json",
            temperature: 0 
        }
      });

      const rawData = JSON.parse(response.text || "{}") as RawExtraction;
      const scores = calculateStrictScore(rawData);

      setResult({
        ...scores,
        details: rawData,
      });
    } catch (err: any) {
      console.error(err);
      setError("فشل محرك النبي (Prophet) في استخراج الأدلة الجنائية.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-2xl overflow-hidden mt-8 text-right" dir="rtl">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-700">
        <div className="flex items-center space-x-2 space-x-reverse">
          <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></div>
          <span className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">Forensic Protocol: Evil Deterministic V3 (Jobscan Synced)</span>
        </div>
        <div className="text-[9px] text-slate-500 font-mono">ENGINE: GEMINI_3_FLASH</div>
      </div>

      <div className="p-8">
        {!result && (
          <div className="max-w-xl mx-auto space-y-8 text-center">
            <div className="space-y-3">
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter italic">Prophet: Forensic Auditor</h3>
              <p className="text-slate-400 text-sm leading-relaxed px-4">
                تحديث <span className="text-rose-500 font-bold italic">The Evil Executioner</span>: 
                خصومات قاسية جداً على المهارات الناقصة والفخاخ التقنية. 
                <br/>
                توقع نتائج في نطاق الـ 30% للسير غير الاحترافية.
              </p>
            </div>

            <div className="border-2 border-dashed border-rose-500/20 rounded-2xl p-12 bg-slate-900/40 hover:bg-slate-900/60 transition-all cursor-pointer group">
              <input 
                type="file" className="hidden" id="audit-upload" 
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <label htmlFor="audit-upload" className="cursor-pointer block space-y-4">
                <div className="w-16 h-16 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto border border-rose-500/20">
                  <svg className="w-8 h-8 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <span className="text-slate-400 font-black block uppercase tracking-widest text-xs">
                  {file ? file.name : 'ارفع السيرة الذاتية للفحص الجنائي الصارم'}
                </span>
              </label>
            </div>

            <button
              onClick={handleAudit} disabled={loading || !file}
              className="w-full py-5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-black text-sm uppercase tracking-widest transition-all shadow-xl shadow-rose-900/20 disabled:opacity-50 flex items-center justify-center space-x-3 space-x-reverse"
            >
              {loading ? "جاري الفحص الجنائي..." : "بدء الفحص الحسابي الصارم"}
            </button>
            {error && <p className="text-rose-500 text-[10px] font-bold uppercase">{error}</p>}
          </div>
        )}

        {result && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            {/* Main Score Dashboard */}
            <div className="flex flex-col lg:flex-row gap-8">
              <div className="flex-1 bg-slate-900 border border-slate-700 p-8 rounded-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/5 blur-[120px] rounded-full -mr-24 -mt-24"></div>
                <div className="flex flex-col md:flex-row justify-between items-center gap-8 relative z-10">
                  <div className="space-y-2 text-center md:text-right w-full">
                    <h4 className="text-4xl font-black text-white tracking-tighter">{result.details.meta_data.candidate_name}</h4>
                    <p className="text-rose-500 font-black uppercase tracking-widest text-lg">{result.details.meta_data.inferred_target_role}</p>
                    <div className="flex flex-wrap gap-2 mt-4 justify-center md:justify-start">
                       <span className="text-[9px] bg-slate-800 px-3 py-1 rounded-full text-slate-400 font-black border border-slate-700">SKILLS GAP: {result.details.keyword_analysis.missing_critical_skills.length} CRITICAL</span>
                       <span className="text-[9px] bg-slate-800 px-3 py-1 rounded-full text-slate-400 font-black border border-slate-700">WEAK VERBS: {result.details.raw_metrics.weak_verbs_count}</span>
                       <span className="text-[9px] bg-slate-800 px-3 py-1 rounded-full text-slate-400 font-black border border-slate-700">METRICS: {Math.round((result.details.raw_metrics.bullets_with_numbers / (result.details.raw_metrics.total_bullet_points || 1)) * 100)}%</span>
                    </div>
                  </div>
                  <div className="relative w-44 h-44 flex flex-col items-center justify-center bg-slate-800/80 rounded-full border-8 border-slate-700 shadow-2xl">
                    <span className="text-6xl font-black text-white">{result.overall_score}%</span>
                    <span className="text-[10px] text-slate-500 font-black tracking-widest uppercase mt-1">Evil Score V3</span>
                  </div>
                </div>
                <div className="mt-8 pt-8 border-t border-slate-800">
                  <h6 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 italic">{result.details.summary_verdict.headline}</h6>
                  <p className="text-slate-300 text-sm leading-relaxed font-medium">{result.details.summary_verdict.executive_summary}</p>
                </div>
              </div>

              <div className="lg:w-80 space-y-4">
                <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl">
                  <div className="flex justify-between text-[10px] font-black uppercase text-slate-500 mb-2">
                    <span>ATS COMPATIBILITY (TECH)</span>
                    <span className="text-rose-500">{result.ats_compatibility}%</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-rose-500 transition-all duration-1000" style={{ width: `${result.ats_compatibility}%` }}></div>
                  </div>
                </div>
                <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl">
                  <div className="flex justify-between text-[10px] font-black uppercase text-slate-500 mb-2">
                    <span>CONTENT IMPACT (ROI)</span>
                    <span className="text-orange-500">{result.content_impact}%</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-orange-500 transition-all duration-1000" style={{ width: `${result.content_impact}%` }}></div>
                  </div>
                </div>
                
                <div className="p-5 bg-rose-500/5 border border-rose-500/20 rounded-2xl">
                  <h6 className="text-[10px] font-black text-rose-500 uppercase mb-4 tracking-widest border-b border-rose-500/10 pb-2">Executioner's Log:</h6>
                  <div className="space-y-3">
                    {result.details.raw_metrics.has_columns_tables && <div className="text-[10px] text-slate-400 flex justify-between"><span>Tables/Columns</span><span className="text-rose-500 font-black">-25</span></div>}
                    {result.details.keyword_analysis.missing_critical_skills.length > 0 && <div className="text-[10px] text-slate-400 flex justify-between"><span>Skill Gaps ({result.details.keyword_analysis.missing_critical_skills.length})</span><span className="text-rose-500 font-black">-{Math.min(24, result.details.keyword_analysis.missing_critical_skills.length * 4)}</span></div>}
                    {result.details.raw_metrics.bullets_with_numbers === 0 && <div className="text-[10px] text-slate-400 flex justify-between"><span>Missing Outcomes</span><span className="text-rose-500 font-black">-25</span></div>}
                    {result.details.raw_metrics.weak_verbs_count > 0 && <div className="text-[10px] text-slate-400 flex justify-between"><span>Passive Fluff</span><span className="text-rose-500 font-black">-{Math.min(10, result.details.raw_metrics.weak_verbs_count * 2)}</span></div>}
                  </div>
                </div>
              </div>
            </div>

            {/* Missing Critical Skills - Special Section */}
            <div className="bg-slate-900 border border-slate-700 p-8 rounded-3xl">
               <h5 className="text-sm font-black text-rose-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                  Critical Keyword Gaps (The Score Killer)
               </h5>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.details.keyword_analysis.missing_critical_skills.map((skill, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-rose-500/5 border border-rose-500/10 rounded-xl group hover:border-rose-500/30 transition-all">
                       <span className="text-slate-300 font-bold">{skill}</span>
                       <span className="text-[10px] font-black text-rose-500 uppercase px-2 py-0.5 bg-rose-500/10 rounded group-hover:bg-rose-500 group-hover:text-white transition-colors">Missing Evidence</span>
                    </div>
                  ))}
               </div>
            </div>

            {/* Forensic STAR Corrections */}
            <div className="space-y-8">
              <h5 className="text-lg font-black text-white uppercase tracking-tighter border-b border-slate-800 pb-4 flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Deterministic STAR Optimization
              </h5>
              <div className="grid grid-cols-1 gap-6">
                {result.details.line_by_line_analysis.slice(0, 5).map((line, idx) => (
                  <div key={idx} className="bg-slate-900/40 border border-slate-800 p-8 rounded-3xl flex flex-col md:flex-row gap-8 hover:bg-slate-900 transition-all border-r-4 border-r-transparent hover:border-r-emerald-500">
                    <div className="md:w-1/2 space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black text-slate-500 uppercase">{line.section}</span>
                        <span className={`text-[8px] font-black px-2 py-0.5 rounded-full uppercase ${line.severity === 'High' ? 'bg-rose-500/20 text-rose-500' : 'bg-orange-500/20 text-orange-500'}`}>{line.severity} Severity</span>
                      </div>
                      <p className="text-sm text-slate-400 italic leading-relaxed">"{line.original_text}"</p>
                      <div className="p-3 bg-slate-800/50 rounded-lg">
                        <span className="text-[9px] font-black text-rose-400 uppercase block mb-1">Issue: {line.issue_type}</span>
                        <p className="text-[10px] text-slate-500 leading-relaxed">{line.explanation}</p>
                      </div>
                    </div>
                    <div className="md:w-1/2 p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl relative shadow-inner">
                      <div className="text-[10px] font-black text-emerald-400 uppercase mb-3 tracking-widest">Executioner's Rewrite (STAR):</div>
                      <p className="text-sm text-emerald-50 font-medium italic leading-relaxed">"{line.suggested_rewrite}"</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-center pt-8">
              <button onClick={() => setResult(null)} className="px-16 py-4 bg-slate-900 border border-slate-700 text-slate-500 hover:text-white rounded-full text-[11px] font-black uppercase tracking-[0.4em] transition-all hover:scale-105 shadow-2xl hover:border-rose-500/50">New Forensic Scan</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
