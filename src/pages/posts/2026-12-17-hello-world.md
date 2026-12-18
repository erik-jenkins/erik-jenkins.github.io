---
layout: ../../layouts/MarkdownLayout.astro
title: "My first blog post"
publishedOn: 2026-12-17
description: "This is my very first post on my Astro blog."
tags: ["astro"]
---

(Sample content that I did not write)

Most teams reach for a separate message broker the moment they need background jobs. For a surprising number of workloads, a single PostgreSQL table with a partial index handles thousands of jobs per second without adding another moving part to operate.

## Index only the pending rows

If 99% of your rows are completed history, indexing the whole table wastes memory and slows down writes. Index only the rows workers actually poll:

```
CREATE INDEX jobs_pending_idx
ON jobs (run_at, id)
WHERE status = 'pending';
```

## Claiming work without blocking

Combine the partial index with FOR UPDATE SKIP LOCKED so multiple worker processes can pull distinct rows concurrently:

```
WITH next_job AS (
  SELECT id FROM jobs
  WHERE status = 'pending' AND run_at <= now()
  ORDER BY run_at, id
  LIMIT 1
  FOR UPDATE SKIP LOCKED
)
UPDATE jobs
SET status = 'running', attempts = attempts + 1
FROM next_job
WHERE jobs.id = next_job.id
RETURNING jobs.*;
```

Pair this with a nightly delete or archive job for old completed rows and VACUUM will keep the table lean indefinitely.

![Predator handshake](https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExODRhMzh1ZXBkZzgzZWszcG8zNDc2bmxhNTlsZTdsdmJ0cnhiYXNyMCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/pHb82xtBPfqEg/giphy.gif)
