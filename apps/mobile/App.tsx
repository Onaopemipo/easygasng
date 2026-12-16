import { Button, Copy } from "./CustomerUI";
import { FieldOfflineBoundary, FieldOfflineNotes } from "./FieldOffline";
import { fieldOfflineStore } from "./field-offline-native";
import type { OfflineBook } from "./field-offline-store";
import { signOutMobileSession } from "../../packages/business-rules/src/mobile-sign-out";
import {readCheckoutDraft} from "./CustomerCheckoutDraft";
import {
  withAuthDeadline,
  isAuthenticationAction,
} from "../../packages/business-rules/src/auth-request";
import { NativeAuth, AuthKeyboardFrame } from "./AuthPresentation";
import AuthRecovery from "./AuthRecovery";
import { NextCatalogue, NextProduct, NextCart } from "./MobileNextCatalogue";
import {
  CustomerNextQuotations,
  CustomerNextTestimonials,
} from "./MobileNextCustomerExtras";
import MobileNextOrders from "./MobileNextOrders";
import { singleFlightRefresh } from "../../packages/business-rules/src/native-order-refresh";
import {
  NextIntro,
  NextList,
  NextRow,
  NextHeader,
  NextTabs,
  NextDockContext,
  customerNextTabs,
  businessNextTabs,
  nextActiveTab,
} from "./MobileNextUI";
import {
  StaffNextHome,
  StaffNextAccount,
  CustomerNextDirectory,
} from "./MobileNextWorkspaces";
import { ScreenCanvas, fullWidthScreenContent } from "./ScreenCanvas";
import { ScreenTransition } from "./ScreenTransition";
import BrandLogo from "./BrandLogo";
import {
  NativeEntryScreen,
  NativePublicPolicies,
  NativeServiceInfo,
} from "./NativeEntry";
import {
  nativeEntryLink,
  type NativeEntry,
} from "../../packages/business-rules/src/native-entry-links";
import NativeBusinessWorkspace from "./NativeBusinessWorkspace";
import {
  nativeWorkspaces,
  nativeInternalDestination,
} from "../../packages/business-rules/src/native-workspaces";
import { useCheckoutPayments, CheckoutWalletBalance } from "./CheckoutPayments";
import {
  checkoutAddresses,
  checkoutDelivery,
  defaultCheckoutAddress,
  type CheckoutDetailsOffer,
} from "../../packages/business-rules/src/checkout-delivery";
import { bookingPhone } from "../../packages/business-rules/src/booking-contact";
import { useCheckoutProfile } from "./useCheckoutProfile";
import { CookingGasProfiles } from "./CookingGasProfiles";
import OwnerSupportWorkspace from "./OwnerSupportWorkspace";
import OwnerGovernanceWorkspace, {
  isOwnerGovernanceScreen,
} from "./OwnerGovernanceWorkspace";
import { OwnerWorkspace, type OwnerScope } from "./OwnerWorkspace";
import { OwnerApprovals } from "./OwnerApprovals";
import { FinanceOverview } from "./FinanceOverview";
import { SalesCustomerLookup } from "./SalesCustomerLookup";
import { OwnerOverview } from "./OwnerOverview";

import { friendlyMessage } from "../../packages/business-rules/src/friendly-message";
import { EasyGasAlert } from "./AppAlert";
import { PASSWORD_MIN_LENGTH } from "../../packages/business-rules/src/password-policy";
import { EasyGasLoader } from "./EasyGasLoader";
import { stopDriverLocation } from "./driver-location";
import { NativeHostedPayment, NativePaymentReturn } from "./HostedPayment";
import TechnicianWorkspace from "./TechnicianWorkspace";
import TechnicianSignIn from "./TechnicianSignIn";
import DriverWorkspace from "./DriverWorkspace";
import DriverSignIn from "./DriverSignIn";
import { RemoteReadScope, ScreenTitleContext } from "./CustomerUI";
import { customerMobileLink } from "../../packages/business-rules/src/customer-mobile";
import CustomerWallet from "./CustomerWallet";
import TrackingSummary from "./TrackingSummary";
import FleetLocations from "./FleetLocations";
import { withoutRiderLocations } from "../../packages/business-rules/src/rider-location";
import Cylinders from "./Cylinders";
import CustomerNotifications from "./CustomerNotifications";
import AccountHub, { GuestNextAccount } from "./AccountHub";
import Invoices from "./Invoices";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "./theme";
import CustomerHome from "./CustomerHome";
import Constants from "expo-constants";
import { assertMobileApiOrigin } from "../../packages/business-rules/src/mobile-origin";
import OrderVisit from "./OrderVisit";
import CustomerOrderRefunds from "./CustomerOrderRefunds";
import { DriverPhoto } from "./DriverPhoto";
import DriverOperations from "./DriverOperations";
import {
  NativeEasyRewards,
  NativeSmartOffers,
  NativeRewardSelector,
} from "./EasyRewards";
import { deliveryFailureReasons } from "../../packages/business-rules/src/order-tracking";
import { randomUUID } from "expo-crypto";
import GasOrder from "./GasOrder";
import CombinedCheckout from "./CombinedCheckout";
import Onboarding from "./Onboarding";
import {
  canAutoShowIntroduction,
  introductionAudience,
} from "../../packages/business-rules/src/customer-introduction";
import Services from "./Services";
import TechniciansManagement from "./TechniciansManagement";
import {
  loadQueue,
  saveQueue,
  enqueueDelivery,
  type PendingDelivery,
} from "./offline";
import Workflows, { NativeForm, MobileSupportInbox } from "./Workflows";
import RetailPos, { canOpenRetailPos } from "./RetailPos";
import React, { useState, useEffect, useRef } from "react";
import {
  Image,
  StyleSheet,
  Platform,
  Linking,
  Keyboard,
  StatusBar,
  BackHandler,
  AppState,
} from "react-native";
import { View, ScrollView, Pressable } from "./surfaces";
import {
  FieldCaption,
  fieldAccessibilityLabel,
  Text,
  TextInput,
} from "./typography";
import * as SecureStore from "expo-secure-store";
const origin = process.env.EXPO_PUBLIC_API_URL ?? "http://127.0.0.1:3003";
const currency = (n: number | string | null) =>
  n === null ? "Pricing soon" : `₦${(Number(n) / 100).toLocaleString("en-NG")}`;
