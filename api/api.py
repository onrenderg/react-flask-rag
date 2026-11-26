from flask import Flask, request, jsonify
from pypdf import PdfReader
import chromadb

app = Flask(__name__)

# Persistent local ChromaDB (uses built-in ONNX all-MiniLM-L6-v2 embeddings)
chroma_client = chromadb.PersistentClient(path="./chroma_db")
collection = chroma_client.get_or_create_collection(name="pdf_rag_collection")


@app.route('/upload', methods=['POST'])
def upload_pdf():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400

    reader = PdfReader(file)
    docs = []
    ids = []
    metadatas = []

    for i, page in enumerate(reader.pages):
        text = (page.extract_text() or "").strip()
        if text:
            docs.append(text)
            ids.append(f"{file.filename}_page_{i + 1}")
            metadatas.append({"source": file.filename, "page": i + 1})

    if not docs:
        return jsonify({"error": "Could not extract text from PDF."}), 400

    collection.upsert(documents=docs, ids=ids, metadatas=metadatas)
    return jsonify({"message": f"Vectorized {len(docs)} pages from {file.filename}."})


@app.route('/search', methods=['POST'])
def search_pdf():
    data = request.get_json(silent=True) or {}
    query = data.get('query', '').strip()

    if not query:
        return jsonify({"error": "No query provided"}), 400

    total = collection.count()
    if total == 0:
        return jsonify({"results": [], "message": "No PDFs uploaded yet."})

    results = collection.query(
        query_texts=[query],
        n_results=min(3, total)
    )

    docs = results['documents'][0]
    metas = results['metadatas'][0]
    matches = [
        {"text": doc, "source": meta["source"], "page": meta["page"]}
        for doc, meta in zip(docs, metas)
    ]
    return jsonify({"results": matches})
