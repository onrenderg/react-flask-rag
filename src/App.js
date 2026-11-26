import { useState } from 'react';

export default function App() {
  const [file, setFile] = useState(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('');
  const [statusType, setStatusType] = useState('info');
  const [uploading, setUploading] = useState(false);
  const [searching, setSearching] = useState(false);

  const handleUpload = (e) => {
    e.preventDefault();
    if (!file) {
      setStatusType('danger');
      setStatus('Please select a PDF first.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    setStatusType('info');
    setStatus('Uploading and vectorizing...');

    fetch('/upload', {
      method: 'POST',
      body: formData,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.message) {
          setStatusType('success');
          setStatus(data.message);
        } else {
          setStatusType('danger');
          setStatus(data.error || 'Error uploading file.');
        }
      })
      .catch(() => {
        setStatusType('danger');
        setStatus('Error uploading file.');
      })
      .finally(() => setUploading(false));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);

    fetch('/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.results) setResults(data.results);
        if (data.error) {
          setStatusType('danger');
          setStatus(data.error);
        } else if (data.message) {
          setStatusType('info');
          setStatus(data.message);
        }
      })
      .catch(() => {
        setStatusType('danger');
        setStatus('Error searching documents.');
      })
      .finally(() => setSearching(false));
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <nav className="navbar navbar-dark bg-dark shadow-sm mb-4">
        <div className="container" style={{ maxWidth: 820 }}>
          <span className="navbar-brand fw-semibold mb-0 h1">
            RAG PDF Search
          </span>
          <span className="badge bg-primary">Flask + ChromaDB</span>
        </div>
      </nav>

      <div className="container" style={{ maxWidth: 820 }}>
        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <h2 className="h5 card-title mb-3">1. Upload PDF</h2>
            <form onSubmit={handleUpload}>
              <div className="input-group">
                <input
                  type="file"
                  accept="application/pdf"
                  className="form-control"
                  onChange={(e) => setFile(e.target.files[0])}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={uploading}
                >
                  {uploading && (
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    />
                  )}
                  {uploading ? 'Vectorizing...' : 'Upload & Vectorize'}
                </button>
              </div>
            </form>
            {status && (
              <div className={`alert alert-${statusType} mt-3 mb-0`} role="alert">
                {status}
              </div>
            )}
          </div>
        </div>

        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <h2 className="h5 card-title mb-3">2. Search Document</h2>
            <form onSubmit={handleSearch}>
              <div className="input-group">
                <input
                  type="text"
                  className="form-control"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask something about the PDF..."
                />
                <button
                  type="submit"
                  className="btn btn-success"
                  disabled={searching}
                >
                  {searching && (
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    />
                  )}
                  {searching ? 'Searching...' : 'Search'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div>
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h3 className="h5 mb-0">Results</h3>
            <span className="badge bg-secondary">{results.length}</span>
          </div>

          {results.length === 0 ? (
            <div className="card shadow-sm">
              <div className="card-body text-muted text-center py-4">
                Upload a PDF and enter a query to see matching passages here.
              </div>
            </div>
          ) : (
            results.map((item, index) => (
              <div key={index} className="card shadow-sm mb-3">
                <div className="card-header bg-white d-flex justify-content-between align-items-center">
                  <strong className="text-truncate me-2">{item.source}</strong>
                  <span className="badge bg-primary">Page {item.page}</span>
                </div>
                <div className="card-body">
                  <p className="card-text mb-0" style={{ whiteSpace: 'pre-line' }}>
                    {item.text}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
