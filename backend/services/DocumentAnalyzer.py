"""Document analysis service for user-uploaded files."""

import os

from langchain_community.document_loaders import PyPDFLoader, TextLoader
from services.llm_services import get_llm_response
from tools.legal_search import search_legal_documents


class DocumentAnalyzer:
    """Handles text extraction, key point highlighting, summarization,

    and relevant law recommendation for uploaded files.
    """

    def extract_text(self, file_path: str) -> str:
        """Extracts text content from PDF or plain text files."""
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found at: {file_path}")

        file_ext = os.path.splitext(file_path)[1].lower()

        if file_ext == ".pdf":
            loader = PyPDFLoader(file_path)
            docs = loader.load()
            return "\n\n".join([doc.page_content for doc in docs])
        elif file_ext in [".txt", ".md"]:
            loader = TextLoader(file_path, encoding="utf-8")
            docs = loader.load()
            return "\n\n".join([doc.page_content for doc in docs])
        else:
            raise ValueError(f"Unsupported file format: {file_ext}")

    def analyze_document(self, file_path: str) -> dict:
        """Analyzes uploaded document and correlates it with relevant Rwandan laws."""
        # 1. Extract text from uploaded document
        full_text = self.extract_text(file_path)

        # Truncate large texts for LLM summary input window if necessary
        sample_text = full_text[:6000]

        # 2. Generate Summary & Key Points via Groq
        prompt = f"""
Analyze the following document text and provide a structured response with:
1. Executive Summary (3-4 sentences explaining the core meaning)
2. Core Key Points & Clauses (Bullet points highlighting rights, obligations, or key facts)
3. Main Legal / Contractual Themes (Key topics identified)

Document Text:
\"\"\"
{sample_text}
\"\"\"
"""
        system_instruction = (
            "You are an expert Rwandan legal analyst. Explain documents clearly, "
            "highlight critical legal risks or obligations, and make legal concepts easy to understand."
        )

        analysis_result = get_llm_response(
            prompt, system_prompt=system_instruction
        )

        # 3. Retrieve Relevant Laws from Chroma Vector DB based on document content
        search_query = full_text[:1000]  # Use opening passage for context query
        relevant_laws = search_legal_documents(query=search_query, limit=4)

        return {
            "analysis": analysis_result,
            "relevant_laws": relevant_laws,
            "char_count": len(full_text),
        }