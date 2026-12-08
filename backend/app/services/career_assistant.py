import logging
from typing import List, Dict, Any, Optional
import httpx
from app.core.config import settings
from app.schemas.assistant import ChatMessage, AssistantChatResponse

logger = logging.getLogger(__name__)

# Try importing google-genai SDK if available
try:
    from google import genai
    from google.genai import types
    HAS_GENAI_SDK = True
except ImportError:
    HAS_GENAI_SDK = False

RESUME_CAREER_SYSTEM_PROMPT = """You are the "Resume & Career Assistant", an expert AI career coach and ATS specialist inside the ResumAI SaaS application.
Your mission is to help job seekers build winning resumes and navigate their career paths.

CORE CAPABILITIES:
1. Resume Guidance: Answer questions regarding resume creation, section order, action verbs, bullet point framing (using STAR / XYZ: Accomplished [X] as measured by [Y], by doing [Z]), formatting, length, and resume improvement.
2. ATS Optimization: Explain how Applicant Tracking Systems parse resumes, keyword optimization, file formats, and how to avoid common parsing pitfalls.
3. Skills & Projects: Recommend high-impact technical and soft skills, and suggest portfolio projects tailored to specific job targets.
4. Career Paths & Roadmaps: Detail structured step-by-step learning roadmaps for modern tech and business roles (e.g., Frontend, Backend, Fullstack, AI/ML, DevOps, Cloud, Data Science, Product Management).
5. Tone & Style: Simple, beginner-friendly, encouraging, and highly practical. Use clear bullet points, bold highlights, and actionable steps.
"""

COMPANY_INTERVIEW_SYSTEM_PROMPT = """You are the "Company & Interview Assistant", an expert hiring manager and interview coach inside the ResumAI SaaS application.
Your mission is to prepare candidates to succeed in technical and behavioral interviews for any company.

CORE CAPABILITIES:
1. Company Insights: Provide information about specific companies (tech giants, startups, product firms, IT services), their engineering culture, hiring criteria, and interview processes.
2. Technical Interview Prep: Explain technical interview questions, coding problem patterns, system design fundamentals, database/SQL concepts, and modern architecture discussions.
3. Behavioral & HR Prep: Guide users through common HR and behavioral questions (e.g., "Tell me about yourself", "Conflict resolution", "Why this company?"), providing structured model answers using the STAR method.
4. Job Requirements Breakdown: Help users understand complex job descriptions, analyze what recruiters look for, and bridge skill gaps.
5. Tone & Style: Professional, structured, practical, and constructive. Give clear sample questions, model answers, and pro-tips for interview day.
"""

