import joblib
import sys
model = joblib.load("models/email_classifier.pkl")
vectorizer = joblib.load("models/vectorizer.pkl")

# email = """
# Your post received 10 new replies.
# """
def classify_email(email_text):

    vector = vectorizer.transform([email_text])

    prediction = model.predict(vector)

    return prediction[0]
email = """
Your friend commented on your photo
"""

print(classify_email(email))

