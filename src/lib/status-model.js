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

function statusLinkKey(value) {
  return String(value || "").trim().toLowerCase();
}

export function linkedExploitForProduct(product = {}, exploits = []) {
  const link = statusLinkKey(product?.metadata?.statusLink || product?.statusLink);
  if (!link) return null;
  return (Array.isArray(exploits) ? exploits : []).find((exploit) => {
    const keys = [exploit?.title, exploit?._id, exploit?.id, exploit?.slug, exploit?.uid]
      .map(statusLinkKey)
      .filter(Boolean);
    return keys.includes(link);
  }) || null;
}

export function productStatusView(product = {}, exploits = []) {
  if (product?.status === "none") return { status: "none", label: "" };
  if (product?.status === "linked") {
    const exploit = linkedExploitForProduct(product, exploits);
    if (exploit) {
      if (detectionState(exploit) === "detected") return { status: "down", label: "Down" };
      if (updateState(exploit) === "not_updated") return { status: "warn", label: "Updating" };
      return { status: "ok", label: "Undetected" };
    }
    return { status: "warn", label: product?.statusLabel || "Updating" };
  }
  return {
    status: product?.status || "none",
    label: product?.statusLabel || "",
    color: product?.status === "custom" ? product?.metadata?.statusColor : undefined,
  };
}

export function visibleStatusProducts(products = []) {
  return (Array.isArray(products) ? products : []).filter((product) => product?.visible !== false && product?.status !== "none");
}

export function productPlatformLabel(product = {}) {
  const platforms = Array.isArray(product.platform) ? product.platform.filter(Boolean) : [];
  if (product.arch === "Universal" || platforms.includes("Universal") || platforms.length >= 4) return "Universal";
  return platforms.length ? platforms.join(" · ") : "Universal";
}

export function matchesProductStatusFilters(product, filters = {}) {
  if (product?.visible === false) return false;
  const status = filters.status || "all";
  const platform = filters.platform || "All";
  const query = (filters.query || "").trim().toLowerCase();
  const statusView = productStatusView(product, filters.exploits || []);

  if (status !== "all" && statusView.status !== status) return false;
  if (platform !== "All") {
    const label = productPlatformLabel(product);
    if (platform === "Universal") {
      if (label !== "Universal") return false;
    } else if (label !== "Universal" && !(product?.platform || []).includes(platform)) {
      return false;
    }
  }
  if (query) {
    const haystack = [product?.name, product?.tagline, product?.tier, product?.category]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  return true;
}

export function countProductStatuses(products = [], exploits = []) {
  const visible = visibleStatusProducts(products);
  return {
    all: visible.length,
    ok: visible.filter((product) => productStatusView(product, exploits).status === "ok").length,
    warn: visible.filter((product) => productStatusView(product, exploits).status === "warn").length,
    down: visible.filter((product) => productStatusView(product, exploits).status === "down").length,
  };
}
