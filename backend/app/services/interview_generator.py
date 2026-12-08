import json
import logging
import re
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
import httpx
from app.core.config import settings
from app.schemas.interview import InterviewQuestion

logger = logging.getLogger(__name__)

# Try importing google-genai SDK if available
try:
    from google import genai
    from google.genai import types
    HAS_GENAI_SDK = True
except ImportError:
    HAS_GENAI_SDK = False


class InterviewGeneratorService:
    """
    Modular AI Service for Interview Question Generation and Spoken/Written Answer Evaluation.
    Generates exactly 20 resume-grounded questions with dynamic categories and evaluates candidate answers.
    """

    def generate_interview(
        self,
        resume_content: Dict[str, Any],
        target_role: str,
        difficulty: str = "Medium"
    ) -> List[InterviewQuestion]:
        """
        Generates exactly 20 personalized interview questions based on the candidate's actual resume and target role.
        Category distribution is decided dynamically based on the resume's skills, projects, and target role.
        """
        api_key = settings.GEMINI_API_KEY
        
        # 1. Try Gemini API generation if key is present
        if api_key and api_key.strip():
            try:
                questions = self._generate_with_gemini(resume_content, target_role, difficulty, api_key)
                if questions and len(questions) >= 20:
                    logger.info("Successfully generated 20 interview questions using Gemini API")
                    return questions[:20]
                elif questions and len(questions) > 0:
                    logger.info(f"Gemini returned {len(questions)} questions; padding with fallback up to 20")
                    fallback = self._generate_fallback_interview(resume_content, target_role, difficulty)
                    for q in fallback:
                        if len(questions) >= 20:
                            break
                        q.id = f"q_{len(questions) + 1}"
                        questions.append(q)
                    return questions[:20]
            except Exception as e:
                logger.warning(f"Gemini API generation failed/fallback triggered: {str(e)}")

        # 2. Fallback: Smart resume-grounded generator engine
        logger.info("Using dynamic resume-grounded fallback generator engine")
        return self._generate_fallback_interview(resume_content, target_role, difficulty)

    def _generate_with_gemini(
        self,
        resume_content: Dict[str, Any],
        target_role: str,
        difficulty: str,
        api_key: str
    ) -> List[InterviewQuestion]:
        """Calls Gemini API to construct exactly 20 structured questions dynamically grounded in the resume."""
        
        prompt = self._build_gemini_prompt(resume_content, target_role, difficulty)

        # Method A: Use google-genai SDK if available
        if HAS_GENAI_SDK:
            try:
                client = genai.Client(api_key=api_key)
                model_name = settings.GEMINI_MODEL or "gemini-2.5-flash"
                
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.7,
                    )
                )
                
                raw_text = response.text
                return self._parse_json_questions(raw_text)
            except Exception as sdk_err:
                logger.warning(f"genai SDK error: {sdk_err}. Trying direct REST call...")

        # Method B: Direct HTTP REST call to Gemini API using httpx
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "response_mime_type": "application/json",
                "temperature": 0.7
            }
        }
        
        with httpx.Client(timeout=30.0) as http_client:
            resp = http_client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                return self._parse_json_questions(text)
            else:
                raise RuntimeError(f"Gemini REST API error {resp.status_code}: {resp.text}")

    def _build_gemini_prompt(self, resume_content: Dict[str, Any], target_role: str, difficulty: str) -> str:
        summary = resume_content.get("summary", "")
        skills = [s.get("name") if isinstance(s, dict) else str(s) for s in resume_content.get("skills", [])]
        experiences = resume_content.get("experience", [])
        projects = resume_content.get("projects", [])
        education = resume_content.get("education", [])

        resume_summary_str = f"""
TARGET ROLE: {target_role}
DIFFICULTY: {difficulty}

RESUME SUMMARY:
{summary}

KEY SKILLS:
{', '.join(skills)}

WORK EXPERIENCE:
{json.dumps(experiences, indent=2)}

PROJECTS:
{json.dumps(projects, indent=2)}

EDUCATION:
{json.dumps(education, indent=2)}
"""

        prompt = f"""You are an elite Staff Engineer, Hiring Manager, and Technical Interview Coach.
Generate EXACTLY 20 personalized interview questions for a candidate based strictly on their actual resume and target role.

{resume_summary_str}

CRITICAL RULES:
1. Generate EXACTLY 20 questions (not 25).
2. DO NOT use a fixed 5/5/5/5/5 category split. Decide the category mix dynamically based on the resume's actual skills, projects, and target role.
   Examples of dynamic categories: "React & Frontend Architecture", "FastAPI & Microservices", "PostgreSQL Performance", "System Design: <Project Name>", "Cloud & DevOps", "Leadership & Team Collaboration", etc.
3. Every single question must be tied to something in the resume (skill, project, or experience) or the target role. NO generic filler questions allowed.
4. Provide a `skill_tag` for every question identifying the exact skill, project title, or role responsibility it evaluates.
5. Provide a detailed, high-impact `model_answer` showing what an outstanding candidate would say.

Return ONLY a JSON object containing a top-level key "questions" with exactly 20 objects structured as:
{{
  "questions": [
    {{
      "id": "q_1",
      "question": "Question text here...",
      "category": "Dynamic Category Name",
      "difficulty": "Medium",
      "skill_tag": "Specific Skill or Project",
      "model_answer": "Comprehensive model answer and explanation..."
    }},
    ...
  ]
}}
"""
        return prompt

    def _parse_json_questions(self, raw_json: str) -> List[InterviewQuestion]:
        """Parses and validates exactly 20 questions from raw JSON text."""
        clean_text = raw_json.strip()
        if clean_text.startswith("```json"):
            clean_text = clean_text[7:]
        if clean_text.startswith("```"):
            clean_text = clean_text[3:]
        if clean_text.endswith("```"):
            clean_text = clean_text[:-3]
        clean_text = clean_text.strip()

        parsed = json.loads(clean_text)
        items = parsed.get("questions", []) if isinstance(parsed, dict) else parsed

        questions: List[InterviewQuestion] = []
        for idx, item in enumerate(items[:20]):
            model_ans = item.get("model_answer") or item.get("explanation") or "Provide key technical trade-offs and concrete examples."
            q = InterviewQuestion(
                id=f"q_{idx + 1}",
                question=item.get("question", f"Interview Question {idx + 1}"),
                category=item.get("category", "Technical Assessment"),
                difficulty=item.get("difficulty", "Medium"),
                skill_tag=item.get("skill_tag", "Core Expertise"),
                model_answer=model_ans,
                explanation=model_ans,
                type=item.get("type", "practice")
            )
            questions.append(q)

        return questions

    def _generate_fallback_interview(
        self,
        resume_content: Dict[str, Any],
        target_role: str,
        difficulty: str
    ) -> List[InterviewQuestion]:
        """
        Smart, deterministic, resume-grounded generator engine that produces exactly 20 customized,
        technologically-grounded interview questions with dynamic categories when LLM API is unavailable.
        """
        skills_raw = resume_content.get("skills", [])
        skills: List[str] = []
        for s in skills_raw:
            if isinstance(s, dict) and s.get("name"):
                skills.append(s["name"])
            elif isinstance(s, str) and s.strip():
                skills.append(s.strip())

        if not skills:
            skills = ["Software Architecture", "REST APIs", "SQL Databases", "Git", "Problem Solving"]

        projects = resume_content.get("projects", [])
        proj_titles = [p.get("title", f"Project {idx+1}") for idx, p in enumerate(projects)] if projects else ["Backend Infrastructure", "Data Pipeline"]
        
        experiences = resume_content.get("experience", [])
        exp_roles = [f"{e.get('position', 'Engineer')} at {e.get('company', 'Tech Firm')}" for e in experiences] if experiences else [f"{target_role or 'Software Engineer'}"]

        primary_tech = skills[0] if len(skills) > 0 else "Python"
        sec_tech = skills[1] if len(skills) > 1 else "React"
        third_tech = skills[2] if len(skills) > 2 else "PostgreSQL"
        fourth_tech = skills[3] if len(skills) > 3 else "Docker"
        db_tech = next((s for s in skills if any(db in s.lower() for db in ["sql", "postgres", "mongo", "db", "redis"])), third_tech)
        cloud_tech = next((s for s in skills if any(c in s.lower() for c in ["aws", "docker", "gcp", "azure", "k8s"])), fourth_tech)

        role_clean = target_role.strip() if target_role and target_role.strip() else "Software Engineer"
        diff_eff = difficulty if difficulty in ["Easy", "Medium", "Hard"] else "Medium"

        # Generate exactly 20 questions with dynamic categories based on resume entities
        raw_items: List[Dict[str, Any]] = [
            # 1-4: Grounded in Projects
            {
                "question": f"In your project '{proj_titles[0]}', walk me through the end-to-end architecture and the key technical trade-offs that led to selecting {primary_tech}.",
                "category": f"Project Architecture ({proj_titles[0]})",
                "difficulty": diff_eff,
                "skill_tag": proj_titles[0],
                "model_answer": f"Highlight system boundaries, data flow, how {primary_tech} supported scaling and latency goals, and trade-offs considered versus alternatives."
            },
            {
                "question": f"What was the most challenging latency or memory bottleneck you faced while building '{proj_titles[0]}', and how did you diagnose and resolve it?",
                "category": f"Project Architecture ({proj_titles[0]})",
                "difficulty": "Hard" if difficulty == "Mixed" else diff_eff,
                "skill_tag": proj_titles[0],
                "model_answer": "Structure your response with STAR (Situation, Task, Action, Result). Detail profiling tools used (e.g., APM, memory profilers), root cause, and quantitative improvements."
            },
            {
                "question": f"How did you implement automated testing, schema validation, and API contract reliability in '{proj_titles[-1]}'?",
                "category": f"Engineering Standards ({proj_titles[-1]})",
                "difficulty": "Medium" if difficulty == "Mixed" else diff_eff,
                "skill_tag": proj_titles[-1],
                "model_answer": "Discuss unit, integration, and contract tests, validation libraries (e.g., Pydantic/Zod), CI/CD pipeline gating, and preventing regressions."
            },
            {
                "question": f"If you had to scale '{proj_titles[0]}' to handle 50x its current peak traffic, what architectural layers would need refactoring first?",
                "category": f"System Scaling ({proj_titles[0]})",
                "difficulty": "Hard" if difficulty == "Mixed" else diff_eff,
                "skill_tag": proj_titles[0],
                "model_answer": "Examine stateful bottlenecks, horizontal pod scaling, asynchronous message queuing, database connection pooling, and multi-tier caching (Redis/CDN)."
            },

            # 5-8: Grounded in Primary Technical Skill
            {
                "question": f"In {primary_tech}, how does memory management and garbage collection operate, and how do you prevent resource or memory leaks in production?",
                "category": f"{primary_tech} Core Engineering",
                "difficulty": "Medium" if difficulty == "Mixed" else diff_eff,
                "skill_tag": primary_tech,
                "model_answer": f"Explain reference counting / generational garbage collection or event loop retention in {primary_tech}, circular reference pitfalls, and leak detection tooling."
            },
            {
                "question": f"Compare concurrency models in {primary_tech} (e.g., async event-driven I/O vs multi-threading/multi-processing). When should each be chosen?",
                "category": f"{primary_tech} Core Engineering",
                "difficulty": "Hard" if difficulty == "Mixed" else diff_eff,
                "skill_tag": primary_tech,
                "model_answer": "Analyze CPU-bound vs I/O-bound workloads, event loop single-threaded dispatching, context switching costs, and GIL or worker thread pool implications."
            },
            {
                "question": f"What coding conventions, error handling hierarchies, and design patterns do you enforce when authoring production-grade {primary_tech} code?",
                "category": f"{primary_tech} Best Practices",
                "difficulty": "Easy" if difficulty == "Mixed" else diff_eff,
                "skill_tag": primary_tech,
                "model_answer": "Highlight SOLID principles, structured logging, centralized exception middleware, type annotations, and automated linting/formatting."
            },
            {
                "question": f"Describe a scenario where a third-party dependency in your {primary_tech} stack broke or caused a security vulnerability. How did you mitigate it?",
                "category": f"{primary_tech} Best Practices",
                "difficulty": "Medium" if difficulty == "Mixed" else diff_eff,
                "skill_tag": primary_tech,
                "model_answer": "Explain vulnerability scanning (Snyk/Dependabot), semantic version pinning, adapter/wrapper patterns to decouple libraries, and hotfix patching."
            },

            # 9-11: Grounded in Secondary Skill / Database
            {
                "question": f"How do you design optimal schema indexing and query execution plans in {db_tech} to eliminate sequential table scans?",
                "category": f"{db_tech} & Data Systems",
                "difficulty": "Medium" if difficulty == "Mixed" else diff_eff,
                "skill_tag": db_tech,
                "model_answer": "Discuss EXPLAIN ANALYZE, composite indexes, B-tree vs hash indexes, covering indexes, and avoiding functions on indexed columns in WHERE clauses."
            },
            {
                "question": f"Explain transaction isolation levels (Read Committed, Repeatable Read, Serializable) in {db_tech} and how you prevent dirty and phantom reads.",
                "category": f"{db_tech} & Data Systems",
                "difficulty": "Hard" if difficulty == "Mixed" else diff_eff,
                "skill_tag": db_tech,
                "model_answer": "Define ACID guarantees, MVCC (Multi-Version Concurrency Control), row-level locks, and how locking trade-offs impact throughput."
            },
            {
                "question": f"How do you approach database migrations in production zero-downtime deployments when changing high-traffic tables in {db_tech}?",
                "category": f"{db_tech} & Data Systems",
                "difficulty": "Hard" if difficulty == "Mixed" else diff_eff,
                "skill_tag": db_tech,
                "model_answer": "Detail expand-contract patterns: add nullable column, backfill data in batches, update application writes, then deprecate and drop old columns."
            },

            # 12-14: Grounded in Secondary Framework & Cloud/DevOps
            {
                "question": f"How do you manage client or application state in {sec_tech}, and how do you prevent unnecessary re-rendering or state divergence?",
                "category": f"{sec_tech} Architecture",
                "difficulty": "Medium" if difficulty == "Mixed" else diff_eff,
                "skill_tag": sec_tech,
                "model_answer": f"Discuss atomic state, selectors, memoization, server-state caching (e.g. React Query / SWR), and immutable data updates in {sec_tech}."
            },
            {
                "question": f"In your deployments utilizing {cloud_tech}, how do you ensure container security, minimal image size, and fast cold-start times?",
                "category": f"Infrastructure & {cloud_tech}",
                "difficulty": "Medium" if difficulty == "Mixed" else diff_eff,
                "skill_tag": cloud_tech,
                "model_answer": "Cover multi-stage Docker builds, distroless or alpine base images, non-root user execution, layer caching, and health/readiness probe configuration."
            },
            {
                "question": f"Explain how you implement observability (metrics, structured distributed tracing, and centralized logging) across microservices using {cloud_tech}.",
                "category": f"Infrastructure & {cloud_tech}",
                "difficulty": "Hard" if difficulty == "Mixed" else diff_eff,
                "skill_tag": cloud_tech,
                "model_answer": "Discuss the three pillars: OpenTelemetry distributed trace correlation (trace ID/span ID), Prometheus metrics (p95 latency, error rates), and structured JSON logging."
            },

            # 15-17: Grounded in Candidate Work Experience
            {
                "question": f"Reflecting on your experience as {exp_roles[0]}, what was a critical architectural disagreement you navigated, and how did you reach technical consensus?",
                "category": f"Experience & Technical Leadership",
                "difficulty": "Medium" if difficulty == "Mixed" else diff_eff,
                "skill_tag": exp_roles[0],
                "model_answer": "Emphasize benchmark-driven decisions, RFC/ADR documentation, active listening, separating ego from technical merits, and aligning on product KPIs."
            },
            {
                "question": f"During your tenure as {exp_roles[-1]}, describe a major production incident you triaged. What were your immediate stabilization steps and post-mortem actions?",
                "category": f"Experience & Incident Management",
                "difficulty": "Hard" if difficulty == "Mixed" else diff_eff,
                "skill_tag": exp_roles[-1],
                "model_answer": "Detail incident response protocol: mitigate blast radius (rollback/circuit breaker), communicate with stakeholders, perform 5-Whys blameless RCA, and implement regression guards."
            },
            {
                "question": f"How do you balance technical debt reduction with aggressive feature delivery roadmaps in your previous engineering teams?",
                "category": f"Experience & Technical Leadership",
                "difficulty": "Easy" if difficulty == "Mixed" else diff_eff,
                "skill_tag": exp_roles[0],
                "model_answer": "Advocate for dedicated sprint capacity (e.g. 15-20% tech debt budget), tracking debt as measurable risk (outage frequency, developer velocity), and boy-scout refactoring."
            },

            # 18-20: Grounded in Target Role & Behavioral Readiness
            {
                "question": f"As a candidate for {role_clean}, how do you establish API versioning and backward compatibility policies across distributed clients?",
                "category": f"{role_clean} System Design",
                "difficulty": "Medium" if difficulty == "Mixed" else diff_eff,
                "skill_tag": role_clean,
                "model_answer": "Discuss URI vs header versioning, additive non-breaking schema evolution, deprecation timelines, automated contract testing, and SDK generation."
            },
            {
                "question": f"In a {role_clean} role, how do you approach mentoring junior developers and driving code review rigor without causing delivery velocity bottlenecks?",
                "category": f"{role_clean} Behavioral & Leadership",
                "difficulty": "Easy" if difficulty == "Mixed" else diff_eff,
                "skill_tag": role_clean,
                "model_answer": "Explain automated CI linting to eliminate style nitpicks, focusing code reviews on architecture/security/edge cases, pair programming, and positive reinforcement."
            },
            {
                "question": f"Why are you the right fit for the {role_clean} position, and how does your expertise in {primary_tech}, {sec_tech}, and {db_tech} directly accelerate our team's mission?",
                "category": f"{role_clean} Behavioral & Leadership",
                "difficulty": "Medium" if difficulty == "Mixed" else diff_eff,
                "skill_tag": role_clean,
                "model_answer": "Connect your concrete accomplishments from your resume directly to the core challenges of the target role, highlighting domain expertise and team velocity."
            }
        ]

        questions: List[InterviewQuestion] = []
        for idx, item in enumerate(raw_items[:20]):
            q = InterviewQuestion(
                id=f"q_{idx + 1}",
                question=item["question"],
                category=item["category"],
                difficulty=item["difficulty"],
                skill_tag=item["skill_tag"],
                model_answer=item["model_answer"],
                explanation=item["model_answer"],
                type="practice"
            )
            questions.append(q)

        return questions

    def evaluate_answer(
        self,
        question: str,
        user_answer: str,
        category: Optional[str] = None,
        difficulty: Optional[str] = None,
        skill_tag: Optional[str] = None,
        model_answer: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Evaluates a candidate's spoken or written answer against an interview question.
        Returns verdict (Correct, Partially Correct, Incorrect), score (0-10),
        correct_points, missing_points, wrong_points, and improved_answer.
        """
        # Exact filler word counting via regex word boundaries
        um_count = len(re.findall(r'\bum\b', user_answer, re.IGNORECASE))
        uh_count = len(re.findall(r'\buh\b', user_answer, re.IGNORECASE))
        like_count = len(re.findall(r'\blike\b', user_answer, re.IGNORECASE))
        filler_word_count = {
            "um": um_count,
            "uh": uh_count,
            "like": like_count,
            "total": um_count + uh_count + like_count
        }

        api_key = settings.GEMINI_API_KEY
        if api_key and api_key.strip():
            try:
                gemini_result = self._evaluate_with_gemini(
                    question=question,
                    user_answer=user_answer,
                    category=category,
                    difficulty=difficulty,
                    skill_tag=skill_tag,
                    model_answer=model_answer,
                    api_key=api_key
                )
                gemini_result["filler_word_count"] = filler_word_count
                return gemini_result
            except Exception as e:
                logger.warning(f"Gemini answer evaluation failed, falling back to heuristic evaluation: {e}")

        # Fallback heuristic evaluation
        return self._evaluate_fallback(
            question=question,
            user_answer=user_answer,
            category=category,
            difficulty=difficulty,
            skill_tag=skill_tag,
            model_answer=model_answer,
            filler_word_count=filler_word_count
        )

    def _evaluate_with_gemini(
        self,
        question: str,
        user_answer: str,
        category: Optional[str],
        difficulty: Optional[str],
        skill_tag: Optional[str],
        model_answer: Optional[str],
        api_key: str
    ) -> Dict[str, Any]:
        """Uses Gemini LLM to assess answer quality by technical meaning and generate structured points."""
        prompt = f"""You are a Principal Technical Interviewer and Senior Engineering Director.
Evaluate the candidate's answer against the interview question and reference model answer.
Judge by technical meaning and conceptual accuracy, NOT exact wording. Ignore speech-to-text typos or minor transcription inaccuracies.

QUESTION:
{question}

REFERENCE MODEL ANSWER:
{model_answer or 'A structured answer detailing core principles, architecture, trade-offs, and metrics.'}

CANDIDATE'S ANSWER:
{user_answer}

EVALUATION RULES:
1. "verdict": MUST be exactly one of: "Correct", "Partially Correct", "Incorrect".
   - "Correct": The candidate demonstrated solid technical understanding of core principles (typically score 8.0 - 10.0).
   - "Partially Correct": The candidate understood the high-level concept but omitted key mechanisms, edge cases, or trade-offs (typically score 5.0 - 7.9).
   - "Incorrect": The candidate fundamentally misunderstood the concept, gave factually wrong claims, or gave an unsubstantiated answer (typically score 0.0 - 4.9).
2. "score": Numerical rating from 0.0 to 10.0.
3. "correct_points": Array of 1 to 4 concise bullet points of what the candidate got right technically.
4. "missing_points": Array of 1 to 4 concise bullet points of important technical details, mechanisms, or trade-offs omitted.
5. "wrong_points": Array of concise bullet points of any factually incorrect claims (empty array [] if none).
6. "improved_answer": A 2-4 sentence polished, executive-level technical answer the candidate could give.

Return ONLY a valid JSON object matching:
{{
  "verdict": "Correct",
  "score": 8.5,
  "correct_points": ["Point 1", "Point 2"],
  "missing_points": ["Missing item 1"],
  "wrong_points": [],
  "improved_answer": "Improved answer text..."
}}
"""
        # SDK Call
        if HAS_GENAI_SDK:
            try:
                client = genai.Client(api_key=api_key)
                model_name = settings.GEMINI_MODEL or "gemini-2.5-flash"
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.3,
                    )
                )
                return self._parse_evaluation_json(response.text)
            except Exception as e:
                logger.warning(f"GenAI SDK eval failed: {e}")

        # REST Call fallback
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "response_mime_type": "application/json",
                "temperature": 0.3
            }
        }
        with httpx.Client(timeout=25.0) as http_client:
            resp = http_client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                return self._parse_evaluation_json(text)
            else:
                raise RuntimeError(f"Gemini REST eval error: {resp.status_code}")

    def _parse_evaluation_json(self, raw_text: str) -> Dict[str, Any]:
        clean = raw_text.strip()
        if clean.startswith("```json"):
            clean = clean[7:]
        if clean.startswith("```"):
            clean = clean[3:]
        if clean.endswith("```"):
            clean = clean[:-3]
        clean = clean.strip()
        data = json.loads(clean)
        
        score = float(data.get("score", 7.0))
        score = max(0.0, min(10.0, round(score, 1)))

        verdict = str(data.get("verdict", "")).strip()
        if verdict not in ["Correct", "Partially Correct", "Incorrect"]:
            if score >= 8.0:
                verdict = "Correct"
            elif score >= 5.0:
                verdict = "Partially Correct"
            else:
                verdict = "Incorrect"

        correct_points = data.get("correct_points", [])
        if not isinstance(correct_points, list):
            correct_points = [str(correct_points)] if correct_points else []

        missing_points = data.get("missing_points", [])
        if not isinstance(missing_points, list):
            missing_points = [str(missing_points)] if missing_points else []

        wrong_points = data.get("wrong_points", [])
        if not isinstance(wrong_points, list):
            wrong_points = [str(wrong_points)] if wrong_points else []

        improved_answer = str(data.get("improved_answer", "")).strip()

        return {
            "verdict": verdict,
            "score": score,
            "correct_points": correct_points,
            "missing_points": missing_points,
            "wrong_points": wrong_points,
            "improved_answer": improved_answer,
            "what_was_good": " ".join(correct_points) if correct_points else "Good core coverage.",
            "what_was_missing": " ".join(missing_points) if missing_points else "Consider deeper trade-off analysis.",
            "improved_sentence": improved_answer
        }

    def _evaluate_fallback(
        self,
        question: str,
        user_answer: str,
        category: Optional[str],
        difficulty: Optional[str],
        skill_tag: Optional[str],
        model_answer: Optional[str],
        filler_word_count: Dict[str, int]
    ) -> Dict[str, Any]:
        """
        Smart, deterministic heuristic evaluation engine when Gemini API is unavailable.
        Analyzes technical depth, keyword overlap with reference answer, and response completeness.
        """
        words = user_answer.strip().split()
        word_count = len(words)
        tag = skill_tag or "the topic"

        # Check keyword presence from model answer
        model_str = (model_answer or "").lower()
        key_terms = set(re.findall(r'\b[a-zA-Z]{4,}\b', model_str))
        user_terms = set(re.findall(r'\b[a-zA-Z]{4,}\b', user_answer.lower()))
        matched_terms = [w for w in key_terms if w in user_terms]

        if word_count < 10:
            score = 3.0
            verdict = "Incorrect"
            correct_points = ["Acknowledged the general question topic."]
            missing_points = [
                "Answer is under 10 words and lacks technical substantiation.",
                f"Missing core architectural concepts and mechanisms for {tag}."
            ]
            wrong_points = ["Response was too brief to verify technical accuracy."]
        elif word_count < 25 or len(matched_terms) < 2:
            score = 6.0
            verdict = "Partially Correct"
            correct_points = [
                f"Identified the basic problem domain around {tag}.",
                "Provided initial high-level thoughts on the topic."
            ]
            missing_points = [
                "Omitted operational mechanics, trade-offs, and scalability considerations.",
                "Did not provide concrete examples or design alternatives."
            ]
            wrong_points = []
        elif word_count < 65:
            score = 7.5
            verdict = "Partially Correct"
            correct_points = [
                f"Demonstrated solid conceptual grounding in {tag}.",
                "Clearly described system behavior and primary considerations."
            ]
            missing_points = [
                "Could elaborate further on edge cases, failure recovery, or p99 latency benchmarks.",
                "Mention observable metrics and automated testing strategies."
            ]
            wrong_points = []
        else:
            score = 8.8
            verdict = "Correct"
            correct_points = [
                f"Thorough and articulate understanding of {tag}.",
                "Clear breakdown of implementation mechanics and component boundaries.",
                "Highlighted practical production considerations and trade-offs."
            ]
            missing_points = [
                "Could briefly summarize high-level trade-offs before deep-diving into specifics."
            ]
            wrong_points = []

        ref_clean = model_answer.strip() if model_answer else f"When working with {tag}, isolate component boundaries, implement observable metrics, and validate failure scenarios with automated tests."
        improved_answer = f"In {tag}, prioritize decoupled system boundaries, robust concurrency controls, and observable metrics to ensure production reliability: {ref_clean}"

        return {
            "verdict": verdict,
            "score": round(score, 1),
            "correct_points": correct_points,
            "missing_points": missing_points,
            "wrong_points": wrong_points,
            "improved_answer": improved_answer,
            "what_was_good": " ".join(correct_points),
            "what_was_missing": " ".join(missing_points),
            "improved_sentence": improved_answer,
            "filler_word_count": filler_word_count
        }

    # Future Extension Interface: AI Follow-up Interview
    def generate_followup(
        self,
        question: InterviewQuestion,
        previous_answer: str
    ) -> Dict[str, Any]:
        """
        [Modular Interface for Future Feature]
        Generates a follow-up probing question based on the user's initial response.
        """
        return {
            "followup_question": "Building on your point, how would your approach scale if traffic increased 10x?",
            "context": "Probing system scalability under load."
        }


interview_service = InterviewGeneratorService()
