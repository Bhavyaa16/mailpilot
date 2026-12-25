import hashlib
from pathlib import Path

import joblib

from features import to_text

MODELS = Path(__file__).parent / "models"
RETRAINED = MODELS / "email_classifier_v2.pkl"
ORIGINAL = [MODELS / "email_classifier.pkl", MODELS / "vectorizer.pkl"]

# The retrained model is built from private emails, so it is not in Git.
# A fresh copy of the project falls back to the original model.
if RETRAINED.exists():
    files = [RETRAINED]
    model = joblib.load(RETRAINED)

    def predict(emails):
        return model.predict([to_text(e) for e in emails])
else:
    files = ORIGINAL
    model, vectorizer = (joblib.load(f) for f in ORIGINAL)

    def predict(emails):
        return model.predict(vectorizer.transform(
            [f"{e.get('subject') or ''} {e.get('snippet') or ''}" for e in emails]))

# Changes whenever the model changes, so the backend knows to re-classify.
VERSION = hashlib.sha256(b"".join(f.read_bytes() for f in files)).hexdigest()[:12]


def classify_emails(emails):
    return [str(c) for c in predict(emails)] if emails else []
