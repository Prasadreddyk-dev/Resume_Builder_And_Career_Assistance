import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Resume Builder SaaS"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "super-secret-key-change-in-production-123456789")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # SQLite fallback for seamless out-of-the-box local operation
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./resume_builder.db")

    model_config = SettingsConfigDict(case_sensitive=True)

settings = Settings()
