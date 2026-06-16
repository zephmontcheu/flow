from sqlmodel import create_engine, text
from src.core.config import settings

engine = create_engine(str(settings.DATABASE_URL).replace('postgresql://', 'postgresql+psycopg2://'))
with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE project_task ADD COLUMN logs TEXT;"))
        conn.execute(text("ALTER TABLE project_task ADD COLUMN steps TEXT;"))
        conn.commit()
        print("DONE")
    except Exception as e:
        print("Error:", e)
