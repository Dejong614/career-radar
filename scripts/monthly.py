"""Export one real, deduplicated inventory per observed UTC month."""
import json
import subprocess
import sys
from pathlib import Path

from matching import job_kind


def main():
    months = {}

    def observe(snapshot):
        at = snapshot["generated_at"]
        month = at[:7]
        if month in months and months[month]["at"] >= at:
            return
        jobs = {}
        for job in snapshot["jobs"]:
            kind = job_kind(job)
            if kind in ("job", "unspecified", "intern"):
                jobs[job["id"]] = [job["track"], "intern" if kind == "intern" else "job", job["title"]]
        months[month] = dict(at=at, jobs=list(jobs.values()),
                             traffic_jobs=snapshot.get("traffic_jobs_collected", False),
                             sources=len(snapshot["sources"]))

    observe(json.loads(Path("data/jobs.json").read_text(encoding="utf-8")))
    revisions = subprocess.check_output(["git", "log", "--format=%H", "--", "data/jobs.json"], text=True)
    for revision in revisions.splitlines():
        raw = subprocess.check_output(["git", "show", revision + ":data/jobs.json"])
        observe(json.loads(raw))

    Path(sys.argv[1]).write_text(json.dumps(months, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    main()
