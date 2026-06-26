import os
import logging
from typing import List, Dict, Any

logger = logging.getLogger("skilltwin.chromadb")

CHROMA_ENABLED = False
collection = None

# Attempt to load ChromaDB with clean error handling
try:
    import chromadb
    from chromadb.config import Settings
    
    # Define db storage path inside workspace
    chroma_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
        "chroma_db"
    )
    os.makedirs(chroma_path, exist_ok=True)
    
    # Create persistent client
    client = chromadb.PersistentClient(path=chroma_path)
    
    from chromadb.utils import embedding_functions
    emb_fn = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")
    
    # Get or create collection
    collection = client.get_or_create_collection(
        name="skilltwin_jobs",
        embedding_function=emb_fn,
        metadata={"hnsw:space": "cosine"} # Use cosine similarity
    )
    CHROMA_ENABLED = True
    logger.info("ChromaDB initialized successfully.")
except Exception as e:
    logger.warning(f"ChromaDB initialization failed: {e}. Falling back to SQLite matching engine.")
    CHROMA_ENABLED = False


def add_job_to_vector_db(job_id: int, title: str, description: str, requirements: List[str]):
    """
    Indexes a job description in ChromaDB if enabled.
    """
    if not CHROMA_ENABLED or collection is None:
        return
        
    try:
        req_text = " ".join(requirements)
        document_content = f"{title}. {description}. Requirements: {req_text}"
        
        # Add to vector database
        collection.upsert(
            ids=[str(job_id)],
            documents=[document_content],
            metadatas=[{"title": title, "job_id": job_id}]
        )
    except Exception as e:
        logger.error(f"Failed to upsert job {job_id} to ChromaDB: {e}")


def delete_job_from_vector_db(job_id: int):
    """
    Removes a job description from ChromaDB if enabled.
    """
    if not CHROMA_ENABLED or collection is None:
        return
        
    try:
        collection.delete(ids=[str(job_id)])
    except Exception as e:
        logger.error(f"Failed to delete job {job_id} from ChromaDB: {e}")


def search_matching_job_ids(user_query: str, limit: int = 5) -> List[int]:
    """
    Searches ChromaDB for jobs matching the query text.
    Returns a list of matching job IDs. If ChromaDB is disabled, returns empty (fallback handles it).
    """
    if not CHROMA_ENABLED or collection is None or not user_query:
        return []
        
    try:
        results = collection.query(
            query_texts=[user_query],
            n_results=limit
        )
        
        # Extract job IDs from results
        if results and "ids" in results and results["ids"]:
            return [int(jid) for jid in results["ids"][0]]
    except Exception as e:
        logger.error(f"ChromaDB query failed: {e}")
        
    return []


def upsert_user_profile_embedding(user_id: int, skills: List[str], target_role: str):
    """
    Upserts the user's skill profile into a 'skilltwin_users' collection in ChromaDB if enabled.
    """
    if not CHROMA_ENABLED or client is None:
        return
        
    try:
        user_coll = client.get_or_create_collection(
            name="skilltwin_users",
            metadata={"hnsw:space": "cosine"}
        )
        
        skills_text = " ".join(skills)
        document_content = f"User Profile {user_id}. Skills: {skills_text}. Target Role: {target_role}"
        
        user_coll.upsert(
            ids=[str(user_id)],
            documents=[document_content],
            metadatas=[{"user_id": user_id, "target_role": target_role}]
        )
        logger.info(f"Successfully upserted profile for user {user_id} in ChromaDB.")
    except Exception as e:
        logger.error(f"Failed to upsert user {user_id} profile to ChromaDB: {e}")
