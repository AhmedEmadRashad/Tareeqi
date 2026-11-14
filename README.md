# Tareeqi (طريقي) — Adaptive Commute-Based Revision Coach

**Tareeqi** is a low-cost, Arabic-friendly web application designed for *Thanaweya Amma* students in Sohag city, Egypt. It addresses the dual challenge of lost study time during long daily microbus commutes and the low retention rates associated with unstructured, linear exam revision.

By combining an **adaptive spaced-repetition study coach** with a **crowd-sourced microbus commute planner**, Tareeqi turns dead travel time into structured, high-impact learning sessions.

---

## 🌟 Core Features

* **Adaptive Spaced-Repetition Coach:** Tracks student accuracy by subject and topic, dynamically prioritizing weaker areas and scheduling reviews based on forgetting-curve intervals.
* **Teacher-Uploaded Question Banks:** Subject-agnostic architecture allowing educators to upload custom *Thanaweya Amma* question banks across various curricula (e.g., Physics, Chemistry, Arabic Grammar).
* **Informal Transit Route Planner:** Maps informal microbus routes in Sohag using crowd-sourced GPS traces and estimates trip duration to fit an optimal number of review cards into each ride.
* **Offline-First Architecture:** Built with local caching so students can continue reviewing flashcards seamlessly through cellular dead zones during transit.

---

## 🛠️ Tech Stack

* **Frontend:** Next.js (React), Tailwind CSS, Arabic/RTL-ready UI
* **Backend:** Node.js, Express.js
* **Database:** MongoDB (MERN Stack)
* **Offline Capabilities:** Service Workers & IndexedDB for local state persistence and background sync
* **Geolocation & Routing:** Crowd-sourced GPS trace aggregation and trip-time estimation engine

---

## 🧪 Experimental Methodology & Study Design

To evaluate the effectiveness of adaptive commute-based revision on long-term memory retention, a 4-week randomized controlled trial (RCT) is conducted:

* **Participants:** $N = 36$ students ($n = 18$ per group), randomly assigned with parental consent and institutional review committee approval. All participant data is strictly anonymized.
  * **Control Group ($n = 18$):** Uses traditional, fixed-order linear revision.
  * **Experimental Group ($n = 18$):** Uses Tareeqi's adaptive spaced-repetition coach and commute planner.
* **Assessment Timeline:**
  1. **Pretest:** Baseline subject knowledge assessment prior to the 4-week intervention.
  2. **Weekly Quizzes:** Progress tracking across Weeks 1–4.
  3. **Post-test:** Immediate evaluation at the conclusion of Week 4.
  4. **Delayed Retention Test:** Administered 2 weeks post-intervention to measure long-term memory retention.
* **Statistical Analysis:**
  * Group score comparisons using an independent-samples $t$-test (or Mann–Whitney $U$ test if normality assumptions are not met), alongside effect size reporting.
  * Travel-time prediction accuracy benchmarked against a standard `distance ÷ average speed` baseline using Mean Absolute Error (MAE).

---

## 📊 Key Evaluation Metrics (Pilot Layout Data)

*Note: The figures below represent synthetic sample data used for ISEF poster layout and statistical pipeline verification.*

| Metric | Control Group ($n=18$) | Experimental Group ($n=18$) |
| :--- | :---: | :---: |
| **Pretest Mean ($\pm$ SD)** | $52.1\% \pm 12.0$ | $53.4\% \pm 8.8$ |
| **Post-test Mean ($\pm$ SD)** | $62.0\% \pm 13.0$ | $70.4\% \pm 10.0$ |
| **Delayed Retention Mean ($\pm$ SD)** | $50.6\% \pm 12.2$ | $65.2\% \pm 10.8$ |
| **Day-14 Retention Rate** | $34.3\%$ | $52.2\%$ |
| **Avg. Cards Reviewed / Student** | $111$ (Home only) | $250$ ($185$ Home + $65$ Commute) |

### Transit Travel-Time Prediction Error (MAE)
* **Rush Hour:** Reduced from $7.8\text{ min}$ (baseline) to $4.9\text{ min}$ (Tareeqi model).
* **Off-Peak:** Reduced from $4.6\text{ min}$ (baseline) to $3.2\text{ min}$ (Tareeqi model).

---

## 🔒 Ethics & Privacy

* **Anonymity:** No personally identifiable information (PII) or persistent individual location histories are stored; GPS traces are anonymized and aggregated at the route-segment level.
* **Consent:** Written parental consent and student assent are obtained prior to participation, under the oversight of the local scientific review committee.
