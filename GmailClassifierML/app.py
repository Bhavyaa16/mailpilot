from flask import Flask, jsonify, request

from predict import VERSION, classify_emails

app = Flask(__name__)


@app.get("/health")
def health():
    return jsonify({"status": "ok", "version": VERSION})


@app.post("/predict-batch")
def predict_batch():
    """Body: {"emails": [{"from": "...", "subject": "...", "snippet": "..."}]}"""
    emails = (request.get_json(silent=True) or {}).get("emails")
    if not isinstance(emails, list) or not all(isinstance(e, dict) for e in emails):
        return jsonify({"error": "emails must be a list of objects"}), 400
    if any(not isinstance(v, (str, type(None))) for e in emails for v in e.values()):
        return jsonify({"error": "email fields must be text"}), 400
    return jsonify({"categories": classify_emails(emails), "version": VERSION})


if __name__ == "__main__":
    app.run(port=8000)
