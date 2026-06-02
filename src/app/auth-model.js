export function accountRouteMode({ authStatus, storeStatus }) {
  if (authStatus === "checking") return "checking";
  if (authStatus === "signed_in" && storeStatus === "loading") return "checking";
  if (authStatus === "signed_in") return "account";
  return "login";
}

export function privateStoreRouteStatus({ revalidating, hasLoadedStore }) {
  return revalidating && !hasLoadedStore ? "loading" : "ready";
}

export function dashboardRouteMode({ authStatus, storeStatus, isAdmin }) {
  if (authStatus === "checking") return "checking";
  if (isAdmin) return "dashboard";
  if (authStatus === "signed_in" && storeStatus === "loading") return "checking";
  return "not_found";
}
