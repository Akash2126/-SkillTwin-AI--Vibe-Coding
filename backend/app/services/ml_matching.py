from typing import List, Dict, Any
import logging
import re
import numpy as np

logger = logging.getLogger("skilltwin.ml_matching")

# Configure SentenceTransformer load with clean fallback overrides
MODEL_LOADED = False
model = None

try:
    from sentence_transformers import SentenceTransformer
    # Load default model
    model = SentenceTransformer("all-MiniLM-L6-v2")
    MODEL_LOADED = True
    logger.info("SentenceTransformer (all-MiniLM-L6-v2) successfully loaded.")
except Exception as e:
    logger.warning(f"SentenceTransformer load failed or skipped: {e}. Falling back to TF-IDF matching.")
    MODEL_LOADED = False


def clean_text(text: str) -> str:
    """Helper to clean text for vectorization"""
    if not text:
        return ""
    text = text.lower()
    text = re.sub(r'[^a-z0-9\s#+\-.]', ' ', text)  # Keep special chars like C++, C#, .NET
    return " ".join(text.split())


def calculate_match(user_profile: Dict[str, Any], job_listing: Dict[str, Any]) -> Dict[str, Any]:
    """
    Fallback TF-IDF matcher comparing user profile and job requirements.
    """
    user_skills = [s.lower() for s in user_profile.get("skills", [])]
    job_reqs = [r.lower() for r in job_listing.get("requirements", [])]
    
    # 1. Skill overlap score
    matching_skills = []
    missing_skills = []
    
    if job_reqs:
        for req in job_reqs:
            matched = False
            for skill in user_skills:
                if skill == req or req in skill or skill in req:
                    matching_skills.append(req)
                    matched = True
                    break
            if not matched:
                missing_skills.append(req)
    
    matching_skills = list(set(matching_skills))
    missing_skills = list(set(missing_skills))
    
    overlap_score = 0.0
    if job_reqs:
        overlap_score = (len(matching_skills) / len(job_reqs)) * 100.0
        
    # 2. Text Cosine Similarity using Scikit-Learn TF-IDF
    user_corpus = f"{user_profile.get('job_title', '')} {user_profile.get('target_role', '')} {user_profile.get('bio', '')} {' '.join(user_skills)} {user_profile.get('parsed_resume_text', '')}"
    job_corpus = f"{job_listing.get('title', '')} {job_listing.get('description', '')} {' '.join(job_reqs)}"
    
    cleaned_user = clean_text(user_corpus)
    cleaned_job = clean_text(job_corpus)
    
    similarity_score = 50.0  # Base level
    if cleaned_user and cleaned_job:
        try:
            from sklearn.feature_extraction.text import TfidfVectorizer
            from sklearn.metrics.pairwise import cosine_similarity
            vectorizer = TfidfVectorizer()
            tfidf_matrix = vectorizer.fit_transform([cleaned_user, cleaned_job])
            similarity_matrix = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])
            similarity_score = float(similarity_matrix[0][0]) * 100.0
        except Exception:
            pass
            
    # Hybrid calculation: 60% overlaps, 40% description matches
    final_score = (overlap_score * 0.6) + (similarity_score * 0.4) if job_reqs else similarity_score
    final_score = max(0.0, min(100.0, final_score))
    
    # Map back to title case
    title_mapping = {r.lower(): r for r in job_listing.get("requirements", [])}
    readable_matching = [title_mapping.get(s, s.title()) for s in matching_skills]
    readable_missing = [title_mapping.get(s, s.title()) for s in missing_skills]
    
    return {
        "score": round(final_score, 1),
        "gap_details": {
            "matching_skills": readable_matching,
            "missing_skills": readable_missing
        }
    }


