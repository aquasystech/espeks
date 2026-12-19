// api.js - Jambatan API GitHub Pages ke Google Apps Script eSPeKS
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwsa_ccL8AYUbg0GqIbsNqmFOYdJY-BFngNN0Fdma7aVk9y8RhjeS4zRWEqP-Z4r2N2/exec";

function callAppsScript(actionName, params, successCallback, failureCallback) {
  const sessionToken = (typeof window !== 'undefined')
    ? (window.adminSessionToken || sessionStorage.getItem('espeks_session_token') || '')
    : '';

  fetch(SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      action: actionName,
      params: params,
      sessionToken: sessionToken
    })
  })
  .then(res => res.json())
  .then(res => {
    // Kendalikan tamat tempoh sesi secara automatik bagi portal admin
    if (res && res.authError) {
      if (typeof window !== 'undefined') {
        window.adminSessionToken = '';
        sessionStorage.removeItem('espeks_session_token');
      }
      if (typeof Swal !== 'undefined') {
        Swal.fire({
          icon: 'warning',
          title: 'Sesi Tamat Tempoh',
          text: res.message || 'Sesi log masuk anda telah tamat. Sila log masuk semula.',
          confirmButtonColor: '#153f6a'
        }).then(() => {
          window.location.reload();
        });
      } else {
        alert(res.message || 'Sesi log masuk anda telah tamat. Sila log masuk semula.');
        window.location.reload();
      }
      return;
    }

    if (successCallback) successCallback(res);
  })
  .catch(err => {
    console.error("Ralat Sambungan API (" + actionName + "):", err);
    if (typeof showLoading === 'function') showLoading(false);
    if (failureCallback) {
      failureCallback(err);
    } else if (typeof Swal !== 'undefined') {
      Swal.fire('Ralat Sambungan', 'Gagal menghubungi pelayan data eSPeKS.', 'error');
    }
  });
}

// Pengganti automatik objek google.script.run untuk fail-fail HTML lama
window.google = window.google || {};
window.google.script = {
  run: new Proxy({}, {
    get: function(target, prop) {
      if (prop === 'withSuccessHandler') {
        return function(successCb) {
          return new Proxy({}, {
            get: function(t2, fnName) {
              if (fnName === 'withFailureHandler') {
                return function(failCb) {
                  return new Proxy({}, {
                    get: function(t3, finalFn) {
                      return function(...args) {
                        callAppsScript(finalFn, args.length === 1 ? args[0] : args, successCb, failCb);
                      };
                    }
                  });
                }
              }
              return function(...args) {
                callAppsScript(fnName, args.length === 1 ? args[0] : args, successCb, null);
              };
            }
          });
        };
      }
      return function(...args) {
        callAppsScript(prop, args.length === 1 ? args[0] : args, null, null);
      };
    }
  })
};
