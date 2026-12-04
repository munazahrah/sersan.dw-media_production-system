import React, { useState, useEffect } from "react";
import {
  OrderGrafis,
  JadwalShooting,
  User,
  OrderCategory,
  OrderProduct,
  OrderStatus,
} from "../types";
import {
  formatDateIndo,
  convertWIBtoWITA,
  getOrderStatusBadge,
} from "../utils/helpers";
import {
  Calendar as CalendarIcon,
  User as UserIcon,
  Search,
  RotateCcw,
  Edit,
  Trash2,
  PlusCircle,
  Video,
  ExternalLink,
  ArrowLeft,
  CheckCircle2,
  CalendarClock,
  Link2,
  X,
  AlertTriangle,
} from "lucide-react";
import { PaginationBar } from "./PaginationBar";

const PRODUKSI_ITEMS_PER_PAGE = 20;

const normalizeExternalUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return "";
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (!parsed.hostname || !parsed.hostname.includes(".")) return "";
    return parsed.toString();
  } catch {
    return "";
  }
};

interface ProduksiViewProps {
  currentUser: User;
  allUsers: User[];
  orders: OrderGrafis[];
  shootingList: JadwalShooting[];
  resetStatusSignal?: number;
  onCreateOrder: (order: {
    kategori: OrderCategory;
    produk: OrderProduct;
    judul: string;
    keterangan: string;
    caption: string;
    deadline: string;
    dibuatOleh: string;
    namaPerusahaan: string;
    clientVideoUrl?: string;
  }) => void;
  onUpdateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    dikerjakanOleh?: string,
  ) => void;
  onUpdateOrderVideoLink: (orderId: string, clientVideoUrl: string) => void;
  onDeleteOrder: (orderId: string) => void;
  onCreateShooting: (shooting: {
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
  }) => void;
  onCompleteShooting: (shootingId: string) => void;
  onRescheduleShooting: (
    shootingId: string,
    data: {
      tanggal: string;
      waktuWIB: string;
      waktuWITA: string;
      lokasi?: string;
      picTeam?: string;
      keterangan?: string;
    },
  ) => void;
  onDeleteShooting: (shootingId: string) => void;
}

