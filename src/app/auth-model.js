export function accountRouteMode({ authStatus, storeStatus }) {
  if (authStatus === "checking") return "checking";
  if (authStatus === "signed_in" && storeStatus === "loading") return "checking";
  if (authStatus === "signed_in") return "account";
  return "login";
}

export function dashboardRouteMode({ authStatus, storeStatus, isAdmin }) {
  if (authStatus === "checking") return "checking";
  if (authStatus === "signed_in" && storeStatus === "loading") return "checking";
  return isAdmin ? "dashboard" : "not_found";
}
