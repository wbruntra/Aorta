# File timeline

`aorta.timeline` keeps local snapshots and combines their metadata with a file's Git log for
display. Its state satisfies `std.Storable`. The caller supplies canonical file keys, file bytes,
Git commits, and Unix timestamps in seconds. The caller also applies restored bytes to the editor
or disk.

## Local history

- `HistoryStore {}` defaults to 50 snapshots per file, 2 MiB per snapshot, and 32 MiB of retained
  payload bytes across all files. Use `HistoryStore.new(HistoryLimits { ... })` to configure limits.
- `record` takes raw bytes. `record_text` accepts UTF-8 text. A consecutive save with the same bytes
  for that file reuses its newest retained ID after a 64-bit FNV-1a and exact byte comparison.
  If the user changes the content and then changes it back, that change gets a new ID.
- Successful inserts, duplicate saves, and restores update LRU order. The per-file limit evicts
  the least recently used snapshot for that file first. The total byte limit then evicts from the
  global least recently used end. A snapshot that exceeds either byte limit is skipped before
  eviction. A zero entry limit disables recording. A zero byte limit still allows an empty file.
- `snapshots(path)` lists metadata in descending ID order. `restore(id)` returns a copy of the
  recorded bytes. `delete(id)` and `clear_file(path)` discard snapshots and release their payload
  bytes. IDs remain unique for the lifetime of a store.
- `diff_summary(old_id, new_id)` reports added and removed lines for two retained snapshots.
  Aorta's line diff uses a bounded longest common subsequence calculation and falls back to the
  shared prefix and suffix for large comparisons. Binary snapshots are flagged. The standalone
  `diff_summary(old_text, new_text)` compares text directly.

## Unified timeline

Pass `snapshots(path)` and the Git commits for the same file to `merge_timeline`. Rows are sorted
by timestamp descending. At a tie, local snapshots come first by descending ID, followed by Git
commits by ascending SHA, author, and summary. The relative time label uses the supplied current
time. Source and case-insensitive text filters can be combined. Local search covers the label,
path, and source name. Git search covers the SHA, author, and summary.

`serialize_index()` writes versioned JSON containing the retained metadata in LRU order.
`deserialize_index(text)` returns the metadata or `.None` for an invalid index. The index can be
used to render timeline rows. Snapshot bytes remain in the store for restoration.

```powershell
blood test mods/timeline --engine native --db ..\..\db\pc-w15-timeline
```