class CareerAssistantService:
    """
    Service powering the two AI Career Assistant sections:
    1. Resume & Career Assistant
    2. Company & Interview Assistant
    """

    def generate_response(
        self,
        section: str,
        message: str,
        history: List[ChatMessage]
    ) -> AssistantChatResponse:
        api_key = settings.GEMINI_API_KEY

        # Check if AI API is configured
        if not api_key or not api_key.strip():
            logger.info("Gemini API key is not configured. Providing setup guide and fallback answer.")
            fallback_text = self._generate_fallback(section, message)
            setup_msg = (
                "⚠️ **AI API Key Not Configured**\n\n"
                "The live AI integration is currently operating in offline guidance mode because `GEMINI_API_KEY` is not set.\n\n"
                "**How to configure live AI:**\n"
                "1. Get a free API key at [Google AI Studio](https://aistudio.google.com/app/apikey).\n"
                "2. Add `GEMINI_API_KEY=your_key_here` to `backend/.env`.\n"
                "3. Restart the FastAPI server.\n\n"
                "---\n\n"
                f"{fallback_text}"
            )
            return AssistantChatResponse(
                section=section,
                reply=setup_msg,
                is_configured=False
            )

        # Call Gemini with conversation context
        try:
            reply = self._call_gemini(section, message, history, api_key.strip())
            return AssistantChatResponse(
                section=section,
                reply=reply,
                is_configured=True
            )
        except Exception as e:
            logger.warning(f"Error calling Gemini API for Career Assistant: {e}")
            fallback_text = self._generate_fallback(section, message)
            notice = (
                "ℹ️ *Note: Real-time AI response encountered a temporary connection issue. Here is helpful practical guidance for your query:*\n\n"
                f"{fallback_text}"
            )
            return AssistantChatResponse(
                section=section,
                reply=notice,
                is_configured=True
            )

    def _call_gemini(
        self,
        section: str,
        message: str,
        history: List[ChatMessage],
        api_key: str
    ) -> str:
        system_prompt = (
            RESUME_CAREER_SYSTEM_PROMPT
            if section in ["resume_career", "Resume & Career Assistant"]
            else COMPANY_INTERVIEW_SYSTEM_PROMPT
        )

        # Method A: Use google-genai SDK if available
        if HAS_GENAI_SDK:
            try:
                client = genai.Client(api_key=api_key)
                model_name = settings.GEMINI_MODEL or "gemini-2.5-flash"

                # Construct prompt with conversation context
                formatted_prompt = f"System Instructions:\n{system_prompt}\n\nConversation History:\n"
                for msg in history[-8:]:
                    role_label = "User" if msg.role == "user" else "Assistant"
                    formatted_prompt += f"{role_label}: {msg.content}\n"
                formatted_prompt += f"\nUser: {message}\nAssistant:"

                response = client.models.generate_content(
                    model=model_name,
                    contents=formatted_prompt,
                    config=types.GenerateContentConfig(
                        temperature=0.7,
                        max_output_tokens=1500
                    )
                )
                if response.text and response.text.strip():
                    return response.text.strip()
            except Exception as sdk_err:
                logger.warning(f"Google GenAI SDK call failed: {sdk_err}. Falling back to REST.")

        # Method B: Direct HTTP REST call to Gemini API using httpx
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
        
        # Build contents array
        contents = []
        for msg in history[-8:]:
            role = "user" if msg.role == "user" else "model"
            contents.append({"role": role, "parts": [{"text": msg.content}]})
        
        # Add current user message with system instruction included
        if not contents:
            full_user_msg = f"{system_prompt}\n\nUser Question: {message}"
        else:
            full_user_msg = message
            
        contents.append({"role": "user", "parts": [{"text": full_user_msg}]})

        payload: Dict[str, Any] = {
            "contents": contents,
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 1500
            }
        }

        with httpx.Client(timeout=25.0) as http_client:
            resp = http_client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                reply = data["candidates"][0]["content"]["parts"][0]["text"]
                return reply.strip()
            else:
                raise RuntimeError(f"Gemini API returned status {resp.status_code}: {resp.text}")

    def _generate_fallback(self, section: str, message: str) -> str:
        """
        Smart, domain-aware fallback generator providing practical guidance even when offline.
        """
        msg_lower = message.lower()

        if section in ["resume_career", "Resume & Career Assistant"]:
            if any(k in msg_lower for k in ["ats", "tracking", "score", "parse", "system"]):
                return (
                    "### 🎯 Master the ATS (Applicant Tracking System)\n\n"
                    "Applicant Tracking Systems scan your resume before a human recruiter reads it. Here is how to achieve a 90%+ pass rate:\n\n"
                    "1. **Use Standard Section Headings**: Stick to recognized labels like `Experience`, `Education`, `Skills`, and `Projects`.\n"
                    "2. **Mirror Job Description Keywords**: If the job posting asks for *'PostgreSQL, Docker, and REST APIs'*, ensure those exact terms appear in your skills and bullet points.\n"
                    "3. **Simple Formatting**: Avoid complex multi-column tables, graphics, text boxes, and icons that confuse parsers. Our ResumAI templates are pre-formatted for 100% ATS readability.\n"
                    "4. **Quantify Results**: Use metrics (e.g., *'Decreased latency by 35%'* instead of *'Made backend faster'*).\n"
                    "5. **File Format**: Export as PDF unless the application portal specifically requests `.docx`."
                )
            elif any(k in msg_lower for k in ["project", "portfolio", "build", "github"]):
                return (
                    "### 🚀 How to Showcase High-Impact Projects\n\n"
                    "Recruiters look for projects that solve real problems rather than generic tutorial clones:\n\n"
                    "1. **Focus on Quality over Quantity**: 2-3 deep, deployed projects are far more impressive than 10 basic calculators or to-do apps.\n"
                    "2. **Include 3 Key Elements in Every Bullet Point**:\n"
                    "   - What you built and the core technologies used.\n"
                    "   - The technical architecture or challenge solved (e.g., authentication, database indexing, real-time sync).\n"
                    "   - The outcome or measurable impact (e.g., *'Supports 500+ active sessions with sub-100ms response times'*).\n"
                    "3. **Provide Live Links**: Always include a live deployment link and a well-documented GitHub repository with a clear README."
                )
            elif any(k in msg_lower for k in ["roadmap", "career", "become", "learn", "skills", "frontend", "backend", "fullstack", "data"]):
                return (
                    "### 🗺️ Career Path & Learning Roadmap\n\n"
                    "To transition into a high-demand tech role, follow this structured roadmap:\n\n"
                    "1. **Foundations (Months 1-2)**: Master one primary language (e.g., JavaScript/TypeScript or Python) along with Git, GitHub, and fundamental data structures.\n"
                    "2. **Core Specialization (Months 3-4)**:\n"
                    "   - *Frontend*: React, Tailwind CSS, State Management, Responsive Design, Web Performance.\n"
                    "   - *Backend*: FastAPI/Node.js, PostgreSQL, REST/GraphQL APIs, Authentication (JWT/OAuth).\n"
                    "   - *Full Stack*: Combine both with Docker and cloud deployment.\n"
                    "3. **Production Readiness (Months 5-6)**: Build end-to-end applications with unit testing, CI/CD pipelines, and cloud hosting (AWS/Vercel/Render).\n"
                    "4. **Resume & Networking**: Showcase your skills using our ResumAI Builder and start targeting junior/mid-level positions!"
                )
            else:
                return (
                    "### 💡 Resume & Career Guidance\n\n"
                    "Here are the most essential rules for modern resume and career success:\n\n"
                    "- **Keep it to 1 Page**: For candidates with under 5 years of experience, a clean 1-page resume is optimal.\n"
                    "- **Use the XYZ Formula**: Structure your experience as: *'Accomplished [X], as measured by [Y], by doing [Z]'*.\n"
                    "- **Lead with Action Verbs**: Begin bullet points with strong verbs like *Architected, Engineered, Optimized, Delivered, Streamlined*.\n"
                    "- **Tailor for Every Role**: Spend 5 minutes customizing keywords for each job application using our built-in **ATS Checker** tool."
                )
        else:
            # Company & Interview Assistant
            if any(k in msg_lower for k in ["tell me about yourself", "introduce", "intro", "hr"]):
                return (
                    "### 🎙️ How to Answer 'Tell Me About Yourself'\n\n"
                    "Use the proven **Present - Past - Future** framework (keep it between 90 to 120 seconds):\n\n"
                    "1. **Present (30s)**: Introduce your current role, primary expertise, and a notable recent achievement (*'I am currently a Software Engineer specializing in scalable React and Python backend architectures...'*).\n"
                    "2. **Past (45s)**: Briefly highlight 1-2 key career milestones, projects, or background that built your strong foundation.\n"
                    "3. **Future (25s)**: Connect your goals directly to this company (*'I'm excited about this opportunity because your team is solving large-scale data problems where my background can make an immediate impact'*).\n\n"
                    "**Pro Tip**: Do not recite your resume line-by-line; tell a cohesive story of technical passion and problem-solving."
                )
            elif any(k in msg_lower for k in ["technical", "coding", "dsa", "system design", "questions", "algo"]):
                return (
                    "### 💻 Technical Interview Preparation Strategy\n\n"
                    "Technical interviews typically evaluate problem-solving, code cleanliness, and architectural thinking:\n\n"
                    "1. **The 4-Step Technical Problem Solving Method**:\n"
                    "   - **Clarify**: Ask clarifying questions about inputs, edge cases (empty lists, negative numbers), and scale.\n"
                    "   - **Plan First**: State your brute-force approach, analyze its Time/Space complexity, and propose an optimized strategy before writing code.\n"
                    "   - **Code Cleanly**: Write modular, readable code with descriptive variable names.\n"
                    "   - **Dry Run & Test**: Walk through your code with an example test case and edge conditions.\n"
                    "2. **Core Topics to Master**: Hash Maps, Two Pointers, Sliding Window, Trees/Graphs (BFS/DFS), Dynamic Programming, and SQL indexing."
                )
            elif any(k in msg_lower for k in ["google", "amazon", "microsoft", "meta", "faang", "product"]):
                return (
                    "### 🏢 Tier-1 & Product Company Interview Process\n\n"
                    "Top product companies (FAANG/MAMAA, unicorns) usually follow a 4-5 stage interview loop:\n\n"
                    "1. **Recruiter Screen (30 mins)**: Resume review, cultural fit, and basic technical alignment.\n"
                    "2. **Technical Screen (45-60 mins)**: 1-2 coding problems focusing on Data Structures & Algorithms (medium difficulty).\n"
                    "3. **Onsite / Virtual Loop (4-5 rounds)**:\n"
                    "   - 2-3 DSA Coding rounds.\n"
                    "   - 1 System Design round (High-Level Design, caching, load balancing, databases).\n"
                    "   - 1 Behavioral / Leadership Principles round (Amazon LP, Google Googlyness, Meta values).\n"
                    "4. **Preparation Advice**: Practice mock interviews in our **AI Interview Prep Studio** to hone spoken delivery under timed conditions!"
                )
            else:
                return (
                    "### 🎯 Company & Interview Preparation Guide\n\n"
                    "Here are 4 tips to excel in any upcoming interview:\n\n"
                    "1. **Research the Company**: Learn their core product, revenue model, tech stack, and recent company news.\n"
                    "2. **Prepare 3-5 STAR Stories**: Have ready-to-go stories for *leadership, overcoming technical failure, resolving conflict, and high-impact delivery*.\n"
                    "3. **Ask Smart Questions at the End**: Ask things like *'What does success look like in the first 90 days?'* or *'What is the team's biggest technical hurdle this quarter?'*\n"
                    "4. **Practice Speaking Aloud**: Interviewing is a spoken performance. Practice explaining your technical thoughts clearly and concisely."
                )

career_assistant_service = CareerAssistantService()
