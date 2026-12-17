import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocales } from 'expo-localization';
import { useColorScheme } from 'react-native';
import type { Db } from '../data/db';
import { fromExpoSqlite } from '../data/expoDb';
import { migrate } from '../data/migrations';
import { loadSettings, saveSettings } from '../data/settingsRepo';
import { emptyProductFields, type ProductFields } from '../domain/product';
import { DEFAULT_SETTINGS, productDefaultsFrom, type Settings } from '../domain/settings';
import { PremiumController, type PremiumState } from '../features/premium/controller';
import { createExpoIapAdapter } from '../features/premium/storeAdapter';
import { resolveLanguage, stringsFor, type Language, type Strings } from '../i18n';
import { darkPalette, lightPalette, type Theme } from '../ui/theme';

export const DATABASE_NAME = 'profitcalc.db';

/* ---------- database ---------- */

export function useDb(): Db {
  const sqlite = useSQLiteContext();
  return useMemo(() => fromExpoSqlite(sqlite), [sqlite]);
}

/* ---------- settings ---------- */

interface SettingsValue {
  settings: Settings;
  ready: boolean;
  update: (patch: Partial<Settings>) => Promise<void>;
  reload: () => Promise<void>;
}

const SettingsContext = createContext<SettingsValue | null>(null);

function SettingsProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    setSettings(await loadSettings(db));
    setReady(true);
  }, [db]);

  useEffect(() => {
    let alive = true;
    loadSettings(db)
      .catch(() => DEFAULT_SETTINGS) // unreadable settings fall back to defaults
      .then((loaded) => {
        if (!alive) return;
        setSettings(loaded);
        setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [db]);

  const update = useCallback(
    async (patch: Partial<Settings>) => {
      setSettings(await saveSettings(db, patch));
    },
    [db],
  );

  const value = useMemo(() => ({ settings, ready, update, reload }), [settings, ready, update, reload]);
  // Children mount only once settings are known, so defaults never flash.
  return <SettingsContext.Provider value={value}>{ready ? children : null}</SettingsContext.Provider>;
}

export function useSettings(): SettingsValue {
  const v = useContext(SettingsContext);
  if (!v) throw new Error('useSettings must be used inside AppProviders');
  return v;
}

/* ---------- theme ---------- */

/** Works outside providers too (error screens), falling back to the system scheme. */
export function useAppTheme(): Theme {
  const settings = useContext(SettingsContext)?.settings ?? DEFAULT_SETTINGS;
  const system = useColorScheme();
  const dark = settings.themeMode === 'dark' || (settings.themeMode === 'system' && system === 'dark');
  return useMemo(() => ({ dark, colors: dark ? darkPalette : lightPalette }), [dark]);
}

/* ---------- language ---------- */

/** Current UI language. Works outside providers too, following the device language. */
export function useLanguage(): Language {
  const setting = useContext(SettingsContext)?.settings.language ?? 'system';
  const locales = useLocales();
  return resolveLanguage(
    setting,
    locales.map((l) => l.languageCode),
  );
}

/** Translated strings for the current language. */
export function useT(): Strings {
  return stringsFor(useLanguage());
}

/* ---------- premium ---------- */

interface PremiumValue extends PremiumState {
  isPremium: boolean;
  purchase: () => Promise<void>;
  restore: () => Promise<boolean>;
  clearError: () => void;
}

const PremiumContext = createContext<PremiumValue | null>(null);

function PremiumProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const controller = useMemo(() => new PremiumController(db, createExpoIapAdapter()), [db]);
  const [state, setState] = useState<PremiumState>(controller.getState());

  useEffect(() => {
    const unsubscribe = controller.subscribe(setState);
    void controller.start();
    return () => {
      unsubscribe();
      void controller.stop();
    };
  }, [controller]);

  const value = useMemo<PremiumValue>(
    () => ({
      ...state,
      isPremium: state.status === 'premium',
      purchase: () => controller.purchase(),
      restore: () => controller.restore(),
      clearError: () => controller.clearError(),
    }),
    [state, controller],
  );
  return <PremiumContext.Provider value={value}>{children}</PremiumContext.Provider>;
}

export function usePremium(): PremiumValue {
  const v = useContext(PremiumContext);
  if (!v) throw new Error('usePremium must be used inside AppProviders');
  return v;
}

/* ---------- calculator draft (shared by calculator and tools) ---------- */

interface DraftValue {
  draft: ProductFields;
  setDraft: (next: ProductFields) => void;
  /** Id of the saved product the draft was loaded from, if any. */
  sourceId: string | null;
  loadDraft: (fields: ProductFields, sourceId: string | null) => void;
  resetDraft: () => void;
}

const DraftContext = createContext<DraftValue | null>(null);

function DraftProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const [draft, setDraft] = useState<ProductFields>(() => emptyProductFields(productDefaultsFrom(settings)));
  const [sourceId, setSourceId] = useState<string | null>(null);

  const value = useMemo<DraftValue>(
    () => ({
      draft,
      sourceId,
      setDraft,
      loadDraft: (fields, id) => {
        setDraft(fields);
        setSourceId(id);
      },
      resetDraft: () => {
        setSourceId(null);
        setDraft(emptyProductFields(productDefaultsFrom(settings)));
      },
    }),
    [draft, sourceId, settings],
  );
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}

export function useDraft(): DraftValue {
  const v = useContext(DraftContext);
  if (!v) throw new Error('useDraft must be used inside AppProviders');
  return v;
}

/* ---------- composition ---------- */

export function AppProviders({ children, onDatabaseError }: { children: ReactNode; onDatabaseError: (e: Error) => void }) {
  return (
    <SQLiteProvider
      databaseName={DATABASE_NAME}
      onInit={async (db) => {
        await migrate(fromExpoSqlite(db));
      }}
      onError={onDatabaseError}
    >
      <SettingsProvider>
        <PremiumProvider>
          <DraftProvider>{children}</DraftProvider>
        </PremiumProvider>
      </SettingsProvider>
    </SQLiteProvider>
  );
}