export const ProduksiView: React.FC<ProduksiViewProps> = ({
  currentUser,
  allUsers,
  orders,
  shootingList,
  resetStatusSignal,
  onCreateOrder,
  onUpdateOrderStatus,
  onUpdateOrderVideoLink,
  onDeleteOrder,
  onCreateShooting,
  onCompleteShooting,
  onRescheduleShooting,
  onDeleteShooting,
}) => {
  // Filters state
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [namaFilter, setNamaFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [shootingPage, setShootingPage] = useState<number>(1);

  // Modals & Pages state
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [isCreatingShootingPage, setIsCreatingShootingPage] = useState(false);
  const [showAllShootingModal, setShowAllShootingModal] = useState(false);

  // Detail & Edit Modals
  const [selectedOrderDetail, setSelectedOrderDetail] =
    useState<OrderGrafis | null>(null);
  const [selectedShootingDetail, setSelectedShootingDetail] =
    useState<JadwalShooting | null>(null);
  const [assignModalOrder, setAssignModalOrder] = useState<OrderGrafis | null>(
    null,
  );
  const [assignPicValue, setAssignPicValue] = useState("");
  const [isAssignStaticPulse, setIsAssignStaticPulse] = useState(false);

  // Inline Video Link Edit State (Order Detail)
  const [isEditingOrderVideoLink, setIsEditingOrderVideoLink] = useState(false);
  const [orderVideoLinkInput, setOrderVideoLinkInput] = useState("");
  const [orderVideoLinkError, setOrderVideoLinkError] = useState("");

  // State: Modal Ditunda (Atur Jadwal Baru) Shooting
  const [rescheduleTarget, setRescheduleTarget] =
    useState<JadwalShooting | null>(null);
  const [rescheduleTanggal, setRescheduleTanggal] = useState("");
  const [rescheduleWIB, setRescheduleWIB] = useState("10:00");
  const [rescheduleWITA, setRescheduleWITA] = useState("11:00");
  const [rescheduleLokasi, setRescheduleLokasi] = useState("");
  const [reschedulePic, setReschedulePic] = useState("");
  const [rescheduleKeterangan, setRescheduleKeterangan] = useState("");
  const [isRescheduleStaticPulse, setIsRescheduleStaticPulse] = useState(false);

  useEffect(() => {
    if (resetStatusSignal !== undefined && resetStatusSignal > 0) {
      setStatusFilter("all");
      setCurrentPage(1);
      setShootingPage(1);
      setShowOrderModal(false);
      setIsCreatingShootingPage(false);
      setShowAllShootingModal(false);
      setSelectedOrderDetail(null);
      setSelectedShootingDetail(null);
      setRescheduleTarget(null);
      setIsEditingOrderVideoLink(false);
      setOrderVideoLinkError("");
    }
  }, [resetStatusSignal]);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, namaFilter, searchQuery]);

  const activeOrderDetail = selectedOrderDetail
    ? (orders.find((o) => o.id === selectedOrderDetail.id) ??
      selectedOrderDetail)
    : null;

  const triggerAssignStaticPulse = () => {
    setIsAssignStaticPulse(true);
    setTimeout(() => setIsAssignStaticPulse(false), 200);
  };

  const triggerRescheduleStaticPulse = () => {
    setIsRescheduleStaticPulse(true);
    setTimeout(() => setIsRescheduleStaticPulse(false), 200);
  };

  const openOrderDetail = (order: OrderGrafis) => {
    setSelectedOrderDetail(order);
    setOrderVideoLinkInput(order.clientVideoUrl || "");
    setIsEditingOrderVideoLink(false);
    setOrderVideoLinkError("");
  };

  const handleSaveOrderVideoLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrderDetail) return;
    setOrderVideoLinkError("");

    const raw = orderVideoLinkInput.trim();
    if (!raw) {
      onUpdateOrderVideoLink(activeOrderDetail.id, "");
      setIsEditingOrderVideoLink(false);
      return;
    }

    const normalized = normalizeExternalUrl(raw);
    if (!normalized) {
      setOrderVideoLinkError(
        "Tautan video tidak valid. Masukkan URL Google Drive atau tautan cloud yang valid (contoh: https://drive.google.com/...).",
      );
      return;
    }

    onUpdateOrderVideoLink(activeOrderDetail.id, normalized);
    setOrderVideoLinkInput(normalized);
    setIsEditingOrderVideoLink(false);
  };

  const handleRemoveOrderVideoLink = () => {
    if (!activeOrderDetail) return;
    onUpdateOrderVideoLink(activeOrderDetail.id, "");
    setOrderVideoLinkInput("");
    setIsEditingOrderVideoLink(false);
    setOrderVideoLinkError("");
  };

  const openRescheduleModal = (s: JadwalShooting) => {
    setRescheduleTarget(s);
    setRescheduleTanggal(s.tanggal);
    setRescheduleWIB(s.waktuWIB);
    setRescheduleWITA(s.waktuWITA);
    setRescheduleLokasi(s.lokasi || "");
    setReschedulePic(s.picTeam || "");
    setRescheduleKeterangan(s.keterangan || "");
  };

  const handleRescheduleWIBChange = (val: string) => {
    setRescheduleWIB(val);
    setRescheduleWITA(convertWIBtoWITA(val));
  };

  const handleSubmitReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;

    onRescheduleShooting(rescheduleTarget.id, {
      tanggal: rescheduleTanggal,
      waktuWIB: rescheduleWIB,
      waktuWITA: rescheduleWITA,
      lokasi: rescheduleLokasi,
      picTeam: reschedulePic,
      keterangan: rescheduleKeterangan,
    });
    setRescheduleTarget(null);
  };

  const getShootingStatusBadge = (status: JadwalShooting["status"]) => {
    switch (status) {
      case "Selesai":
        return {
          label: "Selesai Dilaksanakan",
          badgeClass:
            "bg-success-subtle text-success border border-success-subtle",
        };
      case "Ditunda":
        return {
          label: "Ditunda",
          badgeClass:
            "bg-warning-subtle text-warning-emphasis border border-warning-subtle",
        };
      case "Dibatalkan":
        return {
          label: "Dibatalkan",
          badgeClass:
            "bg-secondary-subtle text-secondary border border-secondary-subtle",
        };
      default:
        return {
          label: status || "Terjadwal",
          badgeClass:
            "bg-primary-subtle text-primary border border-primary-subtle",
        };
    }
  };

  const companyUsers = allUsers.filter((u) => u.role === "user");

  // Form State: Buat Order
  const [formKategori, setFormKategori] = useState<OrderCategory>("reguler");
  const [formProduk, setFormProduk] = useState<OrderProduct>("feed video");
  const [formJudul, setFormJudul] = useState("");
  const [formKeterangan, setFormKeterangan] = useState("");
  const [formCaption, setFormCaption] = useState("");
  const [formDeadline, setFormDeadline] = useState(
    new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
  );
  const [formPerusahaanOption, setFormPerusahaanOption] = useState<string>(
    () => companyUsers[0]?.namaIdentitas || "__custom__",
  );
  const [formPerusahaanCustom, setFormPerusahaanCustom] = useState("");
  const [formClientVideoUrl, setFormClientVideoUrl] = useState("");
  const [orderFormError, setOrderFormError] = useState("");

  // Form State: Buat Jadwal Shooting
  const [formShootingJudul, setFormShootingJudul] = useState("");
  const [formShootingKeterangan, setFormShootingKeterangan] = useState("");
  const [formShootingTanggal, setFormShootingTanggal] = useState(
    new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
  );
  const [formShootingWIB, setFormShootingWIB] = useState("10:00");
  const [formShootingWITA, setFormShootingWITA] = useState("11:00");
  const [formShootingLokasi, setFormShootingLokasi] = useState("");
  const [formShootingPic, setFormShootingPic] = useState("");

  // Auto sync WITA when WIB changes
  const handleWIBChange = (val: string) => {
    setFormShootingWIB(val);
    setFormShootingWITA(convertWIBtoWITA(val));
  };

  // Reset filter
  const handleResetFilters = () => {
    setStatusFilter("all");
    setNamaFilter("all");
    setSearchQuery("");
  };

  // Submit Buat Order
  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setOrderFormError("");

    if (!formJudul.trim()) {
      setOrderFormError("Mohon isi Judul order terlebih dahulu.");
      return;
    }

    const namaPerusahaan =
      currentUser.role === "user"
        ? currentUser.namaIdentitas
        : formPerusahaanOption === "__custom__"
          ? formPerusahaanCustom.trim()
          : formPerusahaanOption;

    if (!namaPerusahaan) {
      setOrderFormError(
        "Mohon pilih akun perusahaan atau ketik nama perusahaan terlebih dahulu.",
      );
      return;
    }

    let normalizedVideoUrl = "";
    if (formClientVideoUrl.trim()) {
      normalizedVideoUrl = normalizeExternalUrl(formClientVideoUrl);
      if (!normalizedVideoUrl) {
        setOrderFormError(
          "Link upload video dari klien tidak valid. Masukkan URL Google Drive atau tautan cloud yang valid (contoh: https://drive.google.com/...).",
        );
        return;
      }
    }

    onCreateOrder({
      kategori: formKategori,
      produk: formProduk,
      judul: formJudul,
      keterangan: formKeterangan,
      caption: formCaption,
      deadline: formDeadline,
      dibuatOleh: currentUser.namaIdentitas,
      namaPerusahaan,
      ...(normalizedVideoUrl ? { clientVideoUrl: normalizedVideoUrl } : {}),
    });

    setFormJudul("");
    setFormKeterangan("");
    setFormCaption("");
    setFormClientVideoUrl("");
    setFormPerusahaanCustom("");
    setFormPerusahaanOption(companyUsers[0]?.namaIdentitas || "__custom__");
    setShowOrderModal(false);
  };

  // Submit Buat Jadwal Shooting
  const handleSubmitShooting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formShootingJudul.trim()) {
      alert("Mohon isi Judul shooting terlebih dahulu");
      return;
    }

    onCreateShooting({
      judul: formShootingJudul,
      keterangan: formShootingKeterangan,
      tanggal: formShootingTanggal,
      waktuWIB: formShootingWIB,
      waktuWITA: formShootingWITA,
      lokasi: formShootingLokasi,
      picTeam: formShootingPic,
      dibuatOleh: currentUser.namaIdentitas,
      status: "Terjadwal",
    });

    setFormShootingJudul("");
    setFormShootingKeterangan("");
    setFormShootingLokasi("");
    setFormShootingPic("");
    setIsCreatingShootingPage(false);
  };

  // Filtered Orders
  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;
    const matchesNama =
      namaFilter === "all" ||
      (order.dikerjakanOleh &&
        order.dikerjakanOleh.toLowerCase().includes(namaFilter.toLowerCase()));
    const matchesSearch =
      !searchQuery.trim() ||
      order.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.keterangan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.namaPerusahaan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.nomorOrder.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesStatus && matchesNama && matchesSearch;
  });

  const totalOrderPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / PRODUKSI_ITEMS_PER_PAGE),
  );
  const safeOrderPage = Math.min(currentPage, totalOrderPages);
  const orderStartIndex = (safeOrderPage - 1) * PRODUKSI_ITEMS_PER_PAGE;
  const paginatedOrders = filteredOrders.slice(
    orderStartIndex,
    orderStartIndex + PRODUKSI_ITEMS_PER_PAGE,
  );

  const handleChangeOrderPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(nextPage, totalOrderPages));
    if (clamped === safeOrderPage) return;
    setCurrentPage(clamped);
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      window.scrollTo(0, 0);
    }
  };

  const totalShootingPages = Math.max(
    1,
    Math.ceil(shootingList.length / PRODUKSI_ITEMS_PER_PAGE),
  );
  const safeShootingPage = Math.min(shootingPage, totalShootingPages);
  const shootingStartIndex = (safeShootingPage - 1) * PRODUKSI_ITEMS_PER_PAGE;
  const paginatedShootingList = shootingList.slice(
    shootingStartIndex,
    shootingStartIndex + PRODUKSI_ITEMS_PER_PAGE,
  );

  const handleChangeShootingPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(nextPage, totalShootingPages));
    if (clamped === safeShootingPage) return;
    setShootingPage(clamped);
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      window.scrollTo(0, 0);
    }
  };

  // Numeric Status Counters
  const countBaruOrder = orders.filter((o) => o.status === "Order").length;
  const countDikerjakan = orders.filter(
    (o) => o.status === "Dikerjakan",
  ).length;
  const countRevisi = orders.filter((o) => o.status === "Revisi").length;
  const countSelesai = orders.filter((o) => o.status === "Selesai").length;
  const countBelumUpload = orders.filter(
    (o) => o.status === "Belum upload",
  ).length;

  const adminUsers = allUsers.filter((u) => u.role === "admin");

  // Format date helper for items (dd/mm/yyyy)
  const formatShortDate = (dStr: string) => {
    if (!dStr) return "";
    const parts = dStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dStr;
  };

  // TAMPILAN HALAMAN BARU: BUAT JADWAL SHOOTING (BUKAN POP-UP MODAL)
  if (isCreatingShootingPage) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
        <div
          className="card border rounded-2 shadow-xs bg-white mx-auto"
          style={{ maxWidth: "850px" }}
        >
          <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
                onClick={() => setIsCreatingShootingPage(false)}
              >
                <ArrowLeft size={16} />
                <span>Kembali</span>
              </button>
              <h5 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2 ms-2">
                <span>Buat Jadwal Shooting</span>
              </h5>
            </div>
          </div>

          <form onSubmit={handleSubmitShooting}>
            <div className="card-body p-4">
              <div className="row g-3">
                {/* Judul Shooting */}
                <div className="col-12">
                  <label className="form-label fw-semibold small text-secondary">
                    Judul Shooting <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Contoh: TAKE VIDEO JELASIN DOK RS PREMIERE"
                    value={formShootingJudul}
                    onChange={(e) => setFormShootingJudul(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                {/* Tanggal */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small text-secondary">
                    Tanggal Shooting <span className="text-danger">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={formShootingTanggal}
                    onChange={(e) => setFormShootingTanggal(e.target.value)}
                    required
                  />
                </div>

                {/* Waktu WIB */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small text-secondary">
                    Waktu (WIB) <span className="text-danger">*</span>
                  </label>
                  <input
                    type="time"
                    className="form-control"
                    value={formShootingWIB}
                    onChange={(e) => handleWIBChange(e.target.value)}
                    required
                  />
                </div>

                {/* Waktu WITA */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small text-secondary">
                    Waktu (WITA){" "}
                    <span className="badge bg-light text-muted border">
                      WIB + 1 Jam
                    </span>
                  </label>
                  <input
                    type="time"
                    className="form-control"
                    value={formShootingWITA}
                    onChange={(e) => setFormShootingWITA(e.target.value)}
                    required
                  />
                </div>

                {/* Lokasi */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold small text-secondary">
                    Lokasi Shooting
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Lokasi shooting"
                    value={formShootingLokasi}
                    onChange={(e) => setFormShootingLokasi(e.target.value)}
                  />
                </div>

                {/* PIC Tim */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold small text-secondary">
                    PIC Tim / Kru
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Nama PIC Kru"
                    value={formShootingPic}
                    onChange={(e) => setFormShootingPic(e.target.value)}
                  />
                </div>

                {/* Keterangan */}
                <div className="col-12">
                  <label className="form-label fw-semibold small text-secondary">
                    Keterangan
                  </label>
                  <textarea
                    className="form-control"
                    rows={4}
                    placeholder="Detail perlengkapan, konsep, briefing talent..."
                    value={formShootingKeterangan}
                    onChange={(e) => setFormShootingKeterangan(e.target.value)}
                  ></textarea>
                </div>
              </div>
            </div>

            {/* Footer with Tombol Kirim */}
            <div className="card-footer bg-light border-top py-3 px-4 d-flex justify-content-end align-items-center">
              <button
                type="submit"
                className="btn btn-primary px-4 fw-bold shadow-sm"
              >
                Kirim
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // TAMPILAN HALAMAN BARU: DETAIL SHOOTING
  if (selectedShootingDetail) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
        <div
          className="card border rounded-2 shadow-xs bg-white mx-auto"
          style={{ maxWidth: "750px" }}
        >
          <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
                onClick={() => setSelectedShootingDetail(null)}
              >
                <ArrowLeft size={16} />
                <span>Kembali</span>
              </button>
              <h5 className="fw-bold mb-0 text-dark ms-2">
                {selectedShootingDetail.judul}
              </h5>
            </div>
            {(() => {
              const statusBadge = getShootingStatusBadge(
                selectedShootingDetail.status,
              );
              return (
                <span className={`badge ${statusBadge.badgeClass}`}>
                  {statusBadge.label}
                </span>
              );
            })()}
          </div>

          <div className="card-body p-4">
            <div className="mb-3">
              <span className="text-muted small d-block">
                Tanggal Pelaksanaan:
              </span>
              <strong className="text-dark fs-6">
                {formatDateIndo(selectedShootingDetail.tanggal)}
              </strong>
            </div>

            <div className="row g-2 mb-3">
              <div className="col-6">
                <div className="p-2 border rounded bg-light">
                  <span className="text-muted small d-block">Waktu Barat:</span>
                  <strong className="text-danger">
                    {selectedShootingDetail.waktuWIB} WIB
                  </strong>
                </div>
              </div>
              <div className="col-6">
                <div className="p-2 border rounded bg-light">
                  <span className="text-muted small d-block">
                    Waktu Tengah:
                  </span>
                  <strong className="text-warning-emphasis">
                    {selectedShootingDetail.waktuWITA} WITA
                  </strong>
                </div>
              </div>
            </div>

            <div className="mb-3">
              <span className="text-muted small d-block">Lokasi:</span>
              <p className="text-dark mb-0 fw-medium">
                {selectedShootingDetail.lokasi || "-"}
              </p>
            </div>

            <div className="mb-3">
              <span className="text-muted small d-block">Dibuat Oleh:</span>
              <p className="text-dark mb-0">
                {selectedShootingDetail.dibuatOleh}
              </p>
            </div>

            <div className="mb-0">
              <span className="text-muted small d-block">Keterangan:</span>
              <div className="p-3 bg-light border rounded small">
                {selectedShootingDetail.keterangan || "Tidak ada catatan."}
              </div>
            </div>
          </div>

          <div className="card-footer bg-light border-top py-3 px-4 d-flex justify-content-start"></div>
        </div>
      </div>
    );
  }

  // TAMPILAN HALAMAN BARU: SELENGKAPNYA JADWAL SHOOTING
  if (showAllShootingModal) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
        <div className="card border rounded-2 shadow-xs bg-white">
          <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
                onClick={() => setShowAllShootingModal(false)}
              >
                <ArrowLeft size={16} />
                <span>Kembali</span>
              </button>
              <h5 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2 ms-2">
                <span>Keseluruhan Jadwal Shooting ({shootingList.length})</span>
              </h5>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm fw-semibold d-flex align-items-center gap-1"
              onClick={() => {
                setShowAllShootingModal(false);
                setIsCreatingShootingPage(true);
              }}
            >
              <PlusCircle size={15} /> Buat Jadwal Shooting Baru
            </button>
          </div>

          <div className="card-body p-4">
            <div className="table-responsive">
              <table className="table table-bordered table-hover align-middle mb-0">
                <thead className="text-center align-middle table-light fs-7 text-uppercase text-secondary">
                  <tr>
                    <th>No</th>
                    <th>Judul Shooting</th>
                    <th>Tanggal Pelaksanaan</th>
                    <th>Waktu</th>
                    <th>Lokasi</th>
                    <th>PIC Tim</th>
                    <th>Dibuat Oleh</th>
                    <th>Status</th>
                    <th
                      className="text-center align-middle"
                      style={{ minWidth: "250px" }}
                    >
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedShootingList.map((s, i) => {
                    const statusBadge = getShootingStatusBadge(s.status);
                    const isCompleted = s.status === "Selesai";

                    return (
                      <tr key={s.id}>
                        <td className="small text-muted">
                          {shootingStartIndex + i + 1}
                        </td>
                        <td className="fw-semibold text-dark">{s.judul}</td>
                        <td className="small">{formatDateIndo(s.tanggal)}</td>
                        <td>
                          <span className="badge bg-danger-subtle text-danger me-1">
                            {s.waktuWIB} WIB
                          </span>
                          <span className="badge bg-warning-subtle text-warning-emphasis">
                            {s.waktuWITA} WITA
                          </span>
                        </td>
                        <td className="small">{s.lokasi || "-"}</td>
                        <td className="small">{s.picTeam || "-"}</td>
                        <td className="small">{s.dibuatOleh}</td>
                        <td>
                          <span className={`badge ${statusBadge.badgeClass}`}>
                            {statusBadge.label}
                          </span>
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex align-items-center justify-content-end gap-1 flex-wrap">
                            <button
                              type="button"
                              className={`btn btn-sm d-inline-flex align-items-center gap-1 ${
                                isCompleted
                                  ? "btn-success"
                                  : "btn-outline-success"
                              }`}
                              title={
                                isCompleted
                                  ? "Sudah selesai dilaksanakan"
                                  : "Tandai selesai dilaksanakan"
                              }
                              disabled={isCompleted}
                              onClick={() => onCompleteShooting(s.id)}
                            >
                              <CheckCircle2 size={13} />
                              <span>Selesai</span>
                            </button>

                            <button
                              type="button"
                              className="btn btn-outline-warning text-dark btn-sm d-inline-flex align-items-center gap-1"
                              title="Ditunda (Atur Jadwal Baru)"
                              onClick={() => openRescheduleModal(s)}
                            >
                              <CalendarClock size={13} />
                              <span>Ditunda</span>
                            </button>

                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                              title="Hapus ke Recycle"
                              onClick={() => onDeleteShooting(s.id)}
                            >
                              <Trash2 size={13} />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {shootingList.length === 0 && (
                    <tr>
                      <td colSpan={9} className="text-center py-4 text-muted">
                        Belum ada jadwal shooting.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {shootingList.length > 0 && (
              <PaginationBar
                currentPage={safeShootingPage}
                totalPages={totalShootingPages}
                onPageChange={handleChangeShootingPage}
                ariaLabel="Pagination Jadwal Shooting"
              />
            )}
          </div>

          <div className="card-footer bg-light border-top py-3 px-4 d-flex justify-content-start"></div>
        </div>

        {/* Modal Ditunda: Atur Jadwal Shooting Baru */}
        {rescheduleTarget && (
          <div
            className={`modal show d-block ${isRescheduleStaticPulse ? "modal-static" : ""}`}
            tabIndex={-1}
            data-bs-backdrop="static"
            data-bs-keyboard="false"
            style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1055 }}
            onClick={triggerRescheduleStaticPulse}
          >
            <div
              className="modal-dialog modal-dialog-centered modal-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <form
                onSubmit={handleSubmitReschedule}
                className="modal-content shadow border-0"
              >
                <div className="modal-header bg-light border-bottom text-dark">
                  <h6 className="modal-title fw-bold d-flex align-items-center gap-2">
                    <CalendarClock
                      size={18}
                      className="text-warning-emphasis"
                    />
                    <span>Ditunda — Atur Jadwal Shooting Baru</span>
                  </h6>
                </div>

                <div className="modal-body p-4">
                  <div className="alert alert-warning py-2 small mb-3">
                    <div>
                      Jadwal shooting:{" "}
                      <strong className="text-dark">
                        {rescheduleTarget.judul}
                      </strong>
                    </div>
                    <div className="text-muted mt-0.5">
                      Jadwal sebelumnya:{" "}
                      {formatDateIndo(rescheduleTarget.tanggal)} (
                      {rescheduleTarget.waktuWIB} WIB /{" "}
                      {rescheduleTarget.waktuWITA} WITA)
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-12 col-md-4">
                      <label className="form-label fw-semibold small text-secondary">
                        Tanggal Jadwal Baru{" "}
                        <span className="text-danger">*</span>
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={rescheduleTanggal}
                        onChange={(e) => setRescheduleTanggal(e.target.value)}
                        required
                      />
                    </div>

                    <div className="col-12 col-md-4">
                      <label className="form-label fw-semibold small text-secondary">
                        Waktu Baru (WIB) <span className="text-danger">*</span>
                      </label>
                      <input
                        type="time"
                        className="form-control"
                        value={rescheduleWIB}
                        onChange={(e) =>
                          handleRescheduleWIBChange(e.target.value)
                        }
                        required
                      />
                    </div>

                    <div className="col-12 col-md-4">
                      <label className="form-label fw-semibold small text-secondary">
                        Waktu Baru (WITA)
                      </label>
                      <input
                        type="time"
                        className="form-control"
                        value={rescheduleWITA}
                        onChange={(e) => setRescheduleWITA(e.target.value)}
                        required
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold small text-secondary">
                        Lokasi Shooting
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Lokasi shooting"
                        value={rescheduleLokasi}
                        onChange={(e) => setRescheduleLokasi(e.target.value)}
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold small text-secondary">
                        PIC Tim / Kru
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Nama PIC Kru"
                        value={reschedulePic}
                        onChange={(e) => setReschedulePic(e.target.value)}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label fw-semibold small text-secondary">
                        Keterangan / Alasan Penundaan
                      </label>
                      <textarea
                        className="form-control"
                        rows={3}
                        placeholder="Catatan penundaan atau jadwal pengganti..."
                        value={rescheduleKeterangan}
                        onChange={(e) =>
                          setRescheduleKeterangan(e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer bg-light">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setRescheduleTarget(null)}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn btn-warning text-dark btn-sm fw-bold px-3"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // TAMPILAN HALAMAN BARU: BUAT ORDER
  if (showOrderModal) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
        <div
          className="card border rounded-2 shadow-xs bg-white mx-auto"
          style={{ maxWidth: "850px" }}
        >
          <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
                onClick={() => setShowOrderModal(false)}
              >
                <ArrowLeft size={16} />
                <span>Kembali</span>
              </button>
              <h5 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2 ms-2">
                <span>Buat Order</span>
              </h5>
            </div>
          </div>

          <form onSubmit={handleSubmitOrder}>
            <div className="card-body p-4">
              {orderFormError && (
                <div className="alert alert-danger py-2 small mb-3">
                  {orderFormError}
                </div>
              )}
              <div className="row g-3">
                {/* Kategori: reguler dan non-reguler */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold small text-secondary">
                    Kategori Order <span className="text-danger">*</span>
                  </label>
                  <div className="d-flex gap-3">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="orderCategory"
                        id="catReguler"
                        checked={formKategori === "reguler"}
                        onChange={() => setFormKategori("reguler")}
                      />
                      <label
                        className="form-check-label fw-medium"
                        htmlFor="catReguler"
                      >
                        Reguler
                      </label>
                    </div>
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="orderCategory"
                        id="catNonReguler"
                        checked={formKategori === "non-reguler"}
                        onChange={() => setFormKategori("non-reguler")}
                      />
                      <label
                        className="form-check-label fw-medium"
                        htmlFor="catNonReguler"
                      >
                        Non-Reguler
                      </label>
                    </div>
                  </div>
                </div>

                {/* Produk: feed video, reels, feed corousel dan desain promo */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold small text-secondary">
                    Produk <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={formProduk}
                    onChange={(e) =>
                      setFormProduk(e.target.value as OrderProduct)
                    }
                    required
                  >
                    <option value="feed video">Feed Video</option>
                    <option value="reels">Reels</option>
                    <option value="feed corousel">Feed Corousel</option>
                    <option value="desain promo">Desain Promo</option>
                  </select>
                </div>

                {/* Judul */}
                <div className="col-12">
                  <label className="form-label fw-semibold small text-secondary">
                    Judul Order <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Contoh: LISOL RABU 14 OKTOBER 2026"
                    value={formJudul}
                    onChange={(e) => setFormJudul(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                {/* Tanggal Deadline */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold small text-secondary">
                    Tanggal Deadline <span className="text-danger">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={formDeadline}
                    onChange={(e) => setFormDeadline(e.target.value)}
                    required
                  />
                </div>

                {/* Perusahaan Info */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold small text-secondary">
                    Nama User Perusahaan{" "}
                    {currentUser.role === "admin" && (
                      <span className="text-danger">*</span>
                    )}
                  </label>
                  {currentUser.role === "user" ? (
                    <input
                      type="text"
                      className="form-control bg-light"
                      readOnly
                      value={currentUser.namaIdentitas}
                    />
                  ) : (
                    <>
                      <select
                        className="form-select"
                        value={formPerusahaanOption}
                        onChange={(e) =>
                          setFormPerusahaanOption(e.target.value)
                        }
                        required
                      >
                        {companyUsers.map((comp) => (
                          <option key={comp.id} value={comp.namaIdentitas}>
                            {comp.namaIdentitas} ({comp.username})
                          </option>
                        ))}
                        <option value="__custom__">Lainnya</option>
                      </select>

                      {formPerusahaanOption === "__custom__" && (
                        <input
                          type="text"
                          className="form-control mt-2"
                          placeholder="Ketik nama perusahaan yang tidak memiliki akun..."
                          value={formPerusahaanCustom}
                          onChange={(e) =>
                            setFormPerusahaanCustom(e.target.value)
                          }
                          required
                        />
                      )}
                    </>
                  )}
                </div>

                {/* Keterangan */}
                <div className="col-12">
                  <label className="form-label fw-semibold small text-secondary">
                    Keterangan
                  </label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Instruksi pengerjaan, format, referensi..."
                    value={formKeterangan}
                    onChange={(e) => setFormKeterangan(e.target.value)}
                  ></textarea>
                </div>

                {/* Caption */}
                <div className="col-12">
                  <label className="form-label fw-semibold small text-secondary">
                    Caption
                  </label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Caption postingan..."
                    value={formCaption}
                    onChange={(e) => setFormCaption(e.target.value)}
                  ></textarea>
                </div>

                {/* Upload Video Mandiri dari Klien (Link Drive / Sejenisnya) */}
                <div className="col-12">
                  <label className="form-label fw-semibold small text-secondary d-flex align-items-center gap-1.5">
                    <Video size={15} className="text-primary" />
                    <span>
                      Upload Video — Link Drive / Sejenisnya (Opsional)
                    </span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-light text-muted">
                      <Link2 size={15} />
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="https://drive.google.com/file/d/... atau tautan OneDrive, Dropbox, dsb."
                      value={formClientVideoUrl}
                      onChange={(e) => setFormClientVideoUrl(e.target.value)}
                    />
                    {formClientVideoUrl && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        title="Hapus link video"
                        onClick={() => setFormClientVideoUrl("")}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <div className="alert alert-warning border-warning-subtle py-2 px-3 mt-2 mb-0 d-flex align-items-start gap-2 small">
                    <AlertTriangle
                      size={16}
                      className="text-warning-emphasis flex-shrink-0 mt-0.5"
                    />
                    <div>
                      <strong>Syarat Wajib:</strong>
                      <br />
                      Perusahaan dapat mengunggah video secara mandiri melalui
                      link Google Drive atau sejenisnya, dengan syarat{" "}
                      <strong>tautan TIDAK DIPRIVASI</strong> (ubah akses ke{" "}
                      <em>&ldquo;Siapa saja yang memiliki link&rdquo;</em> /
                      Publik) agar dapat dibuka oleh Admin.
                    </div>
                  </div>
                  {normalizeExternalUrl(formClientVideoUrl) && (
                    <div className="mt-2">
                      <a
                        href={normalizeExternalUrl(formClientVideoUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1.5"
                      >
                        <ExternalLink size={13} />
                        <span>Buka Tautan</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="card-footer bg-light border-top py-3 px-4 d-flex justify-content-end">
              <button
                type="submit"
                className="btn btn-primary px-4 fw-bold shadow-sm"
              >
                Kirim
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // TAMPILAN HALAMAN BARU: DETAIL ORDER
  if (activeOrderDetail) {
    const normalizedOrderVideo = activeOrderDetail.clientVideoUrl
      ? normalizeExternalUrl(activeOrderDetail.clientVideoUrl)
      : "";

    return (
      <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
        <div
          className="card border rounded-2 shadow-xs bg-white mx-auto"
          style={{ maxWidth: "850px" }}
        >
          <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
                onClick={() => {
                  setSelectedOrderDetail(null);
                  setIsEditingOrderVideoLink(false);
                  setOrderVideoLinkError("");
                }}
              >
                <ArrowLeft size={16} />
                <span>Kembali</span>
              </button>
              <div className="ms-2">
                <span className="badge bg-primary me-2">
                  {activeOrderDetail.nomorOrder}
                </span>
                <h5 className="fw-bold d-inline text-dark">
                  {activeOrderDetail.judul}
                </h5>
              </div>
            </div>
          </div>

          <div className="card-body p-4">
            <div className="row g-3 mb-3">
              <div className="col-6 col-md-3">
                <span className="text-muted small d-block">Kategori:</span>
                <strong className="text-uppercase text-dark">
                  {activeOrderDetail.kategori}
                </strong>
              </div>
              <div className="col-6 col-md-3">
                <span className="text-muted small d-block">Produk:</span>
                <strong className="text-uppercase text-primary">
                  {activeOrderDetail.produk}
                </strong>
              </div>
              <div className="col-6 col-md-3">
                <span className="text-muted small d-block">Deadline:</span>
                <strong className="text-danger">
                  {formatDateIndo(activeOrderDetail.deadline)}
                </strong>
              </div>
              <div className="col-6 col-md-3">
                <span className="text-muted small d-block">Status:</span>
                {(() => {
                  const b = getOrderStatusBadge(activeOrderDetail.status);
                  return (
                    <span className={`badge ${b.bgClass}`}>{b.label}</span>
                  );
                })()}
              </div>
            </div>

            <div className="p-3 bg-light rounded-2 mb-3">
              <span className="text-muted small d-block mb-1">
                Dikerjakan Oleh:
              </span>
              <h6 className="fw-bold text-dark mb-0">
                {activeOrderDetail.dikerjakanOleh ||
                  "(Posisi masih kosong / Belum ditugaskan)"}
              </h6>
              <span className="text-muted small d-block mt-2">
                Klien Perusahaan:
              </span>
              <div className="fw-semibold text-secondary">
                {activeOrderDetail.namaPerusahaan}
              </div>
            </div>

            <div className="mb-3">
              <h6 className="fw-bold small text-secondary text-uppercase">
                Keterangan:
              </h6>
              <div className="p-3 bg-white border rounded-2 small text-dark">
                {activeOrderDetail.keterangan || "Tidak ada keterangan khusus."}
              </div>
            </div>

            <div className="mb-3">
              <h6 className="fw-bold small text-secondary text-uppercase">
                Caption Postingan:
              </h6>
              <div
                className="p-3 bg-white border rounded-2 small text-dark font-monospace"
                style={{ whiteSpace: "pre-wrap" }}
              >
                {activeOrderDetail.caption || "Tidak ada caption."}
              </div>
            </div>

            {/* Tautan Video Klien (Lihat / Tambah / Edit / Hapus) */}
            <div className="p-3 bg-light border rounded-2">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                <h6 className="fw-bold small text-secondary text-uppercase mb-0 d-flex align-items-center gap-1.5">
                  <Video size={15} className="text-primary" />
                  <span>Upload Video dari Klien (Link Drive / Cloud)</span>
                </h6>

                <div className="d-flex align-items-center gap-1.5 flex-wrap">
                  {normalizedOrderVideo && !isEditingOrderVideoLink && (
                    <a
                      href={normalizedOrderVideo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm fw-semibold d-inline-flex align-items-center gap-1.5"
                    >
                      <ExternalLink size={13} />
                      <span>Buka Link Video Klien</span>
                    </a>
                  )}
                  {!isEditingOrderVideoLink && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm fw-semibold"
                      onClick={() => {
                        setOrderVideoLinkInput(
                          activeOrderDetail.clientVideoUrl || "",
                        );
                        setOrderVideoLinkError("");
                        setIsEditingOrderVideoLink(true);
                      }}
                    >
                      {normalizedOrderVideo
                        ? "Edit Tautan"
                        : "+ Tambah Tautan Video"}
                    </button>
                  )}
                </div>
              </div>

              {!isEditingOrderVideoLink ? (
                normalizedOrderVideo ? (
                  <>
                    <a
                      href={normalizedOrderVideo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="small text-primary text-break d-inline-flex align-items-center gap-1"
                    >
                      <Link2 size={13} className="flex-shrink-0" />
                      <span>{normalizedOrderVideo}</span>
                    </a>
                    <div className="form-text small text-muted mt-1">
                      Tautan ini diunggah mandiri oleh klien (syarat akses
                      publik / tidak diprivasi agar dapat dibuka Admin).
                    </div>
                  </>
                ) : (
                  <p className="small text-muted fst-italic mb-0">
                    Belum ada tautan video yang dilampirkan pada order ini.
                  </p>
                )
              ) : (
                <form onSubmit={handleSaveOrderVideoLink} className="mt-2">
                  {orderVideoLinkError && (
                    <div className="alert alert-danger py-1.5 px-2.5 small mb-2">
                      {orderVideoLinkError}
                    </div>
                  )}
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-white text-muted">
                      <Link2 size={14} />
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="https://drive.google.com/file/d/... atau tautan OneDrive, Dropbox, dsb."
                      value={orderVideoLinkInput}
                      onChange={(e) => setOrderVideoLinkInput(e.target.value)}
                      autoFocus
                    />
                    {orderVideoLinkInput && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        title="Kosongkan input"
                        onClick={() => setOrderVideoLinkInput("")}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <div className="form-text small text-muted mt-1">
                    Pastikan izin akses link diatur ke{" "}
                    <strong>Siapa saja yang memiliki link</strong> (Publik) agar
                    dapat dibuka oleh Admin.
                  </div>
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-2.5">
                    <div>
                      {normalizedOrderVideo && (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={handleRemoveOrderVideoLink}
                        >
                          Hapus Tautan
                        </button>
                      )}
                    </div>
                    <div className="d-flex align-items-center gap-1.5">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setIsEditingOrderVideoLink(false);
                          setOrderVideoLinkError("");
                        }}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm fw-semibold"
                      >
                        Simpan Tautan
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>

          <div className="card-footer bg-light border-top py-3 px-4 d-flex justify-content-start">
            <button
              type="button"
              className="btn btn-secondary btn-sm px-3"
              onClick={() => {
                setSelectedOrderDetail(null);
                setIsEditingOrderVideoLink(false);
                setOrderVideoLinkError("");
              }}
            >
              Kembali
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid px-3 px-lg-4 py-3 bg-white">
      {/* 1. BAGIAN ATAS: JADWAL SHOOTING WIDGET                       */}
      <div className="card border rounded-2 mb-3 bg-white shadow-xs overflow-hidden">
        <div className="card-body p-3">
          <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-3">
            <div
              className="text-start flex-shrink-0 align-self-start align-self-md-auto"
              style={{ minWidth: "130px" }}
            >
              <h5 className="fw-bold mb-0 text-dark lh-sm">
                Jadwal
                <br />
                Shooting
              </h5>
              <button
                type="button"
                className="btn btn-link p-0 text-danger small text-decoration-none fw-medium mt-1"
                onClick={() => {
                  setShootingPage(1);
                  setShowAllShootingModal(true);
                }}
              >
                Selengkapnya
              </button>
            </div>

            <div
              className="d-flex align-items-center gap-4 overflow-x-auto flex-grow-1 py-1"
              style={{
                minWidth: 0,
                maxWidth: "100%",
                WebkitOverflowScrolling: "touch",
                scrollbarWidth: "thin",
              }}
            >
              {shootingList.slice(0, 3).map((s) => {
                const statusBadge = getShootingStatusBadge(s.status);
                return (
                  <div
                    key={s.id}
                    className="flex-shrink-0"
                    style={{ maxWidth: "260px" }}
                  >
                    {/* Tanggal & Waktu WIB */}
                    <div className="d-flex align-items-center gap-1.5 text-danger small fw-bold mb-0.5">
                      <CalendarIcon
                        size={14}
                        className="text-danger flex-shrink-0"
                      />
                      <span>{formatShortDate(s.tanggal)}</span>
                      <span className="text-dark">({s.waktuWIB} WIB)</span>
                      {(s.status === "Selesai" || s.status === "Ditunda") && (
                        <span
                          className={`badge ${statusBadge.badgeClass}`}
                          style={{ fontSize: "0.65rem" }}
                        >
                          {s.status}
                        </span>
                      )}
                    </div>

                    <div
                      className="text-primary fw-medium small text-truncate cursor-pointer"
                      style={{ cursor: "pointer" }}
                      title={s.judul}
                      onClick={() => setSelectedShootingDetail(s)}
                    >
                      {s.judul.toUpperCase()}
                    </div>

                    <div
                      className="d-flex align-items-center gap-1 text-muted small mt-0.5"
                      style={{ fontSize: "0.75rem" }}
                    >
                      <UserIcon
                        size={13}
                        className="text-secondary flex-shrink-0"
                      />
                      <span className="text-truncate">{s.dibuatOleh}</span>
                    </div>
                  </div>
                );
              })}

              {shootingList.length === 0 && (
                <span className="text-muted small fst-italic">
                  Belum ada jadwal shooting.
                </span>
              )}
            </div>

            <div className="flex-shrink-0 align-self-start align-self-md-auto">
              <button
                type="button"
                className="btn btn-primary d-flex flex-column align-items-center justify-content-center fw-bold shadow-xs px-3 py-2 text-center"
                style={{
                  width: "90px",
                  height: "65px",
                  fontSize: "0.85rem",
                  lineHeight: "1.2",
                }}
                onClick={() => setIsCreatingShootingPage(true)}
              >
                <span>Buat</span>
                <span>Jadwal</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. BAGIAN TENGAH: FILTER BAR & STATUS METRICS COUNTERS */}
      <div className="card border rounded-2 mb-3 bg-white shadow-xs">
        <div className="card-body p-3">
          <div className="row g-2 align-items-center justify-content-between">
            <div className="col-12 col-xl-7">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <div style={{ minWidth: "140px" }}>
                  <select
                    className="form-select form-select-sm"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">- Pilih Status -</option>
                    <option value="Order">Baru Order</option>
                    <option value="Dikerjakan">Dikerjakan</option>
                    <option value="Revisi">Revisi</option>
                    <option value="Selesai">Selesai</option>
                    <option value="Belum upload">Belum Upload</option>
                  </select>
                </div>

                {/* Dropdown 2: - Pilih Nama */}
                <div style={{ minWidth: "140px" }}>
                  <select
                    className="form-select form-select-sm"
                    value={namaFilter}
                    onChange={(e) => setNamaFilter(e.target.value)}
                  >
                    <option value="all">- Pilih Nama -</option>
                    {adminUsers.map((adm) => (
                      <option key={adm.id} value={adm.namaIdentitas}>
                        {adm.namaIdentitas}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex-grow-1" style={{ minWidth: "160px" }}>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Subjek / Deskripsi..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm d-flex align-items-center justify-content-center px-2.5 py-1.5"
                  title="Cari Data"
                >
                  <Search size={15} />
                </button>

                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm d-flex align-items-center justify-content-center px-2.5 py-1.5 bg-white"
                  title="Reset Filter"
                  onClick={handleResetFilters}
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </div>

            <div className="col-12 col-xl-5">
              <div className="d-flex align-items-center justify-content-start justify-content-xl-end gap-2 gap-md-3 text-center mt-2 mt-xl-0 flex-wrap">
                {/* 1. Baru Order (Biru) */}
                <div
                  role="button"
                  tabIndex={0}
                  className={`px-2 py-1 rounded transition-all ${
                    statusFilter === "Order"
                      ? "bg-primary-subtle border border-primary"
                      : "bg-transparent"
                  }`}
                  style={{ cursor: "pointer", userSelect: "none" }}
                  onClick={() =>
                    setStatusFilter(statusFilter === "Order" ? "all" : "Order")
                  }
                  onKeyDown={(e) =>
                    e.key === "Enter" &&
                    setStatusFilter(statusFilter === "Order" ? "all" : "Order")
                  }
                  title="Klik untuk filter status: Baru Order (Klik lagi untuk reset)"
                >
                  <div className="fw-bold fs-5 text-primary lh-1">
                    {countBaruOrder}
                  </div>
                  <div
                    className="text-secondary small mt-0.5"
                    style={{ fontSize: "0.72rem" }}
                  >
                    Baru Order
                  </div>
                </div>

                {/* 2. Dikerjakan (Merah) */}
                <div
                  role="button"
                  tabIndex={0}
                  className={`px-2 py-1 rounded transition-all ${
                    statusFilter === "Dikerjakan"
                      ? "bg-danger-subtle border border-danger"
                      : "bg-transparent"
                  }`}
                  style={{ cursor: "pointer", userSelect: "none" }}
                  onClick={() =>
                    setStatusFilter(
                      statusFilter === "Dikerjakan" ? "all" : "Dikerjakan",
                    )
                  }
                  onKeyDown={(e) =>
                    e.key === "Enter" &&
                    setStatusFilter(
                      statusFilter === "Dikerjakan" ? "all" : "Dikerjakan",
                    )
                  }
                  title="Klik untuk filter status: Dikerjakan (Klik lagi untuk reset)"
                >
                  <div className="fw-bold fs-5 text-danger lh-1">
                    {countDikerjakan}
                  </div>
                  <div
                    className="text-secondary small mt-0.5"
                    style={{ fontSize: "0.72rem" }}
                  >
                    Dikerjakan
                  </div>
                </div>

                {/* 3. Revisi (Kuning) */}
                <div
                  role="button"
                  tabIndex={0}
                  className={`px-2 py-1 rounded transition-all ${
                    statusFilter === "Revisi"
                      ? "bg-warning-subtle border border-warning"
                      : "bg-transparent"
                  }`}
                  style={{ cursor: "pointer", userSelect: "none" }}
                  onClick={() =>
                    setStatusFilter(
                      statusFilter === "Revisi" ? "all" : "Revisi",
                    )
                  }
                  onKeyDown={(e) =>
                    e.key === "Enter" &&
                    setStatusFilter(
                      statusFilter === "Revisi" ? "all" : "Revisi",
                    )
                  }
                  title="Klik untuk filter status: Revisi (Klik lagi untuk reset)"
                >
                  <div className="fw-bold fs-5 text-warning lh-1">
                    {countRevisi}
                  </div>
                  <div
                    className="text-secondary small mt-0.5"
                    style={{ fontSize: "0.72rem" }}
                  >
                    Revisi
                  </div>
                </div>

                {/* 4. Selesai (Hijau) */}
                <div
                  role="button"
                  tabIndex={0}
                  className={`px-2 py-1 rounded transition-all ${
                    statusFilter === "Selesai"
                      ? "bg-success-subtle border border-success"
                      : "bg-transparent"
                  }`}
                  style={{ cursor: "pointer", userSelect: "none" }}
                  onClick={() =>
                    setStatusFilter(
                      statusFilter === "Selesai" ? "all" : "Selesai",
                    )
                  }
                  onKeyDown={(e) =>
                    e.key === "Enter" &&
                    setStatusFilter(
                      statusFilter === "Selesai" ? "all" : "Selesai",
                    )
                  }
                  title="Klik untuk filter status: Selesai (Klik lagi untuk reset)"
                >
                  <div className="fw-bold fs-5 text-success lh-1">
                    {countSelesai}
                  </div>
                  <div
                    className="text-secondary small mt-0.5"
                    style={{ fontSize: "0.72rem" }}
                  >
                    Selesai
                  </div>
                </div>

                {/* 5. Belum Upload (Abu / Ungu) */}
                <div
                  role="button"
                  tabIndex={0}
                  className={`px-2 py-1 rounded transition-all ${
                    statusFilter === "Belum upload"
                      ? "bg-secondary-subtle border border-secondary"
                      : "bg-transparent"
                  }`}
                  style={{ cursor: "pointer", userSelect: "none" }}
                  onClick={() =>
                    setStatusFilter(
                      statusFilter === "Belum upload" ? "all" : "Belum upload",
                    )
                  }
                  onKeyDown={(e) =>
                    e.key === "Enter" &&
                    setStatusFilter(
                      statusFilter === "Belum upload" ? "all" : "Belum upload",
                    )
                  }
                  title="Klik untuk filter status: Belum Upload (Klik lagi untuk reset)"
                >
                  <div
                    className="fw-bold fs-5 text-dark lh-1"
                    style={{ color: "#6f42c1" }}
                  >
                    {countBelumUpload}
                  </div>
                  <div
                    className="text-secondary small mt-0.5"
                    style={{ fontSize: "0.72rem" }}
                  >
                    Belum Upload
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Baris Bawah: Tombol Biru "Buat Order" */}
          <div className="mt-3 pt-2 border-top">
            <button
              type="button"
              className="btn btn-primary btn-sm fw-semibold px-3 py-1.5 shadow-xs d-inline-flex align-items-center gap-1.5"
              onClick={() => {
                setOrderFormError("");
                setShowOrderModal(true);
              }}
            >
              <PlusCircle size={15} />
              <span>Buat Order</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. TABEL INDIKATOR PRODUKSI                                  */}
      <div className="card border rounded-2 bg-white shadow-xs overflow-hidden">
        <div className="table-responsive">
          <table className="table table-bordered align-top mb-0">
            <thead className="text-center align-middle table-light fs-7 text-dark fw-bold border-bottom">
              <tr>
                <th
                  scope="col"
                  className="text-center"
                  style={{ width: "60px" }}
                >
                  No.
                </th>
                <th scope="col" style={{ width: "28%" }}>
                  Produk
                </th>
                <th scope="col" style={{ width: "42%" }}>
                  Judul
                </th>
                <th scope="col" style={{ width: "30%" }}>
                  Dari
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-5 text-muted">
                    Tidak ada order yang sesuai dengan filter atau pencarian.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((order, idx) => {
                  return (
                    <tr key={order.id}>
                      {/* 1. KOLOM NO. */}
                      <td className="text-center fw-bold text-dark pt-3">
                        <div className="p-1 border rounded bg-light d-inline-block px-2">
                          {orderStartIndex + idx + 1}
                        </div>
                      </td>

                      {/* 2. KOLOM PRODUK */}
                      <td>
                        {/* Kategori - Produk Outlined Blue Box */}
                        <div className="mb-2">
                          <span
                            className="btn btn-outline-primary btn-sm py-1 px-2.5 fw-semibold text-uppercase text-nowrap"
                            style={{
                              fontSize: "0.75rem",
                              pointerEvents: "none",
                            }}
                          >
                            {order.kategori} - {order.produk}
                          </span>
                        </div>

                        {/* Tanggal & Jam Dibuat */}
                        <div
                          className="small text-muted mb-1"
                          style={{ fontSize: "0.78rem" }}
                        >
                          {formatShortDate(order.createdAt.split("T")[0])}{" "}
                          {order.createdAt.split("T")[1]?.substring(0, 5) ||
                            "08:00"}
                        </div>

                        {/* Deadline (Teks Merah) */}
                        <div className="small">
                          <span className="text-danger fw-bold d-block">
                            Deadline
                          </span>
                          <span className="text-dark fw-medium">
                            {formatShortDate(order.deadline)}
                          </span>
                        </div>
                      </td>

                      {/* 3. KOLOM JUDUL */}
                      <td>
                        {/* Judul Order dengan Icon Edit Clickable */}
                        <div className="d-flex align-items-start gap-1.5 mb-2">
                          <Edit
                            size={16}
                            className="text-primary flex-shrink-0 mt-0.5"
                          />
                          <button
                            type="button"
                            className="btn btn-link p-0 text-primary text-decoration-none fw-bold text-start text-uppercase"
                            style={{ fontSize: "0.90rem" }}
                            onClick={() => openOrderDetail(order)}
                          >
                            {order.judul}
                          </button>
                        </div>

                        {order.clientVideoUrl &&
                          normalizeExternalUrl(order.clientVideoUrl) && (
                            <div className="mb-2">
                              <a
                                href={normalizeExternalUrl(
                                  order.clientVideoUrl,
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-outline-primary btn-sm py-0.5 px-2 d-inline-flex align-items-center gap-1 fw-semibold"
                                style={{ fontSize: "0.75rem" }}
                                title="Buka tautan"
                              >
                                <Video size={12} />
                                <span>Buka Video</span>
                                <ExternalLink size={11} />
                              </a>
                            </div>
                          )}

                        {/* Dikerjakan Oleh: (Posisi sejajar dengan status di kanan) */}
                        <div className="d-flex align-items-center gap-2 pt-2 border-top">
                          <span className="fw-bold text-dark small">
                            Dikerjakan Oleh:
                          </span>
                          {order.dikerjakanOleh ? (
                            <span className="badge bg-light text-primary border border-primary-subtle fw-semibold px-2 py-1">
                              {order.dikerjakanOleh}
                            </span>
                          ) : (
                            <span className="text-muted small fst-italic">
                              (Masih kosong)
                            </span>
                          )}

                          {/* Tombol Assign PIC bagi Admin */}
                          {currentUser.role === "admin" && (
                            <button
                              type="button"
                              className="btn btn-link p-0 text-primary small text-decoration-none ms-1"
                              onClick={() => {
                                setAssignModalOrder(order);
                                setAssignPicValue(order.dikerjakanOleh);
                              }}
                            >
                              [Tugaskan]
                            </button>
                          )}
                        </div>
                      </td>

                      {/* 4. KOLOM DARI */}
                      <td>
                        {/* Nama Perusahaan Pemesan */}
                        <div className="d-flex justify-content-between align-items-start mb-3">
                          <span
                            className="fw-bold text-dark"
                            style={{ fontSize: "0.88rem" }}
                          >
                            {order.namaPerusahaan}
                          </span>

                          {/* Tombol Delete ke Recycle */}
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm p-1 border-0"
                            title="Hapus ke Recycle"
                            onClick={() => onDeleteOrder(order.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {/* Status (Otomatis dari alur penugasan & Showcase, bukan dropdown manual) */}
                        <div className="d-flex align-items-center gap-2 pt-2 border-top">
                          <span className="fw-bold text-dark small">
                            Status:
                          </span>
                          {(() => {
                            const b = getOrderStatusBadge(order.status);
                            return (
                              <span className={`badge ${b.bgClass} px-2 py-1`}>
                                {b.label}
                              </span>
                            );
                          })()}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredOrders.length > 0 && (
        <PaginationBar
          currentPage={safeOrderPage}
          totalPages={totalOrderPages}
          onPageChange={handleChangeOrderPage}
          ariaLabel="Pagination Produksi"
        />
      )}

      {/* MODAL STATIC BACKDROP: TUGASKAN DESAINER (ASSIGN PIC)        */}
      {assignModalOrder && (
        <div
          className={`modal show d-block ${isAssignStaticPulse ? "modal-static" : ""}`}
          tabIndex={-1}
          data-bs-backdrop="static"
          data-bs-keyboard="false"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1055 }}
          onClick={triggerAssignStaticPulse}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content shadow border-0">
              <div className="modal-header bg-light border-bottom text-dark">
                <h6 className="modal-title fw-bold">
                  Tugaskan Desainer (Dikerjakan Oleh)
                </h6>
              </div>
              <div className="modal-body p-3">
                <p className="small text-muted mb-2">
                  Order:{" "}
                  <strong className="text-dark">
                    {assignModalOrder.judul}
                  </strong>
                </p>
                <label className="form-label small fw-semibold d-flex align-items-center justify-content-between">
                  <span>Pilih PIC:</span>
                  <span className="badge bg-danger-subtle text-danger border border-danger-subtle">
                    {adminUsers.length} Admin
                  </span>
                </label>
                <select
                  className="form-select"
                  value={assignPicValue}
                  onChange={(e) => setAssignPicValue(e.target.value)}
                >
                  <option value="">-- Masih Kosong --</option>
                  {assignModalOrder.dikerjakanOleh &&
                    !adminUsers.some(
                      (adm) =>
                        adm.namaIdentitas === assignModalOrder.dikerjakanOleh,
                    ) && (
                      <option value={assignModalOrder.dikerjakanOleh}>
                        {assignModalOrder.dikerjakanOleh}
                      </option>
                    )}
                  {adminUsers.map((adm) => (
                    <option key={adm.id} value={adm.namaIdentitas}>
                      {adm.namaIdentitas} ({adm.username})
                      {adm.divisi ? ` - ${adm.divisi}` : ""}
                    </option>
                  ))}
                </select>
                <div className="form-text small text-muted mt-2">
                  Saat Admin mengisi <strong>Dikerjakan Oleh</strong>, status
                  order otomatis berubah menjadi <strong>Dikerjakan</strong>.
                </div>
              </div>
              <div className="modal-footer bg-light">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setAssignModalOrder(null)}
                >
                  Kembali
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm fw-bold"
                  onClick={() => {
                    const trimmedPic = assignPicValue.trim();
                    let nextStatus: OrderStatus = assignModalOrder.status;

                    if (trimmedPic) {
                      if (assignModalOrder.status === "Order") {
                        nextStatus = "Dikerjakan";
                      }
                    } else if (assignModalOrder.status === "Dikerjakan") {
                      nextStatus = "Order";
                    }

                    onUpdateOrderStatus(
                      assignModalOrder.id,
                      nextStatus,
                      trimmedPic,
                    );
                    setAssignModalOrder(null);
                  }}
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
