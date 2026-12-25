from flask import Flask, jsonify, request

from predict import VERSION, classify_email, classify_emails

app = Flask(__name__)


@app.get("/health")
def health():
    return jsonify({"status": "ok", "version": VERSION})


@app.post("/predict")
def predict():
    text = (request.get_json(silent=True) or {}).get("email")
    if not isinstance(text, str):
        return jsonify({"error": "email must be text"}), 400
    return jsonify({"category": classify_email(text), "version": VERSION})


@app.post("/predict-batch")
def predict_batch():
    texts = (request.get_json(silent=True) or {}).get("emails")
    if not isinstance(texts, list) or not all(isinstance(t, str) for t in texts):
        return jsonify({"error": "emails must be a list of text"}), 400
    return jsonify({"categories": classify_emails(texts), "version": VERSION})


if __name__ == "__main__":
    app.run(port=8000)
