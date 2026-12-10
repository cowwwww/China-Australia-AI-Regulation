# China–Australia AI Regulation Atlas

[Open the searchable comparison](https://cowwwww.github.io/China-Australia-AI-Regulation/)

A Chinese-language research database for teams assessing an AI product across mainland China and Australia. Search a product question such as **数据出境**, **算法备案** or **privacy**, then compare the trigger, required action and official provision in each jurisdiction. The catalogue contains eighteen records across five topics. Australian federal law and guidance are distinguished in the interface.

## How to use the comparison

For an AI service that sends prompt logs to an overseas provider, start with **跨境数据**. On the China side, examine the data category, processor status, annual counts and exemptions. On the Australia side, establish whether the entity and overseas disclosure fall within APP 8. Then check **隐私保护** for collection and retention. A match identifies a question for further research. A blank result has no legal significance.

Each record has a stable ID, jurisdiction, scope, topic, action, legal weight, source key, article or section locator, search keywords and research date. The catalogue covers selected provisions; sector rules, state or territory laws and later instruments may affect a particular product. Chinese summaries of Australian materials are editorial translations. Use the linked official text for a legal determination.

[Requirements JSON](docs/data/requirements.json) · [Official source catalogue](docs/data/sources.json)

## Retrieval and monitoring algorithms

The browser builds an inverted index over editorial JSON records and publisher metadata. Unicode NFKC normalisation unifies full-width and half-width input. Han runs contribute characters and adjacent character pairs; Latin words and numbers contribute individual tokens. A literal AND filter retains the original keyword and clause-number lookup. BM25 ranks eligible records using inverse document frequency, term frequency saturation and document-length normalisation (k1 = 1.2, b = 0.75). Groups follow the first matching record in rank order; each jurisdiction column preserves that order. The score measures textual relevance only. English queries use editorial keywords, without automatic translation.

Python's HTMLParser extracts paragraph and heading text. A known-passage check detects missing text and SHA-256 detects changes against the previous baseline. A changed hash queues a page for editorial review. When a publisher blocks automated access, the job records the failure. A human checks the official source before changing any summary.

## Run locally

From the repository root, run `python3 -m http.server 8000 --directory docs` and open http://localhost:8000. Search and filtering run in the browser. The website needs no API key or external runtime dependencies.

## Source monitoring and editorial updates

The weekly GitHub Actions job checks the eight listed publisher pages. It checks known passages, normalises paragraph and heading text, and compares its SHA-256 fingerprint to the first successful observation. Changed text and removed markers trigger review. Timeouts, access blocks and unreadable pages are recorded separately. Reports identify each source and are retained in the workflow runs. Markup and navigation changes can produce false positives.

Baselines use the Actions cache. An evicted baseline is explicitly marked as a first observation. To accept a change, inspect the official instrument, record the amendment and its commencement in the affected records, update the review date and any markers, then version the cache prefix. The monitor covers modifications to listed pages. New instruments at other URLs and changes to linked legislation require editorial discovery. A successful fetch cannot establish whether a rule is in force.

Run `python3 -m unittest discover -s tools -v` for offline integrity and change-detection tests, or `python3 tools/watch.py --state .baseline` for a live check. [Source review runs](https://github.com/cowwwww/China-Australia-AI-Regulation/actions/workflows/watch.yml)
