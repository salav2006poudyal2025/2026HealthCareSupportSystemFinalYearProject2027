export function signOut(signInPath) {
  sessionStorage.removeItem('healthcare-token')
  window.location.assign(signInPath)
}
