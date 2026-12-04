/**
- @license
- SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  User,
  OrderGrafis,
  JadwalShooting,
  ActivityLog,
  DeletedItem,
  OrderCategory,
  OrderProduct,
  OrderStatus,
  ShowcaseItem,
} from "./types";
import {
  StorageService,
  LAST_ACTIVITY_KEY,
  SESSION_EXPIRED_EVENT,
  clearLocalAuthStorage,
} from "./data/storage";
import { Navbar } from "./components/Navbar";
import { ProduksiView } from "./components/ProduksiView";
import { CalendarView } from "./components/CalendarView";
import { ShowcaseView } from "./components/ShowcaseView";
import { ReportView } from "./components/ReportView";
import { RecycleView } from "./components/RecycleView";
import { ProfileModal } from "./components/ProfileModal";
import { HistoriModal } from "./components/HistoriModal";
import { DataUserModal } from "./components/DataUserModal";
import { LoginView } from "./components/LoginView";

type SubPageType = "profile" | "histori" | "data_user" | null;

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    StorageService.getCurrentUser(),
  );
  const currentUserId = currentUser?.id ?? null;
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<OrderGrafis[]>([]);
  const [shootingList, setShootingList] = useState<JadwalShooting[]>([]);
  const [recycleItems, setRecycleItems] = useState<DeletedItem[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [showcaseItems, setShowcaseItems] = useState<ShowcaseItem[]>([]);

  // Navigation tab
  const [activeTab, setActiveTab] = useState<
    "produksi" | "agenda" | "showcase" | "report" | "recycle"
  >("produksi");

  // Dedicated full-page sub-views
  const [activeSubPage, setActiveSubPage] = useState<SubPageType>(null);

  // Trigger reset filter status saat menu Navbar Produksi & Showcase ditekan
  const [produksiResetTrigger, setProduksiResetTrigger] = useState(0);
  const [showcaseResetTrigger, setShowcaseResetTrigger] = useState(0);

  // Toast alert
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastServerPingRef = useRef<number>(Date.now());
  const isLoggingOutRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string, duration = 5000) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, duration);
  }, []);

  // Auto-logout saat tidak ada aktivitas
  const triggerIdleLogout = useCallback(
    async (customMessage?: string) => {
      if (isLoggingOutRef.current) return;
      isLoggingOutRef.current = true;
      try {
        await StorageService.logout();
      } finally {
        clearLocalAuthStorage();
        setCurrentUser(null);
        setActiveSubPage(null);
        showToast(
          customMessage ||
            "Sesi Anda telah berakhir otomatis karena tidak ada aktivitas selama 15 minute. Silakan login kembali.",
          7000,
        );
        isLoggingOutRef.current = false;
      }
    },
    [showToast],
  );

  // Pantau aktivitas pengguna & timer idle
  useEffect(() => {
    if (!currentUserId) return;

    if (!StorageService.getLastActivity()) {
      StorageService.touchActivity();
    }
    lastServerPingRef.current = Date.now();

    let lastThrottle = 0;
    const handleUserActivity = () => {
      const now = Date.now();
      if (now - lastThrottle < 5000) return;
      lastThrottle = now;

      if (StorageService.isSessionIdleExpired()) {
        triggerIdleLogout();
        return;
      }

      StorageService.touchActivity();

      if (now - lastServerPingRef.current >= 5 * 60 * 1000) {
        lastServerPingRef.current = now;
        StorageService.pingSession().catch(() => {});
      }
    };

    const activityEvents: Array<keyof WindowEventMap> = [
      "mousedown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];

    activityEvents.forEach((evt) =>
      window.addEventListener(evt, handleUserActivity, { passive: true }),
    );

    const checkIdleExpiration = () => {
      if (StorageService.isSessionIdleExpired()) {
        triggerIdleLogout();
      }
    };

    const intervalId = window.setInterval(checkIdleExpiration, 10000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkIdleExpiration();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === LAST_ACTIVITY_KEY && e.newValue === null) {
        setCurrentUser(null);
        setActiveSubPage(null);
      }
    };
    window.addEventListener("storage", handleStorageSync);

    const handleSessionExpiredEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ message?: string }>).detail;
      setCurrentUser(null);
      setActiveSubPage(null);
      showToast(
        detail?.message ||
          "Sesi Anda telah berakhir karena tidak ada aktivitas selama 15 minute. Silakan login kembali.",
        7000,
      );
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpiredEvent);

    return () => {
      activityEvents.forEach((evt) =>
        window.removeEventListener(evt, handleUserActivity),
      );
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("storage", handleStorageSync);
      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        handleSessionExpiredEvent,
      );
    };
  }, [currentUserId, triggerIdleLogout, showToast]);

  // Refresh data
  const refreshData = useCallback(async () => {
    try {
      const [
        users,
        activeOrders,
        activeShooting,
        recycle,
        activityLogs,
        showcase,
      ] = await Promise.all([
        StorageService.getUsers(),
        StorageService.getActiveOrders(),
        StorageService.getActiveShooting(),
        StorageService.getRecycleItems(),
        StorageService.getLogs(),
        StorageService.getShowcaseItems(),
      ]);

      setAllUsers(users);
      setOrders(activeOrders);
      setShootingList(activeShooting);
      setRecycleItems(recycle);
      setLogs(activityLogs);
      setShowcaseItems(showcase);

      const storedUser = StorageService.getCurrentUser();
      if (storedUser) {
        const liveUser = users.find((u) => u.id === storedUser.id);
        if (liveUser) {
          const { password: _omitted, ...safeLiveUser } = liveUser;
          StorageService.setCurrentUser(safeLiveUser as User);
          setCurrentUser((prev) =>
            JSON.stringify(prev) === JSON.stringify(safeLiveUser)
              ? prev
              : (safeLiveUser as User),
          );
        } else {
          setCurrentUser(null);
        }
      }
    } catch (error) {
      if (!StorageService.getCurrentUser()) return;
      console.error("Error fetching data:", error);
      showToast("Gagal memuat data terbaru.");
    }
  }, [showToast]);

  useEffect(() => {
    if (currentUserId) {
      if (StorageService.isSessionIdleExpired()) {
        triggerIdleLogout();
        return;
      }
      refreshData();
    }
  }, [currentUserId, refreshData, triggerIdleLogout]);

  const handleChangeTab = (
    tab: "produksi" | "agenda" | "showcase" | "report" | "recycle",
  ) => {
    if (tab === "produksi") {
      setProduksiResetTrigger((prev) => prev + 1);
    }
    if (tab === "showcase") {
      setShowcaseResetTrigger((prev) => prev + 1);
    }
    setActiveTab(tab);
    setActiveSubPage(null);
  };

  // Login handler
  const handleLogin = async (user: User) => {
    StorageService.setCurrentUser(user);
    StorageService.touchActivity();
    lastServerPingRef.current = Date.now();
    setCurrentUser(user);
    setActiveSubPage(null);
    showToast(`Selamat datang, ${user.namaIdentitas}!`);
  };

  // Logout handler
  const handleLogout = async () => {
    await StorageService.logout();
    setCurrentUser(null);
    setActiveSubPage(null);
    showToast("Anda telah logout dari sistem.");
  };

  // Create Order
  const handleCreateOrder = async (data: {
    kategori: OrderCategory;
    produk: OrderProduct;
    judul: string;
    keterangan: string;
    caption: string;
    deadline: string;
    dibuatOleh: string;
    namaPerusahaan: string;
    clientVideoUrl?: string;
  }) => {
    try {
      const created = await StorageService.createOrder(data);
      await refreshData();
      showToast(
        `Order #${created.nomorOrder} berhasil dibuat dengan status Order!`,
      );
    } catch (error) {
      console.error("Create order error:", error);
      showToast("Gagal menyimpan order baru.");
    }
  };

  // Update Order Status & PIC
  const handleUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    dikerjakanOleh?: string,
  ) => {
    try {
      await StorageService.updateOrderStatus(orderId, status, dikerjakanOleh);
      await refreshData();
      if (dikerjakanOleh !== undefined) {
        if (dikerjakanOleh.trim() && status === "Dikerjakan") {
          showToast(
            `Penugasan ${dikerjakanOleh.trim()} disimpan & status order otomatis menjadi Dikerjakan!`,
          );
        } else if (!dikerjakanOleh.trim() && status === "Order") {
          showToast(
            "Penugasan dikosongkan & status order kembali menjadi Order.",
          );
        } else {
          showToast(`Penugasan order diperbarui (status: ${status}).`);
        }
      } else {
        showToast(`Status order berhasil diperbarui menjadi ${status}!`);
      }
    } catch (error) {
      console.error("Update order status error:", error);
      showToast("Gagal memperbarui status order.");
    }
  };

  // Update Order Video Link
  const handleUpdateOrderVideoLink = async (
    orderId: string,
    clientVideoUrl: string,
  ) => {
    try {
      await StorageService.updateOrderVideoLink(orderId, clientVideoUrl);
      await refreshData();
      showToast(
        clientVideoUrl.trim()
          ? "Tautan video order berhasil disimpan!"
          : "Tautan video order berhasil dihapus.",
      );
    } catch (error) {
      console.error("Update order video link error:", error);
      showToast("Gagal memperbarui tautan video order.");
    }
  };

  // Delete Order (Move to Recycle)
  const handleDeleteOrder = async (orderId: string) => {
    try {
      await StorageService.deleteOrder(orderId);
      await refreshData();
      showToast("Order dipindahkan ke Recycle Bin.");
    } catch (error) {
      console.error("Delete order error:", error);
      showToast("Gagal menghapus order.");
    }
  };

  // Create Shooting Schedule
  const handleCreateShooting = async (data: {
    judul: string;
    keterangan: string;
    tanggal: string;
    waktuWIB: string;
    waktuWITA: string;
    lokasi?: string;
    picTeam?: string;
    dibuatOleh: string;
    status:
      | "Terjadwal"
      | "Siap Shooting"
      | "Selesai"
      | "Ditunda"
      | "Dibatalkan";
  }) => {
    try {
      const created = await StorageService.createShooting(data);
      await refreshData();
      showToast(`Jadwal shooting "${created.judul}" berhasil ditambahkan!`);
    } catch (error) {
      console.error("Create shooting error:", error);
      showToast("Gagal menyimpan jadwal shooting.");
    }
  };

  // Mark Shooting as Completed
  const handleCompleteShooting = async (shootingId: string) => {
    try {
      await StorageService.markShootingCompleted(shootingId);
      await refreshData();
      showToast("Jadwal shooting ditandai Selesai dilaksanakan.");
    } catch (error) {
      console.error("Complete shooting error:", error);
      showToast("Gagal memperbarui status jadwal shooting.");
    }
  };

  // Postpone & Reschedule Shooting
  const handleRescheduleShooting = async (
    shootingId: string,
    data: {
      tanggal: string;
      waktuWIB: string;
      waktuWITA: string;
      lokasi?: string;
      picTeam?: string;
      keterangan?: string;
    },
  ) => {
    try {
      await StorageService.rescheduleShooting(shootingId, data);
      await refreshData();
      showToast("Jadwal shooting ditunda & jadwal baru berhasil disimpan!");
    } catch (error) {
      console.error("Reschedule shooting error:", error);
      showToast("Gagal menjadwalkan ulang shooting.");
    }
  };

  // Delete Shooting (Move to Recycle)
  const handleDeleteShooting = async (shootingId: string) => {
    try {
      await StorageService.deleteShooting(shootingId);
      await refreshData();
      showToast("Jadwal shooting dipindahkan ke Recycle Bin.");
    } catch (error) {
      console.error("Delete shooting error:", error);
      showToast("Gagal memindahkan jadwal shooting ke Recycle Bin.");
    }
  };

  // Restore Item from Recycle (Admin only)
  const handleRestoreItem = async (item: DeletedItem) => {
    if (currentUser?.role !== "admin") {
      showToast(
        "Akses ditolak: Hanya Administrator yang berwenang memulihkan data!",
      );
      return;
    }

    try {
      if (item.type === "order") {
        await StorageService.restoreOrder(item.originalId);
      } else if (item.type === "shooting") {
        await StorageService.restoreShooting(item.originalId);
      } else {
        await StorageService.restoreShowcaseItem(item.originalId);
      }
      await refreshData();
      showToast(`Data "${item.judul}" berhasil dipulihkan ke database aktif!`);
    } catch (error) {
      console.error("Restore item error:", error);
      showToast("Gagal memulihkan data.");
    }
  };

  // Permanent Delete from Recycle (Admin only)
  const handlePermanentDeleteItem = async (item: DeletedItem) => {
    if (currentUser?.role !== "admin") {
      showToast(
        "Akses ditolak: Hanya Administrator yang berwenang menghapus data secara permanen!",
      );
      return;
    }

    try {
      if (item.type === "order") {
        await StorageService.permanentlyDeleteOrder(item.originalId);
      } else if (item.type === "shooting") {
        await StorageService.permanentlyDeleteShooting(item.originalId);
      } else {
        await StorageService.permanentlyDeleteShowcaseItem(item.originalId);
      }
      await refreshData();
      showToast(`Data "${item.judul}" berhasil dihapus secara permanen.`);
    } catch (error) {
      console.error("Permanent delete error:", error);
      showToast("Gagal menghapus data secara permanen.");
    }
  };

  // Update password
  const handleUpdatePassword = async (
    userId: string,
    newPass: string,
    oldPass?: string,
  ) => {
    const res = await StorageService.updateUserPassword(
      userId,
      newPass,
      oldPass,
    );
    await refreshData();
    return res;
  };

  // Showcase handlers (Admin only)
  const handleCreateShowcase = async (
    data: Omit<ShowcaseItem, "id" | "createdAt">,
  ) => {
    if (currentUser?.role !== "admin") {
      const msg =
        "Akses ditolak: Hanya Administrator yang dapat menambahkan hasil ke Showcase!";
      showToast(msg);
      return { success: false, message: msg };
    }
    try {
      const res = await StorageService.createShowcaseItem(data);
      await refreshData();
      if (res.success) {
        setActiveTab("showcase");
        setActiveSubPage(null);
        showToast(res.message);
      }
      return { success: res.success, item: res.item, message: res.message };
    } catch (error) {
      console.error("Create showcase error:", error);
      const msg = "Gagal menambahkan data ke Showcase.";
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  const handleUpdateShowcase = async (
    id: string,
    data: Partial<Omit<ShowcaseItem, "id" | "createdAt">>,
  ) => {
    if (currentUser?.role !== "admin") {
      const msg =
        "Akses ditolak: Hanya Administrator yang dapat mengubah data Showcase!";
      showToast(msg);
      return { success: false, message: msg };
    }
    try {
      const res = await StorageService.updateShowcaseItem(id, data);
      await refreshData();
      if (res.success) {
        setActiveTab("showcase");
        setActiveSubPage(null);
        showToast(res.message);
      }
      return res;
    } catch (error) {
      console.error("Update showcase error:", error);
      const msg = "Gagal memperbarui data Showcase.";
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  const handleDeleteShowcase = async (id: string) => {
    if (currentUser?.role !== "admin") {
      showToast(
        "Akses ditolak: Hanya Administrator yang dapat menghapus data Showcase!",
      );
      return;
    }
    try {
      const ok = await StorageService.deleteShowcaseItem(id);
      if (!ok) {
        showToast("Gagal memindahkan item showcase ke Recycle Bin.");
        return;
      }
      await refreshData();
      showToast("Item showcase dipindahkan ke Recycle Bin.");
    } catch (error) {
      console.error("Delete showcase error:", error);
      showToast("Gagal menghapus item showcase.");
    }
  };

  // Submit Showcase revision note (User)
  const handleSubmitShowcaseRevision = async (
    id: string,
    revisionNote: string,
  ) => {
    try {
      const res = await StorageService.updateShowcaseRevision(id, revisionNote);
      await refreshData();
      if (res.message) {
        showToast(res.message);
      }
      return res;
    } catch (error) {
      console.error("Submit showcase revision error:", error);
      const msg = "Gagal mengirim catatan revisi Showcase.";
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  // Approve Showcase revision / mark order as Selesai (User)
  const handleApproveShowcaseRevision = async (id: string) => {
    try {
      const res = await StorageService.approveShowcaseRevision(id);
      await refreshData();
      if (res.message) {
        showToast(res.message);
      }
      return res;
    } catch (error) {
      console.error("Approve showcase revision error:", error);
      const msg = "Gagal menyetujui hasil Showcase.";
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  // Confirm Showcase upload / mark order as Selesai (Admin)
  const handleConfirmShowcaseUpload = async (id: string) => {
    try {
      const res = await StorageService.confirmShowcaseUpload(id);
      await refreshData();
      if (res.message) {
        showToast(res.message);
      }
      return res;
    } catch (error) {
      console.error("Confirm showcase upload error:", error);
      const msg = "Gagal mengonfirmasi upload Showcase.";
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  const toastBanner = toastMessage ? (
    <div className="position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1090 }}>
      <div
        className="toast show align-items-center text-white bg-dark border-0 shadow-lg"
        role="alert"
      >
        <div className="d-flex">
          <div className="toast-body fw-medium">{toastMessage}</div>
          <button
            type="button"
            className="btn-close btn-close-white me-2 m-auto"
            onClick={() => setToastMessage(null)}
          ></button>
        </div>
      </div>
    </div>
  ) : null;

  // If not logged in, show Login Screen + Toast alert
  if (!currentUser) {
    return (
      <>
        {toastBanner}
        <LoginView onLogin={handleLogin} />
      </>
    );
  }

  return (
    <div className="min-vh-100 d-flex flex-column bg-light">
      {toastBanner}

      {/* Main Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleChangeTab}
        currentUser={currentUser}
        onOpenProfile={() => setActiveSubPage("profile")}
        onOpenHistori={() => setActiveSubPage("histori")}
        onOpenDataUser={() => setActiveSubPage("data_user")}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-grow-1">
        {activeSubPage === "profile" && (
          <ProfileModal
            user={currentUser}
            onClose={() => setActiveSubPage(null)}
            onUpdatePassword={handleUpdatePassword}
          />
        )}

        {activeSubPage === "histori" && (
          <HistoriModal
            currentUser={currentUser}
            logs={logs}
            onClose={() => setActiveSubPage(null)}
            onDeleteLog={async (logId) => {
              await StorageService.deleteLog(logId);
              await refreshData();
              showToast("Catatan histori berhasil dihapus.");
            }}
            onClearLogs={async () => {
              await StorageService.clearLogs();
              await refreshData();
              showToast("Seluruh data histori berhasil dihapus.");
            }}
          />
        )}

        {activeSubPage === "data_user" && currentUser.role === "admin" && (
          <DataUserModal
            users={allUsers}
            orders={orders}
            onClose={() => setActiveSubPage(null)}
            onAdminResetPassword={async (userId, newPass, reason) => {
              const res = await StorageService.adminResetPassword(
                userId,
                newPass,
                reason,
              );
              await refreshData();
              return res;
            }}
            onAddUser={async (userData) => {
              const res = await StorageService.addUser(userData);
              await refreshData();
              return res;
            }}
            onToggleAutoExtendCycle={async (userId) => {
              const res = await StorageService.toggleAutoExtendCycle(userId);
              await refreshData();
              showToast(res.message);
              return res;
            }}
            onDeleteUser={async (userId) => {
              const res = await StorageService.deleteUser(userId);
              await refreshData();
              showToast(res.message);
              return res;
            }}
          />
        )}

        {activeSubPage === null && (
          <>
            {activeTab === "produksi" && (
              <ProduksiView
                currentUser={currentUser}
                allUsers={allUsers}
                orders={orders}
                shootingList={shootingList}
                resetStatusSignal={produksiResetTrigger}
                onCreateOrder={handleCreateOrder}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onUpdateOrderVideoLink={handleUpdateOrderVideoLink}
                onDeleteOrder={handleDeleteOrder}
                onCreateShooting={handleCreateShooting}
                onCompleteShooting={handleCompleteShooting}
                onRescheduleShooting={handleRescheduleShooting}
                onDeleteShooting={handleDeleteShooting}
              />
            )}

            {activeTab === "agenda" && (
              <CalendarView orders={orders} shootingList={shootingList} />
            )}

            {activeTab === "showcase" && (
              <ShowcaseView
                currentUser={currentUser}
                allUsers={allUsers}
                orders={orders}
                items={showcaseItems}
                resetSignal={showcaseResetTrigger}
                onCreateShowcase={handleCreateShowcase}
                onUpdateShowcase={handleUpdateShowcase}
                onDeleteShowcase={handleDeleteShowcase}
                onSubmitRevision={handleSubmitShowcaseRevision}
                onApproveRevision={handleApproveShowcaseRevision}
                onConfirmUpload={handleConfirmShowcaseUpload}
              />
            )}

            {activeTab === "report" && (
              <ReportView
                orders={orders}
                shootingList={shootingList}
                allUsers={allUsers}
                currentUser={currentUser}
              />
            )}

            {activeTab === "recycle" && (
              <RecycleView
                currentUser={currentUser}
                items={recycleItems}
                onRestore={handleRestoreItem}
                onPermanentDelete={handlePermanentDeleteItem}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="no-print bg-white border-top py-3 mt-auto">
        <div className="container-fluid px-4 d-flex justify-content-center align-items-center text-center small text-muted">
          <div>
            <strong>SERSAN.DW MEDIA</strong> <sup>©</sup>
            {new Date().getFullYear()} - Production Management System
          </div>
        </div>
      </footer>
    </div>
  );
}