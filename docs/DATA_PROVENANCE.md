# Source verification — 5 December 2026

Candidate source: https://www.kaggle.com/datasets/patrickb1912/ipl-complete-dataset-20082020 (Patrick B / patrickb1912). The operator reported its ODbL / DbCL licence label and provided screenshots of SHA-256 calculations on the freshly downloaded and project CSVs. The hashes below were independently computed from the Sprint 8 ZIP and match both screenshots. The exact Kaggle version number and screenshot of the licence itself remain for the operator to retain. The Kaggle page did not expose readable licence text in this session. A mirrored description credits Cricsheet: https://www.selectdataset.com/dataset/d4b115a56966a6e95ebd8921c634be2e ; retain the original Data Card and acknowledgements for primary evidence.

| File | SHA-256 |
|---|---|
| matches.csv | 8a0394246d2a76b44526565f2245d8f4feff91babe57ab16676a2c3d67aa0846 |
| deliveries.csv | 142236ea52950795dab266d4aa392c7645bd1a0db4704f0b8058afd96e24e2c2 |
| output/ipl_legacy.db | 073a7f72f74415d89bf9b1e8e357eeccb710095defefda3333e38cfc897f0d2c |

Coverage: 1,095 matches, 260,920 deliveries, 17 seasons (2008–2024). The patch does not alter the database or models. Notices are placed alongside the SQLite file inside its ZIP (rather than changing the database bytes), and on the website and README. See [DATA_LICENSE.md](../DATA_LICENSE.md) for licence URIs and attribution. Keep all upstream notices intact; add any additional notices discovered before release. Hash identity establishes identical bytes, not legal ownership.
