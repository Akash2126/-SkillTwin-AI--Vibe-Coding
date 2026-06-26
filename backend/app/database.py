from sqlmodel import create_engine, SQLModel, Session
from app.config import DATABASE_URL

# check_same_thread is needed only for SQLite to allow multiple threads
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, echo=False, connect_args=connect_args)

def init_db():
    # Import models here to make sure they are registered with SQLModel.metadata
    from app import models
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session
