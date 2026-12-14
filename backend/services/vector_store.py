import os

from dotenv import load_dotenv
from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings

load_dotenv()
hf_token = os.getenv("HF_TOKEN")

# Multilingual embedding model — chosen because it handles Kinyarwanda,
# French, and English, is open source, and integrates cleanly with
# langchain + Chroma.
embeddings = HuggingFaceEmbeddings(
    model_name="intfloat/multilingual-e5-base",
    model_kwargs={'device': 'cpu', 'token': hf_token},
    encode_kwargs={'normalize_embeddings': True},
    show_progress=False
)

# Chroma is the vector database backing retrieval — open source, fast,
# and well-integrated with langchain for storing/searching legal chunks.
PERSIST_DIRECTORY = "./chroma_db"


def get_vectorstore():
    """Load the existing Chroma vector store."""
    return Chroma(
        collection_name="rwanda_official_gazette",
        embedding_function=embeddings,
        persist_directory=PERSIST_DIRECTORY,
    )


# NOTE: Ingestion lives in force_ingest.py (ingest_all_documents), not here.
# That pipeline extracts law_number/article/year metadata and splits on
# legal boundaries — this file previously had a second, weaker ingestion
# function (ingest_gazettes) that produced chunks with no legal metadata.
# It has been removed so there is exactly one ingestion path, and every
# document in Chroma is guaranteed to have gone through the real pipeline.




