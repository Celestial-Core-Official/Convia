export function detectionState(exploit) {
  return exploit?.detected === true ? "detected" : "undetected";
}

export function updateState(exploit) {
  return exploit?.updateStatus === true ? "working" : "not_updated";
}

export function matchesExploitFilters(exploit, filters) {
  const detection = filters?.detection || "all";
  const update = filters?.update || "all";
  const query = (filters?.query || "").trim().toLowerCase();

  if (detection !== "all" && detectionState(exploit) !== detection) return false;
  if (update !== "all" && updateState(exploit) !== update) return false;
  if (filters?.freeOnly && exploit?.free !== true) return false;
  if (query && !String(exploit?.title || "").toLowerCase().includes(query)) return false;
  return true;
}

export function countExploitStatuses(exploits = []) {
  const visible = exploits.filter((exploit) => !exploit?.hidden);
  return {
    all: visible.length,
    detected: visible.filter((exploit) => detectionState(exploit) === "detected").length,
    undetected: visible.filter((exploit) => detectionState(exploit) === "undetected").length,
    working: visible.filter((exploit) => updateState(exploit) === "working").length,
    notUpdated: visible.filter((exploit) => updateState(exploit) === "not_updated").length,
    free: visible.filter((exploit) => exploit?.free === true).length,
  };
}

export function exploitSortRank(exploit) {
  if (updateState(exploit) === "working" && detectionState(exploit) === "undetected") return 0;
  if (updateState(exploit) === "working") return 1;
  if (detectionState(exploit) === "undetected") return 2;
  return 3;
}
