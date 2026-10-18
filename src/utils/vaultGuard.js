// Centralized readiness guard ensuring that no vault operations (backup, restore,
// calculations, or mutations) can access storage or document files while a recovery is pending.

let vaultReadyState = true;
let vaultReadyResolve = null;
let vaultReadyReject = null;
let vaultReadyPromise = Promise.resolve(true);

export function initVaultGuard(hasPendingJournal) {
  vaultReadyState = !hasPendingJournal;
  if (!vaultReadyState) {
    vaultReadyPromise = new Promise((resolve, reject) => {
      vaultReadyResolve = resolve;
      vaultReadyReject = reject;
    });
  } else {
    vaultReadyPromise = Promise.resolve(true);
    vaultReadyResolve = null;
    vaultReadyReject = null;
  }
}

export function isVaultReady() {
  return vaultReadyState;
}

export async function ensureVaultReady() {
  if (vaultReadyState) {
    return true;
  }
  return vaultReadyPromise;
}

export function markVaultReady() {
  vaultReadyState = true;
  if (vaultReadyResolve) {
    vaultReadyResolve(true);
    vaultReadyResolve = null;
    vaultReadyReject = null;
  }
}

export function markVaultRecoveryFailed(err) {
  vaultReadyState = false;
  if (vaultReadyReject) {
    vaultReadyReject(err || new Error('Vault recovery failed'));
    vaultReadyResolve = null;
    vaultReadyReject = null;
  }
  // Setup fresh promise for subsequent retry attempts
  vaultReadyPromise = new Promise((resolve, reject) => {
    vaultReadyResolve = resolve;
    vaultReadyReject = reject;
  });
}
