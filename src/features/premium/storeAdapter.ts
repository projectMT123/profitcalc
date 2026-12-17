import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import {
  ErrorCode,
  endConnection,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  isTransactionVerifiedIOS,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
  type Purchase,
  type PurchaseError,
} from 'expo-iap';
import { StoreError, type StoreAdapter, type StoreErrorKind } from './controller';
import type { StorePurchase } from './entitlement';

/** Keeps the original store object so finishTransaction gets exactly what the store sent. */
type AdaptedPurchase = StorePurchase & { raw: Purchase };

function adapt(p: Purchase): AdaptedPurchase {
  return {
    productId: p.productId,
    purchaseState: p.purchaseState,
    transactionId: 'transactionId' in p ? (p.transactionId ?? null) : null,
    purchaseToken: p.purchaseToken ?? null,
    transactionDate: p.transactionDate,
    revocationDateIOS: 'revocationDateIOS' in p ? (p.revocationDateIOS ?? null) : null,
    raw: p,
  };
}

function errorKind(code: ErrorCode | string | undefined): StoreErrorKind {
  switch (code) {
    case ErrorCode.UserCancelled:
      return 'cancelled';
    case ErrorCode.AlreadyOwned:
      return 'already-owned';
    case ErrorCode.NetworkError:
    case ErrorCode.ServiceTimeout:
    case ErrorCode.ServiceDisconnected:
    case ErrorCode.RemoteError:
      return 'network';
    case ErrorCode.Pending:
    case ErrorCode.DeferredPayment:
      return 'pending';
    case ErrorCode.IapNotAvailable:
    case ErrorCode.BillingUnavailable:
    case ErrorCode.ItemUnavailable:
    case ErrorCode.SkuNotFound:
    case ErrorCode.FeatureNotSupported:
      return 'unavailable';
    default:
      return 'unknown';
  }
}

const FRIENDLY: Record<StoreErrorKind, string> = {
  cancelled: 'Purchase cancelled.',
  'already-owned': 'You already own Premium. Restoring it now.',
  network: 'Could not reach the store. Check your connection and try again.',
  unavailable: 'Purchases are not available right now. Make sure you are signed in to the store.',
  pending: 'Your payment is pending approval. Premium unlocks as soon as it completes.',
  unknown: 'The store reported an error. Please try again.',
};

export function toFriendlyError(e: unknown): StoreError {
  if (e instanceof StoreError) return e;
  const code = (e as Partial<PurchaseError> | undefined)?.code;
  const kind = errorKind(code);
  return new StoreError(kind, FRIENDLY[kind]);
}

function isPurchase(p: unknown): p is Purchase {
  return typeof p === 'object' && p !== null && 'productId' in p && 'purchaseState' in p;
}

export function createExpoIapAdapter(): StoreAdapter | null {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return null;
  // Expo Go has no store billing module; purchases need a development or store build.
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  const platform = Platform.OS;

  const wrap = async <T>(fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn();
    } catch (e) {
      throw toFriendlyError(e);
    }
  };

  return {
    platform,
    connect: () => wrap(async () => void (await initConnection())),
    disconnect: () => wrap(async () => void (await endConnection())),
    fetchProduct: (sku) =>
      wrap(async () => {
        const result = await fetchProducts({ skus: [sku], type: 'in-app' });
        const list = Array.isArray(result) ? result : [];
        const p = list.find((x) => x.id === sku);
        return p ? { displayPrice: p.displayPrice, title: p.title } : null;
      }),
    requestPurchase: (sku) =>
      wrap(async () => {
        await requestPurchase({
          request: { apple: { sku }, google: { skus: [sku] } },
          type: 'in-app',
        });
      }),
    restore: () =>
      wrap(async () => {
        await restorePurchases();
        const purchases = await getAvailablePurchases();
        return purchases.filter(isPurchase).map(adapt);
      }),
    ownedPurchases: () =>
      wrap(async () => {
        const purchases = await getAvailablePurchases();
        return purchases.filter(isPurchase).map(adapt);
      }),
    isVerified: (purchase) =>
      wrap(async () => {
        if (platform === 'ios') return isTransactionVerifiedIOS(purchase.productId);
        // Google Play Billing returns only purchases signed by Play for this app;
        // without a backend there is no stronger check available on-device.
        return true;
      }),
    finish: (purchase) =>
      wrap(async () => {
        const raw = (purchase as Partial<AdaptedPurchase>).raw;
        if (!raw) return;
        await finishTransaction({ purchase: raw, isConsumable: false });
      }),
    onPurchase: (listener) => {
      const sub = purchaseUpdatedListener((p) => listener(adapt(p)));
      return () => sub.remove();
    },
    onError: (listener) => {
      const sub = purchaseErrorListener((e) => listener(toFriendlyError(e)));
      return () => sub.remove();
    },
  };
}