type Item = { productId: string; quantity: number };
export default function App() {
  const palette = useTheme().colors;

  const s = useSColours();

  const { dark, colors, preference, setPreference } = useTheme();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [offlineBook, setOfflineBook] = useState<OfflineBook | null>(null);
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const offlineReconnectBusy = useRef(false);
  const [entryLink, setEntryLink] = useState<NativeEntry | null>(null);
  const [intro, setIntro] = useState({ revision: 0, preview: false });
  const technicianShell = Constants.expoConfig?.extra?.technicianOnly === true;
  const driverShell = Constants.expoConfig?.extra?.driverOnly === true;
  const [driverRecover, setDriverRecover] = useState(false);
  const [token, setToken] = useState<string | null>(null),
    [user, setUser] = useState<any>(null),
    [catalogue, setCatalogue] = useState<any>(null),
    [screen, setScreen] = useState("home"),
    [ownerScope, setOwnerScope] = useState<OwnerScope>({
      branchId: "",
      period: "month",
    }),
    [cart, setCart] = useState<Item[]>([]),
    [hydrated, setHydrated] = useState(false),
    [orders, setOrders] = useState<any[] | null>(null),
    [ordersScope, setOrdersScope] = useState<string | null>(null),
    [pendingDeliveries, setPendingDeliveries] = useState<PendingDelivery[]>([]),
    [syncing, setSyncing] = useState(false),
    [wallet, setWallet] = useState<any>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [loginError, setLoginError] = useState(""),
    [authBusy, setAuthBusy] = useState(false),
    [identifier, setIdentifier] = useState(""),
    [password, setPassword] = useState(""),
    [newPassword, setNewPassword] = useState(""),
    [passwordChangeRequired, setPasswordChangeRequired] = useState(false),
    [name, setName] = useState(""),
    [register, setRegister] = useState(false),
    [search, setSearch] = useState(""),
    [category, setCategory] = useState("All"),
    [detail, setDetail] = useState<any>(null),
    [address, setAddress] = useState({
      name: "",
      phone: "",
      street: "",
      zone: "",
    }),
    [paymentMethod, setPaymentMethod] = useState("cash_on_delivery"),
    [rewardPoints, setRewardPoints] = useState(""),
    [rewardOfferId, setRewardOfferId] = useState(""),
    [orderFilter, setOrderFilter] = useState<string | null>(null),
    [date, setDate] = useState(""),
    [window, setWindow] = useState(""),
    [key, setKey] = useState<string | null>(null);
  const [nextDock, setNextDock] = useState<React.ReactNode>(null);
  const checkoutPayments = useCheckoutPayments(
    api,
    user?.id,
    catalogue?.gas?.locations?.find((l: any) => l.name === address.zone)
      ?.branch_id ?? "lagos",
    screen === "checkout" && ["customer", "commercial"].includes(user?.role),
  );
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [screen, user?.id, register]);
  const navHistory = useRef<string[]>(["home"]);
  const authRouteRef = useRef({ screen, register, guest: !user });
  authRouteRef.current = { screen, register, guest: !user };
  const serviceBack = useRef<(() => boolean) | null>(null);
  const pendingServiceSignIn = useRef<string | null>(null);
  const checkoutGuestDraft = useRef<any>(null);
  const [repeatDraft, setRepeatDraft] = useState<any>(null);
  useEffect(()=>{if (!["gas-order","checkout"].includes(screen)) setRepeatDraft(null);},[screen]);
  const [initialServiceId, setInitialServiceId] = useState<
    string | undefined
  >();
  const pendingLink = useRef<{ screen: string; id?: string } | null>(null);
  const initialLink = useRef(false);
  const [initialLinkResolved, setInitialLinkResolved] = useState(false);
  useEffect(() => {
    if (screen !== "services") setInitialServiceId(undefined);
    if (screen !== "login") pendingServiceSignIn.current = null;
    const history = navHistory.current;
    if (history.at(-1) !== screen) {
      if (screen === "home") navHistory.current = ["home"];
      else history.push(screen);
    }
  }, [screen]);
  useEffect(() => {
    if (screen !== "login") {
      setPassword("");
      setNewPassword("");
      setPasswordChangeRequired(false);
      setLoginError("");
    }
  }, [screen]);
  function back() {
    const route = authRouteRef.current;
    if (route.guest && route.screen === "login") {
      if (route.register) {
        setRegister(false); setPassword(""); setNewPassword(""); setLoginError(""); setPasswordChangeRequired(false); return true;
      }
      while (["login", "recovery", "entry-link"].includes(navHistory.current.at(-1) ?? "")) {
        navHistory.current.pop();
      }
      setScreen(navHistory.current.at(-1) ?? "home");
      return true;
    }
    if (route.guest && ["recovery", "entry-link"].includes(route.screen)) {
      setScreen("login");
      return true;
    }
    if (serviceBack.current?.()) return true;
    if (navHistory.current.at(-1) === "orders" && orderFilterRef.current) {
      setOrderFilter(null);
      return true;
    }
    if (navHistory.current.length < 2) return false;
    navHistory.current.pop();
    setScreen(navHistory.current.at(-1) ?? "home");
    return true;
  }
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      back,
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    const handle = (url: string) => {
      const entry = nativeEntryLink(url, origin);
      if (entry) {
        if (user) {
          setError(
            "Sign out before opening an account-entry link. Your current workspace has been preserved.",
          );
          return;
        }
        setEntryLink(entry);
        setScreen("entry-link");
        return;
      }
      const dest = customerMobileLink(url);
      if (!dest) return;
      if (user && !["customer", "commercial"].includes(user.role)) {
        setError(
          "This link is for customer accounts. Your staff workspace has been preserved.",
        );
        return;
      }
      if (!user) {
        pendingLink.current = dest;
        setScreen("login");
        return;
      }
      setOrderFilter(dest.id ?? null);
      setScreen(dest.screen);
    };
    if (!initialLink.current) {
      initialLink.current = true;
      Linking.getInitialURL()
        .then((url) => {
          if (url) handle(url);
        })
        .catch(() => {})
        .finally(() => setInitialLinkResolved(true));
    }
    const listener = Linking.addEventListener("url", (event) =>
      handle(event.url),
    );
    return () => listener.remove();
  }, [hydrated, user?.id]);
  const trackingOperations = useRef(new Map<string, string>());
  const [walletRevision, retryWallet] = useState(0);
  const [ordersRevision, retryOrders] = useState(0);
  function trackingKey(action: string, o: any) {
    const identity = `${action}:${o.id}:${o.tracking_version}`;
    if (!trackingOperations.current.has(identity))
      trackingOperations.current.set(identity, randomUUID());
    return trackingOperations.current.get(identity)!;
  }
  const accountRef = useRef<string | null>(null);
  accountRef.current = user?.id ?? null;
  const sessionRef = useRef<string | null>(token);
  sessionRef.current = token;
  const orderFilterRef = useRef(orderFilter);
  orderFilterRef.current = orderFilter;
  const lastScreen = useRef(screen);
  useEffect(() => {
    EasyGasAlert.dismissAll();
  }, [user?.id]);
  function navigateCustomer(destination: string) {
    if (
      !user &&
      ![
        "home",
        "gas-order",
        "services",
        "products",
        "cart",
        "detail",
        "appearance",
        "recovery",
        "login",
      ].includes(destination)
    ) {
      pendingLink.current = { screen: destination };
      setScreen("login");
      return;
    }
    setScreen(destination);
  }
  function clearPrivateState(keepGuestCheckout = false) {
    if (!keepGuestCheckout) checkoutGuestDraft.current = null;
    setRepeatDraft(null);
    setEntryLink(null);
    setNativeScope({});
    setOwnerScope({ branchId: "", period: "month" });
    navHistory.current = ["home"];
    trackingOperations.current.clear();
    setOrders(null);
    setOrdersScope(null);
    setOrderFilter(null);
    setPendingDeliveries([]);
    setWallet(null);
    setRewardPoints("");
    setRewardOfferId("");
    setAddress({ name: "", phone: "", street: "", zone: "" });
    setDate("");
    setWindow("");
    setPaymentMethod("cash_on_delivery");
    setKey(null);
    setPassword("");
  }
  const [nativeScope, setNativeScope] = useState<Record<string, string>>({});
  function openNativeWorkspace(path: string) {
    const destination = nativeInternalDestination(path);
    if (!destination) {
      setError(
        "This link has no native destination. Return to the workspace directory.",
      );
      return;
    }
    if ("orderId" in destination) setOrderFilter(destination.orderId || null);
    setNativeScope(
      ("scope" in destination ? destination.scope : undefined) || {},
    );
    setScreen(destination.screen);
  }
  function ownerWorkspace(mode: "home" | "operations" | "finance" | "reports") {
    return (
      <OwnerWorkspace
        key={user?.id + mode}
        api={api}
        mode={mode}
        scope={ownerScope}
        onScope={setOwnerScope}
        navigate={setScreen}
        openWorkspace={openNativeWorkspace}
      />
    );
  }

  async function api(
    action: string,
    data?: any,
    session = token,
    requestSignal?: AbortSignal,
  ) {
    if (action === "checkout" && data) data = { ...data, source: "MOBILE" };
    if (action === "checkout.mixed" && data?.products)
      data = { ...data, products: { ...data.products, source: "MOBILE" } };
    assertMobileApiOrigin(
      origin,
      __DEV__,
      Constants.expoConfig?.extra?.easygasRuntime === "local-demo",
    );
    const multipart = data instanceof FormData;
    const send = async (signal?: AbortSignal) => {
      const response = await fetch(`${origin}/api/${action}`, {
        signal,
        method: data === undefined ? "GET" : "POST",
        headers: {
          ...(multipart ? {} : { "Content-Type": "application/json" }),
          "x-easygas-client": "native",
          ...(session ? { Authorization: `Bearer ${session}` } : {}),
        },
        ...(data === undefined
          ? {}
          : { body: multipart ? data : JSON.stringify(data) }),
      });
      const body = await response.json();
      return { response, body };
    };
    const { response, body } = isAuthenticationAction(action)
      ? await withAuthDeadline(send, requestSignal)
      : await send(requestSignal);
    if (!response.ok) {
      if ([401,403].includes(response.status) && session && action === "me") {
        await fieldOfflineStore.forget(origin,session).catch(()=>{});
        setOfflineBook(null);setOfflineOpen(false);
      }
      if (
        response.status === 401 &&
        session &&
        sessionRef.current === session
      ) {
        await SecureStore.deleteItemAsync("easygas.session");
        setToken(null);
        setUser(null);
        clearPrivateState();
        setScreen("login");
      }
      throw Object.assign(
        new Error(friendlyMessage(body.error ?? "Please try again.")),
        {
          status: response.status,
          code: body.code,
        },
      );
    }
    if (body.signedOut && sessionRef.current === session) {
      await SecureStore.deleteItemAsync("easygas.session");
      setToken(null);
      setUser(null);
      clearPrivateState();
      setScreen("login");
    }
    return body;
  }
  async function offerCheckoutDetails(orderId?: string) {
    const customerId = user?.id;
    if (!orderId || !customerId || accountRef.current !== customerId) return;
    let offer: CheckoutDetailsOffer;
    try {
      offer = await api("account.checkout-details", { orderId });
    } catch {
      return;
    }
    if (accountRef.current !== customerId || (!offer.phone && !offer.address))
      return;

    const keep = (phone: boolean, address: boolean) => async () => {
      if (accountRef.current !== customerId) return;
      try {
        await api("account.checkout-details", {
          orderId,
          save: { phone, address, version: offer.version },
        });
        if (accountRef.current === customerId)
          EasyGasAlert.alert(
            "Delivery details saved",
            "We’ll use them for future orders.",
          );
      } catch (error) {
        if (accountRef.current === customerId)
          EasyGasAlert.alert(
            "Delivery details weren’t saved",
            friendlyMessage(error),
            [
              {
                text: "Try again",
                onPress: () => offerCheckoutDetails(orderId),
              },
              { text: "Keep for this order only", style: "cancel" },
            ],
          );
      }
    };
    const address = offer.address;
    EasyGasAlert.alert(
      "Save delivery details for next time?",
      [
        offer.phone && `Delivery phone number: ${offer.phone}`,
        address &&
          `Address: ${address.street}, ${address.zone}. Recipient: ${address.recipient}. A saved address includes its contact number.`,
      ]
        .filter(Boolean)
        .join("\n"),
      [
        ...(offer.phone && address
          ? [{ text: "Save phone and address", onPress: keep(true, true) }]
          : []),
        ...(offer.phone
          ? [
              {
                text: address ? "Save phone only" : "Save phone number",
                onPress: keep(true, false),
              },
            ]
          : []),
        ...(address
          ? [
              {
                text: offer.phone ? "Save address only" : "Save address",
                onPress: keep(false, true),
              },
            ]
          : []),
        { text: "Use for this order only", style: "cancel" },
      ],
    );
  }
  const ordersAction = orderFilter
    ? "orders?id=" + encodeURIComponent(orderFilter)
    : "orders";
  async function reloadOrders() {
    const next = await api(ordersAction);
    if (
      accountRef.current !== user?.id ||
      orderFilterRef.current !== orderFilter
    )
      return;
    setOrders(
      AppState.currentState === "active" ? next : withoutRiderLocations(next),
    );
    setOrdersScope(orderFilter ?? "");
  }
  useEffect(() => {
    (async () => {
      try {
        let savedCart: any = [];
        try {
          savedCart = JSON.parse((await SecureStore.getItemAsync("easygas.cart")) ?? "[]");
        } catch {
          setError("Your saved cart could not be restored. You can still sign in.");
        }
        if (Array.isArray(savedCart))
          setCart(
            savedCart
              .filter(
                (i) =>
                  typeof i.productId === "string" &&
                  Number.isInteger(i.quantity) &&
                  i.quantity > 0 &&
                  i.quantity <= 20,
              )
              .slice(0, 30),
          );
        const saved = await SecureStore.getItemAsync("easygas.session");
        if (saved) setToken(saved);
        if (saved) {
          const me = await api("me", undefined, saved);
          setUser(me.user);
        }
      } catch (e: any) {
        setError(e.message);
      } finally {
        setHydrated(true);
        setLoading(false);
      }
    })();
  }, []);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    api("catalogue", undefined, null, controller.signal)
      .then(c => { if (active) setCatalogue(c); })
      .catch(e => { if (active && !controller.signal.aborted) setError(e.message); });
    return () => { active = false; controller.abort(); };
  }, []);
  useEffect(() => {
    if (hydrated)
      SecureStore.setItemAsync("easygas.cart", JSON.stringify(cart)).catch(() =>
        setError("Your cart could not be saved on this device."),
      );
  }, [cart, hydrated]);
  useEffect(() => {
    if (lastScreen.current !== screen) {
      lastScreen.current = screen;
      setError("");
    }
  }, [screen]);
  const checkoutCustomerId = screen === "checkout" ? user?.id : undefined;
  const { profile: checkoutProfile, loading: loadingDelivery } =
    useCheckoutProfile(api, checkoutCustomerId);
  const savedCheckoutAddresses = checkoutAddresses(checkoutProfile).filter(
    (item) => catalogue?.zones?.includes(item.zone),
  );
  const [checkoutAddressId, setCheckoutAddressId] = useState<string>();
  useEffect(() => {
    if (!checkoutCustomerId) {
      setCheckoutAddressId(undefined);
      return;
    }
    if (loadingDelivery || !catalogue || checkoutAddressId !== undefined)
      return;
    const chosen = defaultCheckoutAddress(savedCheckoutAddresses);
    setCheckoutAddressId(chosen?.id ?? "");
    const { name, phone, street, zone } = checkoutDelivery(
      checkoutProfile,
      chosen,
      user?.name,
    );
    setAddress({ name, phone, street, zone });
  }, [
    checkoutCustomerId,
    checkoutProfile,
    loadingDelivery,
    catalogue,
    checkoutAddressId,
    user?.name,
  ]);
  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    if (screen === "orders") return;
    if (user && ["wallet", "checkout"].includes(screen)) {
      setError("");
      setLoading(true);
      api("wallet")
        .then((data) => {
          if (active) setWallet(data);
        })
        .catch((e) => {
          if (active) setError(e.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else setLoading(false);
    return () => {
      active = false;
    };
  }, [screen, user, hydrated, walletRevision]);
  useEffect(() => {
    let active = true;
    setPendingDeliveries([]);
    if (user?.role === "driver")
      loadQueue(user.id)
        .then((q) => {
          if (active) setPendingDeliveries(q);
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    return () => {
      active = false;
    };
  }, [user?.id]);
  useEffect(() => {
    if (!user || screen !== "orders") return;
    const scope = orderFilter ?? "";
    let active = true;
    let generation = 0;
    const clearLocations = () => {
      generation++;
      setOrders((prior) => prior && withoutRiderLocations(prior));
    };
    const refreshTracking = singleFlightRefresh(async (initial = false) => {
      if (AppState.currentState !== "active" && !initial) return;
      const request = ++generation;
      if (initial) {
        setError("");
        setLoading(true);
      }
      await api(ordersAction)
        .then((next) => {
          if (!active || request !== generation) return;
          setOrders(
            AppState.currentState === "active"
              ? next
              : withoutRiderLocations(next),
          );
          setOrdersScope(scope);
          setError("");
          setLoading(false);
        })
        .catch((e) => {
          if (!active || request !== generation) return;
          clearLocations();
          setError(
            initial
              ? e.message
              : "Tracking couldn’t refresh. Displayed order status may be out of date.",
          );
          setLoading(false);
        });
    });
    clearLocations();
    refreshTracking(true);
    const timer = setInterval(() => refreshTracking(), 15000);
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshTracking();
      else clearLocations();
    });
    return () => {
      active = false;
      clearInterval(timer);
      listener.remove();
    };
  }, [user?.id, token, screen, orderFilter, ordersAction, ordersRevision]);
  async function syncDeliveries() {
    if (!user || syncing) return;
    setSyncing(true);
    const uid = user.id;
    try {
      let queue = await loadQueue(uid);
      for (const event of [...queue]) {
        try {
          await api("delivery.complete", {
            orderId: event.orderId,
            version: event.version,
            handover: event.handover,
            operationKey: event.operationKey ?? event.id,
            code: event.code,
            collectedKobo: event.collectedKobo,
          });
          queue = queue.filter((q) => q.id !== event.id);
        } catch (e: any) {
          if (!e.status || e.status === 401) throw e;
          queue = queue.map((q) =>
            q.id === event.id ? { ...q, error: e.message } : q,
          );
        }
        await saveQueue(uid, queue);
      }
      const currentOrders = await api("orders");
      if (accountRef.current === uid) {
        setPendingDeliveries(queue);
        setOrders(currentOrders);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSyncing(false);
    }
  }
  const authSubmitting = useRef(false);
  const signingOut = useRef(false);
  const authController = useRef<AbortController | null>(null);
  useEffect(() => () => authController.current?.abort(), [screen, register]);
  async function login() {
    if (authSubmitting.current || signingOut.current) return;
    if (passwordChangeRequired && newPassword.length < PASSWORD_MIN_LENGTH) {
      setLoginError(
        `Use at least ${PASSWORD_MIN_LENGTH} characters for your new password.`,
      );
      return;
    }
    authSubmitting.current = true;
    const controller = new AbortController();
    authController.current = controller;
    setAuthBusy(true);
    setError("");
    setLoginError("");
    try {
      const result = await api(
        technicianShell
          ? "technician.login"
          : driverShell
            ? "driver.login"
            : register
              ? "register"
              : "login",
        {
          ...(register ? { email: identifier } : { identifier }),
          password,
          ...(passwordChangeRequired ? { newPassword } : {}),
          ...(register ? { name } : {}),
        },
        null,
        controller.signal,
      );
      if (result.passwordChangeRequired) {
        setPasswordChangeRequired(true);
        return;
      }
      const me = await api("me", undefined, result.token, controller.signal);
      if (controller.signal.aborted) return;
      await SecureStore.setItemAsync("easygas.session", result.token);
      clearPrivateState(true);
      setToken(result.token);
      Keyboard.dismiss();
      setUser(me.user);
      setPassword("");
      setNewPassword("");
      setPasswordChangeRequired(false);
      const destination = pendingLink.current;
      const serviceId = pendingServiceSignIn.current;
      pendingLink.current = null;
      pendingServiceSignIn.current = null;
      if (serviceId && ["customer", "commercial"].includes(me.user.role)) {
        setInitialServiceId(serviceId);
        setScreen("services");
      } else if (
        destination &&
        ["customer", "commercial"].includes(me.user.role)
      ) {
        setOrderFilter(destination.id ?? null);
        setScreen(destination.screen);
      } else {
        checkoutGuestDraft.current = null;
        setScreen("home");
      }
    } catch (e: any) {
      if (!controller.signal.aborted) setLoginError(e.message);
    } finally {
      authSubmitting.current = false;
      setAuthBusy(false);
    }
  }
  async function logout() {
    const endingSession = sessionRef.current;
    if (!endingSession || signingOut.current) return;
    setOfflineBook(null);setOfflineOpen(false);
    void fieldOfflineStore.forget(origin,endingSession).catch(()=>{});
    signingOut.current = true;
    setAuthBusy(true);
    await signOutMobileSession({
      endLocalSession: () => {
        authController.current?.abort();
        sessionRef.current = null;
        accountRef.current = null;
        pendingLink.current = null;
        pendingServiceSignIn.current = null;
        setToken(null);
        setUser(null);
        clearPrivateState();
        setNewPassword("");
        setPasswordChangeRequired(false);
        setScreen("home");
      },
      deleteStoredSession: () => SecureStore.deleteItemAsync("easygas.session"),
      emptyStoredSession: () => SecureStore.setItemAsync("easygas.session", ""),
      storageSettled: (cleared) => {
        signingOut.current = false;
        setAuthBusy(false);
        if (!cleared) {
          setScreen("login");
          setLoginError("Saved sign-in could not be removed. Device storage must be available to finish signing out safely.");
        }
      },
      stopLocation: stopDriverLocation,
      revokeSession: (signal) => api("logout", {}, endingSession, signal),
    });
  }

  function add(p: any) {
    if (p.category === "Gas refills") {
      setScreen("gas-order");
      return;
    }
    if (!p.published || !p.available || !p.price_kobo) return;
    setCart((items) => {
      const old = items.find((i) => i.productId === p.id);
      return old
        ? items.map((i) =>
            i.productId === p.id
              ? { ...i, quantity: Math.min(20, p.available, i.quantity + 1) }
              : i,
          )
        : [...items, { productId: p.id, quantity: 1 }];
    });
  }
  const button = (
    label: string,
    onPress: () => void,
    secondary = false,
    disabled = false,
  ) => (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      style={[s.button, secondary && s.secondary, disabled && { opacity: 0.4 }]}
      onPress={onPress}
    >
      <Text style={[s.buttonText, secondary && { color: palette.foreground }]}>
        {label}
      </Text>
    </Pressable>
  );
  const field = (
    label: string,
    value: string,
    set: (v: string) => void,
    props: any = {},
    required: boolean | null = true,
  ) => (
    <View style={s.field}>
      {required === null ? (
        <Text style={s.label}>{label}</Text>
      ) : (
        <FieldCaption style={s.label} required={required}>
          {label}
        </FieldCaption>
      )}
      <TextInput
        accessibilityLabel={
          required === null ? label : fieldAccessibilityLabel(label, required)
        }
        style={s.input}
        value={value}
        onChangeText={set}
        {...props}
      />
    </View>
  );
  const art = (p: any, large = false) => (
    <View style={[s.productArt, large && { height: 280 }]}>
      {p.image_id ? (
        <Image
          source={{ uri: origin + "/api/media/" + p.image_id }}
          accessibilityLabel={p.name}
          style={{ width: large ? 230 : 100, height: large ? 270 : 115 }}
          resizeMode="contain"
        />
      ) : p.asset === "cylinder" ? (
        <Image
          source={require("./assets/cylinder-illustration.png")}
          style={{ width: large ? 230 : 100, height: large ? 270 : 115 }}
          resizeMode="contain"
        />
      ) : (
        <Text style={{ fontSize: large ? 80 : 46 }}>
          {p.asset === "hose" ? "〰" : p.asset === "regulator" ? "◉" : "▣"}
        </Text>
      )}
    </View>
  );
  async function refreshCatalogue() {
    setLoading(true);
    setError("");
    try {
      setCatalogue(await api("catalogue", undefined, null));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    let current = true;
    setOfflineBook(null);setOfflineOpen(false);
    if(hydrated && !user && token) fieldOfflineStore.load(origin,token).then(book=>{if(current)setOfflineBook(book);}).catch(()=>{});
    return ()=>{current=false;};
  },[hydrated,user?.id,token]);
  async function reconnectOffline() {
    if(!token || offlineReconnectBusy.current)return;
    offlineReconnectBusy.current=true;setOfflineBusy(true);
    try {const me=await api("me",undefined,token);setUser(me.user);setOfflineBook(null);setOfflineOpen(false);setError("");}
    finally{offlineReconnectBusy.current=false;setOfflineBusy(false);}
  }
  if(!user && offlineOpen && offlineBook && token) return <FieldOfflineNotes book={offlineBook} origin={origin} token={token} onReconnect={reconnectOffline} onClose={()=>setOfflineOpen(false)}/>;
  const offlineEntry = offlineBook && !user ? <View style={{padding:16,gap:8}}><Copy>Connection unavailable. Your saved field notes are read only.</Copy><Button label="Open saved field notes" secondary onPress={()=>setOfflineOpen(true)}/><Button label="Sign out of saved session" secondary onPress={()=>logout().catch(e=>setError(e.message))}/><Button label={offlineBusy?"Checking connection…":"Retry verified sign-in"} secondary disabled={offlineBusy} onPress={()=>reconnectOffline().catch(e=>setError(e.message))}/></View> : null;
  const products = catalogue?.products ?? [],
    driver = user?.role === "driver";
  const visibleOrders = ordersScope === (orderFilter ?? "") ? orders : null;
  if(!user && offlineEntry) return <ScreenCanvas topBackgroundColor={colors.background} style={{flex:1,backgroundColor:colors.background}}><ScrollView contentContainerStyle={{padding:22,gap:12}}>{offlineEntry}<Copy>{error}</Copy></ScrollView></ScreenCanvas>;
  if (user?.role === "technician")
    return (
      <FieldOfflineBoundary key={user.id+":"+user.role+":"+user.branchId} user={user} api={api} origin={origin} token={token}>{(fieldApi,offlineTools) => <TechnicianWorkspace offlineTools={offlineTools}
        user={user}
        api={fieldApi}
        origin={origin}
        token={token}
        logout={logout}
      />}</FieldOfflineBoundary>
    );
  if (technicianShell)
    return (
      <View style={{flex:1}}>{offlineEntry}<TechnicianSignIn
        identifier={identifier}
        password={password}
        setIdentifier={setIdentifier}
        setPassword={setPassword}
        submit={login}
        busy={authBusy || !hydrated}
        error={loginError || error}
        recover={driverRecover}
        setRecover={setDriverRecover}
        api={api}
        signout={user ? logout : undefined}
        passwordChangeRequired={passwordChangeRequired}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
      /></View>
    );
  if (user?.role === "driver")
    return (
      <FieldOfflineBoundary key={user.id+":"+user.role+":"+user.branchId} user={user} api={api} origin={origin} token={token}>{(fieldApi,offlineTools) => <DriverWorkspace offlineTools={offlineTools}
        user={user}
        api={fieldApi}
        origin={origin}
        token={token}
        logout={logout}
      />}</FieldOfflineBoundary>
    );
  if (driverShell)
    return (
      <View style={{flex:1}}>{offlineEntry}<DriverSignIn
        identifier={identifier}
        password={password}
        setIdentifier={setIdentifier}
        setPassword={setPassword}
        submit={login}
        busy={authBusy || !hydrated}
        error={
          user
            ? "This app requires a verified driver account."
            : loginError || error
        }
        recover={driverRecover}
        setRecover={setDriverRecover}
        api={api}
        signout={user ? logout : undefined}
        passwordChangeRequired={passwordChangeRequired}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
      /></View>
    );
  const customerView = !user || ["customer", "commercial"].includes(user.role);
  const authScreen =
    !user && ["login", "recovery", "entry-link"].includes(screen);
  const staffHomeTitles: Record<string, string> = {
    manager: "Branch Dashboard",
    finance: "Finance Overview",
    owner: "Business Overview",
  };
  const headerTitle: Record<string, string> = {
    "sales-customers": "Customers",
    "branch-dispatch": "Dispatch Centre",
    "retail-pos": "Retail POS",
    "gas-order": "Order Gas",
    checkout: "Checkout",
    orders: orderFilter ? "Track Order" : "Orders",
    services: "Book a Service",
    bookings: "Service Bookings",
    cylinders: "My Cylinders",
    plans: "Refill Plan",
    "smart-refill": "Smart Refill",
    wallet: "My Wallet",
    invoices: "Invoices & Receipts",
    notifications: "Notifications",
    more: "My Account",
    appearance: "Appearance",
    products: "Discover",
    detail: "Product details",
    cart: "Shopping cart",
    "customer-quotations": "Quotations",
    "customer-testimonials": "Your feedback",
    "combined-checkout": "Linked requests",
  };
  return (
    <RemoteReadScope
      scope={`${user?.id ?? "guest"}:${user?.role ?? "public"}:${user?.branchId ?? user?.branch_id ?? ""}:${token ?? "anonymous"}`}
    >
      <NextDockContext.Provider value={setNextDock}>
        <ScreenCanvas
          style={[s.app, { backgroundColor: colors.background }]}
          topBackgroundColor={
            authScreen && screen === "login" && !register
              ? palette.brandSurface
              : colors.background
          }
        >
          {initialLinkResolved &&
            introductionAudience(
              user ? (user.role ?? "unknown") : token ? "unverified" : null,
            ) !== "excluded" && (
              <Onboarding
                key={user?.id ?? "guest"}
                request={intro}
                automatic={canAutoShowIntroduction({
                  role: user?.role,
                  initialLinkResolved,
                  home: screen === "home",
                  dedicatedStaffShell: driverShell || technicianShell,
                })}
              />
            )}
          <StatusBar
            barStyle={
              dark || (authScreen && screen === "login" && !register)
                ? "light-content"
                : "dark-content"
            }
          />
          {!authScreen && (
            <NextHeader
              home={screen === "home"}
              title={
                headerTitle[screen] ??
                (screen.startsWith("workspace:")
                  ? nativeWorkspaces[screen.slice(10)]?.title
                  : screen === "native-workspaces" ||
                      screen === "customer-workspaces"
                    ? "Workspaces"
                    : screen === "finance-work"
                      ? "Finance workspace"
                      : "Your EasyGas")
              }
              user={user}
              onBack={() => {
                if (!back()) setScreen("home");
              }}
              onWork={() =>
                setScreen(
                  customerView ? "customer-workspaces" : "native-workspaces",
                )
              }
              onNotifications={() =>
                navigateCustomer(
                  customerView ? "notifications" : "owner-notifications",
                )
              }
              onAccount={() => setScreen("more")}
            />
          )}
          <ScreenTitleContext.Provider
            value={customerView ? (headerTitle[screen] ?? null) : null}
          >
            <AuthKeyboardFrame active={authScreen}>
            <ScreenTransition
              identity={authScreen ? screen + String(register) : screen}
              duration={authScreen ? 220 : 160}
            >
              <ScrollView
                ref={scrollRef}
                contentContainerStyle={[
                  s.content,
                  fullWidthScreenContent,
                  !hydrated && { flexGrow: 1, justifyContent: "center" },
                  customerView && {
                    padding: 22,
                    width: "100%",
                    alignSelf: "stretch",
                  },
                  authScreen && { padding: 0, gap: 0 },
                ]}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
                keyboardDismissMode="on-drag"
              >
                {error ? (
                  <View style={s.notice}>
                    <Text style={s.noticeText}>{friendlyMessage(error)}</Text>
                    {!catalogue &&
                      button(
                        "Retry connection",
                        refreshCatalogue,
                        true,
                        loading,
                      )}
                  </View>
                ) : null}
                {!hydrated ? (
                  <EasyGasLoader variant="section" label="Loading EasyGas" />
                ) : null}
                {!hydrated ? null : [
                    "gas-order",
                    "combined-checkout",
                    "products",
                    "checkout",
                  ].includes(screen) && !catalogue ? (
                  loading ? null : (
                    <View style={s.notice}>
                      <Text style={s.title}>Catalogue unavailable</Text>
                      <Text style={s.body}>
                        Reconnect and retry to check current prices and
                        availability before ordering.
                      </Text>
                      {button(
                        "Retry catalogue",
                        refreshCatalogue,
                        true,
                        loading,
                      )}
                    </View>
                  )
                ) : screen === "entry-link" && !user ? (
                  <NativeEntryScreen
                    api={(a, d) => api(a, d, null)}
                    entry={entryLink}
                    origin={origin}
                    onEntry={setEntryLink}
                    onClose={() => {
                      setEntryLink(null);
                      setScreen("login");
                    }}
                    onPolicies={() => setScreen("public-policies")}
                    onSession={async (result) => {
                      const me = await api("me", undefined, result.token);
                      if (
                        me.user.id !== result.customerId ||
                        !["customer", "commercial"].includes(me.user.role)
                      ) {
                        await api("logout", {}, result.token);
                        throw Error(
                          "The completed account does not match this invitation.",
                        );
                      }
                      await SecureStore.setItemAsync(
                        "easygas.session",
                        result.token,
                      );
                      clearPrivateState();
                      setToken(result.token);
                      setUser(me.user);
                      setOrderFilter(result.orderId);
                      setScreen("orders");
                    }}
                  />
                ) : screen === "public-info" ? (
                  <NativeServiceInfo
                    api={(a, d) => api(a, d, null)}
                    onBack={() => setScreen(user ? "more" : "login")}
                    onPolicies={() => setScreen("public-policies")}
                  />
                ) : screen === "public-policies" ? (
                  <NativePublicPolicies
                    api={(a, d) => api(a, d, null)}
                    onBack={() =>
                      setScreen(
                        user ? "more" : entryLink ? "entry-link" : "login",
                      )
                    }
                  />
                ) : screen === "gas-order" ? (
                  <GasOrder
                    key={(user?.id ?? "guest") + (repeatDraft?.intentId ?? "")}
                    viewServices={() => setScreen("services")}
                    backRef={serviceBack}
                    onSignIn={(draft: any) => {
                      checkoutGuestDraft.current = draft;
                      pendingLink.current = { screen: "gas-order" };
                      setScreen("login");
                    }}
                    initialDraft={repeatDraft ?? checkoutGuestDraft.current}
                    onLinkedRequests={() => setScreen("combined-checkout")}
                    onStageChange={() =>
                      scrollRef.current?.scrollTo({ y: 0, animated: false })
                    }
                    onPlaced={(orderId) => {
                      if (!repeatDraft) setCart([]);
                      setOrderFilter(orderId);
                    }}
                    api={api}
                    catalogue={catalogue}
                    user={user}
                    cart={repeatDraft?.items ?? cart}
                    done={(orderId) => {
                      if (!repeatDraft) setCart([]);
                      setRepeatDraft(null);
                      if (orderId) setOrderFilter(orderId);
                      setScreen("orders");
                    }}
                  />
                ) : screen === "combined-checkout" ? (
                  <CombinedCheckout
                    key={user?.id ?? "guest"}
                    orderGas={() => setScreen("gas-order")}
                    api={api}
                    user={user}
                    cart={repeatDraft?.items ?? cart}
                    catalogue={catalogue}
                    done={(orderId) => {
                      if (orderId) {
                        setCart([]);
                        setOrderFilter(orderId);
                        setScreen("orders");
                      } else setScreen("bookings");
                    }}
                  />
                ) : user &&
                  ["owner", "manager", "finance"].includes(user.role) &&
                  (screen === "native-workspaces" ||
                    screen.startsWith("workspace:")) ? (
                  <NativeBusinessWorkspace
                    key={user.id + screen}
                    api={api}
                    user={user}
                    moduleKey={
                      screen.startsWith("workspace:")
                        ? screen.slice(10)
                        : undefined
                    }
                    scope={nativeScope}
                    navigate={setScreen}
                  />
                ) : screen === "services" || screen === "bookings" ? (
                  <Services
                    key={screen + ":" + (user?.id ?? "guest")}
                    backRef={serviceBack}
                    initialServiceId={
                      screen === "services" ? initialServiceId : undefined
                    }
                    onSignIn={(serviceId) => {
                      pendingServiceSignIn.current = serviceId;
                      setScreen("login");
                    }}
                    api={api}
                    user={user}
                    onHelp={() => navigateCustomer("conversations")}
                    bookingsOnly={screen === "bookings"}
                    token={token}
                    apiUrl={origin}
                    onBundle={(b) =>
                      setCart(
                        b.products.map((p: any) => ({
                          productId: p.productId,
                          quantity: p.quantity,
                        })),
                      )
                    }
                    onStage={() => setScreen("combined-checkout")}
                  />
                ) : screen === "cylinders" ? (
                  user ? (
                    <Cylinders
                      key={user.id}
                      api={api}
                      navigate={navigateCustomer}
                    />
                  ) : (
                    <Text>Sign in to view your cylinders.</Text>
                  )
                ) : screen === "notifications" ? (
                  user ? (
                    <CustomerNotifications
                      key={user.id}
                      api={api}
                      navigate={navigateCustomer}
                      onOrder={(id) => {
                        setOrderFilter(id);
                        setScreen("orders");
                      }}
                    />
                  ) : (
                    <Text>Sign in to view notifications.</Text>
                  )
                ) : ["consumption", "smart-refill"].includes(screen) &&
                  user &&
                  customerView ? (
                  <CookingGasProfiles
                    key={`${user.id}:${user.role}:${user.branchId}:${screen}`}
                    api={api}
                    smart={screen === "smart-refill"}
                    onPreferences={() => navigateCustomer("profile")}
                    onOrderGas={() => navigateCustomer("gas-order")}
                    onOrders={(id) => {
                      setOrderFilter(id ?? null);
                      setScreen("orders");
                    }}
                    onOffer={(offer) => {
                      setRewardPoints(String(offer.points));
                      setRewardOfferId(offer.id);
                      setKey(null);
                      setScreen(cart.length ? "checkout" : "products");
                    }}
                  />
                ) : screen === "recovery" ? (
                  <AuthRecovery api={api} onBack={() => setScreen("login")} />
                ) : [
                    "profile",
                    "credit",
                    "plans",
                    "recurring",
                    "notifications",
                  ].includes(screen) ? (
                  <>
                    {["plans", "recurring"].includes(screen) && (
                      <NativeSmartOffers
                        api={api}
                        onOffer={(o) => {
                          setRewardPoints(String(o.points));
                          setRewardOfferId(o.id);
                          setKey(null);
                          setScreen(cart.length ? "checkout" : "products");
                        }}
                      />
                    )}
                    <Workflows
                      key={`${user?.id ?? "guest"}:${screen}`}
                      screen={screen}
                      api={api}
                    />
                  </>
                ) : screen === "login" ? (
                  <NativeAuth
                    register={register}
                    name={name}
                    identifier={identifier}
                    password={password}
                    newPassword={newPassword}
                    passwordChangeRequired={passwordChangeRequired}
                    error={loginError ? friendlyMessage(loginError) : ""}
                    busy={authBusy || !hydrated}
                    onName={setName}
                    onIdentifier={setIdentifier}
                    onPassword={setPassword}
                    onNewPassword={setNewPassword}
                    onSubmit={login}
                    onSwitch={() => {
                      setLoginError("");
                      setPassword("");
                      setNewPassword("");
                      setPasswordChangeRequired(false);
                      setRegister(!register);
                    }}
                    onRecovery={() => setScreen("recovery")}
                    onLink={() => {
                      setEntryLink(null);
                      setScreen("entry-link");
                    }}
                    onPolicies={() => setScreen("public-policies")}
                    onInfo={() => setScreen("public-info")}
                    onBack={() => {
                      if (!back()) setScreen("home");
                    }}
                  />
                ) : screen === "payment" ? (
                  <NativePaymentReturn api={api} intentId={orderFilter} />
                ) : screen === "customer-quotations" && user && customerView ? (
                  <CustomerNextQuotations
                    api={api}
                    user={user}
                    origin={origin}
                    token={token}
                  />
                ) : screen === "customer-testimonials" &&
                  user &&
                  customerView ? (
                  <CustomerNextTestimonials
                    key={user.id}
                    api={api}
                    user={user}
                    origin={origin}
                    token={token}
                  />
                ) : screen === "invoices" ? (
                  user ? (
                    <Invoices
                      key={user.id}
                      api={api}
                      origin={origin}
                      token={token}
                      userId={user.id}
                    />
                  ) : (
                    <Text>Sign in to view your invoices.</Text>
                  )
                ) : screen === "appearance" ? (
                  <>
                    <Text style={s.title}>Appearance</Text>
                    <Text style={s.body}>
                      This device preference follows you between sessions.
                      System follows your device settings.
                    </Text>
                    {(["light", "dark", "system"] as const).map((value) => (
                      <Pressable
                        key={value}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: preference === value }}
                        onPress={() =>
                          setPreference(value).catch(() =>
                            setError(
                              "Could not save appearance. Please try again.",
                            ),
                          )
                        }
                        style={[
                          s.menuItem,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            minHeight: 56,
                          },
                        ]}
                      >
                        <Text style={{ color: colors.text }}>
                          {value[0].toUpperCase() + value.slice(1)}
                        </Text>
                        <Text style={{ color: colors.link }}>
                          {preference === value ? "●" : "○"}
                        </Text>
                      </Pressable>
                    ))}
                    {customerView &&
                      button(
                        "View introduction",
                        () =>
                          setIntro((value) => ({
                            revision: value.revision + 1,
                            preview: false,
                          })),
                        true,
                      )}
                  </>
                ) : screen === "home" &&
                  (!user || ["customer", "commercial"].includes(user.role)) ? (
                  <>
                    <CustomerHome
                      key={user?.id ?? "guest"}
                      user={user}
                      api={api}
                      onOrder={(id) => {
                        setOrderFilter(id);
                        setScreen("orders");
                      }}
                      navigate={(destination) =>
                        navigateCustomer(
                          destination === "consumption"
                            ? "smart-refill"
                            : destination,
                        )
                      }
                    />
                    {!user &&
                      !token &&
                      initialLinkResolved &&
                      button(
                        "Take a quick EasyGas tour",
                        () =>
                          setIntro((value) => ({
                            revision: value.revision + 1,
                            preview: true,
                          })),
                        true,
                      )}
                  </>
                ) : screen === "customer-workspaces" ? (
                  <CustomerNextDirectory
                    navigate={navigateCustomer}
                    user={user}
                  />
                ) : screen === "home" ? (
                  <StaffNextHome api={api} user={user} navigate={setScreen} />
                ) : screen === "finance-work" &&
                  user &&
                  ["owner", "finance"].includes(user.role) ? (
                  <FinanceOverview
                    key={user.id}
                    api={api}
                    navigate={setScreen}
                  />
                ) : screen === "products" ? (
                  <NextCatalogue
                    products={products}
                    categories={catalogue?.categories ?? []}
                    cartCount={cart.reduce((n, i) => n + i.quantity, 0)}
                    onCart={() => setScreen("cart")}
                    onSelect={(p: any) => {
                      setDetail(p);
                      setScreen("detail");
                    }}
                    art={art}
                  />
                ) : screen === "detail" && detail ? (
                  <NextProduct
                    product={detail}
                    products={products}
                    art={art}
                    origin={origin}
                    onSelect={setDetail}
                    onAdd={() => {
                      add(detail);
                      if (detail.category !== "Gas refills") setScreen("cart");
                    }}
                    compatibility={
                      <NativeCompatibility api={api} productId={detail.id} />
                    }
                  />
                ) : screen === "cart" ? (
                  <NextCart
                    cart={repeatDraft?.items ?? cart}
                    products={products}
                    setCart={setCart}
                    art={art}
                    onBrowse={() => setScreen("products")}
                    onCheckout={() => {
                      if (!user) pendingLink.current = { screen: "checkout" };
                      setScreen(user ? "checkout" : "login");
                    }}
                  />
                ) : screen === "checkout" ? (
                  <GasOrder
                    key={user?.id + ":cart" + (repeatDraft?.intentId ?? "")}
                    api={api}
                    user={user}
                    catalogue={catalogue}
                    cart={repeatDraft?.items ?? cart}
                    gasEnabled={repeatDraft ? repeatDraft.gasEnabled : cart.some(
                      (item) =>
                        catalogue.products.find(
                          (p: any) => p.id === item.productId,
                        )?.category === "Gas refills",
                    )}
                    fromCart
                    backRef={serviceBack}
                    onSignIn={(draft: any) => {
                      checkoutGuestDraft.current = draft;
                      pendingLink.current = { screen: "checkout" };
                      setScreen("login");
                    }}
                    initialDraft={repeatDraft ?? checkoutGuestDraft.current}
                    onLinkedRequests={() => setScreen("combined-checkout")}
                    onStageChange={() =>
                      scrollRef.current?.scrollTo({ y: 0, animated: false })
                    }
                    viewServices={() => setScreen("services")}
                    onPlaced={(id) => {
                      if (!repeatDraft) setCart([]);
                      setOrderFilter(id);
                    }}
                    done={(orderId) => {
                      if (!repeatDraft) setCart([]);
                      setRepeatDraft(null);
                      if (orderId) setOrderFilter(orderId);
                      setScreen("orders");
                    }}
                  />
                ) : screen === "orders" && !visibleOrders ? (
                  error && !loading ? (
                    button(
                      "Retry orders",
                      () => retryOrders((value) => value + 1),
                      true,
                    )
                  ) : (
                    <EasyGasLoader variant="section" label="Loading orders" />
                  )
                ) : screen === "orders" && customerView && user ? (
                  <MobileNextOrders
                    key={user.id + ":" + (orderFilter ?? "list")}
                    orders={visibleOrders ?? []}
                    user={user}
                    selectedId={orderFilter}
                    onRepeat={async(draft:any)=>{const prior=await readCheckoutDraft(user.id);if(prior?.pending || prior?.draft) throw Error("A checkout is already saved. Finish or clear your current checkout before ordering again.");setRepeatDraft({...draft,intentId:randomUUID()}); setOrderFilter(null); setScreen(draft.gasEnabled?"gas-order":"checkout");}}
                    onSelect={setOrderFilter}
                    api={api}
                    origin={origin}
                    token={token}
                    navigate={navigateCustomer}
                    reload={reloadOrders}
                  />
                ) : screen === "orders" && !customerView && !orderFilter ? (
                  <>
                    <NextIntro
                      title="Orders"
                      detail="Review status, then open one order to act."
                    />
                    <NextList>
                      {(visibleOrders ?? []).map((o: any) => (
                        <NextRow
                          key={o.id}
                          icon="package"
                          title={o.reference}
                          detail={
                            o.status.replaceAll("_", " ") +
                            " · " +
                            currency(o.total_kobo)
                          }
                          onPress={() => setOrderFilter(o.id)}
                        />
                      ))}
                    </NextList>
                  </>
                ) : screen === "orders" ? (
                  <>
                    {orderFilter &&
                      button(
                        "Show all orders",
                        () => setOrderFilter(null),
                        true,
                      )}
                    {!customerView && (
                      <Text style={s.title}>
                        {driver ? "Assigned Deliveries" : "Orders"}
                      </Text>
                    )}
                    {driver && (
                      <DriverOperations
                        key={user.id}
                        api={api}
                        user={user}
                        origin={origin}
                        token={token}
                      />
                    )}
                    {driver && pendingDeliveries.length > 0 && (
                      <View style={s.notice}>
                        <Text style={s.noticeText}>
                          {pendingDeliveries.length} delivery records await
                          server verification. Offline records do not mark an
                          order delivered.
                        </Text>
                        {button(
                          syncing
                            ? "Synchronising…"
                            : "Synchronise pending deliveries",
                          syncDeliveries,
                          false,
                          syncing,
                        )}
                        {pendingDeliveries.map((event) => (
                          <View key={event.id}>
                            <Text style={s.caption}>
                              {event.error ?? "Awaiting connection"}
                            </Text>
                            {button(
                              "Discard this pending record",
                              () =>
                                EasyGasAlert.alert(
                                  "Discard pending delivery?",
                                  "This removes only the pending update on this device. The server order will not change. Review the delivery before discarding this update.",
                                  [
                                    { text: "Keep", style: "cancel" },
                                    {
                                      text: "Discard",
                                      style: "destructive",
                                      onPress: async () => {
                                        const q = pendingDeliveries.filter(
                                          (q) => q.id !== event.id,
                                        );
                                        await saveQueue(user.id, q);
                                        setPendingDeliveries(q);
                                      },
                                    },
                                  ],
                                ),
                              true,
                            )}
                          </View>
                        ))}
                      </View>
                    )}
                    {visibleOrders?.length ? (
                      visibleOrders.map((o) => (
                        <View style={s.card} key={o.id}>
                          {!driver &&
                          user &&
                          ["customer", "commercial"].includes(user.role) ? (
                            <TrackingSummary
                              compact
                              order={o}
                              onSupport={() => setScreen("conversations")}
                            />
                          ) : (
                            <Text style={s.productName}>{o.reference}</Text>
                          )}
                          {customerView &&
                            o.payment_method === "card" &&
                            o.payment_status !== "verified" &&
                            !["cancelled", "delivered"].includes(o.status) && (
                              <NativeHostedPayment
                                key={o.id}
                                api={api}
                                userId={user.id}
                                purpose="order"
                                orderId={o.id}
                              />
                            )}
                          <OrderVisit
                            api={api}
                            order={o}
                            driver={driver}
                            user={user}
                            origin={origin}
                            token={token}
                            onDone={reloadOrders}
                          />
                          <Text style={s.sectionTitle}>
                            {o.status.replaceAll("_", " ")}
                          </Text>
                          <Text style={s.body}>
                            {(o.gas_lines ?? [])
                              .map(
                                (g: any) =>
                                  `${Number(g.grams) / 1000} kg gas (${Number(g.capacity_grams) / 1000} kg cylinder)`,
                              )
                              .join(", ")}{" "}
                            {o.items
                              .map((i: any) => `${i.quantity} × ${i.name}`)
                              .join(", ")}
                          </Text>
                          <Text style={s.body}>
                            {o.address.street}, {o.address.zone}
                          </Text>
                          <Text style={s.productPrice}>
                            {currency(o.total_kobo)}
                          </Text>
                          <Text style={s.caption}>
                            Payment: {o.payment_status}
                          </Text>
                          <CustomerOrderRefunds
                            key={`${user.id}:${o.id}`}
                            api={api}
                            user={user}
                            order={o}
                          />
                          {o.confirmation_code &&
                            !["delivered", "cancelled"].includes(o.status) && (
                              <View style={s.notice}>
                                <Text style={s.noticeText}>
                                  Delivery code: {o.confirmation_code}. Share
                                  only after receiving all your items.
                                </Text>
                              </View>
                            )}
                          {driver &&
                            o.events.map((e: any, i: number) => (
                              <Text style={s.event} key={i}>
                                ✓ {e.status.replaceAll("_", " ")} ·{" "}
                                {new Date(e.created_at).toLocaleString()}
                              </Text>
                            ))}
                          {driver && (
                            <View>
                              <Text style={s.body}>
                                Physical load to verify:{" "}
                                {JSON.stringify(o.manifest)}
                              </Text>
                              {button("Open navigation", () =>
                                Linking.openURL(
                                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address.street + ", " + o.address.zone)}`,
                                ),
                              )}
                              <NativeForm
                                api={(action, data) =>
                                  api(action, {
                                    ...data,
                                    version: Number(data.version),
                                    operationKey: trackingKey(
                                      "delivery.help",
                                      o,
                                    ),
                                  })
                                }
                                action="delivery.help"
                                key={`${o.id}:${o.tracking_version}:help`}
                                title="Request dispatch help"
                                fields={[
                                  {
                                    name: "orderId",
                                    label: "Order",
                                    type: "hidden",
                                    value: o.id,
                                  },
                                  {
                                    name: "version",
                                    label: "Version",
                                    type: "hidden",
                                    value: o.tracking_version,
                                  },
                                  {
                                    name: "reason",
                                    label:
                                      "Describe the delivery problem and assistance needed",
                                  },
                                ]}
                              />
                            </View>
                          )}
                          {driver &&
                            o.status === "out_for_delivery" &&
                            o.attempt?.state === "picked_up" &&
                            button("Mark arrived", async () => {
                              try {
                                await api("delivery.arrived", {
                                  orderId: o.id,
                                  version: o.tracking_version,
                                  operationKey: trackingKey(
                                    "delivery.arrived",
                                    o,
                                  ),
                                  reason:
                                    "Driver confirms arrival at the assigned delivery address",
                                });
                                await reloadOrders();
                              } catch (e: any) {
                                setError(e.message);
                              }
                            })}
                          {driver &&
                            o.status === "assigned" &&
                            o.attempt?.state === "assigned" && (
                              <NativeForm
                                api={(action, data) =>
                                  api(action, {
                                    ...data,
                                    version: Number(data.version),
                                    manifest: o.manifest,
                                    operationKey: trackingKey(
                                      "delivery.pickup",
                                      o,
                                    ),
                                  })
                                }
                                action="delivery.pickup"
                                key={`${o.id}:${o.tracking_version}:pickup`}
                                title="Check physical pickup"
                                recordVersion={o.tracking_version}
                                fields={[
                                  {
                                    name: "orderId",
                                    label: "Order",
                                    type: "hidden",
                                    value: o.id,
                                  },
                                  {
                                    name: "version",
                                    label: "Version",
                                    type: "hidden",
                                    value: o.tracking_version,
                                  },
                                  {
                                    name: "reason",
                                    label:
                                      "Physical quantity and serial inspection notes",
                                  },
                                ]}
                                onDone={reloadOrders}
                              />
                            )}
                          {driver &&
                            o.status === "assigned" &&
                            button(
                              o.status === "assigned"
                                ? "Confirm Pickup & Dispatch"
                                : "Report Delivery Failure",
                              async () => {
                                try {
                                  await api("order.transition", {
                                    id: o.id,
                                    operationKey: trackingKey(
                                      "order.transition",
                                      o,
                                    ),
                                    version: o.tracking_version,
                                    status:
                                      o.status === "assigned"
                                        ? "out_for_delivery"
                                        : "delivery_failed",
                                    note:
                                      o.status === "assigned"
                                        ? "Driver confirmed collection and dispatch."
                                        : "Driver reported unsuccessful delivery. Follow up required.",
                                  });
                                  await reloadOrders();
                                } catch (e: any) {
                                  setError(e.message);
                                }
                              },
                            )}
                          {driver && o.status === "out_for_delivery" && (
                            <DriverPhoto userId={user.id} orderId={o.id} />
                          )}
                          {driver && o.status === "out_for_delivery" && (
                            <NativeForm
                              key={`${o.id}:${o.tracking_version}:failure`}
                              api={(action, data) =>
                                api(action, {
                                  ...data,
                                  version: Number(data.version),
                                  operationKey: trackingKey(
                                    "delivery.failure",
                                    o,
                                  ),
                                })
                              }
                              action="order.transition"
                              title="Report unsuccessful delivery"
                              fields={[
                                {
                                  name: "id",
                                  label: "Order",
                                  type: "hidden",
                                  value: o.id,
                                },
                                {
                                  name: "version",
                                  label: "Version",
                                  type: "hidden",
                                  value: o.tracking_version,
                                },
                                {
                                  name: "status",
                                  label: "State",
                                  type: "hidden",
                                  value: "delivery_failed",
                                },
                                {
                                  name: "failureReason",
                                  label: "Failure reason",
                                  options: deliveryFailureReasons.map((r) => ({
                                    value: r,
                                    label: r.replaceAll("_", " "),
                                  })),
                                },
                                {
                                  name: "note",
                                  label:
                                    "Evidence, observed problem and required next step",
                                },
                              ]}
                              onDone={reloadOrders}
                            />
                          )}
                          {driver && o.status === "out_for_delivery" && (
                            <NativeDelivery
                              order={o}
                              submit={async (data) => {
                                try {
                                  await api("delivery.complete", data);
                                  await reloadOrders();
                                } catch (e: any) {
                                  if (e.status) throw e;
                                  const q = await enqueueDelivery(
                                    user.id,
                                    data,
                                  );
                                  if (accountRef.current === user.id)
                                    setPendingDeliveries(q);
                                  EasyGasAlert.alert(
                                    "Saved for synchronisation",
                                    "Your update is saved securely on this device. Connect to the internet to sync it. The delivery remains unconfirmed until EasyGas verifies it.",
                                  );
                                }
                              }}
                            />
                          )}
                        </View>
                      ))
                    ) : (
                      <View style={s.card}>
                        <Text style={s.sectionTitle}>
                          Your first delivery is still ahead.
                        </Text>
                        <Text style={s.body}>
                          Real order updates will appear here.
                        </Text>
                      </View>
                    )}
                  </>
                ) : screen === "rewards" && user && customerView ? (
                  <NativeEasyRewards
                    key={`${user.id}:${user.role}:${user.branchId}`}
                    api={api}
                    onBookings={() => setScreen("bookings")}
                    onProducts={() => setScreen("products")}
                    onHelp={() => setScreen("conversations")}
                    onOrder={(id) => {
                      setOrderFilter(id);
                      setScreen("orders");
                    }}
                    onOffer={(o) => {
                      setRewardPoints(String(o.points));
                      setRewardOfferId(o.id);
                      setKey(null);
                      setScreen(cart.length ? "checkout" : "products");
                    }}
                  />
                ) : screen === "wallet" && !wallet ? (
                  error && !loading ? (
                    button(
                      "Retry wallet",
                      () => retryWallet((value) => value + 1),
                      true,
                    )
                  ) : (
                    <EasyGasLoader variant="section" label="Loading wallet" />
                  )
                ) : screen === "wallet" &&
                  user &&
                  ["customer", "commercial"].includes(user.role) ? (
                  <CustomerWallet
                    key={user.id}
                    wallet={wallet}
                    api={api}
                    userId={user.id}
                    navigate={navigateCustomer}
                    reload={async () => setWallet(await api("wallet"))}
                  />
                ) : screen === "wallet" ? (
                  <>
                    <Text style={s.title}>My Wallet</Text>
                    <View style={s.balance}>
                      <Text style={{ color: palette.onPrimary }}>
                        EasyGas purchase credit
                      </Text>
                      <Text style={s.balanceNumber}>
                        {currency(wallet.balanceKobo)}
                      </Text>
                    </View>
                    <View style={s.notice}>
                      <Text style={s.noticeText}>
                        Check Wallet &amp; Credit for available funding methods
                        and verified credits.
                      </Text>
                    </View>
                    {wallet?.entries.map((e: any) => (
                      <View style={s.card} key={e.id}>
                        <Text style={s.productName}>{e.kind}</Text>
                        <Text>{currency(e.amount_kobo)}</Text>
                        <Text style={s.caption}>{e.reference}</Text>
                      </View>
                    ))}
                  </>
                ) : screen === "more" && !user ? (
                  <GuestNextAccount navigate={navigateCustomer} />
                ) : screen === "more" &&
                  user &&
                  ["customer", "commercial"].includes(user.role) ? (
                  <AccountHub
                    key={user.id}
                    user={user}
                    api={api}
                    navigate={navigateCustomer}
                    logout={logout}
                  />
                ) : screen === "more" &&
                  user &&
                  ["owner", "manager", "finance"].includes(user.role) ? (
                  <StaffNextAccount
                    user={user}
                    navigate={setScreen}
                    logout={logout}
                  />
                ) : user &&
                  ["owner", "manager", "finance"].includes(user.role) &&
                  screen === "owner-notifications" ? (
                  <CustomerNotifications
                    key={user.id + screen}
                    api={api}
                    onBack={() => setScreen("more")}
                    openOrderLink={(path) => {
                      openNativeWorkspace(path);
                    }}
                  />
                ) : user &&
                  ["owner", "manager", "finance"].includes(user.role) &&
                  screen === "owner-profile" ? (
                  <OwnerSupportWorkspace
                    key={user.id + screen}
                    user={user}
                    screen={screen}
                    api={api}
                    navigate={setScreen}
                    signOut={logout}
                  />
                ) : user &&
                  (user.role === "owner" ||
                    (user.role === "finance" && screen === "owner-audit")) &&
                  isOwnerGovernanceScreen(screen) ? (
                  <OwnerGovernanceWorkspace
                    key={user.id + screen}
                    user={user}
                    screen={screen}
                    api={api}
                    navigate={setScreen}
                  />
                ) : user?.role === "owner" && screen === "owner-operations" ? (
                  <>
                    {ownerWorkspace("operations")}
                    <FleetLocations
                      key={user.id + ownerScope.branchId}
                      api={api}
                      branchId={ownerScope.branchId}
                    />
                  </>
                ) : user?.role === "owner" && screen === "owner-approvals" ? (
                  <OwnerApprovals api={api} branchId={ownerScope.branchId} />
                ) : user?.role === "owner" && screen === "owner-finance" ? (
                  ownerWorkspace("finance")
                ) : user?.role === "owner" && screen === "owner-reports" ? (
                  ownerWorkspace("reports")
                ) : screen === "technicians-management" &&
                  user &&
                  ["owner", "manager", "finance"].includes(user.role) ? (
                  <TechniciansManagement key={user.id} user={user} api={api} />
                ) : screen === "branch-dispatch" && user?.role === "manager" ? (
                  <FleetLocations
                    key={user.id + user.branchId}
                    api={api}
                    standalone
                  />
                ) : screen === "sales-customers" && user?.role === "manager" ? (
                  <SalesCustomerLookup key={user.id} api={api} />
                ) : screen === "retail-pos" && canOpenRetailPos(user?.role) ? (
                  <RetailPos key={user.id} api={api} />
                ) : screen === "support" || screen === "conversations" ? (
                  user ? (
                    <MobileSupportInbox
                      key={user.id}
                      api={api}
                      imageSource={(id) => ({
                        uri: `${origin}/api/media/${id}`,
                        headers: { Authorization: `Bearer ${token}` },
                        cache: "reload",
                      })}
                    />
                  ) : (
                    <Text>Sign in to contact support.</Text>
                  )
                ) : (
                  <>
                    <Text style={s.greeting}>MY ACCOUNT</Text>
                    <Text style={s.title}>{user?.name ?? "Your EasyGas"}</Text>
                    <Text style={s.body}>{user?.email}</Text>
                    {user &&
                      ["owner", "manager", "finance"].includes(user.role) &&
                      button("Workspaces", () =>
                        setScreen("native-workspaces"),
                      )}
                    {user?.role === "owner" &&
                      button("Financial Summary", () =>
                        setScreen("owner-finance"),
                      )}
                    {user?.role === "owner" &&
                      button("Management & Governance", () =>
                        setScreen("owner-governance"),
                      )}
                    {user &&
                      ["owner", "manager", "finance"].includes(user.role) &&
                      button("Profile & Security", () =>
                        setScreen("owner-profile"),
                      )}
                    {user &&
                      ["owner", "manager", "finance"].includes(user.role) &&
                      button("Notifications", () =>
                        setScreen("owner-notifications"),
                      )}
                    {canOpenRetailPos(user?.role) &&
                      button("Retail POS", () => setScreen("retail-pos"))}
                    {user &&
                      ["owner", "manager", "finance"].includes(user.role) &&
                      button("Technicians & Availability", () =>
                        setScreen("technicians-management"),
                      )}
                    {[
                      ["Appearance", "appearance"],
                      ["Policies & terms", "public-policies"],
                      ["About & delivery", "public-info"],
                      ["Browse Products", "products"],
                      ["Shopping Cart", "cart"],
                      ["Book a Service", "services"],
                      ["Products & Appointments", "combined-checkout"],
                      ["My Service Bookings", "bookings"],
                      ["Notifications", "notifications"],
                      ["My Orders", "orders"],
                      ["My Wallet", "wallet"],
                      ["My Rewards", "rewards"],
                      ["Help & Support", "conversations"],
                      ["Account & privacy", "profile"],
                      ["Cooking gas profiles", "consumption"],
                      ["Refill plans", "plans"],
                      ["Recurring orders", "recurring"],
                      ["Credit & redemption", "credit"],
                    ]
                      .filter(
                        ([, dest]) =>
                          customerView ||
                          [
                            "appearance",
                            "public-policies",
                            "public-info",
                          ].includes(dest),
                      )
                      .map(([text, dest]) => (
                        <Pressable
                          style={s.menuItem}
                          key={dest}
                          onPress={() =>
                            setScreen(
                              user || dest === "appearance" ? dest : "login",
                            )
                          }
                        >
                          <Text>{text}</Text>
                          <Text>›</Text>
                        </Pressable>
                      ))}
                    {user && button("Sign Out", logout, true)}
                  </>
                )}
              </ScrollView>
            </ScreenTransition>
            </AuthKeyboardFrame>
          </ScreenTitleContext.Provider>
          {!authScreen && nextDock}
          {!authScreen && (
            <NextTabs
              tabs={customerView ? customerNextTabs : businessNextTabs}
              active={nextActiveTab(screen, customerView)}
              onNavigate={(destination) =>
                customerView
                  ? navigateCustomer(destination)
                  : setScreen(destination)
              }
            />
          )}
        </ScreenCanvas>
      </NextDockContext.Provider>
    </RemoteReadScope>
  );
}
const useSColours = () => { const palette = useTheme().colors; return StyleSheet.create({
  app: { flex: 1, backgroundColor: palette.surface, paddingTop: 0 },
  header: {
    paddingHorizontal: 22,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderColor: palette.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  wordmark: {
    fontSize: 30,
    fontWeight: "900",
    color: palette.foreground,
    letterSpacing: -1.5,
  },
  location: { fontSize: 15, color: palette.foreground, marginTop: 4 },
  headerAction: { fontSize: 15, fontWeight: "700", color: palette.foreground },
  content: { padding: 22, paddingBottom: 35 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
    color: palette.link,
    letterSpacing: -1,
    marginVertical: 12,
  },
  greeting: { fontSize: 15, color: palette.foreground },
  body: { fontSize: 15, lineHeight: 24, color: palette.textSecondary, marginVertical: 8 },
  caption: {
    fontSize: 15,
    lineHeight: 24,
    color: palette.textSecondary,
    marginVertical: 5,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: palette.link,
    marginTop: 8,
    marginBottom: 9,
    letterSpacing: -0.4,
  },
  button: {
    backgroundColor: palette.actionPrimary,
    borderRadius: 13,
    padding: 15,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 10,
    minHeight: 48,
  },
  buttonText: { color: palette.onPrimary, fontWeight: "700", fontSize: 15 },
  secondary: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  card: {
    padding: 19,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 16,
    marginBottom: 15,
  },
  refillCard: {
    backgroundColor: palette.surface,
    padding: 19,
    borderRadius: 17,
    marginVertical: 12,
  },
  planCard: {
    backgroundColor: palette.surface,
    borderRadius: 16,
    padding: 18,
    marginVertical: 15,
  },
  field: { marginVertical: 7 },
  label: {
    fontSize: 15,
    color: palette.foreground,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 7,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 13,
    fontSize: 15,
  },
  shortcuts: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 9,
    marginVertical: 13,
  },
  shortcut: {
    alignItems: "center",
    flex: 1,
    backgroundColor: palette.surface,
    borderRadius: 14,
    padding: 12,
  },
  shortcutIcon: { fontSize: 23, color: palette.foreground, marginBottom: 5 },
  productGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  miniProduct: {
    flex: 1,
    minWidth: 90,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 9,
    borderRadius: 13,
  },
  product: {
    width: "48%",
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 13,
    padding: 11,
    marginBottom: 5,
  },
  productArt: { height: 125, alignItems: "center", justifyContent: "center" },
  productName: {
    fontSize: 15,
    fontWeight: "600",
    color: palette.foreground,
    marginVertical: 6,
  },
  productPrice: {
    fontSize: 15,
    fontWeight: "800",
    color: palette.link,
    marginVertical: 4,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: palette.surface,
    marginRight: 7,
    marginBottom: 6,
  },
  activeChip: { backgroundColor: palette.actionPrimary },
  price: {
    fontSize: 24,
    fontWeight: "800",
    color: palette.link,
    marginVertical: 15,
  },
  notice: {
    backgroundColor: palette.surface,
    borderRadius: 11,
    padding: 14,
    marginVertical: 12,
  },
  noticeText: { fontSize: 15, lineHeight: 24, color: palette.foreground },
  cartRow: {
    flexDirection: "row",
    gap: 15,
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: palette.border,
    paddingVertical: 10,
  },
  remove: { fontSize: 15, color: palette.foreground, marginTop: 12 },
  wrap: { flexDirection: "row", flexWrap: "wrap", marginVertical: 10 },
  balance: {
    backgroundColor: palette.actionPrimary,
    borderRadius: 19,
    padding: 25,
    marginVertical: 15,
  },
  balanceNumber: {
    fontSize: 36,
    color: palette.onPrimary,
    fontWeight: "800",
    marginTop: 10,
  },
  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 19,
    borderBottomWidth: 1,
    borderColor: palette.border,
  },
  event: { fontSize: 15, color: palette.foreground, lineHeight: 24 },
  bottomNav: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderColor: palette.border,
    paddingBottom: 12,
    paddingTop: 10,
    paddingHorizontal: 12,
    justifyContent: "space-around",
  },
  navItem: { alignItems: "center", minWidth: 0, flex: 1, paddingHorizontal: 4 },
  navSymbol: { fontSize: 23, color: palette.foreground },
  navText: {
    fontSize: 12,
    color: palette.foreground,
    marginTop: 3,
    textAlign: "center",
  },
}); };
function NativeDelivery({
  order,
  submit,
}: {
  order: any;
  submit: (data: any) => Promise<void>;
}) {
  const s = useSColours();

  const [operationKey] = useState(randomUUID),
    [handover, setHandover] = useState(false);
  const [code, setCode] = useState(""),
    [amount, setAmount] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <View style={s.refillCard}>
      <Text style={s.sectionTitle}>Confirm delivery</Text>
      <Text style={s.body}>
        Ask for the customer's code after handing over all items. Cash will need
        independent finance verification.
      </Text>
      <FieldCaption style={s.label} required={true}>
        Customer confirmation code
      </FieldCaption>
      <TextInput
        style={s.input}
        accessibilityLabel="Customer confirmation code, required"
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        maxLength={6}
      />
      {order.payment_method === "wallet" ? (
        <Text style={s.label}>Paid with purchase credit — collect no cash</Text>
      ) : (
        <FieldCaption style={s.label} required={true}>
          Cash actually collected (₦)
        </FieldCaption>
      )}
      <TextInput
        style={s.input}
        accessibilityLabel="Cash collected in naira"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
      />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="I checked all quantities and serials and handed over every item, required"
        accessibilityState={{ checked: handover }}
        onPress={() => setHandover(!handover)}
        style={s.button}
      >
        <Text style={s.buttonText}>
          {handover ? "✓ " : ""}I checked all quantities and serials and handed
          over every item *
        </Text>
      </Pressable>
      {error ? (
        <Text style={s.noticeText}>{friendlyMessage(error)}</Text>
      ) : null}
      <Pressable
        style={[s.button, busy && { opacity: 0.5 }]}
        disabled={busy}
        onPress={async () => {
          setBusy(true);
          setError("");
          try {
            await submit({
              orderId: order.id,
              operationKey,
              version: order.tracking_version,
              handover,
              code,
              collectedKobo:
                order.payment_method === "wallet"
                  ? 0
                  : Math.round(Number(amount) * 100),
            });
          } catch (e: any) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Text style={s.buttonText}>
          {busy ? "Recording…" : "Record Delivery & Cash"}
        </Text>
      </Pressable>
    </View>
  );
}

function NativeCompatibility({
  api,
  productId,
}: {
  api: (a: string) => Promise<any>;
  productId: string;
}) {
  const s = useSColours();

  const [rows, setRows] = useState<any[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    api("compatibility?productId=" + encodeURIComponent(productId))
      .then(setRows)
      .catch((e) => setError(e.message));
  }, [productId]);
  return (
    <View>
      <Text style={s.sectionTitle}>Equipment compatibility</Text>
      {error && <Text accessibilityRole="alert">{friendlyMessage(error)}</Text>}
      {!rows.length && (
        <Text style={s.body}>
          No independently reviewed match is published. Professional
          confirmation is required.
        </Text>
      )}
      {rows.map((c) => (
        <View key={c.id}>
          <Text style={s.body}>
            {c.equipment_brand} · {c.equipment_model} ·{" "}
            {c.status.replaceAll("_", " ")}
          </Text>
          <Text style={s.body}>
            {c.connection_spec} · {c.pressure_spec}
          </Text>
          <Text style={s.body}>{c.evidence}</Text>
        </View>
      ))}
    </View>
  );
}
