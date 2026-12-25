"""Compares the original model with a retrained one, then saves the new one.

Two tests: emails from senders the model has never seen (hardest), and the
newest 20% of emails after training on the older ones (closest to daily use).

    python train.py            compare only
    python train.py --save     compare, then train on everything and save

Scores mean "agreement with the LLM's labels", not accuracy checked by a person.
"""
import json
import sys
import time
from collections import Counter
from pathlib import Path

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import make_pipeline, make_union

from features import sender_domain, to_text

HERE = Path(__file__).parent
GMAIL = {"CATEGORY_UPDATES": "updates", "CATEGORY_PROMOTIONS": "promotions",
         "CATEGORY_SOCIAL": "social_media", "CATEGORY_FORUMS": "forum",
         "CATEGORY_PERSONAL": "personal", "SPAM": "spam"}


def build():
    return make_pipeline(
        make_union(
            TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True),
            TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=3,
                            sublinear_tf=True, max_features=40_000),
        ),
        LogisticRegression(C=10, class_weight="balanced", max_iter=2000),
    )


def load():
    by_id = {}
    # Read last, so the user's own corrections replace the LLM's labels.
    for name in ("labelled.jsonl", "corrections.jsonl"):
        path = HERE / "data" / name
        if path.exists():
            for line in path.read_text(encoding="utf-8").splitlines():
                if line:
                    row = json.loads(line)
                    by_id[row["id"]] = row
    rows = list(by_id.values())
    # The same alert sent many times would count as many wins; keep one copy.
    return list({(to_text(r), r["label"]): r for r in rows}.values()), len(rows)


def load_synthetic():
    """Invented emails for rare categories: added to training, never scored."""
    path = HERE / "synthetic.jsonl"
    if not path.exists():
        return [], []
    rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line]
    return [to_text(r) for r in rows], [r["label"] for r in rows]


def fit(texts, labels):
    extra_texts, extra_labels = load_synthetic()
    return build().fit([*texts, *extra_texts], [*labels, *extra_labels])


def guess_unseen(texts, labels, groups, seed):
    """Guesses every email using a model that never saw its sender."""
    guess = np.empty(len(texts), dtype=object)
    folds = StratifiedGroupKFold(5, shuffle=True, random_state=seed)
    for train, test in folds.split(texts, labels, groups):
        guess[test] = fit(texts[train], labels[train]).predict(texts[test])
    return guess


def main():
    rows, total = load()
    texts = np.array([to_text(r) for r in rows], dtype=object)
    labels = np.array([r["label"] for r in rows])
    groups = np.array([sender_domain(r["from"]) or r["id"] for r in rows])
    print(f"{total} labelled emails, {len(rows)} after removing repeats, {len(set(groups))} senders")
    print(dict(Counter(labels).most_common()))

    model = joblib.load(HERE / "models" / "email_classifier.pkl")
    vectorizer = joblib.load(HERE / "models" / "vectorizer.pkl")
    old = model.predict(vectorizer.transform(
        [f"{r['subject']} {r['snippet']}" for r in rows]))

    # A few senders send most of the mail, so one split can be lucky: use four.
    guesses = joblib.Parallel(n_jobs=4)(
        joblib.delayed(guess_unseen)(texts, labels, groups, seed) for seed in range(4))
    new = guesses[0]
    splits = [round(float((g == labels).mean()), 3) for g in guesses]

    shared = np.isin(labels, model.classes_)
    result = {"emails": len(rows), "senders": len(set(groups))}

    def compare(title, new_guess, keep):
        common = Counter(labels[keep]).most_common(1)[0][0]
        print(f"\n{title} ({len(keep)} emails)")
        result[title] = {"emails": len(keep)}
        for name, guess in {"original": old[keep], "retrained": new_guess,
                            f"always {common}": np.full(len(keep), common)}.items():
            guess = guess.astype(str)
            both = shared[keep]
            result[title][name] = scores = {
                "agreement": round(accuracy_score(labels[keep], guess), 3),
                "macro_f1": round(f1_score(labels[keep], guess, average="macro", zero_division=0), 3),
                "original_6_categories": round(accuracy_score(labels[keep][both], guess[both]), 3),
            }
            print(f"  {name:20}", scores)

    compare("unseen senders", new, np.arange(len(rows)))
    result["unseen senders"]["retrained_splits"] = splits
    result["unseen senders"]["retrained_average"] = round(sum(splits) / len(splits), 3)
    print(f"  retrained on four splits: {splits}, average {sum(splits) / len(splits):.1%}")

    # Gmail ids increase over time within one inbox, so split each inbox alone.
    inboxes = {}
    for i, r in enumerate(rows):
        if r["source"] != "gmail-spam-folder":
            user, gmail_id = r["id"].split(":")
            inboxes.setdefault(user, []).append((int(gmail_id, 16), i))
    newest = np.array([i for box in inboxes.values()
                       for _, i in sorted(box)[int(len(box) * 0.8):]])
    older = np.setdiff1d(np.arange(len(rows)), newest)
    later = fit(texts[older], labels[older]).predict(texts[newest])
    compare("newest emails", later, newest)
    print(classification_report(labels[newest], later.astype(str), zero_division=0))

    known = [(GMAIL[g], i) for i, r in enumerate(rows)
             for g in r["gmailLabels"] if g in GMAIL]
    for name, guess in {"original": old, "retrained": new, "LLM": labels}.items():
        hits = sum(guess[i] == g for g, i in known)
        print(f"agrees with Gmail's own tab: {name:10} {hits / len(known):.1%} of {len(known)}")

    print("\nRetrained model on unseen senders, by category")
    print(classification_report(labels, new.astype(str), zero_division=0))

    final = fit(texts, labels)
    probes = json.loads((HERE / "probes.json").read_text(encoding="utf-8"))
    emails = [{"from": f, "subject": s, "snippet": t} for _, f, s, t in probes]
    new_hits = [g == p[0] for g, p in zip(final.predict([to_text(e) for e in emails]), probes)]
    old_hits = [g == p[0] for g, p in zip(model.predict(vectorizer.transform(
        [f"{e['subject']} {e['snippet']}" for e in emails])), probes)]
    print(f"hand-written checks: original {sum(old_hits)}, retrained {sum(new_hits)}, of {len(probes)}")
    for hit, probe, email in zip(new_hits, probes, emails):
        if not hit:
            print("  missed:", probe[0], "->", final.predict([to_text(email)])[0], "|", probe[2])
    result["hand_written_checks"] = {"total": len(probes), "original": sum(old_hits), "retrained": sum(new_hits)}

    if "--save" in sys.argv:
        joblib.dump(final, HERE / "models" / "email_classifier_v2.pkl", compress=3)
        result["trained_on"] = time.strftime("%Y-%m-%d")
        (HERE / "models" / "results.json").write_text(json.dumps(result, indent=2))
        print("saved")


if __name__ == "__main__":
    main()
