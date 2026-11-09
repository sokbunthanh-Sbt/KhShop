import { useState, useEffect } from 'react';
import { settingsService } from '../services/admin/settingsService';

// Module-level cache: the public checkout settings are fetched once per
// page session and shared by every consumer — no duplicate requests.
let cachedSettings = null;
let pendingPromise = null;

export function useStoreSettings() {
  const [settings, setSettings] = useState(cachedSettings);

  useEffect(() => {
    if (cachedSettings) {
      setSettings(cachedSettings);
      return undefined;
    }

    if (!pendingPromise) {
      pendingPromise = settingsService
        .getPublicSettings()
        .then((data) => {
          cachedSettings = data;
          return data;
        })
        .catch((err) => {
          pendingPromise = null; // allow retry on next mount
          throw err;
        });
    }

    let active = true;
    pendingPromise
      .then((data) => {
        if (active) setSettings(data);
      })
      .catch(() => {
        // settings stay null — the summary renders placeholders
      });

    return () => {
      active = false;
    };
  }, []);

  return settings;
}

export default useStoreSettings;
