-- 768-dim vector store for journal embeddings, queried via sqlite-vec.
-- journal_id mirrors journals.id; rows must be kept in sync from application code.
CREATE VIRTUAL TABLE journal_embeddings USING vec0(
  journal_id text primary key,
  embedding float[768]
);