def compute_vector_job_matches(user_profile: Dict[str, Any], sql_jobs: List[Any], limit: int = 10) -> List[Dict[str, Any]]:
    """
    Embeds user skill profile text, queries ChromaDB for top similar jobs,
    and returns a ranked list with cosine scores and intersections.
    """
    user_skills = user_profile.get("skills", [])
    skills_text = " ".join(user_skills)
    user_query = f"{user_profile.get('job_title', '')}. Target role: {user_profile.get('target_role', '')}. Skills: {skills_text}. Bio: {user_profile.get('bio', '')}"
    
    from app.services.chroma_service import CHROMA_ENABLED, collection
    
    # 1. If ChromaDB and SentenceTransformer are active
    if CHROMA_ENABLED and MODEL_LOADED and collection is not None and model is not None:
        try:
            logger.info("Computing matching score using ChromaDB and SentenceTransformer...")
            # Query collection
            results = collection.query(
                query_texts=[user_query],
                n_results=limit
            )
            
            ranked_matches = []
            if results and "ids" in results and results["ids"] and results["ids"][0]:
                matched_ids = [int(jid) for jid in results["ids"][0]]
                # Distances are cosine distances (0 = identical, 1 = orthogonal, 2 = opposite)
                # Map cosine distance to similarity percentage
                distances = results["distances"][0] if "distances" in results else [0.5] * len(matched_ids)
                
                # Fetch matching SQL job descriptions
                job_map = {job.id: job for job in sql_jobs}
                
                for idx, jid in enumerate(matched_ids):
                    job = job_map.get(jid)
                    if not job:
                        continue
                        
                    distance = distances[idx]
                    # Score ranges 0-100
                    similarity_pct = max(0.0, min(100.0, (1.0 - float(distance)) * 100.0))
                    
                    # Skill intersections and differences
                    user_skills_set = set(s.lower() for s in user_skills)
                    job_reqs_set = set(r.lower() for r in job.requirements)
                    
                    matched_skills_set = user_skills_set.intersection(job_reqs_set)
                    missing_skills_set = job_reqs_set.difference(user_skills_set)
                    
                    # Map casing
                    req_case_map = {r.lower(): r for r in job.requirements}
                    matched_skills = [req_case_map.get(s, s.title()) for s in matched_skills_set]
                    missing_skills = [req_case_map.get(s, s.title()) for s in missing_skills_set]
                    
                    # Hybrid score: merge cosine embedding similarity with keyword overlaps
                    keyword_ratio = (len(matched_skills) / len(job.requirements)) * 100.0 if job.requirements else 100.0
                    hybrid_score = (keyword_ratio * 0.5) + (similarity_pct * 0.5)
                    
                    ranked_matches.append({
                        "job_id": job.id,
                        "title": job.title,
                        "company": job.company,
                        "location": job.location,
                        "salary_range": job.salary_range,
                        "score": round(hybrid_score, 1),
                        "matched_skills": matched_skills,
                        "missing_skills": missing_skills,
                        "description": job.description
                    })
                
                # Sort by score descending
                ranked_matches.sort(key=lambda x: x["score"], reverse=True)
                return ranked_matches[:limit]
        except Exception as e:
            logger.error(f"ChromaDB vector matching computation error: {e}")
            
    # 2. Local Fallback matching using Scikit-Learn TF-IDF on all SQL listings
    logger.info("Falling back to local SQL TF-IDF matching...")
    ranked_matches = []
    for job in sql_jobs:
        res = calculate_match(user_profile, {
            "title": job.title,
            "description": job.description,
            "requirements": job.requirements
        })
        
        ranked_matches.append({
            "job_id": job.id,
            "title": job.title,
            "company": job.company,
            "location": job.location,
            "salary_range": job.salary_range,
            "score": res["score"],
            "matched_skills": res["gap_details"]["matching_skills"],
            "missing_skills": res["gap_details"]["missing_skills"],
            "description": job.description
        })
        
    ranked_matches.sort(key=lambda x: x["score"], reverse=True)
    return ranked_matches[:limit]
