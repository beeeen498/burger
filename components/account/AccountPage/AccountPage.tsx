"use client";

// ----- Customer Account Page -----
// Shows user info and their order history.

import { useEffect, useState } from "react";
import { isAuthSessionMissingError, type RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Header from "@/components/global/Header/Header";
import Link from "next/link";
import styles from "./AccountPage.module.scss";

// -- Order type --
interface Order {
  id: string;
  order_number: string;
  status: string;
  items: string;
  total: number;
  method: string;
  placed_at: string;
}

// -- Status labels --
const STATUS_INFO: Record<string, { label: string; emoji: string }> = {
  received: { label: "Received", emoji: "🆕" },
  preparing: { label: "Preparing", emoji: "👨‍🍳" },
  ready: { label: "Ready", emoji: "✅" },
  delivered: { label: "Delivered", emoji: "📦" },
};

// -- Only statuses the page knows how to show are accepted from live updates --
const isKnownStatus = (value: unknown): value is string =>
  typeof value === "string" && Object.hasOwn(STATUS_INFO, value);

// -- Supabase requests give up after 8 s, so the page never stays blank (like the menu, #3) --
const REQUEST_TIMEOUT = 8000;

function withTimeout<T>(request: PromiseLike<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`No answer after ${REQUEST_TIMEOUT / 1000} s`)),
      REQUEST_TIMEOUT,
    );
    Promise.resolve(request).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export default function AccountPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // -- Check auth, fetch orders, then listen for status changes --
  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    // -- The page can close before the requests answer: then ignore the answers --
    let unmounted = false;

    const loadOrders = async (userId: string) => {
      const { data, error } = await withTimeout(
        supabase
          .from("orders")
          .select("id, order_number, status, items, total, method, placed_at")
          .eq("user_id", userId)
          .order("placed_at", { ascending: false }),
      );
      if (error) throw new Error(error.message);
      return data ?? [];
    };

    const start = async () => {
      // -- Get current user (no session = logged out, any other error is a real failure) --
      const { data: { user }, error } = await withTimeout(supabase.auth.getUser());
      if (unmounted) return;
      if (error && !isAuthSessionMissingError(error)) throw error;

      if (!user) {
        router.replace("/account/login");
        return;
      }

      setUserName(user.user_metadata?.full_name ?? "Chef");

      const firstOrders = await loadOrders(user.id);
      if (unmounted) return;
      setOrders(firstOrders);
      setLoading(false);

      // -- Live: when the admin moves one of this user's orders on, update its status --
      // (Date.now(): realtime-js reuses a channel with the same name, and an old one
      //  still closing would refuse new listeners when the user comes back quickly)
      channel = supabase
        .channel(`account-orders-${user.id}-${Date.now()}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "orders",
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            const { id, status } = payload.new as Record<string, unknown>;
            if (typeof id !== "string" || !isKnownStatus(status)) {
              console.error("Account live update ignored, unexpected data:", payload.new);
              return;
            }
            setOrders((current) =>
              current.map((order) => (order.id === id ? { ...order, status } : order)),
            );
          },
        )
        .subscribe((state, err) => {
          if (state === "SUBSCRIBED") {
            // -- A change between the first load and now would be missed: load once more --
            loadOrders(user.id)
              .then((latest) => {
                if (!unmounted) setOrders(latest);
              })
              .catch((reloadError: Error) =>
                console.error("Account orders reload error:", reloadError.message),
              );
          } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
            console.error(`Account live updates ${state}:`, err?.message);
          }
        });
    };

    start().catch((err: Error) => {
      if (unmounted) return;
      console.error("Account page error:", err.message);
      setLoadError(true);
      setLoading(false);
    });

    return () => {
      unmounted = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [router]);

  // -- Handle logout --
  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  // -- Parse items JSON --
  const parseItems = (items: string) => {
    try {
      return JSON.parse(items);
    } catch {
      return [];
    }
  };

  // -- Format date --
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // -- Format time --
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className={styles.accountPage}>
      {/* -- Header -- */}
      <div className={styles.headerWrap}>
        <Header />
      </div>

      {/* -- While loading: header and full-height page only, so the footer stays at the bottom -- */}
      {!loading && (
        <div className={styles.content}>
          {/* -- User info -- */}
          <div className={styles.userSection}>
            <h1 className={styles.greeting}>Hey, {userName}! 👋</h1>
            <button className={styles.logoutBtn} onClick={handleLogout}>
              Log Out
            </button>
          </div>

          {/* -- Order history -- */}
          <div className={styles.ordersSection}>
            <h2 className={styles.sectionTitle}>Your Orders</h2>

            {loadError ? (
              <div className={styles.empty} role="alert">
                <p>We couldn&apos;t load your orders. Please refresh the page.</p>
              </div>
            ) : orders.length === 0 ? (
              <div className={styles.empty}>
                <p>No orders yet — time to fix that!</p>
                <Link href="/menu" className={styles.menuLink}>
                  Browse Menu 🍔
                </Link>
              </div>
            ) : (
              <div className={styles.ordersList}>
                {orders.map((order) => (
                  <div key={order.id} className={styles.orderCard} data-testid="order-card">
                    {/* -- Order header -- */}
                    <div className={styles.orderHeader}>
                      <div className={styles.orderInfo}>
                        <span className={styles.orderNumber}>
                          {order.order_number}
                        </span>
                        <span className={styles.orderDate}>
                          {formatDate(order.placed_at)} at {formatTime(order.placed_at)}
                        </span>
                      </div>
                      <span className={styles.statusBadge}>
                        {STATUS_INFO[order.status]?.emoji}{" "}
                        {STATUS_INFO[order.status]?.label}
                      </span>
                    </div>

                    {/* -- Items -- */}
                    <div className={styles.itemsList}>
                      {parseItems(order.items).map(
                        (item: { name: string; quantity: number }, i: number) => (
                          <span key={i} className={styles.item}>
                            {item.quantity}x {item.name}
                          </span>
                        )
                      )}
                    </div>

                    {/* -- Footer -- */}
                    <div className={styles.orderFooter}>
                      <span className={styles.method}>
                        {order.method === "delivery" ? "🚗 Delivery" : "🏃 Pickup"}
                      </span>
                      <span className={styles.total}>
                        ${Number(order.total).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
