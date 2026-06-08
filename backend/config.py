from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL:     str
    GROQ_API_KEY:     str
    YOUTUBE_API_KEY:  str = ""
    MAX_FILE_SIZE_MB: int = 5

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"

settings = Settings()