import hashlib
from pathlib import Path

import joblib

MODELS = Path(__file__).parent / "models"
MODEL_FILE = MODELS / "email_classifier.pkl"
VECTORIZER_FILE = MODELS / "vectorizer.pkl"

model = joblib.load(MODEL_FILE)
vectorizer = joblib.load(VECTORIZER_FILE)

# Changes whenever the model files change, so the backend knows to re-classify.
VERSION = hashlib.sha256(
    MODEL_FILE.read_bytes() + VECTORIZER_FILE.read_bytes()
).hexdigest()[:12]


def classify_emails(texts):
    if not texts:
        return []
    return [str(c) for c in model.predict(vectorizer.transform(texts))]


def classify_email(text):
    return classify_emails([text])[0]
