from flask import Flask, request, jsonify
from predict import classify_email

app = Flask(__name__)

@app.route("/predict", methods=["POST"])
def predict():

    data = request.json

    email_text = data["email"]

    category = classify_email(email_text)

    return jsonify({
        "category": category
    })

if __name__ == "__main__":
    app.run(port=8000)